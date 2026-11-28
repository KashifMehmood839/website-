import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { IMAGES } from '../data/categories';
import { PRODUCTS } from '../data/products';
import { ActiveRoute } from '../types/commerce';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onNavigate: (route: ActiveRoute) => void;
  onExploreCollections: () => void;
}

const CAMPAIGN_FRAMES = [
  {
    image: IMAGES.hero,
    caption: 'Signature Edit · Perfume, Velvet Lip, Botanical Drops & 18k Hoops',
    featuredProductSlug: 'everyday-glow-gift-box',
    featuredLabel: 'The Everyday Glow Gift Box',
    featuredPrice: '$128',
  },
  {
    image: IMAGES.makeup,
    caption: 'Soft Glam Cosmetics · Suede Lipsticks, Cream Blush & Champagne Quad',
    featuredProductSlug: 'aurora-velvet-matte-lipstick',
    featuredLabel: 'Velvet Suede Matte Lipstick',
    featuredPrice: '$28',
  },
  {
    image: IMAGES.fragrance,
    caption: 'Scent Wardrobe · Aura Peony Mist & Terra Santal Amber',
    featuredProductSlug: 'aura-blush-eau-de-parfum',
    featuredLabel: 'Aura Frosted Eau de Parfum',
    featuredPrice: '$86',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  onNavigate,
  onExploreCollections,
}) => {
  const [frameIndex, setFrameIndex] = useState(0);
  const { scrollY } = useScroll();
  const imageY = useTransform(scrollY, [0, 500], [0, 48]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % CAMPAIGN_FRAMES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const activeFrame = CAMPAIGN_FRAMES[frameIndex];
  const spotlightProduct = PRODUCTS.find(
    (p) => p.slug === activeFrame.featuredProductSlug
  );

  return (
    <section className="relative overflow-hidden bg-[#F3ECE3] border-b border-[#2C1E18]/10">
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[560px] lg:min-h-[650px]">
        {/* Left Editorial Column */}
        <div className="lg:col-span-5 px-6 sm:px-10 lg:px-14 py-12 lg:py-20 flex flex-col justify-between bg-[#FAF7F2] z-10">
          <div className="space-y-6">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs uppercase tracking-[0.2em] text-[#944F54] font-medium"
            >
              Beauty · Cosmetics · Fragrance · Accessories
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="font-serif text-[clamp(2.5rem,4.3vw,4rem)] leading-[1.06] font-semibold text-[#2C1E18] tracking-[-0.015em]"
            >
              Your Everyday Beauty.
              <br />
              <span className="italic font-normal text-[#944F54]">
                Your Everyday Vibe.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="text-[15px] sm:text-base leading-relaxed text-[#6E5D55] max-w-md"
            >
              Discover beauty, self-care, and little essentials that make every
              day feel special.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2 flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop', category: 'all' })}
                className="px-7 py-3.5 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#944F54] transition-colors inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
              >
                <span>SHOP NOW</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onExploreCollections}
                className="px-6 py-3.5 border border-[#2C1E18]/25 text-[#2C1E18] text-xs font-semibold tracking-[0.14em] uppercase hover:border-[#2C1E18] hover:bg-[#F3ECE3]/60 transition-colors whitespace-nowrap shrink-0"
              >
                EXPLORE COLLECTIONS
              </button>
            </motion.div>
          </div>

          {/* Campaign Frame Switcher */}
          <div className="mt-10 pt-6 border-t border-[#2C1E18]/10 flex items-center justify-between gap-4">
            <p className="text-xs text-[#6E5D55] truncate">{activeFrame.caption}</p>
            <div className="flex items-center gap-2 shrink-0">
              {CAMPAIGN_FRAMES.map((frame, idx) => (
                <button
                  key={frame.featuredProductSlug}
                  type="button"
                  onClick={() => setFrameIndex(idx)}
                  aria-label={`View campaign slide ${idx + 1}`}
                  className={`h-1.5 transition-all duration-300 ${
                    idx === frameIndex
                      ? 'w-7 bg-[#2C1E18]'
                      : 'w-2 bg-[#2C1E18]/25 hover:bg-[#2C1E18]/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Full-Bleed Campaign Imagery with Soft Parallax & Floating Product Spotlight */}
        <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[480px] lg:min-h-full overflow-hidden bg-[#EAE0D3]">
          <motion.div style={{ y: imageY }} className="absolute inset-0 scale-105">
            {CAMPAIGN_FRAMES.map((frame, idx) => (
              <div
                key={frame.featuredProductSlug}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  idx === frameIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <SafeImage
                  src={frame.image}
                  alt={frame.caption}
                  className="w-full h-full object-cover"
                  containerClassName="w-full h-full"
                />
              </div>
            ))}
          </motion.div>

          {/* Measured scrim for legibility of floating card */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#2C1E18]/35 via-transparent to-transparent pointer-events-none" />

          {/* Subtle Floating Product Card */}
          {spotlightProduct && (
            <motion.button
              type="button"
              onClick={() =>
                onNavigate({ page: 'product', productSlug: spotlightProduct.slug })
              }
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute bottom-6 right-6 bg-[#FAF7F2]/95 backdrop-blur-md p-3.5 shadow-[0_14px_34px_rgba(44,30,24,0.18)] border border-[#2C1E18]/10 items-center gap-3.5 text-left max-w-[290px] hover:border-[#B56B70] transition-colors group"
            >
              <div className="w-14 h-14 overflow-hidden bg-[#F3ECE3] shrink-0">
                <SafeImage
                  src={spotlightProduct.image}
                  alt={spotlightProduct.name}
                  className={`w-full h-full object-cover ${spotlightProduct.imageFocus || 'object-center'} group-hover:scale-105 transition-transform duration-300`}
                  containerClassName="w-full h-full"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#6E5D55] truncate">
                  In This Frame · {spotlightProduct.brand}
                </p>
                <p className="font-serif text-base font-semibold text-[#2C1E18] truncate">
                  {activeFrame.featuredLabel}
                </p>
                <p className="text-xs font-medium text-[#944F54] tabular-nums mt-0.5">
                  {activeFrame.featuredPrice} · View Piece →
                </p>
              </div>
            </motion.button>
          )}
        </div>
      </div>
    </section>
  );
};
