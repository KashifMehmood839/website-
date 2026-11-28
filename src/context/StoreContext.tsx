import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { CATEGORY_MAP, IMAGES } from '../data/categories';
import { PRODUCTS as BASE_PRODUCTS } from '../data/products';
import { CategorySlug, Product } from '../types/commerce';

export interface StoreSettings {
  announcementText: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  supportEmail: string;
  instagramHandle: string;
}

export interface ProductOverride {
  price?: number;
  originalPrice?: number | null;
  stockCount?: number;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  hidden?: boolean;
}

export interface CustomProductRecord {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  originalPrice?: number;
  stockCount: number;
  shortNote: string;
  description: string;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
}

const DEFAULT_SETTINGS: StoreSettings = {
  announcementText: 'Your everyday essentials, your everyday glow ✨',
  freeShippingThreshold: 75,
  standardShippingFee: 8,
  expressShippingFee: 18,
  supportEmail: 'concierge@beautyvibedaily.com',
  instagramHandle: '@beau.tyvibedaily',
};

interface StoreContextValue {
  products: Product[];
  allProductsUnfiltered: Product[];
  settings: StoreSettings;
  refreshStorefront: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  products: BASE_PRODUCTS,
  allProductsUnfiltered: BASE_PRODUCTS,
  settings: DEFAULT_SETTINGS,
  refreshStorefront: async () => {},
});

function mergeStorefrontCatalog(
  overrides: Record<string, ProductOverride>,
  customProducts: CustomProductRecord[]
): { visible: Product[]; all: Product[] } {
  const mappedCustom: Product[] = customProducts.map((cp) => {
    const catSlug = (
      cp.category in CATEGORY_MAP ? cp.category : 'makeup'
    ) as CategorySlug;
    const catImg = CATEGORY_MAP[catSlug]?.image ?? IMAGES.hero;
    const ov = overrides[cp.id];
    return {
      id: cp.id,
      slug: cp.slug,
      name: cp.name,
      brand: cp.brand,
      category: catSlug,
      subcategory: cp.subcategory,
      price: typeof ov?.price === 'number' ? ov.price : cp.price,
      originalPrice:
        ov?.originalPrice === null
          ? undefined
          : typeof ov?.originalPrice === 'number'
            ? ov.originalPrice
            : cp.originalPrice,
      isNew: typeof ov?.isNew === 'boolean' ? ov.isNew : cp.isNew,
      isBestseller:
        typeof ov?.isBestseller === 'boolean' ? ov.isBestseller : cp.isBestseller,
      isTrending:
        typeof ov?.isTrending === 'boolean' ? ov.isTrending : cp.isTrending,
      stockCount:
        typeof ov?.stockCount === 'number' ? ov.stockCount : cp.stockCount,
      demoRating: 5.0,
      demoReviewCount: 1,
      shortNote: cp.shortNote,
      description: cp.description,
      specifications: [
        { label: 'Department', value: CATEGORY_MAP[catSlug]?.name ?? cp.category },
        { label: 'Subcategory', value: cp.subcategory },
      ],
      image: catImg,
      galleryImages: [{ src: catImg, alt: cp.name }],
    };
  });

  const mergedBase: Product[] = BASE_PRODUCTS.map((p) => {
    const ov = overrides[p.id];
    if (!ov) return p;
    return {
      ...p,
      price: typeof ov.price === 'number' ? ov.price : p.price,
      originalPrice:
        ov.originalPrice === null
          ? undefined
          : typeof ov.originalPrice === 'number'
            ? ov.originalPrice
            : p.originalPrice,
      stockCount:
        typeof ov.stockCount === 'number' ? ov.stockCount : p.stockCount,
      isNew: typeof ov.isNew === 'boolean' ? ov.isNew : p.isNew,
      isBestseller:
        typeof ov.isBestseller === 'boolean' ? ov.isBestseller : p.isBestseller,
      isTrending:
        typeof ov.isTrending === 'boolean' ? ov.isTrending : p.isTrending,
    };
  });

  const all = [...mappedCustom, ...mergedBase];
  const visible = all.filter((p) => !overrides[p.id]?.hidden);
  return { visible, all };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [products, setProducts] = useState<Product[]>(BASE_PRODUCTS);
  const [allProducts, setAllProducts] = useState<Product[]>(BASE_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const data = (await res.json()) as {
        settings?: StoreSettings;
        productOverrides?: Record<string, ProductOverride>;
        customProducts?: CustomProductRecord[];
      };
      if (data.settings) setSettings(data.settings);
      const merged = mergeStorefrontCatalog(
        data.productOverrides ?? {},
        data.customProducts ?? []
      );
      setProducts(merged.visible);
      setAllProducts(merged.all);
    } catch {
      // Keep baseline catalog if offline
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  return (
    <StoreContext.Provider
      value={{
        products,
        allProductsUnfiltered: allProducts,
        settings,
        refreshStorefront,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  return useContext(StoreContext);
}
