import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Product, CartItem, Coupon } from '../types';
import { validateCoupon } from '../services/couponService';
import productPlaceholder from '../assets/product-placeholder.png';

interface CartContextType {
    cart: CartItem[];
    addToCart: (
        product: Product,
        size: string,
        quantity?: number,
        color?: string,
        variantId?: string,
        options?: {
            colorHex?: string;
            sku?: string;
            priceOverride?: number | null;
            imageUrl?: string;
            stock?: number;
        }
    ) => void;
    removeFromCart: (cartId: string) => void;
    updateQuantity: (cartId: string, delta: number) => void;
    clearCart: () => void;
    isCartOpen: boolean;
    setIsCartOpen: (isOpen: boolean) => void;
    cartTotal: number;
    cartSubtotal: number;
    coupon: Coupon | null;
    discountAmount: number;
    applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
    removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cart, setCart] = useState<CartItem[]>(() => {
        try {
            const saved = localStorage.getItem('olira-cart');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const [isCartOpen, setIsCartOpen] = useState(false);
    const [coupon, setCoupon] = useState<Coupon | null>(null);

    useEffect(() => {
        try {
            localStorage.setItem('olira-cart', JSON.stringify(cart));
        } catch (e) {
            console.error('Failed to save cart to localStorage:', e);
        }
    }, [cart]);

    const cartSubtotal = cart.reduce((total, item) => {
        const price = item.sale_price || item.price;
        return total + (price * item.quantity);
    }, 0);

    // Active coupon is valid only if cartSubtotal meets min_order_value
    const activeCoupon = (coupon && cartSubtotal >= coupon.min_order_value) ? coupon : null;

    const addToCart = (
        product: Product,
        size: string,
        quantity: number = 1,
        color?: string,
        variantId?: string,
        options?: {
            colorHex?: string;
            sku?: string;
            priceOverride?: number | null;
            imageUrl?: string;
            stock?: number;
        }
    ) => {
        setCart(prev => {
            const existing = prev.find(item =>
                item.id === product.id &&
                item.selectedSize === size &&
                (item.selectedColor || '') === (color || '') &&
                (variantId ? item.variantId === variantId : true)
            );

            const availableStock = options?.stock !== undefined ? options.stock : product.stock;

            if (existing) {
                const maxAllowed = Math.min(availableStock, existing.quantity + quantity);
                return prev.map(item =>
                    item.cartId === existing.cartId
                        ? { ...item, quantity: maxAllowed, stock: availableStock }
                        : item
                );
            }

            const mainImage = options?.imageUrl || product.images?.[0]?.image_url || productPlaceholder;
            const effectivePrice = options?.priceOverride !== undefined && options.priceOverride !== null
                ? options.priceOverride
                : product.price;

            const effectiveSalePrice = options?.priceOverride !== undefined && options.priceOverride !== null
                ? undefined
                : product.sale_price;

            const newItem: CartItem = {
                cartId: `${product.id}-${size}-${color || 'default'}-${variantId || 'novar'}`,
                id: product.id,
                variantId,
                name: product.name,
                slug: product.slug,
                price: effectivePrice,
                sale_price: effectiveSalePrice,
                selectedSize: size,
                selectedColor: color,
                selectedColorHex: options?.colorHex,
                quantity: Math.min(Math.max(1, availableStock), quantity),
                stock: availableStock,
                sku: options?.sku || product.sku,
                fabric: product.fabric,
                image: mainImage,
                images: product.images
            };

            return [...prev, newItem];
        });

        setIsCartOpen(true);
    };

    const removeFromCart = (cartId: string) => {
        setCart(prev => prev.filter(item => item.cartId !== cartId));
    };

    const updateQuantity = (cartId: string, delta: number) => {
        setCart(prev => prev.map(item => {
            if (item.cartId === cartId) {
                const newQuantity = item.quantity + delta;
                if (newQuantity <= 0) return item;
                if (delta > 0 && newQuantity > item.stock) return item;
                return { ...item, quantity: newQuantity };
            }
            return item;
        }));
    };

    const clearCart = () => {
        setCart([]);
        setCoupon(null);
    };

    // Calculate discount amount
    let discountAmount = 0;
    if (activeCoupon) {
        if (activeCoupon.discount_type === 'FIXED') {
            discountAmount = activeCoupon.discount_value;
        } else if (activeCoupon.discount_type === 'PERCENTAGE') {
            discountAmount = (cartSubtotal * activeCoupon.discount_value) / 100;
            if (activeCoupon.max_discount_amount && discountAmount > activeCoupon.max_discount_amount) {
                discountAmount = activeCoupon.max_discount_amount;
            }
        }

        if (discountAmount > cartSubtotal) {
            discountAmount = cartSubtotal;
        }
    }

    const cartTotal = Math.max(0, cartSubtotal - Math.round(discountAmount));

    const applyCouponHandler = async (code: string): Promise<{ success: boolean; message: string }> => {
        const result = await validateCoupon(code, cartSubtotal);
        if (result.valid && result.coupon) {
            setCoupon(result.coupon);
            return { success: true, message: result.message };
        }
        return { success: false, message: result.message };
    };

    const removeCouponHandler = () => {
        setCoupon(null);
    };

    return (
        <CartContext.Provider
            value={{
                cart,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                isCartOpen,
                setIsCartOpen,
                cartTotal,
                cartSubtotal,
                coupon: activeCoupon,
                discountAmount: Math.round(discountAmount),
                applyCoupon: applyCouponHandler,
                removeCoupon: removeCouponHandler
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
