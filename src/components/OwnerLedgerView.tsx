import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Package,
  Plus,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ProductOverride, StoreSettings, useStore } from '../context/StoreContext';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { ActiveRoute } from '../types/commerce';

interface OwnerLedgerViewProps {
  onNavigate: (route: ActiveRoute) => void;
}

type DateRange = 'today' | '7d' | '30d' | 'all';
type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'expenses'
  | 'customers'
  | 'settings';
type PaymentMethod = 'cod' | 'bank-transfer' | 'instagram-dm' | 'cash-counter';
type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
type OrderStatus = 'New' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';

interface LedgerOrder {
  orderNumber: string;
  createdAt: string;
  channel: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
  };
  items: {
    name: string;
    category: string;
    variantLabel?: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
}

interface LedgerExpense {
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
}

interface LedgerCustomer {
  key: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string;
}

interface LedgerResponse {
  summary: {
    grossSales: number;
    paidRevenue: number;
    pendingPayments: number;
    refundedAmount: number;
    totalExpenses: number;
    netProfit: number;
    orderCount: number;
    cancelledCount: number;
    avgOrderValue: number;
  };
  categoryBreakdown: { category: string; revenue: number; units: number }[];
  paymentBreakdown: Record<string, number>;
  orders: LedgerOrder[];
  expenses: LedgerExpense[];
  productOverrides: Record<string, ProductOverride>;
  customers: LedgerCustomer[];
  subscribers: { email: string; subscribedAt: string }[];
  settings: StoreSettings;
}

export const OwnerLedgerView: React.FC<OwnerLedgerViewProps> = ({
  onNavigate,
}) => {
  const { allProductsUnfiltered, refreshStorefront } = useStore();

  // Session token held strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [claimed, setClaimed] = useState(false);

  // Auth form states
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard states
  const [range, setRange] = useState<DateRange>('all');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [ledger, setLedger] = useState<LedgerResponse | null>(null);
  const [ledgerError, setLedgerError] = useState('');
  const [adminToast, setAdminToast] = useState<string | null>(null);

  // Orders filtering & receipt modal
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [receiptOrder, setReceiptOrder] = useState<LedgerOrder | null>(null);

  // Manual Instagram/Offline Sale
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualSale, setManualSale] = useState({
    customerName: '',
    phone: '',
    city: '',
    itemDescription: '',
    category: 'makeup',
    quantity: 1,
    amount: '',
    discount: '0',
    paymentMethod: 'instagram-dm' as PaymentMethod,
    paymentStatus: 'Paid' as PaymentStatus,
  });

  // Expense Form
  const [expenseForm, setExpenseForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    category: 'Inventory Restock' as LedgerExpense['category'],
    description: '',
    amount: '',
  });

  // Products inventory management
  const [productSearch, setProductSearch] = useState('');
  const [showNewProductForm, setShowNewProductForm] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: 'Beauty Vibe Daily',
    category: 'makeup',
    subcategory: 'Lipsticks',
    price: '',
    originalPrice: '',
    stockCount: '25',
    shortNote: '',
    description: '',
  });
  const [editingPriceMap, setEditingPriceMap] = useState<
    Record<string, { price: string; originalPrice: string; stock: string }>
  >({});

  // Settings form
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  const notifyAdmin = (msg: string) => {
    setAdminToast(msg);
    window.setTimeout(() => {
      setAdminToast((c) => (c === msg ? null : c));
    }, 2400);
  };

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/owner/status');
      const data = (await res.json()) as {
        envConfigured: boolean;
        claimed: boolean;
      };
      setEnvConfigured(data.envConfigured);
      setClaimed(data.claimed);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const fetchLedger = useCallback(
    async (activeToken: string, activeRange: DateRange) => {
      setLedgerError('');
      try {
        const res = await fetch(`/api/owner/ledger?range=${activeRange}`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          setToken(null);
          setAuthError('Session expired. Please unlock again.');
          return;
        }
        if (!res.ok) throw new Error('Failed to load admin ledger.');
        const data = (await res.json()) as LedgerResponse;
        setLedger(data);
        setSettingsForm((prev) => prev ?? data.settings);
      } catch (err) {
        setLedgerError(
          err instanceof Error ? err.message : 'Unable to load ledger.'
        );
      }
    },
    []
  );

  useEffect(() => {
    if (token) {
      fetchLedger(token, range);
    }
  }, [token, range, fetchLedger]);

  const handleSetupOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/owner/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not claim owner vault.');
        return;
      }
      setClaimed(true);
      setToken(data.token);
      setPasswordInput('');
      setConfirmPassword('');
    } catch {
      setAuthError('Connection error during vault setup.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect password.');
        return;
      }
      setToken(data.token);
      setPasswordInput('');
    } catch {
      setAuthError('Connection error while signing in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateOrder = async (
    orderNumber: string,
    patch: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    if (!token) return;
    await fetch(`/api/owner/orders/${encodeURIComponent(orderNumber)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    notifyAdmin(`Updated #${orderNumber}`);
    fetchLedger(token, range);
  };

  const handleDeleteOrder = async (orderNumber: string) => {
    if (!token) return;
    await fetch(`/api/owner/orders/${encodeURIComponent(orderNumber)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    notifyAdmin(`Removed #${orderNumber}`);
    fetchLedger(token, range);
  };

  const handleCreateManualSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/owner/orders/manual', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...manualSale,
        quantity: Number(manualSale.quantity),
        amount: Number(manualSale.amount),
        discount: Number(manualSale.discount || 0),
      }),
    });
    if (res.ok) {
      setShowManualForm(false);
      setManualSale({
        customerName: '',
        phone: '',
        city: '',
        itemDescription: '',
        category: 'makeup',
        quantity: 1,
        amount: '',
        discount: '0',
        paymentMethod: 'instagram-dm',
        paymentStatus: 'Paid',
      });
      notifyAdmin('Manual sale recorded');
      fetchLedger(token, range);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/owner/expenses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...expenseForm,
        amount: Number(expenseForm.amount),
      }),
    });
    if (res.ok) {
      setExpenseForm({
        date: new Date().toISOString().slice(0, 10),
        category: 'Inventory Restock',
        description: '',
        amount: '',
      });
      notifyAdmin('Expense recorded');
      fetchLedger(token, range);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!token) return;
    await fetch(`/api/owner/expenses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    notifyAdmin('Expense deleted');
    fetchLedger(token, range);
  };

  const handleSaveProductPatch = async (
    productId: string,
    patch: ProductOverride
  ) => {
    if (!token) return;
    const res = await fetch(
      `/api/owner/products/${encodeURIComponent(productId)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      }
    );
    if (res.ok) {
      await refreshStorefront();
      await fetchLedger(token, range);
      notifyAdmin('Product inventory & pricing updated');
    }
  };

  const handleAddCustomProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/owner/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...newProduct,
        price: Number(newProduct.price),
        originalPrice: newProduct.originalPrice
          ? Number(newProduct.originalPrice)
          : undefined,
        stockCount: Number(newProduct.stockCount || 15),
      }),
    });
    if (res.ok) {
      setShowNewProductForm(false);
      setNewProduct({
        name: '',
        brand: 'Beauty Vibe Daily',
        category: 'makeup',
        subcategory: 'Lipsticks',
        price: '',
        originalPrice: '',
        stockCount: '25',
        shortNote: '',
        description: '',
      });
      await refreshStorefront();
      await fetchLedger(token, range);
      notifyAdmin('New product published to storefront');
    }
  };

  const handleDeleteCustomProduct = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/owner/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await refreshStorefront();
      await fetchLedger(token, range);
      notifyAdmin('Custom product removed');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsForm) return;
    const res = await fetch('/api/owner/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      await refreshStorefront();
      await fetchLedger(token, range);
      notifyAdmin('Store settings saved');
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;
    const res = await fetch('/api/owner/export.csv', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `beauty-vibe-daily-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPasswordMessage('');
    const res = await fetch('/api/owner/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ newPassword: newPasswordInput }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      setPasswordMessage('Owner password updated.');
      setNewPasswordInput('');
    } else {
      setPasswordMessage(data.error || 'Could not update password.');
    }
  };

  const filteredOrders = useMemo(() => {
    if (!ledger) return [];
    const q = orderSearch.trim().toLowerCase();
    return ledger.orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.orderStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [ledger, orderSearch, statusFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProductsUnfiltered;
    return allProductsUnfiltered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [allProductsUnfiltered, productSearch]);

  /* ==========================================================================
     UNAUTHENTICATED GATE (CLAIM OR LOGIN)
     ========================================================================== */
  if (!token) {
    const needsSetup = !envConfigured && !claimed;

    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] flex items-center justify-center px-5 py-14">
        <div className="w-full max-w-md bg-white border border-[#2C1E18]/12 p-7 sm:p-10 shadow-[0_18px_48px_rgba(44,30,24,0.06)]">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#6E5D55] hover:text-[#2C1E18] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>

          <div className="flex items-center gap-2.5 text-[#944F54] mb-2">
            <Lock className="w-4 h-4" />
            <span className="text-xs uppercase tracking-[0.18em] font-semibold">
              Private Owner Admin Panel
            </span>
          </div>

          <h1 className="font-serif text-3xl font-semibold text-[#2C1E18]">
            {needsSetup
              ? 'Claim Owner Admin Vault'
              : 'Beauty Vibe Daily — Owner Login'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#6E5D55] leading-relaxed">
            {needsSetup
              ? 'Set your private owner password once to lock all sales records, profit accounting, product stock, and customer data so only you can access them.'
              : 'Enter your private owner password to unlock sales accounting, orders, product prices & stock, expenses, customers, and store settings.'}
          </p>

          {statusLoading ? (
            <p className="mt-6 text-xs text-[#6E5D55]">Checking vault status...</p>
          ) : (
            <form
              onSubmit={needsSetup ? handleSetupOwner : handleLogin}
              className="mt-6 space-y-4"
            >
              {authError && (
                <p className="text-xs text-[#944F54] bg-[#F4E3E4] px-3 py-2 font-medium">
                  {authError}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-[#2C1E18] mb-1.5">
                  {needsSetup ? 'Create Owner Password *' : 'Owner Password *'}
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  autoFocus
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#2C1E18]/18 text-sm focus:outline-none focus:border-[#944F54]"
                />
              </div>

              {needsSetup && (
                <div>
                  <label className="block text-xs font-medium text-[#2C1E18] mb-1.5">
                    Confirm Owner Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#2C1E18]/18 text-sm focus:outline-none focus:border-[#944F54]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 bg-[#2C1E18] hover:bg-[#944F54] disabled:opacity-60 text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                {authBusy
                  ? 'Verifying...'
                  : needsSetup
                    ? 'Claim & Open Admin Panel'
                    : 'Unlock Admin Panel'}
              </button>

              <p className="text-[11px] text-[#6E5D55] flex items-center gap-1.5 pt-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#7D8E7E] shrink-0" />
                <span>
                  Verified strictly on the backend server. Sessions stay only in memory.
                </span>
              </p>
            </form>
          )}
        </div>
      </div>
    );
  }

  /* ==========================================================================
     AUTHENTICATED FULL OWNER ADMIN PANEL
     ========================================================================== */
  const summary = ledger?.summary;

  return (
    <div className="bg-[#FAF7F2] min-h-screen py-8 sm:py-10">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#2C1E18]/12">
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#6E5D55] hover:text-[#2C1E18] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2C1E18]">
              Beauty Vibe Daily — Owner Admin & Sales Ledger
            </h1>
            <p className="text-xs sm:text-sm text-[#6E5D55] mt-1">
              Complete control over sales, orders, inventory, expenses, customers, and store settings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center bg-white border border-[#2C1E18]/15 p-0.5">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    range === r.id
                      ? 'bg-[#2C1E18] text-[#FAF7F2]'
                      : 'text-[#6E5D55] hover:text-[#2C1E18]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 bg-white border border-[#2C1E18]/18 text-xs font-medium text-[#2C1E18] hover:border-[#2C1E18] inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setToken(null);
                setLedger(null);
              }}
              className="px-3.5 py-2 bg-[#2C1E18] text-[#FAF7F2] hover:bg-[#944F54] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock Vault</span>
            </button>
          </div>
        </div>

        {/* Admin Toast */}
        {adminToast && (
          <div className="bg-[#2C1E18] text-[#FAF7F2] px-4 py-2.5 text-xs font-medium inline-flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#EEDADB]" />
            <span>{adminToast}</span>
          </div>
        )}

        {ledgerError && (
          <p className="text-xs text-[#944F54] bg-[#F4E3E4] p-3">{ledgerError}</p>
        )}

        {/* Primary Admin Section Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'overview', label: 'Overview & Hisaab', icon: Wallet },
            {
              id: 'orders',
              label: `Orders (${ledger?.orders.length ?? 0})`,
              icon: ShoppingBag,
            },
            {
              id: 'products',
              label: `Products & Stock (${allProductsUnfiltered.length})`,
              icon: Package,
            },
            {
              id: 'expenses',
              label: `Expenses (${ledger?.expenses.length ?? 0})`,
              icon: Wallet,
            },
            {
              id: 'customers',
              label: `Customers & Emails (${ledger?.customers.length ?? 0})`,
              icon: Users,
            },
            { id: 'settings', label: 'Store Settings & Security', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border inline-flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-[#2C1E18] text-[#FAF7F2] border-[#2C1E18]'
                    : 'bg-white text-[#6E5D55] border-[#2C1E18]/12 hover:text-[#2C1E18]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ====================================================================
            TAB 1: OVERVIEW & ANALYTICS
           ==================================================================== */}
        {activeTab === 'overview' && summary && ledger && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                {
                  label: 'Gross Sales',
                  value: `$${summary.grossSales.toFixed(2)}`,
                  note: `${summary.orderCount} active orders`,
                },
                {
                  label: 'Paid Settled',
                  value: `$${summary.paidRevenue.toFixed(2)}`,
                  note: 'Collected revenue',
                },
                {
                  label: 'Pending / COD',
                  value: `$${summary.pendingPayments.toFixed(2)}`,
                  note: 'Awaiting collection',
                },
                {
                  label: 'Total Expenses',
                  value: `$${summary.totalExpenses.toFixed(2)}`,
                  note: `${ledger.expenses.length} logged items`,
                },
                {
                  label: 'Net Profit',
                  value: `$${summary.netProfit.toFixed(2)}`,
                  note: 'Sales minus expenses',
                  highlight: true,
                },
                {
                  label: 'Avg Order Value',
                  value: `$${summary.avgOrderValue.toFixed(2)}`,
                  note: `${summary.cancelledCount} cancelled`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className={`p-5 border ${
                    kpi.highlight
                      ? 'bg-[#2C1E18] text-[#FAF7F2] border-[#2C1E18]'
                      : 'bg-white text-[#2C1E18] border-[#2C1E18]/10'
                  }`}
                >
                  <p
                    className={`text-[11px] uppercase tracking-[0.14em] ${
                      kpi.highlight ? 'text-[#EEDADB]' : 'text-[#6E5D55]'
                    }`}
                  >
                    {kpi.label}
                  </p>
                  <p className="font-serif text-2xl sm:text-3xl font-semibold tabular-nums mt-1.5">
                    {kpi.value}
                  </p>
                  <p
                    className={`text-[11px] mt-1 ${
                      kpi.highlight ? 'text-[#FAF7F2]/75' : 'text-[#6E5D55]'
                    }`}
                  >
                    {kpi.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#2C1E18]/10 p-6">
                <h2 className="font-serif text-2xl font-semibold text-[#2C1E18] mb-4">
                  Sales by Department
                </h2>
                {ledger.categoryBreakdown.length === 0 ? (
                  <p className="text-xs text-[#6E5D55]">
                    No category sales recorded in this date range yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {ledger.categoryBreakdown.map((row) => {
                      const label =
                        CATEGORY_MAP[row.category as keyof typeof CATEGORY_MAP]
                          ?.name ?? row.category;
                      const share =
                        summary.grossSales > 0
                          ? Math.min(100, (row.revenue / summary.grossSales) * 100)
                          : 0;
                      return (
                        <div key={row.category} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-[#2C1E18]">
                              {label} · {row.units} units
                            </span>
                            <span className="tabular-nums font-semibold text-[#2C1E18]">
                              ${row.revenue.toFixed(2)}
                            </span>
                          </div>
                          <div className="h-1.5 bg-[#F3ECE3] overflow-hidden">
                            <div
                              className="h-full bg-[#944F54]"
                              style={{ width: `${share}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-white border border-[#2C1E18]/10 p-6 space-y-6">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#2C1E18] mb-4">
                    Payment Channels
                  </h2>
                  {Object.keys(ledger.paymentBreakdown).length === 0 ? (
                    <p className="text-xs text-[#6E5D55]">
                      No payment channels recorded yet.
                    </p>
                  ) : (
                    <dl className="divide-y divide-[#2C1E18]/8 text-sm">
                      {Object.entries(ledger.paymentBreakdown).map(
                        ([method, amt]) => (
                          <div
                            key={method}
                            className="py-2.5 flex items-center justify-between"
                          >
                            <dt className="text-xs uppercase tracking-[0.12em] text-[#6E5D55]">
                              {method.replace('-', ' ')}
                            </dt>
                            <dd className="font-semibold tabular-nums text-[#2C1E18]">
                              ${amt.toFixed(2)}
                            </dd>
                          </div>
                        )
                      )}
                    </dl>
                  )}
                </div>

                <div className="pt-4 border-t border-[#2C1E18]/10 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('orders');
                      setShowManualForm(true);
                    }}
                    className="px-4 py-2 bg-[#944F54] text-white text-xs font-semibold uppercase tracking-[0.1em]"
                  >
                    + Log Instagram Sale
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('expenses')}
                    className="px-4 py-2 border border-[#2C1E18]/20 text-[#2C1E18] text-xs font-semibold uppercase tracking-[0.1em]"
                  >
                    + Add Expense
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 2: ORDERS & SALES LEDGER
           ==================================================================== */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-[#2C1E18]/10 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                Orders & Sales Ledger
              </h2>
              <button
                type="button"
                onClick={() => setShowManualForm((v) => !v)}
                className="px-4 py-2 bg-[#944F54] hover:bg-[#2C1E18] text-white text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Instagram / Direct Sale</span>
              </button>
            </div>

            {showManualForm && (
              <form
                onSubmit={handleCreateManualSale}
                className="bg-[#FAF7F2] border border-[#2C1E18]/12 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-semibold text-[#2C1E18]">
                    Log Instagram DM / Walk-In Sale
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="text-xs text-[#6E5D55] hover:text-[#2C1E18]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Customer Name *"
                    value={manualSale.customerName}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        customerName: e.target.value,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Phone / IG Handle"
                    value={manualSale.phone}
                    onChange={(e) =>
                      setManualSale({ ...manualSale, phone: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Products Sold *"
                    value={manualSale.itemDescription}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        itemDescription: e.target.value,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <select
                    value={manualSale.category}
                    onChange={(e) =>
                      setManualSale({ ...manualSale, category: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Qty"
                    value={manualSale.quantity}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        quantity: Number(e.target.value),
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="Sale Amount ($) *"
                    value={manualSale.amount}
                    onChange={(e) =>
                      setManualSale({ ...manualSale, amount: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <select
                    value={manualSale.paymentMethod}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        paymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  >
                    <option value="instagram-dm">Instagram DM</option>
                    <option value="cod">Cash on Delivery</option>
                    <option value="bank-transfer">Bank Transfer</option>
                    <option value="cash-counter">Direct Cash</option>
                  </select>
                  <select
                    value={manualSale.paymentStatus}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.12em]"
                >
                  Save Sale to Ledger
                </button>
              </form>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#6E5D55] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order #, customer, phone, item..."
                  className="w-full pl-9 pr-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15 text-xs focus:outline-none focus:border-[#944F54]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'ALL',
                    'New',
                    'Packed',
                    'Shipped',
                    'Delivered',
                    'Cancelled',
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs border ${
                      statusFilter === st
                        ? 'bg-[#2C1E18] text-[#FAF7F2] border-[#2C1E18]'
                        : 'bg-white text-[#6E5D55] border-[#2C1E18]/12'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#6E5D55] border border-dashed border-[#2C1E18]/15">
                No orders found. Storefront orders and Instagram DM sales appear here automatically.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#2C1E18]/12 text-[11px] uppercase tracking-[0.12em] text-[#6E5D55]">
                      <th className="py-3 pr-4">Order</th>
                      <th className="py-3 pr-4">Customer</th>
                      <th className="py-3 pr-4">Items</th>
                      <th className="py-3 pr-4">Method</th>
                      <th className="py-3 pr-4">Total</th>
                      <th className="py-3 pr-4">Payment</th>
                      <th className="py-3 pr-4">Order Status</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2C1E18]/8">
                    {filteredOrders.map((ord) => (
                      <tr key={ord.orderNumber} className="hover:bg-[#FAF7F2]/60">
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <div className="font-semibold text-[#2C1E18]">
                            #{ord.orderNumber}
                          </div>
                          <div className="text-[11px] text-[#6E5D55]">
                            {ord.createdAt.slice(0, 10)} · {ord.channel}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="font-medium text-[#2C1E18]">
                            {ord.customer.fullName}
                          </div>
                          <div className="text-[11px] text-[#6E5D55]">
                            {ord.customer.phone} · {ord.customer.city}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 max-w-[240px]">
                          <div className="text-[#2C1E18] line-clamp-2">
                            {ord.items
                              .map(
                                (i) =>
                                  `${i.quantity}× ${i.name}${
                                    i.variantLabel ? ` (${i.variantLabel})` : ''
                                  }`
                              )
                              .join(', ')}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 uppercase text-[11px] text-[#6E5D55] whitespace-nowrap">
                          {ord.paymentMethod}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums text-[#2C1E18] whitespace-nowrap">
                          ${ord.total.toFixed(2)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <select
                            aria-label={`Payment status for ${ord.orderNumber}`}
                            value={ord.paymentStatus}
                            onChange={(e) =>
                              handleUpdateOrder(ord.orderNumber, {
                                paymentStatus: e.target.value as PaymentStatus,
                              })
                            }
                            className={`px-2 py-1 border text-xs font-medium ${
                              ord.paymentStatus === 'Paid'
                                ? 'border-[#7D8E7E]/40 bg-[#7D8E7E]/10 text-[#3F4E40]'
                                : ord.paymentStatus === 'Refunded'
                                  ? 'border-[#944F54]/40 bg-[#F4E3E4] text-[#944F54]'
                                  : 'border-[#C4A470]/50 bg-[#FAF7F2] text-[#2C1E18]'
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Paid">Paid</option>
                            <option value="Refunded">Refunded</option>
                          </select>
                        </td>
                        <td className="py-3.5 pr-4">
                          <select
                            aria-label={`Order status for ${ord.orderNumber}`}
                            value={ord.orderStatus}
                            onChange={(e) =>
                              handleUpdateOrder(ord.orderNumber, {
                                orderStatus: e.target.value as OrderStatus,
                              })
                            }
                            className="px-2 py-1 border border-[#2C1E18]/15 bg-white text-xs text-[#2C1E18]"
                          >
                            <option value="New">New</option>
                            <option value="Packed">Packed</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(ord)}
                            aria-label={`View invoice for ${ord.orderNumber}`}
                            className="p-1.5 text-[#2C1E18] hover:text-[#944F54] mr-1"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(ord.orderNumber)}
                            aria-label={`Delete order ${ord.orderNumber}`}
                            className="p-1.5 text-[#6E5D55] hover:text-[#944F54]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            TAB 3: PRODUCTS, PRICES & STOCK INVENTORY
           ==================================================================== */}
        {activeTab === 'products' && (
          <div className="bg-white border border-[#2C1E18]/10 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                  Products, Prices & Stock Control
                </h2>
                <p className="text-xs text-[#6E5D55] mt-0.5">
                  Updates apply immediately to the live storefront and checkout totals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewProductForm((v) => !v)}
                className="px-4 py-2 bg-[#944F54] hover:bg-[#2C1E18] text-white text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Product</span>
              </button>
            </div>

            {showNewProductForm && (
              <form
                onSubmit={handleAddCustomProduct}
                className="bg-[#FAF7F2] border border-[#2C1E18]/12 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-semibold text-[#2C1E18]">
                    Publish New Storefront Product
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowNewProductForm(false)}
                    className="text-xs text-[#6E5D55]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Product Name *"
                    value={newProduct.name}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, name: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Brand *"
                    value={newProduct.brand}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, brand: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <select
                    value={newProduct.category}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, category: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Subcategory (e.g. Lip gloss)"
                    value={newProduct.subcategory}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        subcategory: e.target.value,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="Price ($) *"
                    value={newProduct.price}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, price: e.target.value })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Original Price (optional)"
                    value={newProduct.originalPrice}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        originalPrice: e.target.value,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Initial Stock *"
                    value={newProduct.stockCount}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        stockCount: e.target.value,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Short 1-line highlight"
                    value={newProduct.shortNote}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        shortNote: e.target.value,
                      })
                    }
                    className="px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Full product description..."
                  value={newProduct.description}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                />

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.12em]"
                >
                  Publish Product
                </button>
              </form>
            )}

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#6E5D55] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name, brand, category..."
                className="w-full pl-9 pr-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15 text-xs focus:outline-none focus:border-[#944F54]"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#2C1E18]/12 text-[11px] uppercase tracking-[0.12em] text-[#6E5D55]">
                    <th className="py-3 pr-4">Product</th>
                    <th className="py-3 pr-4">Department</th>
                    <th className="py-3 pr-4">Price ($)</th>
                    <th className="py-3 pr-4">Compare At ($)</th>
                    <th className="py-3 pr-4">Stock</th>
                    <th className="py-3 pr-4">Visibility</th>
                    <th className="py-3 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2C1E18]/8">
                  {filteredProducts.map((p) => {
                    const ov = ledger?.productOverrides[p.id];
                    const draft = editingPriceMap[p.id] ?? {
                      price: String(p.price),
                      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
                      stock: String(p.stockCount),
                    };
                    const isHidden = Boolean(ov?.hidden);
                    const isCustom = p.id.startsWith('bvd-c-');

                    return (
                      <tr
                        key={p.id}
                        className={isHidden ? 'opacity-50 bg-[#FAF7F2]' : ''}
                      >
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[#2C1E18]">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-[#6E5D55]">
                            {p.brand} · {p.id}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-[#6E5D55] whitespace-nowrap">
                          {CATEGORY_MAP[p.category]?.shortName ?? p.category}
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            step="0.01"
                            min="1"
                            value={draft.price}
                            onChange={(e) =>
                              setEditingPriceMap({
                                ...editingPriceMap,
                                [p.id]: { ...draft, price: e.target.value },
                              })
                            }
                            className="w-20 px-2 py-1 border border-[#2C1E18]/18 bg-[#FAF7F2] tabular-nums"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="-"
                            value={draft.originalPrice}
                            onChange={(e) =>
                              setEditingPriceMap({
                                ...editingPriceMap,
                                [p.id]: {
                                  ...draft,
                                  originalPrice: e.target.value,
                                },
                              })
                            }
                            className="w-20 px-2 py-1 border border-[#2C1E18]/18 bg-[#FAF7F2] tabular-nums"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            min="0"
                            value={draft.stock}
                            onChange={(e) =>
                              setEditingPriceMap({
                                ...editingPriceMap,
                                [p.id]: { ...draft, stock: e.target.value },
                              })
                            }
                            className="w-16 px-2 py-1 border border-[#2C1E18]/18 bg-[#FAF7F2] tabular-nums"
                          />
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveProductPatch(p.id, { hidden: !isHidden })
                            }
                            className={`px-2.5 py-1 border text-[11px] ${
                              isHidden
                                ? 'border-[#944F54] text-[#944F54]'
                                : 'border-[#7D8E7E]/50 text-[#3F4E40]'
                            }`}
                          >
                            {isHidden ? 'Hidden' : 'Visible'}
                          </button>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveProductPatch(p.id, {
                                price: Number(draft.price) || p.price,
                                originalPrice: draft.originalPrice
                                  ? Number(draft.originalPrice)
                                  : null,
                                stockCount: Math.max(0, Number(draft.stock) || 0),
                              })
                            }
                            className="px-3 py-1 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-[11px] font-semibold uppercase tracking-[0.1em]"
                          >
                            Save
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomProduct(p.id)}
                              aria-label={`Delete custom product ${p.name}`}
                              className="p-1 text-[#6E5D55] hover:text-[#944F54] align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 4: EXPENSES & PURCHASES
           ==================================================================== */}
        {activeTab === 'expenses' && (
          <div className="bg-white border border-[#2C1E18]/10 p-6 space-y-6">
            <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
              Expenses & Purchase Book (Kharcha Hisaab)
            </h2>

            <form
              onSubmit={handleAddExpense}
              className="bg-[#FAF7F2] border border-[#2C1E18]/12 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] uppercase tracking-[0.1em] text-[#6E5D55] mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={expenseForm.date}
                  onChange={(e) =>
                    setExpenseForm({ ...expenseForm, date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.1em] text-[#6E5D55] mb-1">
                  Category
                </label>
                <select
                  value={expenseForm.category}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      category: e.target.value as LedgerExpense['category'],
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                >
                  <option value="Inventory Restock">Inventory Restock</option>
                  <option value="Packaging & Boxes">Packaging & Boxes</option>
                  <option value="Courier & Shipping">Courier & Shipping</option>
                  <option value="Marketing & Ads">Marketing & Ads</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.1em] text-[#6E5D55] mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Silk scrunchies batch or packaging boxes"
                  value={expenseForm.description}
                  onChange={(e) =>
                    setExpenseForm({
                      ...expenseForm,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-[11px] uppercase tracking-[0.1em] text-[#6E5D55] mb-1">
                    Amount ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="45.00"
                    value={expenseForm.amount}
                    onChange={(e) =>
                      setExpenseForm({ ...expenseForm, amount: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-[#2C1E18]/15 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.1em] self-end h-[34px]"
                >
                  Add
                </button>
              </div>
            </form>

            {ledger && ledger.expenses.length === 0 ? (
              <p className="text-sm text-[#6E5D55] py-10 text-center border border-dashed border-[#2C1E18]/15">
                No business expenses logged yet. Add stock purchases, shipping boxes, or ad costs to track Net Profit accurately.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#2C1E18]/12 text-[11px] uppercase tracking-[0.12em] text-[#6E5D55]">
                      <th className="py-3 pr-4">Ref</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Category</th>
                      <th className="py-3 pr-4">Description</th>
                      <th className="py-3 pr-4">Amount</th>
                      <th className="py-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2C1E18]/8">
                    {ledger?.expenses.map((exp) => (
                      <tr key={exp.id}>
                        <td className="py-3 pr-4 font-medium text-[#2C1E18]">
                          {exp.id}
                        </td>
                        <td className="py-3 pr-4 text-[#6E5D55]">{exp.date}</td>
                        <td className="py-3 pr-4 text-[#2C1E18]">
                          {exp.category}
                        </td>
                        <td className="py-3 pr-4 text-[#6E5D55]">
                          {exp.description}
                        </td>
                        <td className="py-3 pr-4 font-semibold tabular-nums text-[#944F54]">
                          -${exp.amount.toFixed(2)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id)}
                            aria-label={`Delete expense ${exp.id}`}
                            className="p-1.5 text-[#6E5D55] hover:text-[#944F54]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            TAB 5: CUSTOMERS & NEWSLETTER SUBSCRIBERS
           ==================================================================== */}
        {activeTab === 'customers' && ledger && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-[#2C1E18]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                Customer Directory ({ledger.customers.length})
              </h2>
              {ledger.customers.length === 0 ? (
                <p className="text-xs text-[#6E5D55] py-8 text-center border border-dashed border-[#2C1E18]/15">
                  Customer records populate automatically as online and Instagram DM orders arrive.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#2C1E18]/12 text-[11px] uppercase tracking-[0.12em] text-[#6E5D55]">
                        <th className="py-2.5 pr-4">Customer</th>
                        <th className="py-2.5 pr-4">Phone / Email</th>
                        <th className="py-2.5 pr-4">City</th>
                        <th className="py-2.5 pr-4">Orders</th>
                        <th className="py-2.5 pr-4">Total Spent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2C1E18]/8">
                      {ledger.customers.map((c) => (
                        <tr key={c.key}>
                          <td className="py-3 pr-4 font-semibold text-[#2C1E18]">
                            {c.fullName}
                          </td>
                          <td className="py-3 pr-4 text-[#6E5D55]">
                            <div>{c.phone}</div>
                            <div className="text-[11px]">{c.email}</div>
                          </td>
                          <td className="py-3 pr-4 text-[#6E5D55]">{c.city}</td>
                          <td className="py-3 pr-4 tabular-nums">{c.orderCount}</td>
                          <td className="py-3 pr-4 font-semibold tabular-nums text-[#2C1E18]">
                            ${c.totalSpent.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 bg-white border border-[#2C1E18]/10 p-6 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                Newsletter Emails ({ledger.subscribers.length})
              </h2>
              {ledger.subscribers.length === 0 ? (
                <p className="text-xs text-[#6E5D55] py-8 text-center border border-dashed border-[#2C1E18]/15">
                  No newsletter signups recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#2C1E18]/8 text-xs">
                  {ledger.subscribers.map((sub) => (
                    <li
                      key={sub.email}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#2C1E18] truncate">
                        {sub.email}
                      </span>
                      <span className="text-[11px] text-[#6E5D55] shrink-0">
                        {sub.subscribedAt.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 6: STORE SETTINGS & OWNER PASSWORD
           ==================================================================== */}
        {activeTab === 'settings' && settingsForm && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 bg-white border border-[#2C1E18]/10 p-6 space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                Storefront Banner, Shipping & Contact
              </h2>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-[#2C1E18] mb-1">
                    Top Announcement Bar Text
                  </label>
                  <input
                    type="text"
                    value={settingsForm.announcementText}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        announcementText: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 bg-[#FAF7F2] border border-[#2C1E18]/15 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-[#2C1E18] mb-1">
                      Free Shipping Over ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.freeShippingThreshold}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          freeShippingThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#2C1E18] mb-1">
                      Standard Shipping ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.standardShippingFee}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          standardShippingFee: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#2C1E18] mb-1">
                      Express Shipping ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settingsForm.expressShippingFee}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          expressShippingFee: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#2C1E18] mb-1">
                      Support Email
                    </label>
                    <input
                      type="email"
                      value={settingsForm.supportEmail}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          supportEmail: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#2C1E18] mb-1">
                      Instagram Handle
                    </label>
                    <input
                      type="text"
                      value={settingsForm.instagramHandle}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          instagramHandle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#2C1E18]/15"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-3 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Save Store Settings
              </button>
            </form>

            <div className="lg:col-span-5 bg-white border border-[#2C1E18]/10 p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#944F54]">
                <KeyRound className="w-4 h-4" />
                <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                  Owner Vault Security
                </h2>
              </div>

              {envConfigured ? (
                <p className="text-xs text-[#6E5D55] leading-relaxed">
                  Your owner passcode is currently controlled by the{' '}
                  <code>OWNER_PASSCODE</code> secret in Settings → Secrets.
                </p>
              ) : (
                <form onSubmit={handlePasswordChange} className="space-y-3">
                  <p className="text-xs text-[#6E5D55]">
                    Update the password required to open this Owner Admin Panel.
                  </p>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="New owner password (min 6 chars)"
                    className="w-full px-3 py-2.5 bg-[#FAF7F2] border border-[#2C1E18]/15 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.12em]"
                  >
                    Update Password
                  </button>
                  {passwordMessage && (
                    <p className="text-xs text-[#5C6F5D] font-medium">
                      {passwordMessage}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ORDER RECEIPT / INVOICE MODAL */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setReceiptOrder(null)}
            className="fixed inset-0 bg-[#2C1E18]/50 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-lg bg-white border border-[#2C1E18]/15 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-[#2C1E18]/10 pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#944F54]">
                  Beauty Vibe Daily Invoice
                </p>
                <h3 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                  Order #{receiptOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#6E5D55]">
                  {receiptOrder.createdAt.slice(0, 10)} · {receiptOrder.channel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="p-1 text-[#6E5D55] hover:text-[#2C1E18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-1 text-[#2C1E18]">
              <p className="font-semibold">{receiptOrder.customer.fullName}</p>
              <p className="text-[#6E5D55]">
                {receiptOrder.customer.phone} · {receiptOrder.customer.email}
              </p>
              <p className="text-[#6E5D55]">
                {receiptOrder.customer.address}, {receiptOrder.customer.city}{' '}
                {receiptOrder.customer.postalCode || ''}
              </p>
            </div>

            <div className="border-t border-b border-[#2C1E18]/10 py-3 space-y-2 text-xs">
              {receiptOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span>
                    {item.quantity}× {item.name}
                    {item.variantLabel ? ` (${item.variantLabel})` : ''}
                  </span>
                  <span className="tabular-nums font-medium">
                    ${item.lineTotal.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#6E5D55]">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  ${receiptOrder.subtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-[#6E5D55]">
                <span>Shipping</span>
                <span className="tabular-nums">
                  ${receiptOrder.shippingFee.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#2C1E18] pt-2 border-t border-[#2C1E18]/10">
                <span>Total ({receiptOrder.paymentStatus})</span>
                <span className="tabular-nums">
                  ${receiptOrder.total.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 border border-[#2C1E18]/20 text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="px-4 py-2 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold uppercase tracking-[0.12em]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
