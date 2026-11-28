import React from 'react';
import { Eye, Heart, Plus, Star } from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { Product } from '../types/commerce';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onOpenProduct: (slug: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onOpenProduct,
}) => {
  const categoryName = CATEGORY_MAP[product.category]?.shortName ?? product.category;
  const hasDiscount =
    typeof product.originalPrice === 'number' && product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) * 100
      )
    : 0;

  // Single editorial corner tag (max 1 tag per card, zero pill badge clutter)
  const cornerLabel = hasDiscount
    ? `Save ${discountPercent}%`
    : product.isNew
      ? 'New'
      : product.stockCount <= 0
        ? 'Sold Out'
        : null;

  return (
    <article className="group flex flex-col bg-white border border-[#2C1E18]/8 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(44,30,24,0.07)]">
      {/* Product Imagery (65-75% visual anchor) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3ECE3]">
        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B56B70]"
          aria-label={`View ${product.name}`}
        >
          <SafeImage
            src={product.image}
            alt={product.name}
            className={`w-full h-full object-cover ${product.imageFocus || 'object-center'} transition-transform duration-500 ease-out group-hover:scale-105`}
            containerClassName="w-full h-full"
            fallbackTitle={product.name}
          />
        </button>

        {cornerLabel && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold tracking-[0.1em] uppercase ${
              hasDiscount
                ? 'bg-[#944F54] text-white'
                : product.stockCount <= 0
                  ? 'bg-[#2C1E18] text-white'
                  : 'bg-[#FAF7F2]/95 text-[#2C1E18]'
            }`}
          >
            {cornerLabel}
          </span>
        )}

        {/* Top-Right Wishlist & Quick View */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 flex items-center justify-center bg-[#FAF7F2]/90 backdrop-blur-sm border border-[#2C1E18]/10 transition-colors ${
              isWishlisted
                ? 'text-[#944F54]'
                : 'text-[#2C1E18] hover:text-[#944F54]'
            }`}
          >
            <Heart
              className="w-4 h-4"
              strokeWidth={1.7}
              fill={isWishlisted ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-9 h-9 flex items-center justify-center bg-[#FAF7F2]/90 backdrop-blur-sm border border-[#2C1E18]/10 text-[#2C1E18] hover:text-[#944F54] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
          >
            <Eye className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>

        {/* Subtle Bottom Quick-Add Bar on Hover */}
        <div className="absolute inset-x-3 bottom-3 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 transition-all duration-200">
          <button
            type="button"
            disabled={product.stockCount <= 0}
            onClick={() => onAddToCart(product)}
            className="w-full py-2.5 px-3 bg-[#2C1E18]/95 hover:bg-[#944F54] disabled:bg-[#6E5D55]/60 text-[#FAF7F2] text-xs font-semibold tracking-[0.12em] uppercase flex items-center justify-center gap-1.5 transition-colors backdrop-blur-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{product.stockCount > 0 ? 'Add to Bag' : 'Out of Stock'}</span>
          </button>
        </div>
      </div>

      {/* Product Metadata (Consistent field order & baseline alignment) */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.1em] text-[#6E5D55]">
            <span className="truncate">
              {product.brand} · {categoryName}
            </span>
            <span
              className="inline-flex items-center gap-1 shrink-0 tabular-nums text-[#2C1E18]/80"
              title="Demo preview rating"
            >
              <Star className="w-3 h-3 fill-[#C4A470] text-[#C4A470]" />
              {product.demoRating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenProduct(product.slug)}
            className="mt-1.5 text-left block w-full group/title"
          >
            <h3 className="font-sans text-[15px] font-semibold text-[#2C1E18] group-hover/title:text-[#944F54] transition-colors line-clamp-1">
              {product.name}
            </h3>
          </button>

          <p className="mt-1 text-xs text-[#6E5D55] line-clamp-1">
            {product.shortNote}
          </p>
        </div>

        <div className="pt-2 border-t border-[#2C1E18]/6 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#2C1E18]">
              ${product.price.toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#6E5D55] line-through">
                ${product.originalPrice!.toFixed(2)}
              </span>
            )}
          </div>

          {product.variants && product.variants.some((v) => v.colorHex) && (
            <div className="flex items-center gap-1.5" aria-label="Available shades">
              {product.variants.slice(0, 4).map((v) =>
                v.colorHex ? (
                  <span
                    key={v.id}
                    title={v.label}
                    className="w-3 h-3 rounded-full border border-[#2C1E18]/15"
                    style={{ backgroundColor: v.colorHex }}
                  />
                ) : null
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
