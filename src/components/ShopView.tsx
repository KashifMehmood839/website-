import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { FEATURED_COLLECTIONS } from '../data/products';
import { ActiveRoute, CategorySlug, Product } from '../types/commerce';
import { ProductCard } from './ProductCard';

interface ShopViewProps {
  initialCategory?: CategorySlug | 'all' | 'new-arrivals' | 'sale';
  initialCollectionId?: string;
  initialQuery?: string;
  wishlist: string[];
  recentlyViewedIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onNavigate: (route: ActiveRoute) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';

export const ShopView: React.FC<ShopViewProps> = ({
  initialCategory = 'all',
  initialCollectionId,
  initialQuery = '',
  wishlist,
  recentlyViewedIds,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
  onNavigate,
}) => {
  const { products } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<
    CategorySlug | 'all' | 'new-arrivals' | 'sale'
  >(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [maxPrice, setMaxPrice] = useState<number>(160);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  useEffect(() => {
    setSelectedCategory(initialCategory);
    setSelectedSubcategory('all');
    setSearchTerm(initialQuery);
  }, [initialCategory, initialCollectionId, initialQuery]);

  const activeCollection = useMemo(
    () => FEATURED_COLLECTIONS.find((c) => c.id === initialCollectionId),
    [initialCollectionId]
  );

  const activeCategoryMeta =
    selectedCategory !== 'all' &&
    selectedCategory !== 'new-arrivals' &&
    selectedCategory !== 'sale'
      ? CATEGORY_MAP[selectedCategory]
      : undefined;

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (activeCollection) {
      list = list.filter((p) => activeCollection.productIds.includes(p.id));
    }

    if (selectedCategory === 'new-arrivals') {
      list = list.filter((p) => p.isNew);
    } else if (selectedCategory === 'sale') {
      list = list.filter(
        (p) => typeof p.originalPrice === 'number' && p.originalPrice > p.price
      );
    } else if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (selectedSubcategory !== 'all') {
      list = list.filter((p) => p.subcategory === selectedSubcategory);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.shortNote.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    list = list.filter((p) => p.price <= maxPrice);

    if (inStockOnly) {
      list = list.filter((p) => p.stockCount > 0);
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list.sort((a, b) => b.demoRating - a.demoRating);
        break;
      case 'newest':
        list.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
        break;
      default:
        list.sort(
          (a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller))
        );
        break;
    }

    return list;
  }, [
    products,
    activeCollection,
    selectedCategory,
    selectedSubcategory,
    searchTerm,
    maxPrice,
    inStockOnly,
    sortBy,
  ]);

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 4),
    [products, recentlyViewedIds]
  );

  const pageTitle = activeCollection
    ? activeCollection.title
    : activeCategoryMeta
      ? activeCategoryMeta.name
      : selectedCategory === 'new-arrivals'
        ? 'New Things You’ll Love'
        : selectedCategory === 'sale'
          ? 'Curated Sale Edit'
          : 'Shop All Beauty & Lifestyle';

  const pageDescription = activeCollection
    ? activeCollection.description
    : activeCategoryMeta
      ? activeCategoryMeta.description
      : 'Explore cosmetics, skincare, hair care, fragrances, jewelry, vanity accessories, and gift sets.';

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setSearchTerm('');
    setMaxPrice(160);
    setInStockOnly(false);
    setSortBy('featured');
    onNavigate({ page: 'shop', category: 'all' });
  };

  return (
    <div className="bg-[#FAF7F2] min-h-screen">
      {/* Editorial Collection Header */}
      <div className="bg-[#F3ECE3]/65 border-b border-[#2C1E18]/10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-14">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#6E5D55] hover:text-[#2C1E18] transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#2C1E18] tracking-[-0.01em]">
                {pageTitle}
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-[#6E5D55] leading-relaxed">
                {pageDescription}
              </p>
            </div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#6E5D55] tabular-nums shrink-0">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'Product' : 'Products'} Shown
            </p>
          </div>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <div className="border-b border-[#2C1E18]/10 bg-[#FAF7F2]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-3.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 min-w-max">
            {[
              { id: 'all', label: 'All Departments' },
              { id: 'new-arrivals', label: 'New Arrivals' },
              { id: 'sale', label: 'Sale' },
              ...CATEGORIES.map((c) => ({ id: c.slug, label: c.shortName })),
            ].map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(
                      tab.id as CategorySlug | 'all' | 'new-arrivals' | 'sale'
                    );
                    setSelectedSubcategory('all');
                  }}
                  className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                    active
                      ? 'bg-[#2C1E18] text-[#FAF7F2] border-[#2C1E18]'
                      : 'bg-white text-[#6E5D55] border-[#2C1E18]/12 hover:text-[#2C1E18] hover:border-[#2C1E18]/30'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Subcategory interactive filter row when a specific department is selected */}
          {activeCategoryMeta && (
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#2C1E18]/6 min-w-max">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#6E5D55] mr-1">
                Subcategories:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubcategory('all')}
                className={`px-2.5 py-1 text-xs transition-colors ${
                  selectedSubcategory === 'all'
                    ? 'text-[#944F54] font-semibold underline underline-offset-4'
                    : 'text-[#6E5D55] hover:text-[#2C1E18]'
                }`}
              >
                All {activeCategoryMeta.shortName}
              </button>
              {activeCategoryMeta.subcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubcategory(sub)}
                  className={`px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                    selectedSubcategory === sub
                      ? 'text-[#944F54] font-semibold underline underline-offset-4'
                      : 'text-[#6E5D55] hover:text-[#2C1E18]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Filter Toolbar + Grid */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-[#2C1E18]/10">
          {/* Search + Price Filter */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#6E5D55] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search shade, scent, product..."
                aria-label="Filter catalog by keyword"
                className="w-full pl-9 pr-8 py-2 bg-white border border-[#2C1E18]/15 text-sm text-[#2C1E18] placeholder:text-[#6E5D55]/70 focus:outline-none focus:border-[#B56B70]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search term"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E5D55] hover:text-[#2C1E18]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 bg-white border border-[#2C1E18]/12 px-3.5 py-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#6E5D55]" />
              <label
                htmlFor="price-range"
                className="text-xs text-[#6E5D55] whitespace-nowrap tabular-nums"
              >
                Max Price: <strong className="text-[#2C1E18]">${maxPrice}</strong>
              </label>
              <input
                id="price-range"
                type="range"
                min={20}
                max={160}
                step={5}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-24 sm:w-32 accent-[#944F54]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#2C1E18] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#944F54] w-4 h-4"
              />
              <span>In stock only</span>
            </label>
          </div>

          {/* Sort & Reset */}
          <div className="flex items-center justify-between sm:justify-end gap-3">
            {(selectedCategory !== 'all' ||
              selectedSubcategory !== 'all' ||
              searchTerm ||
              maxPrice < 160 ||
              inStockOnly ||
              activeCollection) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#944F54] hover:text-[#2C1E18] underline underline-offset-4 whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs text-[#6E5D55]">
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-white border border-[#2C1E18]/15 px-3 py-2 text-xs font-medium text-[#2C1E18] focus:outline-none focus:border-[#B56B70]"
              >
                <option value="featured">Featured Favorites</option>
                <option value="newest">Newest Drops</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#2C1E18]/10 px-6">
            <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
              No matching beauty finds
            </h2>
            <p className="mt-2 text-sm text-[#6E5D55] max-w-md mx-auto">
              Try widening your price filter, clearing your search keyword, or
              browsing all 10 beauty and lifestyle departments.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 px-6 py-3 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#944F54] transition-colors"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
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
        )}

        {/* Recently Viewed Products */}
        {recentlyViewedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#2C1E18]/10">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#6E5D55]">
                  Your Session History
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2C1E18] mt-1">
                  Recently Viewed
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recentlyViewedProducts.map((product) => (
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
          </section>
        )}
      </div>
    </div>
  );
};
