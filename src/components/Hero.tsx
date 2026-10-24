
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

import heroImgDefault from '../assets/hero-kurti.png';
import { subscribeHeroSettings, DEFAULT_HERO_SETTINGS } from '../services/heroService';
import type { HeroSettings } from '../types';

const Hero: React.FC = () => {
    const [settings, setSettings] = useState<HeroSettings>(DEFAULT_HERO_SETTINGS);

    useEffect(() => {
        const unsubscribe = subscribeHeroSettings((liveSettings) => {
            setSettings(liveSettings);
        });
        return () => unsubscribe();
    }, []);

    const bgImage = settings.bgImageUrl || heroImgDefault;
    const overlayOpacity = (settings.overlayOpacity ?? 40) / 100;

    // Split heading by newline if present, or format gracefully
    const headingLines = (settings.heading || 'Modesty Made Modern').split('\n');

    return (
        <div className="relative h-[70vh] w-full overflow-hidden bg-gray-900 flex items-center justify-center">
            {/* Background Image */}
            <div className="absolute inset-0 z-0">
                <img
                    src={bgImage}
                    alt={settings.heading || "Elegant Modest Fashion"}
                    className="w-full h-full object-cover object-top transition-opacity duration-700"
                />
                {/* Dark overlay for text readability with dynamic opacity */}
                <div
                    className="absolute inset-0 bg-black transition-opacity duration-300"
                    style={{ opacity: overlayOpacity }}
                />
            </div>

            {/* Content */}
            <div className="container-custom relative z-10 text-center text-white pt-20">
                {settings.badge && (
                    <motion.p
                        key={`badge-${settings.badge}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        className="text-xs tracking-widest uppercase text-white/80 mb-2 font-medium"
                    >
                        {settings.badge}
                    </motion.p>
                )}

                <motion.h1
                    key={`heading-${settings.heading}`}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                    className="text-5xl md:text-7xl lg:text-8xl font-serif font-bold mb-6 tracking-tight leading-none"
                >
                    {headingLines.map((line, idx) => (
                        <React.Fragment key={idx}>
                            {line}
                            {idx < headingLines.length - 1 && <br className="hidden md:block" />}
                        </React.Fragment>
                    ))}
                </motion.h1>

                {settings.subheading && (
                    <motion.p
                        key={`subheading-${settings.subheading}`}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6 }}
                        className="max-w-xl mx-auto text-lg md:text-xl text-gray-100 mb-10 font-light"
                    >
                        {settings.subheading}
                    </motion.p>
                )}

                <motion.div
                    key={`btn-${settings.buttonText}-${settings.buttonLink}`}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.8 }}
                >
                    <Link
                        to={settings.buttonLink || "/shop"}
                        className="inline-flex items-center bg-white text-dark px-8 py-3 text-xs md:text-sm uppercase tracking-widest font-medium hover:bg-secondary hover:text-white transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                        {settings.buttonText || 'Discover OLIRAA'} <ArrowRight size={16} className="ml-2" />
                    </Link>
                </motion.div>
            </div>
        </div>
    );
};

export default Hero;
