import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  CATALOG_PRICING,
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from './src/data/catalogPricing.js';

dotenv.config();

type PaymentMethod = 'cod' | 'bank-transfer' | 'instagram-dm' | 'cash-counter';
type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
type OrderStatus = 'New' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';

interface StoredOrderItem {
  productId: string;
  name: string;
  category: string;
  variantId?: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface StoredOrder {
  orderNumber: string;
  createdAt: string;
  channel: 'Online Store' | 'Instagram DM / Manual';
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
    shippingMethod: 'standard' | 'express';
    notes?: string;
  };
  items: StoredOrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
}

interface StoredExpense {
  id: string;
  date: string;
  category:
    | 'Inventory Restock'
    | 'Packaging & Boxes'
    | 'Courier & Shipping'
    | 'Marketing & Ads'
    | 'Other';
  description: string;
  amount: number;
  createdAt: string;
}

interface AdminProductOverride {
  price?: number;
  originalPrice?: number | null;
  stockCount?: number;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  hidden?: boolean;
}

interface AdminCustomProduct {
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
  createdAt: string;
}

interface StoreSettings {
  announcementText: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  supportEmail: string;
  instagramHandle: string;
}

interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

interface LedgerStore {
  ownerCredentialHash: string | null;
  orders: StoredOrder[];
  expenses: StoredExpense[];
  productOverrides: Record<string, AdminProductOverride>;
  customProducts: AdminCustomProduct[];
  subscribers: NewsletterSubscriber[];
  settings: StoreSettings;
}

const DEFAULT_SETTINGS: StoreSettings = {
  announcementText: 'Your everyday essentials, your everyday glow ✨',
  freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  standardShippingFee: STANDARD_SHIPPING_FEE,
  expressShippingFee: EXPRESS_SHIPPING_FEE,
  supportEmail: 'concierge@beautyvibedaily.com',
  instagramHandle: '@beau.tyvibedaily',
};

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = IS_VERCEL
  ? path.resolve('/tmp', 'beauty-vibe-data')
  : path.resolve(process.cwd(), 'data');
const LEDGER_FILE = path.resolve(DATA_DIR, 'ledger.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  (IS_VERCEL
    ? crypto
        .createHmac('sha256', 'beauty-vibe-vercel-session')
        .update(
          process.env.OWNER_PASSCODE ||
            process.env.VERCEL_PROJECT_PRODUCTION_URL ||
            'bvd-serverless-fallback'
        )
        .digest('hex')
    : crypto.randomBytes(32).toString('hex'));
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

let writeQueue = Promise.resolve();

async function ensureStore(): Promise<LedgerStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(LEDGER_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LedgerStore>;
    return {
      ownerCredentialHash: parsed.ownerCredentialHash ?? null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      productOverrides:
        parsed.productOverrides && typeof parsed.productOverrides === 'object'
          ? parsed.productOverrides
          : {},
      customProducts: Array.isArray(parsed.customProducts)
        ? parsed.customProducts
        : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    const initial: LedgerStore = {
      ownerCredentialHash: null,
      orders: [],
      expenses: [],
      productOverrides: {},
      customProducts: [],
      subscribers: [],
      settings: { ...DEFAULT_SETTINGS },
    };
    await writeStoreAtomic(initial);
    return initial;
  }
}

async function writeStoreAtomic(store: LedgerStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${LEDGER_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmpFile, LEDGER_FILE);
}

function mutateStore<T>(fn: (store: LedgerStore) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
    const store = await ensureStore();
    const result = await fn(store);
    await writeStoreAtomic(store);
    return result;
  });
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      parsed.role === 'owner' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  return authHeader.slice(7).trim();
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

function sanitizeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getRangeCutoff(range: string | undefined): number {
  const now = Date.now();
  if (range === 'today') {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  if (range === '7d') return now - 7 * 24 * 60 * 60 * 1000;
  if (range === '30d') return now - 30 * 24 * 60 * 60 * 1000;
  return 0;
}

function resolveCatalogItem(
  store: LedgerStore,
  productId: string
): {
  id: string;
  name: string;
  category: string;
  price: number;
  variants?: { id: string; label: string; priceDelta?: number }[];
} | null {
  const base = CATALOG_PRICING.find((p) => p.id === productId);
  if (base) {
    const ov = store.productOverrides[productId];
    if (ov?.hidden) return null;
    return {
      ...base,
      price: typeof ov?.price === 'number' ? ov.price : base.price,
    };
  }
  const custom = store.customProducts.find((c) => c.id === productId);
  if (custom) {
    const ov = store.productOverrides[custom.id];
    if (ov?.hidden) return null;
    return {
      id: custom.id,
      name: custom.name,
      category: custom.category,
      price: typeof ov?.price === 'number' ? ov.price : custom.price,
    };
  }
  return null;
}

export async function createApiApp() {
  await ensureStore();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public storefront config & live admin product adjustments
  app.get('/api/storefront', async (_req, res) => {
    const store = await ensureStore();
    res.json({
      settings: store.settings,
      productOverrides: store.productOverrides,
      customProducts: store.customProducts,
    });
  });

  // Public newsletter subscription
  app.post('/api/newsletter', async (req, res) => {
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    await mutateStore((store) => {
      if (!store.subscribers.some((s) => s.email === email)) {
        store.subscribers.unshift({
          email,
          subscribedAt: new Date().toISOString(),
        });
      }
    });
    res.status(201).json({ ok: true });
  });

  // Public customer checkout endpoint (server computes authoritative prices + updates stock)
  app.post('/api/orders', async (req, res) => {
    try {
      const body = req.body as {
        customer?: Partial<StoredOrder['customer']>;
        items?: { productId?: string; variantId?: string; quantity?: number }[];
        paymentMethod?: PaymentMethod;
      };

      const customer = body.customer;
      if (
        !customer ||
        typeof customer.fullName !== 'string' ||
        !customer.fullName.trim() ||
        typeof customer.email !== 'string' ||
        !customer.email.includes('@') ||
        typeof customer.phone !== 'string' ||
        !customer.phone.trim() ||
        typeof customer.address !== 'string' ||
        !customer.address.trim() ||
        typeof customer.city !== 'string' ||
        !customer.city.trim() ||
        typeof customer.postalCode !== 'string' ||
        !customer.postalCode.trim()
      ) {
        res.status(400).json({ error: 'All shipping fields are required.' });
        return;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Shopping bag cannot be empty.' });
        return;
      }

      const orderRecord = await mutateStore((store) => {
        const resolvedItems: StoredOrderItem[] = [];
        for (const rawItem of body.items!) {
          if (!rawItem.productId) continue;
          const catalogItem = resolveCatalogItem(store, rawItem.productId);
          if (!catalogItem) {
            throw new Error('INVALID_PRODUCT');
          }
          const qty = Math.min(
            20,
            Math.max(1, Math.floor(Number(rawItem.quantity) || 1))
          );
          const variant = rawItem.variantId
            ? catalogItem.variants?.find((v) => v.id === rawItem.variantId)
            : undefined;
          const unitPrice = Math.max(
            1,
            catalogItem.price + (variant?.priceDelta ?? 0)
          );
          resolvedItems.push({
            productId: catalogItem.id,
            name: catalogItem.name,
            category: catalogItem.category,
            variantId: variant?.id,
            variantLabel: variant?.label,
            quantity: qty,
            unitPrice,
            lineTotal: unitPrice * qty,
          });

          // Decrement tracked stock override if set, or initialize from baseline
          const existingOv = store.productOverrides[catalogItem.id] ?? {};
          if (typeof existingOv.stockCount === 'number') {
            existingOv.stockCount = Math.max(0, existingOv.stockCount - qty);
            store.productOverrides[catalogItem.id] = existingOv;
          } else {
            const custom = store.customProducts.find(
              (c) => c.id === catalogItem.id
            );
            if (custom) {
              custom.stockCount = Math.max(0, custom.stockCount - qty);
            }
          }
        }

        if (resolvedItems.length === 0) {
          throw new Error('EMPTY_ITEMS');
        }

        const subtotal = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);
        const shippingMethod =
          customer.shippingMethod === 'express' ? 'express' : 'standard';
        const shippingFee =
          shippingMethod === 'express'
            ? store.settings.expressShippingFee
            : subtotal >= store.settings.freeShippingThreshold
              ? 0
              : store.settings.standardShippingFee;
        const total = subtotal + shippingFee;

        const allowedPaymentMethods: PaymentMethod[] = [
          'cod',
          'bank-transfer',
          'instagram-dm',
          'cash-counter',
        ];
        const paymentMethod: PaymentMethod = allowedPaymentMethods.includes(
          body.paymentMethod as PaymentMethod
        )
          ? (body.paymentMethod as PaymentMethod)
          : 'cod';

        let orderNumber = `BVD-${Math.floor(1000 + Math.random() * 9000)}`;
        while (store.orders.some((o) => o.orderNumber === orderNumber)) {
          orderNumber = `BVD-${Math.floor(1000 + Math.random() * 9000)}`;
        }
        const newOrder: StoredOrder = {
          orderNumber,
          createdAt: new Date().toISOString(),
          channel: 'Online Store',
          customer: {
            fullName: customer.fullName!.trim().slice(0, 120),
            email: customer.email!.trim().slice(0, 140),
            phone: customer.phone!.trim().slice(0, 40),
            address: customer.address!.trim().slice(0, 240),
            city: customer.city!.trim().slice(0, 80),
            postalCode: customer.postalCode!.trim().slice(0, 24),
            country: (customer.country || 'United States').trim().slice(0, 80),
            shippingMethod,
            notes: customer.notes?.trim().slice(0, 300),
          },
          items: resolvedItems,
          subtotal,
          shippingFee,
          discount: 0,
          total,
          paymentMethod,
          paymentStatus: 'Pending',
          orderStatus: 'New',
        };
        store.orders.unshift(newOrder);
        return newOrder;
      });

      res.status(201).json({ order: orderRecord });
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_PRODUCT') {
        res.status(400).json({ error: 'Invalid product in order.' });
        return;
      }
      if (err instanceof Error && err.message === 'EMPTY_ITEMS') {
        res.status(400).json({ error: 'No valid products found in order.' });
        return;
      }
      res.status(500).json({ error: 'Unable to record order.' });
    }
  });

  // =========================================================================
  // OWNER AUTHENTICATION ROUTES
  // =========================================================================
  app.get('/api/owner/status', async (req, res) => {
    const store = await ensureStore();
    const envConfigured = Boolean(process.env.OWNER_PASSCODE?.trim());
    const claimed = Boolean(store.ownerCredentialHash);
    const authenticated = verifySessionToken(extractBearerToken(req));
    res.json({ envConfigured, claimed, authenticated });
  });

  app.post('/api/owner/setup', async (req, res) => {
    const envPasscode = process.env.OWNER_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'Owner passcode is managed by environment secrets.',
      });
      return;
    }

    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res
        .status(400)
        .json({ error: 'Choose an owner password of 6 to 128 characters.' });
      return;
    }

    const outcome = await mutateStore((store) => {
      if (store.ownerCredentialHash) {
        return { alreadyClaimed: true as const };
      }
      store.ownerCredentialHash = hashPassword(password);
      return { alreadyClaimed: false as const };
    });

    if (outcome.alreadyClaimed) {
      res.status(403).json({ error: 'Owner vault has already been claimed.' });
      return;
    }

    const token = signSessionToken();
    res.status(201).json({ token, expiresInMs: TOKEN_TTL_MS });
  });

  app.post('/api/owner/login', async (req, res) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.resetAt > now && attempt.count >= 8) {
      res.status(429).json({
        error: 'Too many login attempts. Please wait a few minutes.',
      });
      return;
    }

    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const store = await ensureStore();
    const envPasscode = process.env.OWNER_PASSCODE?.trim();

    let valid = false;
    if (envPasscode) {
      valid = verifyEnvPasscode(password, envPasscode);
    } else if (store.ownerCredentialHash) {
      valid = verifyPasswordHash(password, store.ownerCredentialHash);
    } else {
      res.status(400).json({
        error: 'Owner password not set up yet. Please claim the vault first.',
      });
      return;
    }

    if (!valid) {
      const nextCount =
        attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
      loginAttempts.set(ip, {
        count: nextCount,
        resetAt: now + 5 * 60 * 1000,
      });
      res.status(401).json({ error: 'Incorrect owner password.' });
      return;
    }

    loginAttempts.delete(ip);
    const token = signSessionToken();
    res.json({ token, expiresInMs: TOKEN_TTL_MS });
  });

  app.post('/api/owner/change-password', requireOwnerAuth, async (req, res) => {
    if (process.env.OWNER_PASSCODE?.trim()) {
      res.status(403).json({
        error: 'Passcode is controlled via OWNER_PASSCODE environment secret.',
      });
      return;
    }
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({
        error: 'New password must be between 6 and 128 characters.',
      });
      return;
    }
    await mutateStore((store) => {
      store.ownerCredentialHash = hashPassword(newPassword);
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // OWNER-ONLY PROTECTED LEDGER, INVENTORY, CUSTOMERS & SETTINGS ROUTES
  // =========================================================================
  app.get('/api/owner/ledger', requireOwnerAuth, async (req, res) => {
    const store = await ensureStore();
    const range = typeof req.query.range === 'string' ? req.query.range : 'all';
    const cutoff = getRangeCutoff(range);

    const orders = store.orders.filter(
      (o) => new Date(o.createdAt).getTime() >= cutoff
    );
    const expenses = store.expenses.filter(
      (e) => new Date(e.date || e.createdAt).getTime() >= cutoff
    );

    const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const grossSales = activeOrders.reduce((s, o) => s + o.total, 0);
    const paidRevenue = activeOrders
      .filter((o) => o.paymentStatus === 'Paid')
      .reduce((s, o) => s + o.total, 0);
    const pendingPayments = activeOrders
      .filter((o) => o.paymentStatus === 'Pending')
      .reduce((s, o) => s + o.total, 0);
    const refundedAmount = activeOrders
      .filter((o) => o.paymentStatus === 'Refunded')
      .reduce((s, o) => s + o.total, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = grossSales - refundedAmount - totalExpenses;
    const avgOrderValue =
      activeOrders.length > 0 ? grossSales / activeOrders.length : 0;

    const categoryTotals: Record<string, { revenue: number; units: number }> = {};
    for (const order of activeOrders) {
      for (const item of order.items) {
        if (!categoryTotals[item.category]) {
          categoryTotals[item.category] = { revenue: 0, units: 0 };
        }
        categoryTotals[item.category].revenue += item.lineTotal;
        categoryTotals[item.category].units += item.quantity;
      }
    }

    const paymentBreakdown: Record<string, number> = {};
    for (const order of activeOrders) {
      paymentBreakdown[order.paymentMethod] =
        (paymentBreakdown[order.paymentMethod] || 0) + order.total;
    }

    // Aggregate customer directory across all orders
    const customerMap = new Map<
      string,
      {
        key: string;
        fullName: string;
        email: string;
        phone: string;
        city: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: string;
      }
    >();
    for (const o of store.orders) {
      if (o.orderStatus === 'Cancelled') continue;
      const key =
        o.customer.phone && o.customer.phone !== 'N/A'
          ? o.customer.phone
          : o.customer.email || o.customer.fullName;
      const existing = customerMap.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += o.total;
        if (o.createdAt > existing.lastOrderAt) {
          existing.lastOrderAt = o.createdAt;
        }
      } else {
        customerMap.set(key, {
          key,
          fullName: o.customer.fullName,
          email: o.customer.email,
          phone: o.customer.phone,
          city: o.customer.city,
          orderCount: 1,
          totalSpent: o.total,
          lastOrderAt: o.createdAt,
        });
      }
    }

    res.json({
      summary: {
        grossSales,
        paidRevenue,
        pendingPayments,
        refundedAmount,
        totalExpenses,
        netProfit,
        orderCount: activeOrders.length,
        cancelledCount: orders.length - activeOrders.length,
        avgOrderValue,
      },
      categoryBreakdown: Object.entries(categoryTotals)
        .map(([category, stats]) => ({ category, ...stats }))
        .sort((a, b) => b.revenue - a.revenue),
      paymentBreakdown,
      orders,
      expenses,
      productOverrides: store.productOverrides,
      customProducts: store.customProducts,
      customers: Array.from(customerMap.values()).sort(
        (a, b) => b.totalSpent - a.totalSpent
      ),
      subscribers: store.subscribers,
      settings: store.settings,
    });
  });

  app.post('/api/owner/orders/manual', requireOwnerAuth, async (req, res) => {
    const body = req.body as {
      customerName?: string;
      phone?: string;
      city?: string;
      itemDescription?: string;
      category?: string;
      quantity?: number;
      amount?: number;
      discount?: number;
      paymentMethod?: PaymentMethod;
      paymentStatus?: PaymentStatus;
      notes?: string;
    };

    const amount = Number(body.amount);
    const discount = Math.max(0, Number(body.discount) || 0);
    const qty = Math.max(1, Math.floor(Number(body.quantity) || 1));
    if (
      !body.customerName?.trim() ||
      !body.itemDescription?.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      res.status(400).json({
        error:
          'Customer name, item description, and valid sale amount are required.',
      });
      return;
    }

    const total = Math.max(0, amount - discount);
    const order = await mutateStore((store) => {
      let orderNumber = `BVD-M${Math.floor(1000 + Math.random() * 9000)}`;
      while (store.orders.some((o) => o.orderNumber === orderNumber)) {
        orderNumber = `BVD-M${Math.floor(1000 + Math.random() * 9000)}`;
      }
      const record: StoredOrder = {
        orderNumber,
        createdAt: new Date().toISOString(),
        channel: 'Instagram DM / Manual',
        customer: {
          fullName: body.customerName!.trim().slice(0, 120),
          email: 'manual@beautyvibedaily.local',
          phone: (body.phone || 'N/A').trim().slice(0, 40),
          address: 'Direct / Instagram Sale',
          city: (body.city || 'Local').trim().slice(0, 80),
          postalCode: '-',
          country: 'Direct',
          shippingMethod: 'standard',
          notes: body.notes?.trim().slice(0, 300),
        },
        items: [
          {
            productId: 'manual',
            name: body.itemDescription!.trim().slice(0, 160),
            category: (body.category || 'makeup').trim(),
            quantity: qty,
            unitPrice: Number((amount / qty).toFixed(2)),
            lineTotal: amount,
          },
        ],
        subtotal: amount,
        shippingFee: 0,
        discount,
        total,
        paymentMethod: body.paymentMethod || 'instagram-dm',
        paymentStatus: body.paymentStatus || 'Paid',
        orderStatus: 'Delivered',
      };
      store.orders.unshift(record);
      return record;
    });

    res.status(201).json({ order });
  });

  app.patch(
    '/api/owner/orders/:orderNumber',
    requireOwnerAuth,
    async (req, res) => {
      const { orderNumber } = req.params;
      const { orderStatus, paymentStatus } = req.body as {
        orderStatus?: OrderStatus;
        paymentStatus?: PaymentStatus;
      };

      const validOrderStatuses: OrderStatus[] = [
        'New',
        'Packed',
        'Shipped',
        'Delivered',
        'Cancelled',
      ];
      const validPaymentStatuses: PaymentStatus[] = [
        'Pending',
        'Paid',
        'Refunded',
      ];

      const updated = await mutateStore((store) => {
        const order = store.orders.find((o) => o.orderNumber === orderNumber);
        if (!order) return null;
        if (orderStatus && validOrderStatuses.includes(orderStatus)) {
          order.orderStatus = orderStatus;
        }
        if (paymentStatus && validPaymentStatuses.includes(paymentStatus)) {
          order.paymentStatus = paymentStatus;
        }
        return order;
      });

      if (!updated) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      res.json({ order: updated });
    }
  );

  app.delete(
    '/api/owner/orders/:orderNumber',
    requireOwnerAuth,
    async (req, res) => {
      const { orderNumber } = req.params;
      const removed = await mutateStore((store) => {
        const idx = store.orders.findIndex((o) => o.orderNumber === orderNumber);
        if (idx === -1) return false;
        store.orders.splice(idx, 1);
        return true;
      });
      if (!removed) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      res.json({ ok: true });
    }
  );

  // Admin Product Price, Stock & Visibility Controls
  app.patch('/api/owner/products/:id', requireOwnerAuth, async (req, res) => {
    const { id } = req.params;
    const body = req.body as AdminProductOverride;

    await mutateStore((store) => {
      const curr = store.productOverrides[id] ?? {};
      const next: AdminProductOverride = { ...curr };
      if (typeof body.price === 'number' && Number.isFinite(body.price) && body.price > 0) {
        next.price = Number(body.price.toFixed(2));
      }
      if (body.originalPrice === null) {
        next.originalPrice = null;
      } else if (
        typeof body.originalPrice === 'number' &&
        Number.isFinite(body.originalPrice) &&
        body.originalPrice >= 0
      ) {
        next.originalPrice = Number(body.originalPrice.toFixed(2));
      }
      if (
        typeof body.stockCount === 'number' &&
        Number.isFinite(body.stockCount) &&
        body.stockCount >= 0
      ) {
        next.stockCount = Math.floor(body.stockCount);
      }
      if (typeof body.isNew === 'boolean') next.isNew = body.isNew;
      if (typeof body.isBestseller === 'boolean')
        next.isBestseller = body.isBestseller;
      if (typeof body.isTrending === 'boolean') next.isTrending = body.isTrending;
      if (typeof body.hidden === 'boolean') next.hidden = body.hidden;

      store.productOverrides[id] = next;
    });

    res.json({ ok: true });
  });

  app.post('/api/owner/products', requireOwnerAuth, async (req, res) => {
    const body = req.body as Partial<AdminCustomProduct>;
    const price = Number(body.price);
    const stockCount = Math.max(0, Math.floor(Number(body.stockCount) || 10));
    if (
      !body.name?.trim() ||
      !body.brand?.trim() ||
      !body.category?.trim() ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      res
        .status(400)
        .json({ error: 'Name, brand, category, and valid price are required.' });
      return;
    }

    const created = await mutateStore((store) => {
      const id = `bvd-c-${crypto.randomBytes(3).toString('hex')}`;
      const slugBase = body
        .name!.trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const item: AdminCustomProduct = {
        id,
        slug: `${slugBase}-${id.slice(-4)}`,
        name: body.name!.trim().slice(0, 120),
        brand: body.brand!.trim().slice(0, 80),
        category: body.category!.trim(),
        subcategory: (body.subcategory || 'Everyday essentials')
          .trim()
          .slice(0, 80),
        price: Number(price.toFixed(2)),
        originalPrice:
          body.originalPrice && Number(body.originalPrice) > price
            ? Number(Number(body.originalPrice).toFixed(2))
            : undefined,
        stockCount,
        shortNote: (body.shortNote || 'Curated Beauty Vibe Daily addition')
          .trim()
          .slice(0, 140),
        description: (
          body.description ||
          'Added directly by the Beauty Vibe Daily store owner.'
        )
          .trim()
          .slice(0, 600),
        isNew: Boolean(body.isNew ?? true),
        isBestseller: Boolean(body.isBestseller),
        isTrending: Boolean(body.isTrending),
        createdAt: new Date().toISOString(),
      };
      store.customProducts.unshift(item);
      return item;
    });

    res.status(201).json({ product: created });
  });

  app.delete('/api/owner/products/:id', requireOwnerAuth, async (req, res) => {
    const { id } = req.params;
    const removed = await mutateStore((store) => {
      const idx = store.customProducts.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      store.customProducts.splice(idx, 1);
      delete store.productOverrides[id];
      return true;
    });
    if (!removed) {
      res
        .status(404)
        .json({ error: 'Only owner-added custom products can be deleted.' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Store Settings
  app.patch('/api/owner/settings', requireOwnerAuth, async (req, res) => {
    const body = req.body as Partial<StoreSettings>;
    const updated = await mutateStore((store) => {
      if (typeof body.announcementText === 'string' && body.announcementText.trim()) {
        store.settings.announcementText = body.announcementText.trim().slice(0, 140);
      }
      if (
        typeof body.freeShippingThreshold === 'number' &&
        Number.isFinite(body.freeShippingThreshold) &&
        body.freeShippingThreshold >= 0
      ) {
        store.settings.freeShippingThreshold = body.freeShippingThreshold;
      }
      if (
        typeof body.standardShippingFee === 'number' &&
        Number.isFinite(body.standardShippingFee) &&
        body.standardShippingFee >= 0
      ) {
        store.settings.standardShippingFee = body.standardShippingFee;
      }
      if (
        typeof body.expressShippingFee === 'number' &&
        Number.isFinite(body.expressShippingFee) &&
        body.expressShippingFee >= 0
      ) {
        store.settings.expressShippingFee = body.expressShippingFee;
      }
      if (typeof body.supportEmail === 'string' && body.supportEmail.includes('@')) {
        store.settings.supportEmail = body.supportEmail.trim().slice(0, 120);
      }
      if (typeof body.instagramHandle === 'string' && body.instagramHandle.trim()) {
        store.settings.instagramHandle = body.instagramHandle.trim().slice(0, 60);
      }
      return store.settings;
    });
    res.json({ settings: updated });
  });

  app.post('/api/owner/expenses', requireOwnerAuth, async (req, res) => {
    const body = req.body as {
      category?: StoredExpense['category'];
      description?: string;
      amount?: number;
      date?: string;
    };
    const amount = Number(body.amount);
    if (!body.description?.trim() || !Number.isFinite(amount) || amount <= 0) {
      res
        .status(400)
        .json({ error: 'Expense description and valid positive amount required.' });
      return;
    }

    const allowedCats: StoredExpense['category'][] = [
      'Inventory Restock',
      'Packaging & Boxes',
      'Courier & Shipping',
      'Marketing & Ads',
      'Other',
    ];
    const category = allowedCats.includes(body.category as StoredExpense['category'])
      ? (body.category as StoredExpense['category'])
      : 'Other';

    const expense = await mutateStore((store) => {
      const item: StoredExpense = {
        id: `EXP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        date: body.date?.trim() || new Date().toISOString().slice(0, 10),
        category,
        description: body.description!.trim().slice(0, 200),
        amount,
        createdAt: new Date().toISOString(),
      };
      store.expenses.unshift(item);
      return item;
    });

    res.status(201).json({ expense });
  });

  app.delete('/api/owner/expenses/:id', requireOwnerAuth, async (req, res) => {
    const { id } = req.params;
    const removed = await mutateStore((store) => {
      const idx = store.expenses.findIndex((e) => e.id === id);
      if (idx === -1) return false;
      store.expenses.splice(idx, 1);
      return true;
    });
    if (!removed) {
      res.status(404).json({ error: 'Expense not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/owner/export.csv', requireOwnerAuth, async (_req, res) => {
    const store = await ensureStore();
    const lines: string[] = [
      [
        'Type',
        'Reference',
        'Date',
        'Party / Category',
        'Details',
        'Payment Method',
        'Payment Status',
        'Order Status',
        'Amount (USD)',
      ]
        .map(sanitizeCsvCell)
        .join(','),
    ];

    for (const o of store.orders) {
      const summary = o.items
        .map((i) => `${i.quantity}x ${i.name}`)
        .join(' | ');
      lines.push(
        [
          o.channel,
          o.orderNumber,
          o.createdAt.slice(0, 10),
          `${o.customer.fullName} (${o.customer.phone})`,
          summary,
          o.paymentMethod,
          o.paymentStatus,
          o.orderStatus,
          o.total.toFixed(2),
        ]
          .map(sanitizeCsvCell)
          .join(',')
      );
    }

    for (const e of store.expenses) {
      lines.push(
        [
          'Expense',
          e.id,
          e.date,
          e.category,
          e.description,
          '-',
          'Paid Out',
          'Recorded',
          (-e.amount).toFixed(2),
        ]
          .map(sanitizeCsvCell)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="beauty-vibe-daily-ledger.csv"'
    );
    res.send(lines.join('\n'));
  });

  if (!IS_VERCEL) {
    if (process.env.NODE_ENV !== 'production') {
      const vitePkg = 'vite';
      const { createServer: createViteServer } = await import(vitePkg);
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApiApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Beauty Vibe Daily server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!IS_VERCEL) {
  startServer();
}
