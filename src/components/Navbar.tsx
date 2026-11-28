import React, { useState } from 'react';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { CATEGORIES } from '../data/categories';
import { ActiveRoute, CategorySlug } from '../types/commerce';

interface NavbarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeRoute,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenSearch,
  onOpenAccount,
}) => {
  const { settings } = useStore();
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCatExpanded, setMobileCatExpanded] = useState<string | null>(null);

  const go = (route: ActiveRoute) => {
    setMegaOpen(false);
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const isNavActive = (slug?: CategorySlug | 'all' | 'new-arrivals' | 'sale') => {
    if (activeRoute.page === 'home' && !slug) return true;
    if (activeRoute.page === 'shop' && activeRoute.category === slug) return true;
    return false;
  };

  const primaryLinks: {
    label: string;
    route: ActiveRoute;
    match?: CategorySlug | 'all' | 'new-arrivals' | 'sale';
    hasDropdown?: boolean;
  }[] = [
    { label: 'Home', route: { page: 'home' } },
    { label: 'Shop All', route: { page: 'shop', category: 'all' }, match: 'all', hasDropdown: true },
    { label: 'Skincare', route: { page: 'shop', category: 'skincare' }, match: 'skincare' },
    { label: 'Makeup', route: { page: 'shop', category: 'makeup' }, match: 'makeup' },
    { label: 'Hair Care', route: { page: 'shop', category: 'hair-care' }, match: 'hair-care' },
    { label: 'Fragrance', route: { page: 'shop', category: 'fragrance' }, match: 'fragrance' },
    { label: 'Accessories', route: { page: 'shop', category: 'beauty-accessories' }, match: 'beauty-accessories' },
    { label: 'New Arrivals', route: { page: 'shop', category: 'new-arrivals' }, match: 'new-arrivals' },
    { label: 'Sale', route: { page: 'shop', category: 'sale' }, match: 'sale' },
  ];

  return (
    <div className="sticky top-0 z-40">
      {showAnnouncement && (
        <div className="relative bg-[#2C1E18] text-[#FAF7F2] h-8 px-8 flex items-center justify-center text-xs tracking-wide">
          <p className="truncate font-medium">
            {settings.announcementText}
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#FAF7F2]/70 hover:text-[#FAF7F2] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header
        className="bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#2C1E18]/10 relative"
        onMouseLeave={() => setMegaOpen(false)}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-14 sm:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Mobile menu trigger + Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden p-2 -ml-2 text-[#2C1E18] hover:text-[#B56B70] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => go({ page: 'home' })}
              className="font-serif text-lg sm:text-2xl font-semibold tracking-[0.06em] text-[#2C1E18] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B56B70]"
            >
              BEAUTY VIBE DAILY
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary categories"
            className="hidden xl:flex items-center gap-5 2xl:gap-6 text-[13px] font-medium text-[#6E5D55]"
          >
            {primaryLinks.map((item) => {
              const active = isNavActive(item.match);
              return (
                <button
                  key={item.label}
                  type="button"
                  onMouseEnter={() => {
                    if (item.hasDropdown) setMegaOpen(true);
                  }}
                  onClick={() => go(item.route)}
                  className={`group relative py-2 whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors ${
                    item.match === 'sale'
                      ? 'text-[#944F54] hover:text-[#2C1E18]'
                      : active
                        ? 'text-[#2C1E18]'
                        : 'hover:text-[#2C1E18]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.hasDropdown && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        megaOpen ? 'rotate-180' : ''
                      }`}
                    />
                  )}
                  <span
                    className={`absolute bottom-0.5 left-0 right-0 h-[1.5px] bg-[#B56B70] transition-transform duration-200 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search products"
              className="p-2 text-[#2C1E18] hover:text-[#B56B70] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Wishlist (${wishlistCount} items)`}
              className="relative p-2 text-[#2C1E18] hover:text-[#B56B70] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.7} />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#B56B70] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Account and Owner Portal"
              className="flex p-2 text-[#2C1E18] hover:text-[#B56B70] transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative pl-2 pr-3 py-1.5 ml-1 flex items-center gap-2 text-[#2C1E18] hover:text-[#B56B70] transition-colors min-h-[40px]"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.7} />
              <span className="text-xs font-semibold tabular-nums whitespace-nowrap">
                Bag ({cartCount})
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Dropdown */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="hidden xl:block absolute left-0 right-0 top-full bg-[#FAF7F2] border-b border-[#2C1E18]/12 shadow-[0_18px_40px_rgba(44,30,24,0.08)]"
            >
              <div className="max-w-[1440px] mx-auto px-10 py-8">
                <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#2C1E18]/8">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#6E5D55]">
                    All 10 Departments · Curated Beauty & Lifestyle
                  </p>
                  <button
                    type="button"
                    onClick={() => go({ page: 'shop', category: 'all' })}
                    className="text-xs font-semibold text-[#944F54] hover:text-[#2C1E18] transition-colors"
                  >
                    Browse Full Catalog →
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-x-8 gap-y-6">
                  {CATEGORIES.map((cat) => (
                    <div key={cat.slug} className="space-y-2">
                      <button
                        type="button"
                        onClick={() => go({ page: 'shop', category: cat.slug })}
                        className="font-serif text-base font-semibold text-[#2C1E18] hover:text-[#B56B70] transition-colors text-left block"
                      >
                        {cat.name}
                      </button>
                      <ul className="space-y-1">
                        {cat.subcategories.slice(0, 5).map((sub) => (
                          <li key={sub}>
                            <button
                              type="button"
                              onClick={() =>
                                go({ page: 'shop', category: cat.slug, query: sub })
                              }
                              className="text-xs text-[#6E5D55] hover:text-[#2C1E18] transition-colors text-left"
                            >
                              {sub}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Animated Drawer Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="xl:hidden bg-[#FAF7F2] border-t border-[#2C1E18]/10 overflow-hidden max-h-[80vh] overflow-y-auto"
            >
              <div className="px-5 py-6 space-y-5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => go({ page: 'shop', category: 'all' })}
                    className="py-2.5 px-3 bg-[#2C1E18] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase text-center"
                  >
                    Shop All
                  </button>
                  <button
                    type="button"
                    onClick={() => go({ page: 'shop', category: 'new-arrivals' })}
                    className="py-2.5 px-3 bg-[#F3ECE3] text-[#2C1E18] text-xs font-medium tracking-wider uppercase text-center"
                  >
                    New Arrivals
                  </button>
                  <button
                    type="button"
                    onClick={() => go({ page: 'shop', category: 'sale' })}
                    className="py-2.5 px-3 bg-[#F4E3E4] text-[#944F54] text-xs font-medium tracking-wider uppercase text-center"
                  >
                    Sale Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAccount();
                    }}
                    className="py-2.5 px-3 border border-[#2C1E18]/15 text-[#2C1E18] text-xs font-medium tracking-wider uppercase text-center"
                  >
                    Saved Orders
                  </button>
                </div>

                <div className="divide-y divide-[#2C1E18]/8 border-t border-[#2C1E18]/8">
                  {CATEGORIES.map((cat) => {
                    const expanded = mobileCatExpanded === cat.slug;
                    return (
                      <div key={cat.slug} className="py-3">
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => go({ page: 'shop', category: cat.slug })}
                            className="font-serif text-lg font-medium text-[#2C1E18] text-left"
                          >
                            {cat.name}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMobileCatExpanded(expanded ? null : cat.slug)
                            }
                            aria-label={`Toggle ${cat.name} subcategories`}
                            className="p-2 text-[#6E5D55]"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${
                                expanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>
                        {expanded && (
                          <div className="mt-2 pl-2 grid grid-cols-2 gap-1.5">
                            {cat.subcategories.map((sub) => (
                              <button
                                key={sub}
                                type="button"
                                onClick={() =>
                                  go({
                                    page: 'shop',
                                    category: cat.slug,
                                    query: sub,
                                  })
                                }
                                className="text-left text-xs text-[#6E5D55] py-1 hover:text-[#2C1E18]"
                              >
                                {sub}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
};
