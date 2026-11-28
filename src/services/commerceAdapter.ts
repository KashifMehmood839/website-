import { PRODUCTS } from '../data/products';
import {
  CartItem,
  CustomerCheckoutForm,
  DemoOrderRecord,
  Product,
} from '../types/commerce';

const STORAGE_KEYS = {
  CART: 'bvd_cart_v1',
  WISHLIST: 'bvd_wishlist_v1',
  RECENTLY_VIEWED: 'bvd_recent_v1',
  DEMO_ORDERS: 'bvd_demo_orders_v1',
  NEWSLETTER: 'bvd_newsletter_v1',
} as const;

export const FREE_SHIPPING_THRESHOLD = 75;
export const STANDARD_SHIPPING_FEE = 8;
export const EXPRESS_SHIPPING_FEE = 18;

export interface CommerceGateway {
  loadCart(): CartItem[];
  saveCart(items: CartItem[]): void;
  loadWishlist(): string[];
  saveWishlist(ids: string[]): void;
  loadRecentlyViewed(): string[];
  recordRecentlyViewed(productId: string): string[];
  loadOrders(): DemoOrderRecord[];
  submitStoreOrder(
    customer: CustomerCheckoutForm,
    cartItems: CartItem[]
  ): Promise<DemoOrderRecord>;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function getEffectivePrice(product: Product, variantId?: string): number {
  if (!variantId || !product.variants) return product.price;
  const found = product.variants.find((v) => v.id === variantId);
  return Math.max(1, product.price + (found?.priceDelta ?? 0));
}

export function calculateSubtotal(
  items: CartItem[],
  catalog: Product[] = PRODUCTS
): number {
  return items.reduce((sum, item) => {
    const product = catalog.find((p) => p.id === item.productId);
    if (!product) return sum;
    return sum + getEffectivePrice(product, item.variantId) * item.quantity;
  }, 0);
}

export function calculateShipping(
  subtotal: number,
  method: 'standard' | 'express',
  rates?: {
    freeShippingThreshold?: number;
    standardShippingFee?: number;
    expressShippingFee?: number;
  }
): number {
  if (subtotal <= 0) return 0;
  const expressFee = rates?.expressShippingFee ?? EXPRESS_SHIPPING_FEE;
  const standardFee = rates?.standardShippingFee ?? STANDARD_SHIPPING_FEE;
  const freeThreshold = rates?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;
  if (method === 'express') return expressFee;
  return subtotal >= freeThreshold ? 0 : standardFee;
}

export const localCommerceGateway: CommerceGateway = {
  loadCart() {
    return safeRead<CartItem[]>(STORAGE_KEYS.CART, []);
  },
  saveCart(items) {
    safeWrite(STORAGE_KEYS.CART, items);
  },
  loadWishlist() {
    return safeRead<string[]>(STORAGE_KEYS.WISHLIST, []);
  },
  saveWishlist(ids) {
    safeWrite(STORAGE_KEYS.WISHLIST, ids);
  },
  loadRecentlyViewed() {
    return safeRead<string[]>(STORAGE_KEYS.RECENTLY_VIEWED, []);
  },
  recordRecentlyViewed(productId) {
    const existing = safeRead<string[]>(STORAGE_KEYS.RECENTLY_VIEWED, []);
    const updated = [
      productId,
      ...existing.filter((id) => id !== productId),
    ].slice(0, 8);
    safeWrite(STORAGE_KEYS.RECENTLY_VIEWED, updated);
    return updated;
  },
  loadOrders() {
    return safeRead<DemoOrderRecord[]>(STORAGE_KEYS.DEMO_ORDERS, []);
  },
  async submitStoreOrder(customer, cartItems) {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer,
        paymentMethod: customer.paymentMethod,
        items: cartItems.map((ci) => ({
          productId: ci.productId,
          variantId: ci.variantId,
          quantity: ci.quantity,
        })),
      }),
    });

    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(errData.error || 'Could not submit order to server.');
    }

    const data = (await response.json()) as {
      order: {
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
        orderStatus: string;
        paymentStatus: string;
      };
    };

    const record: DemoOrderRecord = {
      orderNumber: data.order.orderNumber,
      createdAt: data.order.createdAt,
      customer,
      items: data.order.items,
      subtotal: data.order.subtotal,
      shippingFee: data.order.shippingFee,
      total: data.order.total,
      status: `Order Confirmed (${data.order.paymentStatus} · ${data.order.orderStatus})`,
    };

    const history = safeRead<DemoOrderRecord[]>(STORAGE_KEYS.DEMO_ORDERS, []);
    safeWrite(STORAGE_KEYS.DEMO_ORDERS, [record, ...history].slice(0, 10));
    return record;
  },
};

export function saveNewsletterSubscriber(email: string): void {
  const existing = safeRead<string[]>(STORAGE_KEYS.NEWSLETTER, []);
  if (!existing.includes(email.toLowerCase())) {
    safeWrite(STORAGE_KEYS.NEWSLETTER, [...existing, email.toLowerCase()]);
  }
  fetch('/api/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  }).catch(() => {});
}
