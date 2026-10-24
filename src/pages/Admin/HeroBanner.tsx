import React, { useEffect, useState } from 'react';
import {
    getHeroSettings,
    saveHeroSettings,
    resetHeroSettings,
    DEFAULT_HERO_SETTINGS
} from '../../services/heroService';
import { validateImageFile } from '../../services/cloudinaryService';
import type { HeroSettings } from '../../types';
import heroImgDefault from '../../assets/hero-kurti.png';
import {
    Upload,
    Save,
    RotateCcw,
    ExternalLink,
    Loader2,
    CheckCircle2,
    Sliders,
    Type,
    Image as ImageIcon,
    Eye
} from 'lucide-react';

const HeroBanner: React.FC = () => {
    const [settings, setSettings] = useState<HeroSettings>(DEFAULT_HERO_SETTINGS);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            setLoading(true);
            const data = await getHeroSettings();
            setSettings(data);
            setImagePreview(data.bgImageUrl || '');
        } catch (err: any) {
            console.error('Failed to load hero settings:', err);
            setErrorMessage('Failed to load hero settings from database.');
        } finally {
            setLoading(false);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const validation = validateImageFile(file);
            if (!validation.valid) {
                alert(validation.error);
                e.target.value = '';
                return;
            }
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleRemoveCustomImage = () => {
        setImageFile(null);
        setImagePreview('');
        setSettings(prev => ({ ...prev, bgImageUrl: '', bgImagePublicId: '' }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setUploadProgress(0);
        setSuccessMessage(null);
        setErrorMessage(null);

        try {
            const saved = await saveHeroSettings(
                settings,
                imageFile || undefined,
                (percent) => setUploadProgress(percent)
            );
            setSettings(saved);
            setImageFile(null);
            if (saved.bgImageUrl) {
                setImagePreview(saved.bgImageUrl);
            }
            setSuccessMessage('Hero banner updated successfully! Changes are live on your storefront.');
            setTimeout(() => setSuccessMessage(null), 5000);
        } catch (err: any) {
            console.error('Error saving hero banner:', err);
            setErrorMessage(err.message || 'Failed to save hero banner settings.');
        } finally {
            setSaving(false);
            setUploadProgress(0);
        }
    };

    const handleReset = async () => {
        if (!confirm('Are you sure you want to reset the hero section to the original default heading and background image?')) {
            return;
        }

        try {
            setSaving(true);
            const reset = await resetHeroSettings();
            setSettings(reset);
            setImageFile(null);
            setImagePreview('');
            setSuccessMessage('Hero section reset to factory default successfully.');
            setTimeout(() => setSuccessMessage(null), 5000);
        } catch (err: any) {
            setErrorMessage('Failed to reset: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    // Determine current background image for live preview
    const activePreviewBg = imagePreview || heroImgDefault;
    const overlayOpacityDecimal = (settings.overlayOpacity ?? 40) / 100;

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[500px]">
                <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
                <p className="text-gray-500 text-sm">Loading hero banner settings...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-5xl mx-auto pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-200 pb-5">
                <div>
                    <h1 className="text-2xl font-serif font-bold text-dark flex items-center gap-2">
                        Hero Section Control
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        Control the homepage hero heading, tagline, CTA button, and background image with Cloudinary delivery.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <a
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
                    >
                        <Eye size={15} />
                        View Live Storefront
                        <ExternalLink size={13} className="text-gray-400" />
                    </a>
                </div>
            </div>

            {/* Notifications */}
            {successMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3.5 rounded-xl flex items-center gap-3 text-sm shadow-sm animate-fade-in">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <p className="font-medium">{successMessage}</p>
                </div>
            )}

            {errorMessage && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3.5 rounded-xl text-sm shadow-sm">
                    {errorMessage}
                </div>
            )}

            {/* Interactive Live Preview Box */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                        <Eye size={14} className="text-primary" /> Live Storefront Preview (Simulation)
                    </span>
                    <span className="text-xs text-gray-400">Updates live as you type below</span>
                </div>

                <div className="relative rounded-xl overflow-hidden aspect-[16/7] md:aspect-[21/8] bg-gray-900 flex items-center justify-center text-center shadow-inner">
                    {/* Background Preview */}
                    <img
                        src={activePreviewBg}
                        alt="Hero preview"
                        className="absolute inset-0 w-full h-full object-cover object-top"
                    />
                    {/* Overlay */}
                    <div
                        className="absolute inset-0 bg-black transition-opacity duration-200"
                        style={{ opacity: overlayOpacityDecimal }}
                    />

                    {/* Preview Text */}
                    <div className="relative z-10 p-6 max-w-2xl text-white">
                        {settings.badge && (
                            <p className="text-[10px] md:text-xs tracking-widest uppercase text-white/80 mb-1.5 font-medium">
                                {settings.badge}
                            </p>
                        )}
                        <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold mb-2 tracking-tight leading-tight">
                            {(settings.heading || 'Modesty Made Modern').split('\n').map((line, i) => (
                                <React.Fragment key={i}>
                                    {line}
                                    {i < (settings.heading || '').split('\n').length - 1 && <br />}
                                </React.Fragment>
                            ))}
                        </h2>
                        {settings.subheading && (
                            <p className="text-xs sm:text-sm text-gray-100 max-w-md mx-auto mb-4 font-light line-clamp-2">
                                {settings.subheading}
                            </p>
                        )}
                        <span className="inline-flex items-center bg-white text-dark px-4 py-1.5 text-[10px] sm:text-xs uppercase tracking-widest font-semibold rounded shadow-md pointer-events-none">
                            {settings.buttonText || 'Discover OLIRAA'} →
                        </span>
                    </div>
                </div>
            </div>

            {/* Editing Form */}
            <form onSubmit={handleSave} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left Column: Background Image Upload */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h2 className="text-base font-semibold text-dark flex items-center gap-2">
                                <ImageIcon size={18} className="text-primary" />
                                Hero Background Image
                            </h2>
                            {imagePreview && (
                                <button
                                    type="button"
                                    onClick={handleRemoveCustomImage}
                                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                                >
                                    Reset to Default Image
                                </button>
                            )}
                        </div>

                        {/* Image Preview & Upload Dropzone */}
                        <div className="space-y-4">
                            <div className="relative border-2 border-dashed border-gray-200 hover:border-primary/50 transition-colors rounded-xl p-4 text-center bg-gray-50/50">
                                {activePreviewBg && (
                                    <div className="mb-3 relative rounded-lg overflow-hidden h-40 bg-gray-100 border border-gray-200">
                                        <img
                                            src={activePreviewBg}
                                            alt="Current Hero"
                                            className="w-full h-full object-cover object-top"
                                        />
                                        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded">
                                            {imageFile ? 'New File Selected' : (settings.bgImageUrl ? 'Cloudinary Hosted' : 'Default Asset')}
                                        </div>
                                    </div>
                                )}

                                <input
                                    type="file"
                                    id="hero-image-input"
                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                    onChange={handleImageChange}
                                    className="hidden"
                                />

                                <label
                                    htmlFor="hero-image-input"
                                    className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-primary text-gray-700 hover:text-primary rounded-lg text-xs font-semibold shadow-sm transition-all"
                                >
                                    <Upload size={15} />
                                    {imagePreview ? 'Replace Hero Image' : 'Upload Hero Image'}
                                </label>
                                <p className="text-[11px] text-gray-400 mt-2">
                                    High-resolution banner recommended (1920x1080 or 2560x1440). JPEG, PNG, WebP up to 10MB.
                                </p>
                            </div>

                            {/* Direct Image URL fallback */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                                    Or Paste Image URL directly:
                                </label>
                                <input
                                    type="url"
                                    value={settings.bgImageUrl || ''}
                                    onChange={(e) => {
                                        const url = e.target.value;
                                        setSettings(prev => ({ ...prev, bgImageUrl: url }));
                                        setImagePreview(url);
                                    }}
                                    placeholder="https://res.cloudinary.com/... or https://..."
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-primary text-xs"
                                />
                            </div>

                            {/* Overlay Opacity Slider */}
                            <div className="pt-2 border-t border-gray-100">
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-xs font-bold uppercase text-gray-600 flex items-center gap-1.5">
                                        <Sliders size={14} className="text-primary" /> Dark Overlay Contrast
                                    </label>
                                    <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                                        {settings.overlayOpacity ?? 40}%
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="10"
                                    max="85"
                                    step="5"
                                    value={settings.overlayOpacity ?? 40}
                                    onChange={(e) => setSettings(prev => ({ ...prev, overlayOpacity: Number(e.target.value) }))}
                                    className="w-full accent-primary cursor-pointer"
                                />
                                <p className="text-[11px] text-gray-400 mt-1">
                                    Adjust to keep headline text crystal clear over bright photography.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Hero Typography & CTA Controls */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
                        <div className="border-b border-gray-100 pb-3">
                            <h2 className="text-base font-semibold text-dark flex items-center gap-2">
                                <Type size={18} className="text-primary" />
                                Typography & Call-To-Action
                            </h2>
                        </div>

                        {/* Top Badge */}
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                                Top Badge / Subtitle
                            </label>
                            <input
                                type="text"
                                value={settings.badge || ''}
                                onChange={(e) => setSettings(prev => ({ ...prev, badge: e.target.value }))}
                                placeholder="NEW COLLECTION"
                                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-primary text-sm"
                            />
                        </div>

                        {/* Main Heading */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="block text-xs font-bold uppercase text-gray-600">
                                    Main Heading *
                                </label>
                                <span className="text-[10px] text-gray-400">Press Enter for line break</span>
                            </div>
                            <textarea
                                required
                                rows={2}
                                value={settings.heading || ''}
                                onChange={(e) => setSettings(prev => ({ ...prev, heading: e.target.value }))}
                                placeholder="Modesty Made&#10;Modern"
                                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-primary text-sm font-serif font-bold resize-none"
                            />
                        </div>

                        {/* Subheading / Description */}
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                                Description / Subheading
                            </label>
                            <textarea
                                rows={3}
                                value={settings.subheading || ''}
                                onChange={(e) => setSettings(prev => ({ ...prev, subheading: e.target.value }))}
                                placeholder="Discover refined silhouettes and premium fabrics designed for the contemporary woman."
                                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-primary text-sm resize-none"
                            />
                        </div>

                        {/* Button Text & Button Link */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                                    Button Text
                                </label>
                                <input
                                    type="text"
                                    value={settings.buttonText || ''}
                                    onChange={(e) => setSettings(prev => ({ ...prev, buttonText: e.target.value }))}
                                    placeholder="Discover OLIRAA"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-primary text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-600 mb-1.5">
                                    Button Target Link
                                </label>
                                <input
                                    type="text"
                                    value={settings.buttonLink || ''}
                                    onChange={(e) => setSettings(prev => ({ ...prev, buttonLink: e.target.value }))}
                                    placeholder="/shop or /new-arrivals"
                                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:border-primary text-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Upload Progress Bar */}
                {uploadProgress > 0 && uploadProgress < 100 && (
                    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-1.5">
                        <div className="flex justify-between text-xs font-medium text-gray-600">
                            <span>Uploading background image to Cloudinary...</span>
                            <span>{uploadProgress}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                            <div
                                className="bg-primary h-2 rounded-full transition-all duration-300"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                    </div>
                )}

                {/* Form Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-200">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 hover:border-gray-300 text-gray-600 hover:text-dark rounded-lg text-xs font-semibold bg-white hover:bg-gray-50 transition-colors w-full sm:w-auto justify-center"
                    >
                        <RotateCcw size={15} />
                        Reset to Brand Defaults
                    </button>

                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-8 py-3 bg-primary hover:bg-secondary text-white rounded-lg text-xs uppercase tracking-wider font-bold transition-all shadow-md active:scale-[98%] disabled:opacity-50 w-full sm:w-auto justify-center"
                    >
                        {saving ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Saving Changes...
                            </>
                        ) : (
                            <>
                                <Save size={16} />
                                Save & Publish Changes
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default HeroBanner;
