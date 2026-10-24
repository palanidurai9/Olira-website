/**
 * OLIRAA — Migrate Existing Product Images from Firebase Storage to Cloudinary
 * 
 * Usage:
 *   Dry run (inspects and counts without writing):
 *     node scripts/migrate-images-to-cloudinary.js --dry-run
 * 
 *   Live migration:
 *     node scripts/migrate-images-to-cloudinary.js
 * 
 * Prerequisites:
 *   1. serviceAccountKey.json must be present in project root
 *   2. CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in environment or passed via CLI
 */

import admin from 'firebase-admin';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDryRun = process.argv.includes('--dry-run');

// Check service account
const serviceAccountPath = path.resolve(__dirname, '../serviceAccountKey.json');
if (!fs.existsSync(serviceAccountPath)) {
    console.error('\x1b[31mError: serviceAccountKey.json not found in project root.\x1b[0m');
    console.log('Please download it from Firebase Console > Project Settings > Service accounts.');
    process.exit(1);
}

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
    console.error('\x1b[31mError: Cloudinary environment variables missing.\x1b[0m');
    console.log('Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
    console.log('Example:');
    console.log('  CLOUDINARY_CLOUD_NAME=xxx CLOUDINARY_API_KEY=xxx CLOUDINARY_API_SECRET=xxx node scripts/migrate-images-to-cloudinary.js');
    process.exit(1);
}

cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
});

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function migrate() {
    console.log(`\n\x1b[34m--- OLIRAA Cloudinary Image Migration (${isDryRun ? 'DRY RUN' : 'LIVE'}) ---\x1b[0m\n`);

    const productsSnap = await db.collection('products').get();
    console.log(`Found ${productsSnap.size} total products in Firestore.`);

    let migratedImagesCount = 0;
    let productsUpdatedCount = 0;

    for (const doc of productsSnap.docs) {
        const product = doc.data();
        const images = product.images || [];
        let productNeedsUpdate = false;
        const updatedImages = [];

        for (let i = 0; i < images.length; i++) {
            const img = images[i];
            const url = img.image_url || '';

            // Check if this image is from Firebase Storage
            if (url.includes('firebasestorage.googleapis.com')) {
                console.log(`[Product: ${product.name || doc.id}] Image ${i + 1} is on Firebase Storage: ${url}`);

                if (isDryRun) {
                    migratedImagesCount++;
                    productNeedsUpdate = true;
                    updatedImages.push(img);
                } else {
                    try {
                        console.log(`  Uploading to Cloudinary...`);
                        const uploadRes = await cloudinary.uploader.upload(url, {
                            folder: 'oliraa/products',
                            transformation: [{ quality: 'auto', fetch_format: 'auto' }]
                        });

                        console.log(`  ✔ Successfully uploaded: ${uploadRes.secure_url}`);
                        updatedImages.push({
                            ...img,
                            image_url: uploadRes.secure_url,
                            public_id: uploadRes.public_id
                        });
                        migratedImagesCount++;
                        productNeedsUpdate = true;
                    } catch (err) {
                        console.error(`  ✖ Failed to upload image to Cloudinary:`, err.message || err);
                        // Retain existing image URL on failure (safe fallback)
                        updatedImages.push(img);
                    }
                }
            } else {
                updatedImages.push(img);
            }
        }

        if (productNeedsUpdate) {
            productsUpdatedCount++;
            if (!isDryRun) {
                await doc.ref.update({
                    images: updatedImages,
                    updated_at: new Date().toISOString()
                });
                console.log(`✔ Updated Firestore product doc ${doc.id}`);
            }
        }
    }

    console.log(`\n\x1b[32m--- Migration Summary ---\x1b[0m`);
    console.log(`Mode: ${isDryRun ? 'DRY RUN (no changes made)' : 'LIVE EXECUTION'}`);
    console.log(`Firebase Storage images found/migrated: ${migratedImagesCount}`);
    console.log(`Products updated: ${productsUpdatedCount}`);
    console.log(`\x1b[32m✔ Done!\x1b[0m\n`);
}

migrate().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
});
