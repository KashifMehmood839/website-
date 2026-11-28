export type CategorySlug =
  | 'skincare'
  | 'makeup'
  | 'hair-care'
  | 'fragrance'
  | 'body-care'
  | 'beauty-accessories'
  | 'jewelry'
  | 'beauty-tools'
  | 'bath-self-care'
  | 'gift-sets';

export interface CategoryDefinition {
  slug: CategorySlug;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  imageFocus?: string;
  subcategories: string[];
}

export interface ProductVariant {
  id: string;
  label: string;
  colorHex?: string;
  priceDelta?: number;
  inStock: boolean;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategorySlug;
  subcategory: string;
  price: number;
  originalPrice?: number;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  stockCount: number;
  demoRating: number;
  demoReviewCount: number;
  shortNote: string;
  description: string;
  specifications: ProductSpec[];
  variants?: ProductVariant[];
  image: string;
  imageFocus?: string;
  galleryImages: {
    src: string;
    alt: string;
    focus?: string;
  }[];
  collectionTags?: string[];
}

export interface CartItem {
  key: string;
  productId: string;
  variantId?: string;
  variantLabel?: string;
  quantity: number;
}

export interface FeaturedCollection {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  productIds: string[];
  accentTone: 'blush' | 'sage' | 'champagne' | 'beige';
}

export interface DemoReview {
  id: string;
  author: string;
  location: string;
  productName: string;
  productId: string;
  rating: number;
  quote: string;
  dateLabel: string;
}

export type CustomerPaymentMethod = 'cod' | 'bank-transfer';

export interface CustomerCheckoutForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  shippingMethod: 'standard' | 'express';
  paymentMethod: CustomerPaymentMethod;
  notes?: string;
}

export interface DemoOrderRecord {
  orderNumber: string;
  createdAt: string;
  customer: CustomerCheckoutForm;
  items: {
    productId: string;
    name: string;
    variantLabel?: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: string;
}

export type ActiveRoute =
  | { page: 'home' }
  | {
      page: 'shop';
      category?: CategorySlug | 'all' | 'new-arrivals' | 'sale';
      collectionId?: string;
      query?: string;
    }
  | { page: 'product'; productSlug: string }
  | { page: 'owner-ledger' };
