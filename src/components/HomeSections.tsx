import React, { useState } from 'react';
import { ArrowRight, Check, Instagram, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES, IMAGES } from '../data/categories';
import {
  DEMO_REVIEWS,
  FEATURED_COLLECTIONS,
  INSTAGRAM_GALLERY,
} from '../data/products';
import { saveNewsletterSubscriber } from '../services/commerceAdapter';
import { ActiveRoute, Product } from '../types/commerce';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface HomeSectionsProps {
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onNavigate: (route: ActiveRoute) => void;
  collectionsRef: React.RefObject<HTMLElement | null>;
}

const HOME_CATEGORY_SLUGS = [
  'skincare',
  'makeup',
  'hair-care',
  'fragrance',
  'body-care',
  'beauty-accessories',
  'jewelry',
  'beauty-tools',
  'gift-sets',
] as const;

export const HomeSections: React.FC<HomeSectionsProps> = ({
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onNavigate,
  collectionsRef,
}) => {
  const { products } = useStore();
  const [activeCollectionIdx, setActiveCollectionIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState('');
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);

  const featuredCategories = HOME_CATEGORY_SLUGS.map(
    (slug) => CATEGORIES.find((c) => c.slug === slug)!
  ).filter(Boolean);

  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 8);
  const newArrivals = products.filter((p) => p.isNew).slice(0, 4);
  const trendingProducts = products.filter((p) => p.isTrending).slice(0, 6);

  const activeCollection = FEATURED_COLLECTIONS[activeCollectionIdx];
  const collectionProducts = products.filter((p) =>
    activeCollection.productIds.includes(p.id)
  );

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newsletterEmail.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail)
    ) {
      setNewsletterError('Please enter a valid email address.');
      return;
    }
    setNewsletterError('');
    saveNewsletterSubscriber(newsletterEmail);
    setNewsletterSuccess(true);
    setNewsletterEmail('');
  };

  return (
    <div className="bg-[#FAF7F2]">
      {/* ====================================================================
          1. SHOP BY CATEGORY
         ==================================================================== */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#944F54] font-medium">
              Ten Curated Departments
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18] mt-1">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop', category: 'all' })}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2C1E18] hover:text-[#944F54] inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <span>Explore All 10 Categories</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2 sm:pb-0">
          {featuredCategories.map((cat, idx) => (
            <motion.button
              key={cat.slug}
              type="button"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4, delay: idx * 0.04 }}
              onClick={() => onNavigate({ page: 'shop', category: cat.slug })}
              className="group min-w-[210px] sm:min-w-0 text-left bg-white border border-[#2C1E18]/8 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(44,30,24,0.07)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3ECE3]">
                <SafeImage
                  src={cat.image}
                  alt={cat.name}
                  className={`w-full h-full object-cover ${cat.imageFocus || 'object-center'} transition-transform duration-500 group-hover:scale-105`}
                  containerClassName="w-full h-full"
                />
              </div>
              <div className="p-4">
                <h3 className="font-serif text-lg font-semibold text-[#2C1E18] group-hover:text-[#944F54] transition-colors truncate">
                  {cat.shortName}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#6E5D55] mt-1 inline-flex items-center gap-1">
                  <span>Shop {cat.shortName}</span>
                  <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* ====================================================================
          2. BESTSELLERS ("Your Current Favorites")
         ==================================================================== */}
      <section className="border-t border-[#2C1E18]/8 bg-[#F3ECE3]/45">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#944F54] font-medium">
                Multi-Category Bestsellers
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18] mt-1">
                Your Current Favorites
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'shop', category: 'all' })}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2C1E18] hover:text-[#944F54] inline-flex items-center gap-2 transition-colors"
            >
              <span>Shop All Favorites</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestsellers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
                onOpenProduct={(slug) =>
                  onNavigate({ page: 'product', productSlug: slug })
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. THREE EDITORIAL PROMOTION BANNERS
         ==================================================================== */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Makeup That Makes You Feel You',
              cta: 'SHOP MAKEUP',
              image: IMAGES.makeup,
              category: 'makeup' as const,
            },
            {
              title: 'Your Self-Care Starts Here',
              cta: 'EXPLORE BODY CARE',
              image: IMAGES.skincare,
              category: 'body-care' as const,
            },
            {
              title: 'Little Things. Big Vibes.',
              cta: 'SHOP ACCESSORIES',
              image: IMAGES.hairAccessories,
              category: 'beauty-accessories' as const,
            },
          ].map((banner) => (
            <button
              key={banner.title}
              type="button"
              onClick={() =>
                onNavigate({ page: 'shop', category: banner.category })
              }
              className="group relative aspect-[4/3] overflow-hidden text-left bg-[#2C1E18]"
            >
              <SafeImage
                src={banner.image}
                alt={banner.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                containerClassName="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2C1E18]/85 via-[#2C1E18]/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-[#FAF7F2]">
                <h3 className="font-serif text-2xl sm:text-[26px] font-semibold leading-snug">
                  {banner.title}
                </h3>
                <span className="mt-3 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#EEDADB] group-hover:text-white transition-colors">
                  <span>{banner.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ====================================================================
          4. NEW ARRIVALS ("New Things You'll Love")
         ==================================================================== */}
      <section className="border-t border-[#2C1E18]/8">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#7D8E7E] font-semibold">
                Just Dropped Across Departments
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18] mt-1">
                New Things You’ll Love
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'shop', category: 'new-arrivals' })
              }
              className="px-5 py-2.5 border border-[#2C1E18]/25 text-xs font-semibold uppercase tracking-[0.14em] text-[#2C1E18] hover:bg-[#2C1E18] hover:text-[#FAF7F2] transition-colors self-start sm:self-auto"
            >
              View All New Arrivals
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
                onOpenProduct={(slug) =>
                  onNavigate({ page: 'product', productSlug: slug })
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          5. TRENDING NOW ("Trending in Your Beauty Bag")
         ==================================================================== */}
      <section className="bg-[#F3ECE3]/65 border-t border-b border-[#2C1E18]/8">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Oversized Editorial Spotlight */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#2C1E18]/10 overflow-hidden">
              <div className="aspect-[4/3] lg:aspect-auto lg:flex-1 overflow-hidden bg-[#EAE0D3]">
                <SafeImage
                  src={IMAGES.fragrance}
                  alt="Trending fragrances and everyday vanity icons"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                  containerClassName="w-full h-full"
                />
              </div>
              <div className="p-6 sm:p-8 space-y-3">
                <p className="text-xs uppercase tracking-[0.16em] text-[#944F54] font-medium">
                  Community Pulse
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18]">
                  Trending in Your Beauty Bag
                </h2>
                <p className="text-sm text-[#6E5D55] leading-relaxed">
                  From frosted skin-scent parfums and blurred rosewood lipsticks
                  to 18k molten hoops and quilted travel pouches—see what our
                  Instagram community reaches for daily.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'shop', category: 'all' })}
                  className="pt-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#2C1E18] hover:text-[#944F54]"
                >
                  <span>Shop Trending Finds</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 6-Item Multi-Category Trending Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {trendingProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onQuickView={onQuickView}
                  onOpenProduct={(slug) =>
                    onNavigate({ page: 'product', productSlug: slug })
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          6. BEAUTY & LIFESTYLE EDITORIAL + FEATURED COLLECTIONS
         ==================================================================== */}
      <section
        ref={collectionsRef}
        className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-16"
      >
        {/* Asymmetrical Editorial Story */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#7D8E7E] font-semibold">
              Editorial Ritual
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-semibold text-[#2C1E18] leading-[1.08]">
              Your Vibe. Your Ritual.{' '}
              <span className="italic font-normal text-[#944F54]">
                Your Rules.
              </span>
            </h2>
            <p className="text-base text-[#6E5D55] leading-relaxed max-w-xl">
              From beauty favorites to everyday essentials, find little things
              that bring joy to your daily routine. Whether it is a five-minute
              cheek tint before coffee, a clean santal candle at dusk, or a pair
              of sculpted gold hoops—luxury lives in how your routine makes you
              feel.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'shop', category: 'gift-sets' })
                }
                className="px-6 py-3 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#944F54] transition-colors"
              >
                Shop Curated Gift Boxes
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'shop', category: 'bath-self-care' })
                }
                className="px-6 py-3 border border-[#2C1E18]/25 text-[#2C1E18] text-xs font-semibold uppercase tracking-[0.14em] hover:border-[#2C1E18] transition-colors"
              >
                Explore Self-Care
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
            <div className="col-span-7 aspect-[4/3] overflow-hidden bg-[#F3ECE3] border border-[#2C1E18]/10">
              <SafeImage
                src={IMAGES.jewelryTools}
                alt="Gold jewelry, rose quartz gua sha, and ceramic candle"
                className="w-full h-full object-cover"
                containerClassName="w-full h-full"
              />
            </div>
            <div className="col-span-5 aspect-[3/4] overflow-hidden bg-[#F3ECE3] border border-[#2C1E18]/10">
              <SafeImage
                src={IMAGES.skincare}
                alt="Botanical glow serum and ceramide cream"
                className="w-full h-full object-cover"
                containerClassName="w-full h-full"
              />
            </div>
          </div>
        </div>

        {/* Interactive Featured Collections Showcase */}
        <div className="bg-white border border-[#2C1E18]/10 p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#2C1E18]/10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#944F54]">
                Curated Capsules
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#2C1E18] mt-1">
                Featured Collections
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {FEATURED_COLLECTIONS.map((col, idx) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setActiveCollectionIdx(idx)}
                  className={`px-3.5 py-2 text-xs font-medium transition-colors border ${
                    idx === activeCollectionIdx
                      ? 'bg-[#2C1E18] text-[#FAF7F2] border-[#2C1E18]'
                      : 'bg-[#FAF7F2] text-[#6E5D55] border-[#2C1E18]/12 hover:text-[#2C1E18]'
                  }`}
                >
                  {col.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-center">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[#6E5D55]">
                {activeCollection.subtitle}
              </p>
              <h3 className="font-serif text-3xl font-semibold text-[#2C1E18]">
                {activeCollection.title}
              </h3>
              <p className="text-sm text-[#6E5D55] leading-relaxed">
                {activeCollection.description}
              </p>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    page: 'shop',
                    category: 'all',
                    collectionId: activeCollection.id,
                  })
                }
                className="px-6 py-3 bg-[#944F54] hover:bg-[#2C1E18] text-white text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors"
              >
                <span>Shop Collection</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {collectionProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'product', productSlug: p.slug })
                  }
                  className="group text-left bg-[#FAF7F2] border border-[#2C1E18]/8 p-2.5 hover:border-[#B56B70] transition-colors"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F3ECE3]">
                    <SafeImage
                      src={p.image}
                      alt={p.name}
                      className={`w-full h-full object-cover ${p.imageFocus || 'object-center'} group-hover:scale-105 transition-transform duration-500`}
                      containerClassName="w-full h-full"
                    />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-[#2C1E18] truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-[#6E5D55] tabular-nums">
                    ${p.price.toFixed(2)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          7. INSTAGRAM INTEGRATION ("Your Daily Dose of Beauty & Vibes")
         ==================================================================== */}
      <section className="border-t border-[#2C1E18]/8 bg-[#F3ECE3]/55">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#944F54] font-medium">
                @beau.tyvibedaily
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18] mt-1">
                Your Daily Dose of Beauty & Vibes
              </h2>
            </div>

            <a
              href="https://www.instagram.com/beau.tyvibedaily/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
            >
              <Instagram className="w-4 h-4" />
              <span>FOLLOW @BEAU.TYVIBEDAILY</span>
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {INSTAGRAM_GALLERY.map((post) => {
              const linked = products.find((p) => p.id === post.productId);
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => {
                    if (linked) {
                      onNavigate({ page: 'product', productSlug: linked.slug });
                    }
                  }}
                  className="group relative aspect-square overflow-hidden bg-[#EAE0D3] text-left"
                >
                  <SafeImage
                    src={post.image}
                    alt={post.caption}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    containerClassName="w-full h-full"
                  />
                  <div className="absolute inset-0 bg-[#2C1E18]/65 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-4 flex flex-col justify-between text-[#FAF7F2]">
                    <Instagram className="w-5 h-5 text-[#EEDADB]" />
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#EEDADB]">
                        {post.tag}
                      </p>
                      <p className="text-xs leading-snug line-clamp-2 mt-1">
                        {post.caption}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          8. SAMPLE CUSTOMER REVIEWS & NEWSLETTER
         ==================================================================== */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-16">
        {/* Sample Reviews (Explicitly marked as demo content) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#6E5D55]">
                Sample Community Notes (Demo Preview Data)
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18] mt-1">
                Loved Across Every Routine
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_REVIEWS.map((rev) => {
              const prod = products.find((p) => p.id === rev.productId);
              return (
                <div
                  key={rev.id}
                  className="bg-white border border-[#2C1E18]/10 p-6 sm:p-7 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-[#C4A470]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-3.5 h-3.5 fill-current"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-[#2C1E18] leading-relaxed italic font-serif text-lg">
                      “{rev.quote}”
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#2C1E18]/8 text-xs">
                    <p className="font-semibold text-[#2C1E18]">{rev.author}</p>
                    <p className="text-[#6E5D55] mt-0.5">
                      {rev.dateLabel} ·{' '}
                      {prod ? (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({
                              page: 'product',
                              productSlug: prod.slug,
                            })
                          }
                          className="underline underline-offset-2 hover:text-[#944F54]"
                        >
                          {rev.productName}
                        </button>
                      ) : (
                        rev.productName
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editorial Newsletter */}
        <div className="bg-[#F4E3E4]/55 border border-[#B56B70]/25 px-6 py-12 sm:px-12 sm:py-16 text-center">
          <div className="max-w-xl mx-auto space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#944F54] font-semibold">
              The Beauty Vibe Letter
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#2C1E18]">
              Stay in Your Beauty Era.
            </h2>
            <p className="text-sm sm:text-base text-[#6E5D55] leading-relaxed">
              Get first access to new arrivals, exclusive deals, trending finds,
              and everyday inspiration.
            </p>

            {newsletterSuccess ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-6 p-4 bg-white border border-[#7D8E7E]/40 inline-flex items-center gap-2.5 text-sm text-[#2C1E18]"
              >
                <Check className="w-4 h-4 text-[#7D8E7E]" />
                <span>
                  Welcome to Beauty Vibe Daily. Your inbox is officially glowing.
                </span>
              </motion.div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto"
              >
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Email address for newsletter"
                  className="flex-1 px-4 py-3.5 bg-white border border-[#2C1E18]/15 text-sm text-[#2C1E18] placeholder:text-[#6E5D55] focus:outline-none focus:border-[#944F54]"
                />
                <button
                  type="submit"
                  className="px-7 py-3.5 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] transition-colors shrink-0"
                >
                  Subscribe
                </button>
              </form>
            )}
            {newsletterError && (
              <p className="text-xs text-[#944F54] font-medium">
                {newsletterError}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
