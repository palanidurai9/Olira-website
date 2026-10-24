/**
 * OLIRAA Firestore Database Seed Script
 * Run with: node scripts/seed.js
 */

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serviceAccountPath = path.resolve(__dirname, '../serviceAccountKey.json');

if (!fs.existsSync(serviceAccountPath)) {
    console.error('\x1b[31mError: serviceAccountKey.json not found in project root.\x1b[0m');
    process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

const app = initializeApp({
    credential: cert(serviceAccount)
});

const db = getFirestore(app);

const CATEGORIES = [
    {
        id: 'cat-maxi-dress',
        name: 'Maxi Dresses',
        slug: 'maxi-dress',
        description: 'Flowing and elegant maxi dresses for all occasions.',
        image_url: '/src/assets/category-maxi-dress.png',
        is_active: true,
        order_index: 1
    },
    {
        id: 'cat-kurti-set',
        name: 'Kurti Sets',
        slug: 'kurti-set',
        description: 'Modern traditional kurti sets tailored for modesty.',
        image_url: '/src/assets/category-kurti-set.png',
        is_active: true,
        order_index: 2
    },
    {
        id: 'cat-tops',
        name: 'Tops',
        slug: 'tops',
        description: 'Chic, comfortable, and modern tops for everyday modesty.',
        image_url: '/src/assets/category-tops.png',
        is_active: true,
        order_index: 3
    },
    {
        id: 'cat-shirts',
        name: 'Shirts',
        slug: 'shirts',
        description: 'Classic and contemporary button-down shirts.',
        image_url: '/src/assets/category-shirts.png',
        is_active: true,
        order_index: 4
    },
    {
        id: 'cat-maternity-dress',
        name: 'Maternity Dresses',
        slug: 'maternity-dress',
        description: 'Graceful maternity dresses designed for ultimate comfort.',
        image_url: '/src/assets/category-maternity-dress.png',
        is_active: true,
        order_index: 5
    }
];

const PRODUCTS = [
    {
        id: 'prod-black-white-orange-chudithar',
        name: 'Black, White and Orange Chudithar',
        slug: 'black-white-and-orange-chudithar',
        price: 2699,
        sale_price: 2299,
        compare_at_price: 3199,
        description: '<p>A classic boutique chudithar collection presented in Black, White, and vibrant Orange with color-specific embroidery and premium tailoring.</p>',
        fabric: 'Chanderi Silk & Pure Cotton',
        care: 'Dry Clean Only',
        sizes: ['M', 'L', 'XL'],
        colors: ['Black', 'White', 'Orange'],
        stock: 14,
        featured: true,
        new_arrival: true,
        bestseller: true,
        status: 'active',
        sku: 'OLI-CHUD-001',
        tags: ['chudithar', 'festive', 'silk', 'color-variant'],
        launch_date: new Date().toISOString().split('T')[0],
        category_id: 'cat-kurti-set',
        category_slug: 'kurti-set',
        images: [
            { id: 'img-blk-1', image_url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=1000', order_index: 0 },
            { id: 'img-wht-1', image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000', order_index: 1 },
            { id: 'img-org-1', image_url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1000', order_index: 2 }
        ],
        color_variants: [
            {
                id: 'color-black',
                name: 'Black',
                hex: '#000000',
                active: true,
                images: [
                    { id: 'img-blk-1', url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=1000', isPrimary: true, altText: 'Chudithar in Black - Front View' },
                    { id: 'img-blk-2', url: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=1000', isPrimary: false, altText: 'Chudithar in Black - Detail' }
                ],
                sizes: ['M'],
                variants: [
                    { id: 'var-blk-m', color_id: 'color-black', color_name: 'Black', color_hex: '#000000', size: 'M', sku: 'OLI-BLK-M', stock: 5, active: true }
                ]
            },
            {
                id: 'color-white',
                name: 'White',
                hex: '#FFFFFF',
                active: true,
                images: [
                    { id: 'img-wht-1', url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000', isPrimary: true, altText: 'Chudithar in White - Front View' },
                    { id: 'img-wht-2', url: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=1000', isPrimary: false, altText: 'Chudithar in White - Angle View' }
                ],
                sizes: ['L'],
                variants: [
                    { id: 'var-wht-l', color_id: 'color-white', color_name: 'White', color_hex: '#FFFFFF', size: 'L', sku: 'OLI-WHT-L', stock: 3, active: true }
                ]
            },
            {
                id: 'color-orange',
                name: 'Orange',
                hex: '#F28C28',
                active: true,
                images: [
                    { id: 'img-org-1', url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1000', isPrimary: true, altText: 'Chudithar in Orange - Front View' },
                    { id: 'img-org-2', url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=1000', isPrimary: false, altText: 'Chudithar in Orange - Fabric Detail' }
                ],
                sizes: ['L', 'XL'],
                variants: [
                    { id: 'var-org-l', color_id: 'color-orange', color_name: 'Orange', color_hex: '#F28C28', size: 'L', sku: 'OLI-ORG-L', stock: 4, active: true },
                    { id: 'var-org-xl', color_id: 'color-orange', color_name: 'Orange', color_hex: '#F28C28', size: 'XL', sku: 'OLI-ORG-XL', stock: 2, active: true }
                ]
            }
        ],
        variants: [
            { id: 'var-blk-m', color_id: 'color-black', color: 'Black', color_hex: '#000000', size: 'M', sku: 'OLI-BLK-M', price: 2299, stock: 5, active: true },
            { id: 'var-wht-l', color_id: 'color-white', color: 'White', color_hex: '#FFFFFF', size: 'L', sku: 'OLI-WHT-L', price: 2299, stock: 3, active: true },
            { id: 'var-org-l', color_id: 'color-orange', color: 'Orange', color_hex: '#F28C28', size: 'L', sku: 'OLI-ORG-L', price: 2299, stock: 4, active: true },
            { id: 'var-org-xl', color_id: 'color-orange', color: 'Orange', color_hex: '#F28C28', size: 'XL', sku: 'OLI-ORG-XL', price: 2299, stock: 2, active: true }
        ]
    },
    {
        id: 'prod-emerald-kurti-set',
        name: 'Emerald Olive Handcrafted Kurti Set',
        slug: 'emerald-olive-handcrafted-kurti-set',
        price: 2499,
        sale_price: 1999,
        compare_at_price: 2999,
        description: '<p>Embrace modest elegance with this handcrafted olive kurti set, featuring intricate neckline embroidery and coordinating straight-cut trousers.</p>',
        fabric: 'Pure Cotton Slub',
        care: 'Gentle Hand Wash in Cold Water',
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colors: ['Olive Green', 'Dusty Rose'],
        stock: 35,
        featured: true,
        new_arrival: true,
        bestseller: true,
        status: 'active',
        sku: 'OLR-KRT-001',
        tags: ['kurti', 'festive', 'cotton', 'modest'],
        launch_date: new Date().toISOString().split('T')[0],
        category_id: 'cat-kurti-set',
        category_slug: 'kurti-set',
        images: [
            { id: 'img-1', image_url: '/src/assets/hero-kurti.png', order_index: 0 },
            { id: 'img-2', image_url: '/src/assets/category-kurti-set.png', order_index: 1 }
        ],
        variants: [
            { id: 'var-krt-s-olive', sku: 'OLR-KRT-001-S-OLV', size: 'S', color: 'Olive Green', price: 1999, stock: 7, active: true },
            { id: 'var-krt-m-olive', sku: 'OLR-KRT-001-M-OLV', size: 'M', color: 'Olive Green', price: 1999, stock: 10, active: true },
            { id: 'var-krt-l-olive', sku: 'OLR-KRT-001-L-OLV', size: 'L', color: 'Olive Green', price: 1999, stock: 8, active: true },
            { id: 'var-krt-xl-olive', sku: 'OLR-KRT-001-XL-OLV', size: 'XL', color: 'Olive Green', price: 1999, stock: 6, active: true },
            { id: 'var-krt-xxl-olive', sku: 'OLR-KRT-001-XXL-OLV', size: 'XXL', color: 'Olive Green', price: 1999, stock: 4, active: true }
        ]
    },
    {
        id: 'prod-blush-maxi-dress',
        name: 'Blush Tiered Floral Maxi Dress',
        slug: 'blush-tiered-floral-maxi-dress',
        price: 3299,
        sale_price: 2799,
        compare_at_price: 3999,
        description: '<p>A romantic, breathable tiered maxi dress cut from lightweight viscose with delicate floral motifs and a flattering relaxed fit.</p>',
        fabric: 'Premium Chiffon Georgette',
        care: 'Dry Clean Recommended',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Blush Pink', 'Ivory Cream'],
        stock: 28,
        featured: true,
        new_arrival: true,
        bestseller: false,
        status: 'active',
        sku: 'OLR-MAX-002',
        tags: ['maxi', 'floral', 'summer', 'modest dress'],
        launch_date: new Date().toISOString().split('T')[0],
        category_id: 'cat-maxi-dress',
        category_slug: 'maxi-dress',
        images: [
            { id: 'img-1', image_url: '/src/assets/category-maxi-dress.png', order_index: 0 }
        ],
        variants: [
            { id: 'var-max-s', sku: 'OLR-MAX-002-S', size: 'S', color: 'Blush Pink', price: 2799, stock: 6, active: true },
            { id: 'var-max-m', sku: 'OLR-MAX-002-M', size: 'M', color: 'Blush Pink', price: 2799, stock: 10, active: true },
            { id: 'var-max-l', sku: 'OLR-MAX-002-L', size: 'L', color: 'Blush Pink', price: 2799, stock: 8, active: true },
            { id: 'var-max-xl', sku: 'OLR-MAX-002-XL', size: 'XL', color: 'Blush Pink', price: 2799, stock: 4, active: true }
        ]
    },
    {
        id: 'prod-linen-maternity-dress',
        name: 'Soft Linen Nursing & Maternity Dress',
        slug: 'soft-linen-nursing-maternity-dress',
        price: 2899,
        sale_price: 2499,
        compare_at_price: 3499,
        description: '<p>Designed for comfort during pregnancy and beyond. Features concealed nursing zips and breathable natural linen fabric.</p>',
        fabric: 'Organic Linen Blend',
        care: 'Machine Wash Delicate',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: ['Sage Green', 'Warm Beige'],
        stock: 22,
        featured: true,
        new_arrival: false,
        bestseller: true,
        status: 'active',
        sku: 'OLR-MAT-003',
        tags: ['maternity', 'nursing', 'linen'],
        launch_date: new Date().toISOString().split('T')[0],
        category_id: 'cat-maternity-dress',
        category_slug: 'maternity-dress',
        images: [
            { id: 'img-1', image_url: '/src/assets/category-maternity-dress.png', order_index: 0 }
        ],
        variants: [
            { id: 'var-mat-m', sku: 'OLR-MAT-003-M', size: 'M', color: 'Sage Green', price: 2499, stock: 6, active: true },
            { id: 'var-mat-l', sku: 'OLR-MAT-003-L', size: 'L', color: 'Sage Green', price: 2499, stock: 8, active: true },
            { id: 'var-mat-xl', sku: 'OLR-MAT-003-XL', size: 'XL', color: 'Sage Green', price: 2499, stock: 5, active: true },
            { id: 'var-mat-xxl', sku: 'OLR-MAT-003-XXL', size: 'XXL', color: 'Sage Green', price: 2499, stock: 3, active: true }
        ]
    }
];

const COUPONS = [
    {
        id: 'cpn-oliraa10',
        code: 'OLIRAA10',
        discount_type: 'PERCENTAGE',
        discount_value: 10,
        min_order_value: 999,
        max_discount_amount: 500,
        usage_limit: 1000,
        used_count: 0,
        is_active: true,
        created_at: new Date().toISOString()
    },
    {
        id: 'cpn-welcome500',
        code: 'WELCOME500',
        discount_type: 'FIXED',
        discount_value: 500,
        min_order_value: 2999,
        usage_limit: 500,
        used_count: 0,
        is_active: true,
        created_at: new Date().toISOString()
    }
];

async function seed() {
    console.log('Starting OLIRAA Firestore Seeding...');

    // 1. Seed Categories
    console.log('Seeding categories...');
    for (const cat of CATEGORIES) {
        await db.collection('categories').doc(cat.id).set({
            ...cat,
            created_at: new Date().toISOString()
        }, { merge: true });
    }
    console.log('✓ Categories seeded.');

    // 2. Seed Products
    console.log('Seeding products...');
    for (const prod of PRODUCTS) {
        await db.collection('products').doc(prod.id).set({
            ...prod,
            created_at: new Date().toISOString()
        }, { merge: true });
    }
    console.log('✓ Products seeded.');

    // 3. Seed Coupons
    console.log('Seeding coupons...');
    for (const cpn of COUPONS) {
        await db.collection('coupons').doc(cpn.id).set(cpn, { merge: true });
    }
    console.log('✓ Coupons seeded.');

    console.log('\n\x1b[32m✨ Catalog seeding completed successfully!\x1b[0m');
}

seed().catch(err => {
    console.error('Seeding error:', err);
    process.exit(1);
});
