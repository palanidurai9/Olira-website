"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleGetUploadSignature = handleGetUploadSignature;
exports.handleDeleteAsset = handleDeleteAsset;
exports.handleServerSideUpload = handleServerSideUpload;
const cloudinary_1 = require("cloudinary");
/**
 * Configure Cloudinary instance with server-side secrets
 */
function getCloudinaryConfig() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
        throw new Error('Cloudinary server configuration missing. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
    }
    cloudinary_1.v2.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true
    });
    return { cloudName, apiKey, apiSecret };
}
/**
 * Generate a secure, short-lived Cloudinary upload signature for client-side direct upload
 */
async function handleGetUploadSignature(data, auth) {
    if (!auth || (auth.token.role !== 'admin' && auth.token.role !== 'superadmin')) {
        throw new Error('Unauthorized. Only administrators can request an upload signature.');
    }
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    const allowedFolders = ['oliraa/products', 'oliraa/categories', 'oliraa/reviews'];
    const requestedFolder = data?.folder || 'oliraa/products';
    if (!allowedFolders.includes(requestedFolder)) {
        throw new Error(`Invalid target folder '${requestedFolder}'. Must be one of: ${allowedFolders.join(', ')}`);
    }
    const timestamp = Math.round(new Date().getTime() / 1000);
    // Parameters to sign
    const paramsToSign = {
        folder: requestedFolder,
        timestamp: timestamp
    };
    const signature = cloudinary_1.v2.utils.api_sign_request(paramsToSign, apiSecret);
    return {
        signature,
        timestamp,
        apiKey,
        cloudName,
        folder: requestedFolder
    };
}
/**
 * Delete an asset from Cloudinary by its public ID
 */
async function handleDeleteAsset(data, auth) {
    if (!auth || (auth.token.role !== 'admin' && auth.token.role !== 'superadmin')) {
        throw new Error('Unauthorized. Only administrators can delete product images.');
    }
    const { publicId } = data;
    if (!publicId || typeof publicId !== 'string') {
        throw new Error('A valid publicId string is required.');
    }
    // Safety guard: only allow deletion of assets inside oliraa/ namespace
    if (!publicId.startsWith('oliraa/')) {
        throw new Error('Permission denied. Cannot delete assets outside the oliraa namespace.');
    }
    getCloudinaryConfig();
    try {
        const result = await cloudinary_1.v2.uploader.destroy(publicId, {
            invalidate: true
        });
        return { success: true, result };
    }
    catch (err) {
        throw new Error(`Failed to delete Cloudinary asset: ${err.message || err}`);
    }
}
/**
 * Server-side direct upload fallback (useful if client direct upload encounters network restrictions)
 */
async function handleServerSideUpload(data, auth) {
    if (!auth || (auth.token.role !== 'admin' && auth.token.role !== 'superadmin')) {
        throw new Error('Unauthorized. Only administrators can upload images.');
    }
    const { fileData, folder = 'oliraa/products' } = data;
    if (!fileData) {
        throw new Error('Missing file data (base64 data URI).');
    }
    getCloudinaryConfig();
    const uploadRes = await cloudinary_1.v2.uploader.upload(fileData, {
        folder,
        resource_type: 'image',
        transformation: [
            { quality: 'auto', fetch_format: 'auto' }
        ]
    });
    return {
        secure_url: uploadRes.secure_url,
        public_id: uploadRes.public_id,
        width: uploadRes.width,
        height: uploadRes.height,
        format: uploadRes.format
    };
}
//# sourceMappingURL=cloudinary.js.map