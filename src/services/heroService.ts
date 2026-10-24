import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { uploadImageToCloudinary } from './cloudinaryService';
import type { HeroSettings } from '../types';

export const DEFAULT_HERO_SETTINGS: HeroSettings = {
    badge: 'NEW COLLECTION',
    heading: 'Modesty Made Modern',
    subheading: 'Discover refined silhouettes and premium fabrics designed for the contemporary woman.',
    buttonText: 'Discover OLIRAA',
    buttonLink: '/shop',
    bgImageUrl: '',
    overlayOpacity: 40
};

/**
 * Fetch hero section settings from Firestore
 */
export async function getHeroSettings(): Promise<HeroSettings> {
    try {
        const snap = await getDoc(doc(db, 'settings', 'hero'));
        if (snap.exists()) {
            return {
                ...DEFAULT_HERO_SETTINGS,
                ...snap.data()
            } as HeroSettings;
        }
        return DEFAULT_HERO_SETTINGS;
    } catch (error) {
        console.error('Error fetching hero settings:', error);
        return DEFAULT_HERO_SETTINGS;
    }
}

/**
 * Real-time listener for hero section settings
 */
export function subscribeHeroSettings(callback: (settings: HeroSettings) => void): () => void {
    const unsub = onSnapshot(doc(db, 'settings', 'hero'), (snap) => {
        if (snap.exists()) {
            callback({
                ...DEFAULT_HERO_SETTINGS,
                ...snap.data()
            } as HeroSettings);
        } else {
            callback(DEFAULT_HERO_SETTINGS);
        }
    }, (error) => {
        console.warn('Real-time hero subscription error, falling back to defaults:', error);
        callback(DEFAULT_HERO_SETTINGS);
    });

    return unsub;
}

/**
 * Save hero section settings (with optional Cloudinary background image upload)
 */
export async function saveHeroSettings(
    settings: Partial<HeroSettings>,
    imageFile?: File,
    onProgress?: (percent: number) => void
): Promise<HeroSettings> {
    const heroDocRef = doc(db, 'settings', 'hero');

    let bgImageUrl = settings.bgImageUrl ?? '';
    let bgImagePublicId = settings.bgImagePublicId ?? '';

    if (imageFile) {
        const uploadResult = await uploadImageToCloudinary(imageFile, 'hero', onProgress);
        bgImageUrl = uploadResult.secure_url;
        bgImagePublicId = uploadResult.public_id;
    }

    const updatedData: HeroSettings = {
        badge: settings.badge ?? DEFAULT_HERO_SETTINGS.badge,
        heading: settings.heading || DEFAULT_HERO_SETTINGS.heading,
        subheading: settings.subheading ?? DEFAULT_HERO_SETTINGS.subheading,
        buttonText: settings.buttonText ?? DEFAULT_HERO_SETTINGS.buttonText,
        buttonLink: settings.buttonLink ?? DEFAULT_HERO_SETTINGS.buttonLink,
        bgImageUrl: bgImageUrl,
        bgImagePublicId: bgImagePublicId,
        overlayOpacity: typeof settings.overlayOpacity === 'number' ? settings.overlayOpacity : 40,
        updatedAt: new Date().toISOString()
    };

    await setDoc(heroDocRef, updatedData, { merge: true });
    return updatedData;
}

/**
 * Reset hero section settings to factory default
 */
export async function resetHeroSettings(): Promise<HeroSettings> {
    const heroDocRef = doc(db, 'settings', 'hero');
    const resetData: HeroSettings = {
        ...DEFAULT_HERO_SETTINGS,
        updatedAt: new Date().toISOString()
    };
    await setDoc(heroDocRef, resetData);
    return resetData;
}
