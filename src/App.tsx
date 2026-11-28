/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AccountModal,
  CartDrawer,
  InfoModal,
  QuickViewModal,
  SearchModal,
  WishlistDrawer,
} from './components/DrawersAndModals';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HomeSections } from './components/HomeSections';
import { Navbar } from './components/Navbar';
import { OwnerLedgerView } from './components/OwnerLedgerView';
import { ProductDetailView } from './components/ProductDetailView';
import { ShopView } from './components/ShopView';
import { StoreProvider, useStore } from './context/StoreContext';
import { localCommerceGateway } from './services/commerceAdapter';
import {
  ActiveRoute,
  CartItem,
  CustomerCheckoutForm,
  DemoOrderRecord,
  Product,
} from './types/commerce';

function AppShell() {
  const { products, refreshStorefront } = useStore();

  const [route, setRoute] = useState<ActiveRoute>(() => {
    if (
      typeof window !== 'undefined' &&
      (window.location.hash === '#owner' ||
        window.location.hash === '#owner-ledger' ||
        window.location.hash === '#admin')
    ) {
      return { page: 'owner-ledger' };
    }
    return { page: 'home' };
  });
  const [cart, setCart] = useState<CartItem[]>(() =>
    localCommerceGateway.loadCart()
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    localCommerceGateway.loadWishlist()
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    localCommerceGateway.loadRecentlyViewed()
  );
  const [orders, setOrders] = useState<DemoOrderRecord[]>(() =>
    localCommerceGateway.loadOrders()
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [policyTitle, setPolicyTitle] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const collectionsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    localCommerceGateway.saveCart(cart);
  }, [cart]);

  useEffect(() => {
    localCommerceGateway.saveWishlist(wishlist);
  }, [wishlist]);

  useEffect(() => {
    const onHashChange = () => {
      if (
        window.location.hash === '#owner' ||
        window.location.hash === '#owner-ledger' ||
        window.location.hash === '#admin'
      ) {
        setRoute({ page: 'owner-ledger' });
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setRoute({ page: 'owner-ledger' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const navigate = (nextRoute: ActiveRoute) => {
    setRoute(nextRoute);
    if (nextRoute.page === 'owner-ledger') {
      window.history.replaceState(null, '', '#owner-ledger');
    } else if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (nextRoute.page === 'product') {
      const product = products.find((p) => p.slug === nextRoute.productSlug);
      if (product) {
        setRecentlyViewed(localCommerceGateway.recordRecentlyViewed(product.id));
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    quantity = 1,
    variantId?: string,
    variantLabel?: string
  ) => {
    const resolvedVariant =
      variantId ?? product.variants?.find((v) => v.inStock)?.id;
    const resolvedLabel =
      variantLabel ??
      product.variants?.find((v) => v.id === resolvedVariant)?.label;
    const key = `${product.id}::${resolvedVariant ?? 'default'}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: resolvedVariant,
          variantLabel: resolvedLabel,
          quantity,
        },
      ];
    });

    setCartOpen(true);
    showToast(`Added ${product.name} to bag`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev];
      const prod = products.find((p) => p.id === productId);
      if (prod) {
        showToast(
          exists
            ? `Removed ${prod.name} from favorites`
            : `Saved ${prod.name} to favorites`
        );
      }
      return next;
    });
  };

  const handleSubmitOrder = async (customer: CustomerCheckoutForm) => {
    const record = await localCommerceGateway.submitStoreOrder(customer, cart);
    setOrders(localCommerceGateway.loadOrders());
    setCart([]);
    await refreshStorefront();
    return record;
  };

  const handleExploreCollections = () => {
    if (route.page !== 'home') {
      setRoute({ page: 'home' });
      window.setTimeout(() => {
        collectionsRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      collectionsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#2C1E18]">
      <Navbar
        activeRoute={route}
        onNavigate={navigate}
        cartCount={totalBagCount}
        wishlistCount={wishlist.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {route.page === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <HeroSection
                onNavigate={navigate}
                onExploreCollections={handleExploreCollections}
              />
              <HomeSections
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onQuickView={setQuickViewProduct}
                onNavigate={navigate}
                collectionsRef={collectionsRef}
              />
            </motion.div>
          )}

          {route.page === 'shop' && (
            <motion.div
              key={`shop-${route.category ?? 'all'}-${route.collectionId ?? ''}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ShopView
                initialCategory={route.category}
                initialCollectionId={route.collectionId}
                initialQuery={route.query}
                wishlist={wishlist}
                recentlyViewedIds={recentlyViewed}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={(p) => handleAddToCart(p, 1)}
                onQuickView={setQuickViewProduct}
                onNavigate={navigate}
              />
            </motion.div>
          )}

          {route.page === 'product' && (
            <motion.div
              key={`product-${route.productSlug}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ProductDetailView
                productSlug={route.productSlug}
                wishlist={wishlist}
                recentlyViewedIds={recentlyViewed}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onQuickView={setQuickViewProduct}
                onNavigate={navigate}
              />
            </motion.div>
          )}

          {route.page === 'owner-ledger' && (
            <motion.div
              key="owner-ledger"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <OwnerLedgerView onNavigate={navigate} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} onOpenPolicy={setPolicyTitle} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onSubmitOrder={handleSubmitOrder}
        onNavigate={navigate}
      />

      <WishlistDrawer
        open={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        wishlist={wishlist}
        onToggleWishlist={handleToggleWishlist}
        onMoveToBag={(product) => {
          setWishlistOpen(false);
          handleAddToCart(product, 1);
        }}
        onNavigate={navigate}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        onOpenFullProduct={(slug) =>
          navigate({ page: 'product', productSlug: slug })
        }
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        orders={orders}
        onOpenOwnerPortal={() => navigate({ page: 'owner-ledger' })}
      />

      <InfoModal title={policyTitle} onClose={() => setPolicyTitle(null)} />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-16 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#2C1E18] text-[#FAF7F2] px-4 py-2.5 shadow-xl flex items-center gap-2 text-xs font-medium whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 text-[#EEDADB]" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
