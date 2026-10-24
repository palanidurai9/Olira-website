import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getProductBySlug } from '../services/productService';
import { getProductReviews } from '../services/reviewService';
import type { Product, ProductVariant } from '../types';
import { useCart } from '../context/CartContext';
import { Star, Truck, ShieldCheck, Check } from 'lucide-react';
import Reviews from '../components/Reviews';
import { getOptimizedImageUrl } from '../services/cloudinaryService';

const getImgUrl = (img: any): string => img?.url || img?.image_url || '';
const getImgAlt = (img: any, fallback: string): string => img?.altText || img?.alt_text || fallback;

const ProductPage: React.FC = () => {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedSize, setSelectedSize] = useState<string>('');
    const [selectedColor, setSelectedColor] = useState<string>('');
    const [quantity, setQuantity] = useState<number>(1);
    const [activeImage, setActiveImage] = useState<string>('');
    const { addToCart } = useCart();
    const [error, setError] = useState<string | null>(null);

    // Review Stats
    const [reviewStats, setReviewStats] = useState({ count: 0, average: 0 });

    useEffect(() => {
        if (slug) fetchProduct(slug);
    }, [slug]);

    useEffect(() => {
        if (product?.id) fetchReviewStats(product.id);
    }, [product]);

    const fetchProduct = async (productSlug: string) => {
        setLoading(true);
        setError(null);
        try {
            const data = await getProductBySlug(productSlug);
            if (!data) {
                setError('Product not found');
                return;
            }

            const images = data.images && data.images.length > 0
                ? data.images
                : [{ id: 'placeholder', image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000', order_index: 0 }];

            setProduct({ ...data, images });

            // 1. Determine initial color
            let initialColor = '';
            if (data.color_variants && data.color_variants.length > 0) {
                const firstActiveColor = data.color_variants.find(c => c.active !== false) || data.color_variants[0];
                initialColor = firstActiveColor.name;
            } else if (data.colors && data.colors.length > 0) {
                initialColor = data.colors[0];
            }
            setSelectedColor(initialColor);

            // 2. Determine initial image from selected color or root images
            const initialColorObj = data.color_variants?.find(c => c.name.toLowerCase() === initialColor.toLowerCase());
            if (initialColorObj?.images && initialColorObj.images.length > 0) {
                const primaryImg = initialColorObj.images.find(img => img.isPrimary) || initialColorObj.images[0];
                setActiveImage(getImgUrl(primaryImg));
            } else {
                setActiveImage(images[0].image_url);
            }

            // 3. Determine initial size for this color
            if (initialColorObj?.variants && initialColorObj.variants.length > 0) {
                const firstAvailableVariant = initialColorObj.variants.find(v => v.active && v.stock > 0);
                setSelectedSize(firstAvailableVariant ? firstAvailableVariant.size : (initialColorObj.variants[0]?.size || ''));
            } else if (data.sizes && data.sizes.length > 0) {
                setSelectedSize(data.sizes[0]);
            }
        } catch (err) {
            console.error('Error fetching product:', err);
            setError('Product not found');
        } finally {
            setLoading(false);
        }
    };

    const fetchReviewStats = async (productId: string) => {
        try {
            const reviews = await getProductReviews(productId);
            if (reviews && reviews.length > 0) {
                const total = reviews.reduce((acc, curr) => acc + curr.rating, 0);
                setReviewStats({
                    count: reviews.length,
                    average: Math.round((total / reviews.length) * 10) / 10
                });
            }
        } catch (e) {
            console.error('Error fetching review stats:', e);
        }
    };

    // Active color object
    const activeColorObj = product?.color_variants?.find(
        c => c.name.toLowerCase() === selectedColor.toLowerCase()
    ) || product?.color_variants?.[0];

    // Current gallery images (color-specific if available, fallback to product root images)
    const currentGalleryImages = (activeColorObj?.images && activeColorObj.images.length > 0)
        ? activeColorObj.images.map(img => ({
            id: img.id,
            image_url: getImgUrl(img),
            altText: getImgAlt(img, `${product?.name} in ${activeColorObj.name}`)
        }))
        : (product?.images && product.images.length > 0
            ? product.images
            : [{ id: 'placeholder', image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000', order_index: 0 }]);

    // Switch color handler
    const handleSelectColor = (colorName: string) => {
        if (!product) return;
        setSelectedColor(colorName);

        const newColorObj = product.color_variants?.find(
            c => c.name.toLowerCase() === colorName.toLowerCase()
        );

        // 1. Immediately switch gallery to that color's images
        if (newColorObj?.images && newColorObj.images.length > 0) {
            const primaryImg = newColorObj.images.find(img => img.isPrimary) || newColorObj.images[0];
            setActiveImage(getImgUrl(primaryImg));
        } else if (product.images && product.images.length > 0) {
            setActiveImage(product.images[0].image_url);
        }

        // 2. Adjust size selection:
        // If current selectedSize is not available or out-of-stock for new color, auto-select first available or clear
        if (newColorObj) {
            const currentSizeVariant = newColorObj.variants?.find(v => v.size === selectedSize && v.active);
            if (!currentSizeVariant || currentSizeVariant.stock <= 0) {
                const firstAvailable = newColorObj.variants?.find(v => v.active && v.stock > 0);
                setSelectedSize(firstAvailable ? firstAvailable.size : '');
            }
        }
        setQuantity(1);
    };

    // Collect all unique sizes offered across the product
    const allProductSizes = Array.from(new Set([
        ...(product?.sizes || []),
        ...(product?.variants?.map(v => v.size) || []),
        ...(product?.color_variants?.flatMap(c => (c.sizes || []).concat(c.variants?.map(v => v.size) || [])) || [])
    ])).filter(Boolean);

    // Find active variant matching selected size and color
    const matchedVariant: ProductVariant | undefined = activeColorObj
        ? activeColorObj.variants?.find(v => v.size === selectedSize)
        : product?.variants?.find(v => {
            const matchSize = !v.size || v.size === selectedSize;
            const matchColor = !selectedColor || !v.color || v.color === selectedColor;
            return matchSize && matchColor;
        });

    // Check size status for the active color
    const getSizeStatus = (size: string) => {
        if (activeColorObj) {
            const variantForSize = activeColorObj.variants?.find(v => v.size === size);
            if (!variantForSize || !variantForSize.active) {
                return { isAvailable: false, isOutOfStock: false, stock: 0, reason: `Unavailable in ${activeColorObj.name}` };
            }
            if (variantForSize.stock <= 0) {
                return { isAvailable: true, isOutOfStock: true, stock: 0, reason: 'Out of stock' };
            }
            return { isAvailable: true, isOutOfStock: false, stock: variantForSize.stock, reason: null };
        } else {
            const variantForSize = product?.variants?.find(v => v.size === size && (!selectedColor || v.color === selectedColor));
            const stock = variantForSize ? variantForSize.stock : (product?.stock || 0);
            return {
                isAvailable: true,
                isOutOfStock: stock <= 0,
                stock,
                reason: stock <= 0 ? 'Out of stock' : null
            };
        }
    };

    const currentStock = matchedVariant ? matchedVariant.stock : (product?.color_variants && product.color_variants.length > 0 ? 0 : (product?.stock || 0));
    const isOutOfStock = !selectedSize || !matchedVariant || !matchedVariant.active || currentStock <= 0;

    const price = matchedVariant?.price_override ?? matchedVariant?.price ?? product?.sale_price ?? product?.price ?? 0;
    const originalPrice = (product?.sale_price || matchedVariant?.price_override || matchedVariant?.price)
        ? (product?.compare_at_price || product?.price)
        : null;

    const discount = originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

    const handleAddToCart = () => {
        if (!product) return;
        if (allProductSizes.length > 0 && !selectedSize) {
            alert('Please select an available size');
            return;
        }
        if (isOutOfStock) {
            alert('This variant is currently out of stock');
            return;
        }

        const activeColorPrimary = activeColorObj?.images?.find(img => img.isPrimary) || activeColorObj?.images?.[0];
        const activeColorImage = activeColorPrimary ? getImgUrl(activeColorPrimary) : activeImage;

        addToCart(
            product,
            selectedSize,
            quantity,
            selectedColor,
            matchedVariant?.id,
            {
                colorHex: activeColorObj?.hex,
                sku: matchedVariant?.sku,
                priceOverride: matchedVariant?.price_override,
                imageUrl: activeColorImage,
                stock: currentStock
            }
        );
    };

    const handleBuyNow = () => {
        if (!product) return;
        if (allProductSizes.length > 0 && !selectedSize) {
            alert('Please select an available size');
            return;
        }
        if (isOutOfStock) {
            alert('This variant is currently out of stock');
            return;
        }

        const activeColorPrimary = activeColorObj?.images?.find(img => img.isPrimary) || activeColorObj?.images?.[0];
        const activeColorImage = activeColorPrimary ? getImgUrl(activeColorPrimary) : activeImage;

        addToCart(
            product,
            selectedSize,
            quantity,
            selectedColor,
            matchedVariant?.id,
            {
                colorHex: activeColorObj?.hex,
                sku: matchedVariant?.sku,
                priceOverride: matchedVariant?.price_override,
                imageUrl: activeColorImage,
                stock: currentStock
            }
        );
        navigate('/checkout');
    };

    const scrollToReviews = () => {
        document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-neutral">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-neutral">
                <h2 className="text-2xl font-serif font-bold mb-4">Product Not Found</h2>
                <Link to="/shop" className="btn-primary">Back to Shop</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral pb-20 overflow-x-hidden">
            <div className="container-custom pt-8 pb-16">
                {/* Breadcrumbs */}
                <div className="text-xs tracking-widest uppercase text-gray-500 mb-8 flex flex-wrap items-center gap-y-2">
                    <Link to="/" className="hover:text-black transition-colors whitespace-nowrap">Home</Link>
                    <span className="mx-2 text-gray-300">/</span>
                    <Link to="/shop" className="hover:text-black transition-colors whitespace-nowrap">Shop</Link>
                    <span className="mx-2 text-gray-300">/</span>
                    <span className="text-dark font-medium truncate max-w-[200px] sm:max-w-xs">{product.name}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start mb-20">
                    {/* Image Section */}
                    <div className="space-y-4 lg:space-y-0 lg:flex lg:flex-row-reverse lg:gap-4 lg:sticky lg:top-28 w-full">
                        {/* Main Image */}
                        <div className="w-full lg:flex-1 aspect-[3/4] bg-gray-100 overflow-hidden relative group rounded-sm shadow-sm">
                            <img
                                src={getOptimizedImageUrl(activeImage, { width: 1200 })}
                                alt={product.name}
                                className="w-full h-full object-cover transition-all duration-300"
                            />
                            {discount > 0 && (
                                <span className="absolute top-4 left-4 bg-white text-black text-[10px] uppercase font-bold px-3 py-1 tracking-widest shadow-sm">
                                    -{discount}% OFF
                                </span>
                            )}
                        </div>

                        {/* Color-Specific Thumbnails */}
                        {currentGalleryImages.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide lg:flex-col lg:w-20 lg:h-[30rem] lg:overflow-y-auto lg:pb-0 w-full h-auto">
                                {currentGalleryImages.map((img: any, idx: number) => {
                                    const isCurrentActive = activeImage === img.image_url;
                                    return (
                                        <button
                                            key={img.id || idx}
                                            type="button"
                                            onClick={() => setActiveImage(img.image_url)}
                                            className={`w-20 lg:w-full aspect-[3/4] overflow-hidden border rounded transition-all flex-shrink-0 ${
                                                isCurrentActive
                                                    ? 'border-primary ring-2 ring-primary/40 opacity-100'
                                                    : 'border-transparent opacity-60 hover:opacity-100'
                                            }`}
                                        >
                                            <img
                                                src={getOptimizedImageUrl(img.image_url, { width: 160 })}
                                                alt={img.altText || ''}
                                                loading="lazy"
                                                className="w-full h-full object-cover"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Info Section */}
                    <div className="flex flex-col h-full w-full">
                        <div className="mb-6 border-b border-gray-100 pb-6">
                            <h1 className="text-2xl lg:text-4xl font-serif text-dark mb-2 leading-tight break-words">{product.name}</h1>
                            <div className="flex items-center gap-4 mt-4">
                                <div className="flex items-baseline gap-3">
                                    <span className="text-xl font-medium text-dark">₹{price}</span>
                                    {originalPrice && originalPrice > price && (
                                        <span className="text-base text-gray-400 line-through">₹{originalPrice}</span>
                                    )}
                                </div>
                                <div className="h-4 w-px bg-gray-200"></div>
                                <div
                                    className="flex items-center text-yellow-500 text-xs gap-1 cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={scrollToReviews}
                                >
                                    <div className="flex">
                                        {[...Array(5)].map((_, i) => (
                                            <Star
                                                key={i}
                                                size={14}
                                                fill={i < Math.round(reviewStats.average) ? "currentColor" : "none"}
                                                className={i < Math.round(reviewStats.average) ? "text-yellow-400" : "text-gray-300"}
                                            />
                                        ))}
                                    </div>
                                    <span className="text-gray-400 ml-1 underline decoration-gray-300 underline-offset-4 decoration-1 hover:text-dark">
                                        {reviewStats.count} Reviews
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Color Selector */}
                        {product.color_variants && product.color_variants.length > 0 ? (
                            <div className="mb-6">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="font-semibold text-xs uppercase tracking-widest text-gray-900">
                                        Color: <span className="font-semibold text-primary ml-1 normal-case">{selectedColor}</span>
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    {product.color_variants.map(cv => {
                                        const isSelected = selectedColor.toLowerCase() === cv.name.toLowerCase();
                                        const colorStock = cv.variants?.reduce((sum, v) => sum + (v.active ? v.stock : 0), 0) ?? 0;
                                        const isColorOutOfStock = colorStock <= 0;

                                        return (
                                            <button
                                                key={cv.id || cv.name}
                                                type="button"
                                                onClick={() => handleSelectColor(cv.name)}
                                                title={`${cv.name}${isColorOutOfStock ? ' (Out of stock)' : ''}`}
                                                className={`group flex items-center gap-2.5 px-3.5 py-2 rounded-full border text-xs transition-all ${
                                                    isSelected
                                                        ? 'border-primary bg-primary/5 text-dark font-semibold ring-2 ring-primary/30 shadow-sm'
                                                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
                                                } ${isColorOutOfStock ? 'opacity-60' : ''}`}
                                            >
                                                <span
                                                    className="w-4 h-4 rounded-full border border-black/20 shadow-inner flex items-center justify-center flex-shrink-0"
                                                    style={{ backgroundColor: cv.hex || '#E5E7EB' }}
                                                >
                                                    {isSelected && (
                                                        <Check
                                                            size={10}
                                                            className={['#ffffff', '#fff', 'white'].includes((cv.hex || '').toLowerCase()) ? 'text-black' : 'text-white'}
                                                        />
                                                    )}
                                                </span>
                                                <span>{cv.name}</span>
                                                {isColorOutOfStock && (
                                                    <span className="text-[10px] text-gray-400 uppercase tracking-tighter">(OOS)</span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            product.colors && product.colors.length > 0 && (
                                <div className="mb-6">
                                    <span className="font-semibold text-xs uppercase tracking-widest text-gray-900 mb-3 block">
                                        Color: <span className="font-normal text-gray-600">{selectedColor}</span>
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {product.colors.map(color => (
                                            <button
                                                key={color}
                                                type="button"
                                                onClick={() => setSelectedColor(color)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                                                    selectedColor === color
                                                        ? 'bg-dark text-white border-dark'
                                                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                                                }`}
                                            >
                                                {color}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )
                        )}

                        {/* Dynamic Size Selector (Dependent on Color) */}
                        {allProductSizes.length > 0 && (
                            <div className="mb-8">
                                <div className="flex justify-between items-center mb-3">
                                    <span className="font-semibold text-xs uppercase tracking-widest text-gray-900">
                                        Size {selectedSize && <span className="font-normal text-gray-600 ml-1">({selectedSize})</span>}
                                    </span>
                                    <Link to="/size-guide" className="text-xs text-gray-500 underline underline-offset-4 hover:text-black transition-colors">Size Guide</Link>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    {allProductSizes.map(size => {
                                        const status = getSizeStatus(size);
                                        const isSelected = selectedSize === size;
                                        const isDisabled = !status.isAvailable || status.isOutOfStock;

                                        return (
                                            <button
                                                key={size}
                                                type="button"
                                                disabled={isDisabled}
                                                onClick={() => setSelectedSize(size)}
                                                title={status.reason || `Size ${size}`}
                                                className={`relative h-11 min-w-[3.25rem] px-3.5 flex flex-col items-center justify-center border text-sm rounded-sm transition-all ${
                                                    isSelected
                                                        ? 'bg-primary text-white border-primary shadow-sm font-semibold'
                                                        : isDisabled
                                                            ? 'bg-gray-50 text-gray-300 border-gray-200 line-through cursor-not-allowed'
                                                            : 'bg-white text-dark border-gray-200 hover:border-primary'
                                                }`}
                                            >
                                                <span>{size}</span>
                                                {status.isOutOfStock && status.isAvailable && (
                                                    <span className="text-[9px] text-red-500 no-underline absolute -bottom-4 whitespace-nowrap">
                                                        Sold out
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                                {!selectedSize && (
                                    <p className="text-xs text-amber-700 mt-2 font-medium">Please select an available size.</p>
                                )}
                            </div>
                        )}

                        {/* Quantity */}
                        <div className="mb-8">
                            <span className="font-semibold text-xs uppercase tracking-widest text-gray-900 mb-3 block">Quantity</span>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center border border-gray-200 h-10 w-32 rounded-sm overflow-hidden">
                                    <button
                                        type="button"
                                        onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                        className="flex-1 h-full flex items-center justify-center hover:bg-primary hover:text-white transition-colors"
                                    >
                                        -
                                    </button>
                                    <div className="w-10 text-center text-sm font-medium">{quantity}</div>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity(q => Math.min(Math.max(1, currentStock), q + 1))}
                                        disabled={quantity >= currentStock || isOutOfStock}
                                        className="flex-1 h-full flex items-center justify-center hover:bg-primary hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                            <span className="text-xs font-medium mt-2 block">
                                {currentStock > 0 ? (
                                    currentStock < 10 ? (
                                        <span className="text-amber-700">Only {currentStock} pieces left in stock!</span>
                                    ) : (
                                        <span className="text-emerald-700">In stock ({currentStock} available)</span>
                                    )
                                ) : (
                                    <span className="text-red-600">Currently Out of Stock</span>
                                )}
                            </span>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row gap-3 mb-10 w-full">
                            <button
                                type="button"
                                onClick={handleAddToCart}
                                disabled={isOutOfStock}
                                className="flex-1 bg-primary text-white py-4 font-medium hover:bg-secondary transition-all uppercase tracking-widest text-xs rounded-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                            </button>
                            <button
                                type="button"
                                onClick={handleBuyNow}
                                disabled={isOutOfStock}
                                className="flex-1 bg-dark text-white py-4 font-medium hover:bg-opacity-90 transition-all uppercase tracking-widest text-xs rounded-sm shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Buy Now
                            </button>
                        </div>

                        {/* Details Accordion */}
                        <div className="divide-y divide-gray-100 border-t border-gray-100 w-full">
                            <details className="group py-4 cursor-pointer" open>
                                <summary className="flex items-center justify-between font-medium text-sm text-dark list-none">
                                    Product Details
                                    <span className="transition group-open:rotate-180">
                                        <svg fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="24"><path d="M6 9l6 6 6-6"></path></svg>
                                    </span>
                                </summary>
                                <div className="text-gray-500 text-sm mt-3 leading-relaxed space-y-2">
                                    <div className="prose text-gray-500 mb-4 max-w-none text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: product.description || '' }} />
                                    {product.fabric && <p><span className="text-dark font-medium">Fabric:</span> {product.fabric}</p>}
                                    {product.care && <p><span className="text-dark font-medium">Care:</span> {product.care}</p>}
                                    {(matchedVariant?.sku || product.sku) && (
                                        <p><span className="text-dark font-medium">SKU:</span> {matchedVariant?.sku || product.sku}</p>
                                    )}
                                </div>
                            </details>
                            <details className="group py-4 cursor-pointer">
                                <summary className="flex items-center justify-between font-medium text-sm text-dark list-none">
                                    Shipping & Returns
                                    <span className="transition group-open:rotate-180">
                                        <svg fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="24"><path d="M6 9l6 6 6-6"></path></svg>
                                    </span>
                                </summary>
                                <div className="text-gray-500 text-sm mt-3 leading-relaxed">
                                    <div className="flex items-start gap-3 mb-2">
                                        <Truck size={18} className="mt-0.5 text-primary" />
                                        <span>Free standard shipping on orders over ₹2000. Estimated delivery 3-5 business days via Shiprocket.</span>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <ShieldCheck size={18} className="mt-0.5 text-primary" />
                                        <span>Hassle-free returns within 7 days of delivery.</span>
                                    </div>
                                </div>
                            </details>
                        </div>
                    </div>
                </div>

                {/* Reviews Section */}
                <Reviews productId={product.id} />
            </div>
        </div>
    );
};

export default ProductPage;
