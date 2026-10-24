import React, { useState } from 'react';
import type { ProductColor, ProductVariant, ProductImage } from '../../types';
import { Plus, Trash2, Upload, Star, Check, AlertCircle } from 'lucide-react';
import { validateImageFile } from '../../services/cloudinaryService';

interface ColorImageStaged {
    colorId: string;
    file: File;
    index: number;
    preview: string;
}

interface ProductVariantManagerProps {
    colorVariants: ProductColor[];
    onChange: (updated: ProductColor[]) => void;
    basePrice: number;
    baseSku?: string;
    stagedImages: ColorImageStaged[];
    onStagedImagesChange: (images: ColorImageStaged[]) => void;
}

const PRESET_SWATCHES = [
    { name: 'Black', hex: '#000000' },
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Orange', hex: '#F28C28' },
    { name: 'Olive Green', hex: '#5B684F' },
    { name: 'Dusty Rose', hex: '#DCAE96' },
    { name: 'Sage Green', hex: '#9CAF88' },
    { name: 'Wine Red', hex: '#722F37' },
    { name: 'Blush Pink', hex: '#F4C2C2' },
    { name: 'Ivory Cream', hex: '#FFFFF0' },
    { name: 'Navy Blue', hex: '#1B263B' },
    { name: 'Mustard', hex: '#E5A93C' },
];

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

export const ProductVariantManager: React.FC<ProductVariantManagerProps> = ({
    colorVariants,
    onChange,
    basePrice,
    baseSku = 'OLR',
    stagedImages,
    onStagedImagesChange
}) => {
    const [customSizeInputs, setCustomSizeInputs] = useState<{ [colorId: string]: string }>({});

    // Add a new color
    const handleAddColor = () => {
        const nextId = `col-${Date.now()}`;
        const newColor: ProductColor = {
            id: nextId,
            name: '',
            hex: '#5B684F',
            code: '',
            active: true,
            images: [],
            variants: []
        };
        onChange([...colorVariants, newColor]);
    };

    // Remove a color
    const handleRemoveColor = (colorId: string) => {
        const target = colorVariants.find(c => c.id === colorId);
        if (target && target.variants.some(v => v.stock > 0)) {
            if (!confirm(`Color "${target.name || 'Untitled'}" currently has inventory stock. Are you sure you want to remove it?`)) {
                return;
            }
        }
        onChange(colorVariants.filter(c => c.id !== colorId));
        onStagedImagesChange(stagedImages.filter(img => img.colorId !== colorId));
    };

    // Update color metadata (name, hex, active)
    const handleUpdateColorMeta = (colorId: string, updates: Partial<ProductColor>) => {
        const updated = colorVariants.map(c => {
            if (c.id === colorId) {
                // If name changed, optionally update color names on child variants
                const nextColorName = updates.name !== undefined ? updates.name : c.name;
                const nextVariants = c.variants.map(v => ({
                    ...v,
                    color: nextColorName,
                    color_hex: updates.hex !== undefined ? updates.hex : c.hex
                }));
                return { ...c, ...updates, variants: nextVariants };
            }
            return c;
        });
        onChange(updated);
    };

    // Toggle size for a specific color
    const handleToggleSizeForColor = (colorId: string, sizeName: string) => {
        const color = colorVariants.find(c => c.id === colorId);
        if (!color) return;

        const exists = color.variants.some(v => v.size.toLowerCase() === sizeName.toLowerCase());

        let nextVariants: ProductVariant[];
        if (exists) {
            nextVariants = color.variants.filter(v => v.size.toLowerCase() !== sizeName.toLowerCase());
        } else {
            const cleanColorCode = (color.name || 'COL').substring(0, 3).toUpperCase().replace(/\s+/g, '');
            const cleanSizeCode = sizeName.toUpperCase().replace(/\s+/g, '');
            const autoSku = `${baseSku}-${cleanColorCode}-${cleanSizeCode}`;

            const newVariant: ProductVariant = {
                id: `${color.id}-${sizeName.toLowerCase().replace(/\s+/g, '-')}`,
                sku: autoSku,
                size: sizeName,
                color: color.name || 'Color',
                color_id: color.id,
                color_hex: color.hex,
                price: basePrice,
                price_override: null,
                stock: 5, // sensible default
                active: true
            };
            nextVariants = [...color.variants, newVariant];
        }

        const updated = colorVariants.map(c => (c.id === colorId ? { ...c, variants: nextVariants } : c));
        onChange(updated);
    };

    // Update specific variant field (stock, sku, price_override, active)
    const handleUpdateVariant = (colorId: string, variantId: string, updates: Partial<ProductVariant>) => {
        const updated = colorVariants.map(c => {
            if (c.id === colorId) {
                const nextVariants = c.variants.map(v => (v.id === variantId ? { ...v, ...updates } : v));
                return { ...c, variants: nextVariants };
            }
            return c;
        });
        onChange(updated);
    };

    // Handle color-specific image upload selection
    const handleColorImageSelect = (colorId: string, event: React.ChangeEvent<HTMLInputElement>) => {
        if (!event.target.files || event.target.files.length === 0) return;
        const files = Array.from(event.target.files);

        const validNew: ColorImageStaged[] = [];
        const color = colorVariants.find(c => c.id === colorId);
        const existingCount = (color?.images?.length || 0) + stagedImages.filter(s => s.colorId === colorId).length;

        files.forEach((file, idx) => {
            const validation = validateImageFile(file);
            if (!validation.valid) {
                alert(`"${file.name}": ${validation.error}`);
                return;
            }
            validNew.push({
                colorId,
                file,
                index: existingCount + idx,
                preview: URL.createObjectURL(file)
            });
        });

        if (validNew.length > 0) {
            onStagedImagesChange([...stagedImages, ...validNew]);
        }
        event.target.value = '';
    };

    // Remove an existing or staged image for a color
    const handleRemoveColorImage = (colorId: string, imageIndex: number, isStaged: boolean, stagedIndexInList?: number) => {
        if (isStaged && stagedIndexInList !== undefined) {
            onStagedImagesChange(stagedImages.filter((_, idx) => idx !== stagedIndexInList));
        } else {
            const updated = colorVariants.map(c => {
                if (c.id === colorId) {
                    const nextImages = c.images.filter((_, idx) => idx !== imageIndex);
                    return { ...c, images: nextImages };
                }
                return c;
            });
            onChange(updated);
        }
    };

    // Set an image as primary for this color (moves it to index 0)
    const handleSetPrimaryImage = (colorId: string, imageIndex: number) => {
        const updated = colorVariants.map(c => {
            if (c.id === colorId) {
                const imgs = [...c.images];
                if (imgs[imageIndex]) {
                    const [selected] = imgs.splice(imageIndex, 1);
                    imgs.unshift(selected);
                }
                return { ...c, images: imgs };
            }
            return c;
        });
        onChange(updated);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-dark flex items-center gap-2">
                        Product Variants — Colors, Sizes & Inventory
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Configure independent colors, color-specific image galleries, and custom sizes per color.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleAddColor}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-bold transition-colors w-fit"
                >
                    <Plus size={15} />
                    Add Color
                </button>
            </div>

            {colorVariants.length === 0 ? (
                <div className="border border-dashed border-gray-200 rounded-xl p-8 text-center bg-gray-50/50 space-y-3">
                    <p className="text-xs text-gray-500 font-medium">
                        No color variants configured yet. Standard sizing will be used.
                    </p>
                    <button
                        type="button"
                        onClick={handleAddColor}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-secondary transition-all shadow-sm"
                    >
                        <Plus size={15} />
                        Add First Color (e.g. Black, White, Orange)
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    {colorVariants.map((color, colorIdx) => {
                        const stagedForColor = stagedImages
                            .map((img, idx) => ({ ...img, globalIdx: idx }))
                            .filter(img => img.colorId === color.id);

                        const totalStock = color.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
                        const customSize = customSizeInputs[color.id] || '';

                        return (
                            <div
                                key={color.id}
                                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden transition-all hover:border-gray-300"
                            >
                                {/* Color Card Header */}
                                <div className="p-4 bg-gray-50/80 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <span className="w-5 h-5 rounded-full border border-gray-300 flex items-center justify-center text-[10px] font-bold text-gray-500 bg-white">
                                            {colorIdx + 1}
                                        </span>

                                        {/* Color Swatch Picker */}
                                        <div className="flex items-center gap-2">
                                            <div className="relative">
                                                <input
                                                    type="color"
                                                    value={color.hex || '#5B684F'}
                                                    onChange={(e) => handleUpdateColorMeta(color.id, { hex: e.target.value })}
                                                    className="w-8 h-8 rounded-full border border-gray-200 cursor-pointer overflow-hidden p-0"
                                                    title="Pick Swatch Color"
                                                />
                                            </div>
                                            <input
                                                type="text"
                                                required
                                                value={color.name}
                                                onChange={(e) => handleUpdateColorMeta(color.id, { name: e.target.value })}
                                                placeholder="Color Name (e.g. Black)"
                                                className="px-3 py-1.5 text-xs font-bold border border-gray-200 rounded-lg focus:outline-none focus:border-primary w-36 sm:w-48 bg-white"
                                            />
                                        </div>

                                        {/* Preset Swatches Quick Selector */}
                                        <div className="hidden md:flex items-center gap-1 pl-2 border-l border-gray-200">
                                            {PRESET_SWATCHES.slice(0, 7).map(swatch => (
                                                <button
                                                    key={swatch.name}
                                                    type="button"
                                                    onClick={() => handleUpdateColorMeta(color.id, { name: swatch.name, hex: swatch.hex })}
                                                    className="w-4 h-4 rounded-full border border-gray-300 transition-transform hover:scale-125"
                                                    style={{ backgroundColor: swatch.hex }}
                                                    title={`Set to ${swatch.name}`}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Actions & Status */}
                                    <div className="flex items-center gap-3">
                                        <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200">
                                            {color.variants.length} Sizes • {totalStock} Units
                                        </span>

                                        <label className="flex items-center gap-1.5 text-xs text-gray-600 font-medium cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={color.active}
                                                onChange={(e) => handleUpdateColorMeta(color.id, { active: e.target.checked })}
                                                className="accent-primary"
                                            />
                                            <span>Active</span>
                                        </label>

                                        <button
                                            type="button"
                                            onClick={() => handleRemoveColor(color.id)}
                                            className="p-1.5 text-gray-400 hover:text-red-600 transition-colors rounded hover:bg-red-50"
                                            title="Delete this color"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <div className="p-4 space-y-5">
                                    {/* 1. Color-Specific Image Gallery */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-xs font-bold uppercase text-gray-600 flex items-center gap-1.5">
                                                <span>Images for {color.name || 'this color'}</span>
                                                <span className="text-[10px] text-gray-400 font-normal">
                                                    (First image is primary on storefront)
                                                </span>
                                            </label>

                                            <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 rounded-md transition-colors">
                                                <Upload size={13} />
                                                <span>Add Photos</span>
                                                <input
                                                    type="file"
                                                    multiple
                                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                                    onChange={(e) => handleColorImageSelect(color.id, e)}
                                                    className="hidden"
                                                />
                                            </label>
                                        </div>

                                        {/* Gallery Thumbnails List */}
                                        <div className="flex flex-wrap gap-3 p-3 bg-gray-50/50 rounded-xl border border-dashed border-gray-200 min-h-[90px] items-center">
                                            {/* Existing Cloudinary Images */}
                                            {color.images && color.images.map((img: ProductImage, imgIdx: number) => (
                                                <div
                                                    key={img.id || imgIdx}
                                                    className="relative group w-20 h-24 rounded-lg overflow-hidden border border-gray-200 bg-white shadow-sm flex-shrink-0"
                                                >
                                                    <img
                                                        src={img.image_url}
                                                        alt={img.alt_text || ''}
                                                        className="w-full h-full object-cover"
                                                    />
                                                    {imgIdx === 0 && (
                                                        <span className="absolute top-1 left-1 bg-black/70 text-white text-[8px] font-bold px-1 py-0.5 rounded flex items-center gap-0.5">
                                                            <Star size={9} fill="currentColor" /> Primary
                                                        </span>
                                                    )}
                                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                                                        {imgIdx !== 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSetPrimaryImage(color.id, imgIdx)}
                                                                className="text-[9px] bg-white text-dark px-1.5 py-0.5 rounded font-bold hover:bg-primary hover:text-white"
                                                                title="Set as primary"
                                                            >
                                                                Set Primary
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveColorImage(color.id, imgIdx, false)}
                                                            className="text-white hover:text-red-400 p-1"
                                                            title="Delete photo"
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}

                                            {/* Staged New Uploads */}
                                            {stagedForColor.map((staged) => (
                                                <div
                                                    key={staged.globalIdx}
                                                    className="relative group w-20 h-24 rounded-lg overflow-hidden border-2 border-primary/50 bg-white shadow-sm flex-shrink-0"
                                                >
                                                    <img
                                                        src={staged.preview}
                                                        alt="New upload"
                                                        className="w-full h-full object-cover"
                                                    />
                                                    <span className="absolute bottom-1 right-1 bg-primary text-white text-[8px] font-bold px-1 py-0.5 rounded">
                                                        New
                                                    </span>
                                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveColorImage(color.id, staged.index, true, staged.globalIdx)}
                                                            className="text-white hover:text-red-400 p-1"
                                                            title="Remove new photo"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}

                                            {(!color.images || color.images.length === 0) && stagedForColor.length === 0 && (
                                                <p className="text-[11px] text-gray-400 py-2 px-3 italic">
                                                    No photos yet for this color. Click "+ Add Photos" to upload front, back, or detail shots.
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* 2. Available Sizes for this Color */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-xs font-bold uppercase text-gray-600">
                                                Available Sizes for {color.name || 'this color'}
                                            </label>
                                            <span className="text-[11px] text-gray-400">
                                                Click size to enable or disable
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            {STANDARD_SIZES.map(sz => {
                                                const isConfigured = color.variants.some(
                                                    v => v.size.toLowerCase() === sz.toLowerCase()
                                                );
                                                return (
                                                    <button
                                                        key={sz}
                                                        type="button"
                                                        onClick={() => handleToggleSizeForColor(color.id, sz)}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${isConfigured
                                                            ? 'bg-primary text-white border-primary shadow-sm'
                                                            : 'bg-white text-gray-600 border-gray-200 hover:border-primary/50'
                                                            }`}
                                                    >
                                                        {isConfigured && <Check size={12} />}
                                                        <span>{sz}</span>
                                                    </button>
                                                );
                                            })}

                                            {/* Custom Size Input */}
                                            <div className="flex items-center gap-1 ml-1">
                                                <input
                                                    type="text"
                                                    value={customSize}
                                                    onChange={(e) => setCustomSizeInputs({ ...customSizeInputs, [color.id]: e.target.value })}
                                                    placeholder="Custom Size..."
                                                    className="px-2 py-1 text-xs border border-gray-200 rounded-lg w-24 focus:outline-none focus:border-primary"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (customSize.trim()) {
                                                            handleToggleSizeForColor(color.id, customSize.trim());
                                                            setCustomSizeInputs({ ...customSizeInputs, [color.id]: '' });
                                                        }
                                                    }}
                                                    disabled={!customSize.trim()}
                                                    className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg disabled:opacity-40"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. Variant Inventory Table */}
                                    {color.variants.length > 0 ? (
                                        <div className="border border-gray-200 rounded-xl overflow-hidden shadow-xs">
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                                                    <tr>
                                                        <th className="py-2.5 px-3">Size</th>
                                                        <th className="py-2.5 px-3">SKU</th>
                                                        <th className="py-2.5 px-3">Stock Units</th>
                                                        <th className="py-2.5 px-3">Price Override</th>
                                                        <th className="py-2.5 px-3 text-center">Status</th>
                                                        <th className="py-2.5 px-3 text-right">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-100">
                                                    {color.variants.map((v) => (
                                                        <tr key={v.id} className="hover:bg-gray-50/50 transition-colors">
                                                            <td className="py-2.5 px-3 font-bold text-dark">
                                                                <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">
                                                                    {v.size}
                                                                </span>
                                                            </td>
                                                            <td className="py-2.5 px-3">
                                                                <input
                                                                    type="text"
                                                                    value={v.sku || ''}
                                                                    onChange={(e) => handleUpdateVariant(color.id, v.id, { sku: e.target.value.toUpperCase() })}
                                                                    placeholder="SKU"
                                                                    className="w-32 px-2 py-1 font-mono text-[11px] border border-gray-200 rounded focus:outline-none focus:border-primary"
                                                                />
                                                            </td>
                                                            <td className="py-2.5 px-3">
                                                                <div className="flex items-center gap-1.5">
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        value={v.stock}
                                                                        onChange={(e) => handleUpdateVariant(color.id, v.id, { stock: Math.max(0, parseInt(e.target.value) || 0) })}
                                                                        className={`w-20 px-2 py-1 text-xs font-semibold border rounded focus:outline-none focus:border-primary ${v.stock === 0 ? 'border-amber-300 bg-amber-50/40 text-amber-700' : 'border-gray-200'}`}
                                                                    />
                                                                    {v.stock === 0 && (
                                                                        <span className="text-[10px] text-amber-600 font-semibold" title="Out of Stock">
                                                                            OOS
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="py-2.5 px-3">
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    value={v.price_override !== null && v.price_override !== undefined ? v.price_override : ''}
                                                                    onChange={(e) => {
                                                                        const val = e.target.value === '' ? null : Math.max(0, parseFloat(e.target.value) || 0);
                                                                        handleUpdateVariant(color.id, v.id, { price_override: val });
                                                                    }}
                                                                    placeholder={`₹${basePrice} (Base)`}
                                                                    className="w-24 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:border-primary"
                                                                />
                                                            </td>
                                                            <td className="py-2.5 px-3 text-center">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={v.active !== false}
                                                                    onChange={(e) => handleUpdateVariant(color.id, v.id, { active: e.target.checked })}
                                                                    className="accent-primary cursor-pointer"
                                                                    title={v.active !== false ? 'Variant active' : 'Variant disabled'}
                                                                />
                                                            </td>
                                                            <td className="py-2.5 px-3 text-right">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleToggleSizeForColor(color.id, v.size)}
                                                                    className="text-gray-400 hover:text-red-500 p-1"
                                                                    title="Remove size"
                                                                >
                                                                    <Trash2 size={13} />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="p-3 bg-amber-50/60 border border-amber-200/60 rounded-lg text-amber-800 text-xs flex items-center gap-2">
                                            <AlertCircle size={14} className="shrink-0 text-amber-600" />
                                            <span>No sizes selected for this color yet. Click a size chip above to configure availability and stock.</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
