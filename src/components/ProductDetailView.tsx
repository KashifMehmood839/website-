import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORY_MAP } from '../data/categories';
import { getEffectivePrice } from '../services/commerceAdapter';
import { ActiveRoute, Product } from '../types/commerce';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface ProductDetailViewProps {
  productSlug: string;
  wishlist: string[];
  recentlyViewedIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    variantId?: string,
    variantLabel?: string
  ) => void;
  onQuickView: (product: Product) => void;
  onNavigate: (route: ActiveRoute) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  productSlug,
  wishlist,
  recentlyViewedIds,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onNavigate,
}) => {
  const { products } = useStore();
  const product = useMemo(
    () => products.find((p) => p.slug === productSlug) ?? products[0],
    [products, productSlug]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    product.variants?.[0]?.id
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'specs' | 'shipping'>(
    'details'
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedVariantId(product.variants?.find((v) => v.inStock)?.id ?? product.variants?.[0]?.id);
    setQuantity(1);
    setAddedFeedback(false);
  }, [product]);

  const selectedVariant = product.variants?.find(
    (v) => v.id === selectedVariantId
  );
  const unitPrice = getEffectivePrice(product, selectedVariantId);
  const hasDiscount =
    typeof product.originalPrice === 'number' && product.originalPrice > unitPrice;
  const isWishlisted = wishlist.includes(product.id);
  const categoryMeta = CATEGORY_MAP[product.category];

  const relatedProducts = useMemo(() => {
    const sameCat = products.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    const others = products.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [products, product]);

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewedIds
        .filter((id) => id !== product.id)
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [products, recentlyViewedIds, product.id]
  );

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedVariant?.id, selectedVariant?.label);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const isInStock =
    product.stockCount > 0 && (selectedVariant ? selectedVariant.inStock : true);

  return (
    <div className="bg-[#FAF7F2] pb-24 sm:pb-16">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-6 sm:pt-10">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-[#6E5D55] mb-6 sm:mb-8"
        >
          <button
            type="button"
            onClick={() => onNavigate({ page: 'shop', category: 'all' })}
            className="inline-flex items-center gap-1.5 hover:text-[#2C1E18] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Shop</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() =>
              onNavigate({ page: 'shop', category: product.category })
            }
            className="hover:text-[#2C1E18] transition-colors"
          >
            {categoryMeta?.name ?? product.category}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#2C1E18] font-medium truncate">
            {product.name}
          </span>
        </nav>

        {/* Contiguous PDP Two-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* Sticky Gallery Left */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
            <div className="aspect-[4/3] w-full bg-[#F3ECE3] overflow-hidden border border-[#2C1E18]/10">
              <SafeImage
                src={
                  product.galleryImages[activeImageIdx]?.src ?? product.image
                }
                alt={
                  product.galleryImages[activeImageIdx]?.alt ?? product.name
                }
                className={`w-full h-full object-cover ${
                  product.galleryImages[activeImageIdx]?.focus ||
                  product.imageFocus ||
                  'object-center'
                }`}
                containerClassName="w-full h-full"
                fallbackTitle={product.name}
              />
            </div>

            {product.galleryImages.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {product.galleryImages.map((img, idx) => (
                  <button
                    key={`${img.src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-[4/3] overflow-hidden border transition-all ${
                      idx === activeImageIdx
                        ? 'border-[#2C1E18] ring-1 ring-[#2C1E18]'
                        : 'border-[#2C1E18]/12 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img.src}
                      alt={img.alt}
                      className={`w-full h-full object-cover ${img.focus || 'object-center'}`}
                      containerClassName="w-full h-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Contiguous Purchase Module Right */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#2C1E18]/10 p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.14em] text-[#6E5D55]">
                <span>
                  {product.brand} · {product.subcategory}
                </span>
                <span
                  className="inline-flex items-center gap-1 text-[#2C1E18] tabular-nums"
                  title="Demo rating for storefront preview"
                >
                  <Star className="w-3.5 h-3.5 fill-[#C4A470] text-[#C4A470]" />
                  {product.demoRating.toFixed(1)} ({product.demoReviewCount} demo)
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18] mt-2 leading-tight">
                {product.name}
              </h1>

              <p className="mt-2 text-sm text-[#6E5D55]">{product.shortNote}</p>

              {/* Price & Stock */}
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 pt-4 border-t border-[#2C1E18]/8">
                <div className="flex items-baseline gap-2.5 tabular-nums">
                  <span className="text-2xl font-semibold text-[#2C1E18]">
                    ${unitPrice.toFixed(2)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-sm text-[#6E5D55] line-through">
                        ${product.originalPrice!.toFixed(2)}
                      </span>
                      <span className="text-xs font-semibold text-[#944F54]">
                        Save ${(product.originalPrice! - unitPrice).toFixed(2)}
                      </span>
                    </>
                  )}
                </div>

                <span
                  className={`text-xs font-medium ${
                    isInStock ? 'text-[#5C6F5D]' : 'text-[#944F54]'
                  }`}
                >
                  {isInStock
                    ? `In Stock (${product.stockCount} available)`
                    : 'Currently Unavailable'}
                </span>
              </div>
            </div>

            {/* Variants / Shades */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase tracking-[0.12em] text-[#6E5D55]">
                    Selection
                  </span>
                  <span className="font-medium text-[#2C1E18]">
                    {selectedVariant?.label}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = variant.id === selectedVariantId;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`px-3 py-2 text-xs font-medium border flex items-center gap-2 transition-colors ${
                          active
                            ? 'border-[#2C1E18] bg-[#FAF7F2] text-[#2C1E18]'
                            : 'border-[#2C1E18]/15 text-[#6E5D55] hover:border-[#2C1E18]/40'
                        } ${!variant.inStock ? 'opacity-50 line-through' : ''}`}
                      >
                        {variant.colorHex && (
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-[#2C1E18]/20 shrink-0"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                        )}
                        <span>{variant.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Add to Cart + Wishlist */}
            <div className="space-y-3 pt-2">
              <div className="flex items-stretch gap-3">
                <div className="flex items-center border border-[#2C1E18]/20 bg-[#FAF7F2]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-11 h-12 flex items-center justify-center text-[#2C1E18] hover:bg-[#F3ECE3] transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stockCount || 10, q + 1))
                    }
                    aria-label="Increase quantity"
                    className="w-11 h-12 flex items-center justify-center text-[#2C1E18] hover:bg-[#F3ECE3] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!isInStock}
                  onClick={handleAdd}
                  className="flex-1 h-12 px-6 bg-[#2C1E18] hover:bg-[#944F54] disabled:bg-[#6E5D55]/50 text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 transition-colors"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : isInStock ? (
                    <span>
                      Add to Bag · ${(unitPrice * quantity).toFixed(2)}
                    </span>
                  ) : (
                    <span>Out of Stock</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`w-12 h-12 border flex items-center justify-center transition-colors ${
                    isWishlisted
                      ? 'border-[#944F54] bg-[#F4E3E4]/60 text-[#944F54]'
                      : 'border-[#2C1E18]/20 text-[#2C1E18] hover:border-[#2C1E18]'
                  }`}
                >
                  <Heart
                    className="w-4 h-4"
                    fill={isWishlisted ? 'currentColor' : 'none'}
                  />
                </button>
              </div>
            </div>

            {/* Detail / Spec / Shipping Tabs */}
            <div className="pt-4 border-t border-[#2C1E18]/10">
              <div className="flex items-center gap-6 border-b border-[#2C1E18]/10">
                {(
                  [
                    { id: 'details', label: 'Description' },
                    { id: 'specs', label: 'Specifications' },
                    { id: 'shipping', label: 'Delivery' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`pb-2.5 text-xs uppercase tracking-[0.12em] font-medium transition-colors border-b-2 -mb-[1px] ${
                      activeTab === t.id
                        ? 'border-[#2C1E18] text-[#2C1E18]'
                        : 'border-transparent text-[#6E5D55] hover:text-[#2C1E18]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="pt-4 text-sm text-[#6E5D55] leading-relaxed">
                {activeTab === 'details' && <p>{product.description}</p>}

                {activeTab === 'specs' && (
                  <dl className="space-y-2.5">
                    {product.specifications.map((spec) => (
                      <div
                        key={spec.label}
                        className="flex justify-between gap-4 py-1.5 border-b border-[#2C1E18]/6 text-xs"
                      >
                        <dt className="font-medium text-[#2C1E18]">
                          {spec.label}
                        </dt>
                        <dd className="text-right text-[#6E5D55]">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {activeTab === 'shipping' && (
                  <div className="space-y-2.5 text-xs">
                    <p className="flex items-center gap-2 text-[#2C1E18]">
                      <Truck className="w-4 h-4 text-[#944F54]" />
                      <span>
                        Complimentary standard shipping on orders over $75.
                      </span>
                    </p>
                    <p className="flex items-center gap-2 text-[#2C1E18]">
                      <ShieldCheck className="w-4 h-4 text-[#7D8E7E]" />
                      <span>
                        30-day unopened return guarantee and gift wrapping options at checkout.
                      </span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <section className="mt-16 pt-12 border-t border-[#2C1E18]/10">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#6E5D55]">
                Pair With Your Routine
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2C1E18] mt-1">
                You May Also Love
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'shop', category: product.category })
              }
              className="text-xs font-semibold uppercase tracking-[0.12em] text-[#944F54] hover:text-[#2C1E18]"
            >
              More in {categoryMeta?.shortName} →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                isWishlisted={wishlist.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={(p) => onAddToCart(p, 1)}
                onQuickView={onQuickView}
                onOpenProduct={(slug) =>
                  onNavigate({ page: 'product', productSlug: slug })
                }
              />
            ))}
          </div>
        </section>

        {/* Recently Viewed */}
        {recentlyViewedProducts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#2C1E18]/10">
            <h2 className="font-serif text-2xl font-semibold text-[#2C1E18] mb-6">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recentlyViewedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  isWishlisted={wishlist.includes(item.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={(p) => onAddToCart(p, 1)}
                  onQuickView={onQuickView}
                  onOpenProduct={(slug) =>
                    onNavigate({ page: 'product', productSlug: slug })
                  }
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Purchase Bar (compact height <= 64px) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#2C1E18]/12 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#2C1E18] truncate">
            {product.name}
          </p>
          <p className="text-xs text-[#6E5D55] tabular-nums">
            ${unitPrice.toFixed(2)}
          </p>
        </div>
        <button
          type="button"
          disabled={!isInStock}
          onClick={handleAdd}
          className="px-5 py-2.5 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold tracking-[0.12em] uppercase shrink-0"
        >
          {addedFeedback ? 'Added ✓' : 'Add to Bag'}
        </button>
      </div>
    </div>
  );
};
