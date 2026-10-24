import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export interface CloudinaryUploadResult {
    secure_url: string;
    public_id: string;
    format?: string;
    width?: number;
    height?: number;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Validates file type and size before attempting upload
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
    if (!file) {
        return { valid: false, error: 'No file provided.' };
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return {
            valid: false,
            error: `Unsupported image format (${file.type}). Allowed formats: JPEG, PNG, WebP, AVIF.`
        };
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return {
            valid: false,
            error: `File size exceeds the 10MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB). Please choose a smaller image.`
        };
    }

    return { valid: true };
}

/**
 * Upload an image file securely to Cloudinary using direct upload preset or signed upload
 * Supports upload progress tracking
 */
export async function uploadImageToCloudinary(
    file: File,
    folder: 'products' | 'categories' | 'reviews' | 'hero' = 'products',
    onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
    // 1. Client-side validation
    const validation = validateImageFile(file);
    if (!validation.valid) {
        throw new Error(validation.error);
    }

    const targetFolder = `oliraa/${folder}`;
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 't1nchpep';
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'oliraa_uploads';

    // Fast path: Direct unsigned upload preset (works without server/Cloud Functions dependency)
    if (uploadPreset && cloudName) {
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('upload_preset', uploadPreset);
            formData.append('folder', targetFolder);

            return await new Promise<CloudinaryUploadResult>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);

                if (onProgress && xhr.upload) {
                    xhr.upload.onprogress = (event) => {
                        if (event.lengthComputable) {
                            const percent = Math.round((event.loaded / event.total) * 100);
                            onProgress(percent);
                        }
                    };
                }

                xhr.onload = () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        try {
                            const response = JSON.parse(xhr.responseText);
                            resolve({
                                secure_url: response.secure_url,
                                public_id: response.public_id,
                                format: response.format,
                                width: response.width,
                                height: response.height
                            });
                        } catch {
                            reject(new Error('Failed to parse Cloudinary response.'));
                        }
                    } else {
                        try {
                            const errRes = JSON.parse(xhr.responseText);
                            reject(new Error(errRes.error?.message || `Cloudinary upload failed with status ${xhr.status}`));
                        } catch {
                            reject(new Error(`Cloudinary upload failed with status ${xhr.status}`));
                        }
                    }
                };

                xhr.onerror = () => {
                    reject(new Error('Network error occurred during Cloudinary image upload.'));
                };

                xhr.ontimeout = () => {
                    reject(new Error('Cloudinary upload timed out. Please try again.'));
                };

                xhr.send(formData);
            });
        } catch (presetError) {
            console.warn('Preset upload failed, attempting signed callable upload...', presetError);
        }
    }

    try {
        // 2. Request short-lived signed credentials from Cloud Function
        const getSignatureFn = httpsCallable<
            { folder: string },
            { signature: string; timestamp: number; apiKey: string; cloudName: string; folder: string }
        >(functions, 'getCloudinaryUploadSignature');

        const { data: signData } = await getSignatureFn({ folder: targetFolder });

        if (!signData.signature || !signData.apiKey || !signData.cloudName) {
            throw new Error('Invalid signature response from server.');
        }

        // 3. Direct upload to Cloudinary API using signed parameters
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', signData.apiKey);
        formData.append('timestamp', String(signData.timestamp));
        formData.append('signature', signData.signature);
        formData.append('folder', signData.folder);

        return await new Promise<CloudinaryUploadResult>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `https://api.cloudinary.com/v1_1/${signData.cloudName}/image/upload`);

            if (onProgress && xhr.upload) {
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        const percent = Math.round((event.loaded / event.total) * 100);
                        onProgress(percent);
                    }
                };
            }

            xhr.onload = () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        resolve({
                            secure_url: response.secure_url,
                            public_id: response.public_id,
                            format: response.format,
                            width: response.width,
                            height: response.height
                        });
                    } catch {
                        reject(new Error('Failed to parse Cloudinary response.'));
                    }
                } else {
                    try {
                        const errRes = JSON.parse(xhr.responseText);
                        reject(new Error(errRes.error?.message || `Cloudinary upload failed with status ${xhr.status}`));
                    } catch {
                        reject(new Error(`Cloudinary upload failed with status ${xhr.status}`));
                    }
                }
            };

            xhr.onerror = () => {
                reject(new Error('Network error occurred during Cloudinary image upload.'));
            };

            xhr.ontimeout = () => {
                reject(new Error('Cloudinary upload timed out. Please try again.'));
            };

            xhr.send(formData);
        });
    } catch (primaryError: any) {
        console.warn('Direct signed upload encountered an issue, trying server-side upload fallback:', primaryError);

        // Fallback: Upload via Server Callable Function
        try {
            const base64Data = await fileToBase64(file);
            const serverUploadFn = httpsCallable<
                { fileData: string; folder: string },
                CloudinaryUploadResult
            >(functions, 'uploadCloudinaryImage');

            const res = await serverUploadFn({ fileData: base64Data, folder: targetFolder });
            if (onProgress) onProgress(100);
            return res.data;
        } catch (fallbackError: any) {
            throw new Error(`Cloudinary upload failed: ${primaryError.message || fallbackError.message}`);
        }
    }
}

/**
 * Delete an image asset from Cloudinary
 */
export async function deleteImageFromCloudinary(publicId: string): Promise<boolean> {
    if (!publicId) return true;

    try {
        const deleteFn = httpsCallable<{ publicId: string }, { success: boolean }>(
            functions,
            'deleteCloudinaryAsset'
        );
        const res = await deleteFn({ publicId });
        return Boolean(res.data.success);
    } catch (error) {
        console.error(`Failed to delete Cloudinary asset (${publicId}):`, error);
        return false;
    }
}

/**
 * Optimizes Cloudinary image URLs with responsive sizing, automatic formatting, and compression.
 * Non-Cloudinary URLs (e.g. legacy Firebase Storage or Unsplash images) are returned completely unchanged.
 */
export function getOptimizedImageUrl(
    url: string | undefined,
    options?: {
        width?: number;
        height?: number;
        crop?: string;
        quality?: string;
    }
): string {
    if (!url) return '';

    // Only apply transformations to Cloudinary URLs
    if (!url.includes('res.cloudinary.com')) {
        return url;
    }

    try {
        const parts = url.split('/upload/');
        if (parts.length !== 2) return url;

        const transformations: string[] = ['f_auto', 'q_auto'];

        if (options?.width) {
            transformations.push(`w_${options.width}`);
        }
        if (options?.height) {
            transformations.push(`h_${options.height}`);
        }
        if (options?.crop) {
            transformations.push(`c_${options.crop}`);
        }
        if (options?.quality) {
            transformations.push(`q_${options.quality}`);
        }

        const transformString = transformations.join(',');
        return `${parts[0]}/upload/${transformString}/${parts[1]}`;
    } catch {
        return url;
    }
}

/**
 * Helper to convert File to base64 Data URI
 */
function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
}
