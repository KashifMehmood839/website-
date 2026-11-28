import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Info,
  Lock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { CATEGORY_MAP } from '../data/categories';
import {
  calculateShipping,
  calculateSubtotal,
  getEffectivePrice,
} from '../services/commerceAdapter';
import {
  ActiveRoute,
  CartItem,
  CustomerCheckoutForm,
  DemoOrderRecord,
  Product,
} from '../types/commerce';
import { SafeImage } from './SafeImage';

/* ============================================================================
   1. SHOPPING BAG & CHECKOUT DRAWER
   ============================================================================ */
interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onSubmitOrder: (customer: CustomerCheckoutForm) => Promise<DemoOrderRecord>;
  onNavigate: (route: ActiveRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
  onNavigate,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmation'>('bag');
  const [latestOrder, setLatestOrder] = useState<DemoOrderRecord | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<CustomerCheckoutForm>({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'United States',
    shippingMethod: 'standard',
    paymentMethod: 'cod',
    notes: '',
  });

  const { products, settings } = useStore();
  const subtotal = calculateSubtotal(cart, products);
  const shipping = calculateShipping(subtotal, form.shippingMethod, settings);
  const total = subtotal + shipping;
  const remainingForFreeShipping = Math.max(
    0,
    settings.freeShippingThreshold - subtotal
  );
  const freeShippingProgress = Math.min(
    100,
    (subtotal / Math.max(1, settings.freeShippingThreshold)) * 100
  );

  const handleClose = () => {
    if (step === 'confirmation') setStep('bag');
    onClose();
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.fullName.trim() ||
      !form.email.includes('@') ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.postalCode.trim()
    ) {
      setFormError('Please complete all required customer shipping fields.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const record = await onSubmitOrder(form);
      setLatestOrder(record);
      setStep('confirmation');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to place order right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#2C1E18]/45 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Shopping bag"
            className="relative w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-l border-[#2C1E18]/12"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#2C1E18]/10 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#944F54]" />
                <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                  {step === 'bag'
                    ? 'Your Beauty Bag'
                    : step === 'checkout'
                      ? 'Checkout Details'
                      : 'Order Confirmed'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close bag"
                className="p-2 text-[#6E5D55] hover:text-[#2C1E18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'bag' && (
                <>
                  {cart.length > 0 && (
                    <div className="mb-5 pb-4 border-b border-[#2C1E18]/10">
                      <p className="text-xs text-[#2C1E18] mb-2">
                        {remainingForFreeShipping === 0
                          ? 'You unlocked complimentary standard shipping.'
                          : `Add $${remainingForFreeShipping.toFixed(2)} more for complimentary standard shipping.`}
                      </p>
                      <div className="h-1.5 w-full bg-[#F3ECE3] overflow-hidden">
                        <div
                          className="h-full bg-[#944F54] transition-all duration-300"
                          style={{ width: `${freeShippingProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {cart.length === 0 ? (
                    <div className="py-16 text-center space-y-4">
                      <ShoppingBag className="w-10 h-10 text-[#6E5D55]/40 mx-auto" strokeWidth={1.2} />
                      <h3 className="font-serif text-2xl text-[#2C1E18]">
                        Your beauty bag is empty
                      </h3>
                      <p className="text-xs text-[#6E5D55] max-w-xs mx-auto">
                        Explore lipsticks, fragrances, skincare rituals, silk scrunchies, and 18k gold hoops.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onNavigate({ page: 'shop', category: 'all' });
                        }}
                        className="px-6 py-3 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase"
                      >
                        Explore Store
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#2C1E18]/10">
                      {cart.map((item) => {
                        const product = products.find(
                          (p) => p.id === item.productId
                        );
                        if (!product) return null;
                        const unitPrice = getEffectivePrice(
                          product,
                          item.variantId
                        );
                        return (
                          <li key={item.key} className="py-4 flex gap-4">
                            <button
                              type="button"
                              onClick={() => {
                                handleClose();
                                onNavigate({
                                  page: 'product',
                                  productSlug: product.slug,
                                });
                              }}
                              className="w-20 h-20 bg-[#F3ECE3] shrink-0 overflow-hidden border border-[#2C1E18]/10"
                            >
                              <SafeImage
                                src={product.image}
                                alt={product.name}
                                className={`w-full h-full object-cover ${product.imageFocus || 'object-center'}`}
                                containerClassName="w-full h-full"
                              />
                            </button>

                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleClose();
                                      onNavigate({
                                        page: 'product',
                                        productSlug: product.slug,
                                      });
                                    }}
                                    className="text-sm font-semibold text-[#2C1E18] text-left hover:text-[#944F54] truncate"
                                  >
                                    {product.name}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRemoveItem(item.key)}
                                    aria-label={`Remove ${product.name}`}
                                    className="text-[#6E5D55] hover:text-[#944F54] p-0.5 shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <p className="text-xs text-[#6E5D55]">
                                  {product.brand}
                                  {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                                </p>
                              </div>

                              <div className="flex items-center justify-between mt-3">
                                <div className="flex items-center border border-[#2C1E18]/15 bg-white">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.key, -1)}
                                    aria-label="Decrease quantity"
                                    className="w-7 h-7 flex items-center justify-center text-[#2C1E18] hover:bg-[#F3ECE3]"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-7 text-center text-xs font-semibold tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.key, 1)}
                                    aria-label="Increase quantity"
                                    className="w-7 h-7 flex items-center justify-center text-[#2C1E18] hover:bg-[#F3ECE3]"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>

                                <span className="text-sm font-semibold text-[#2C1E18] tabular-nums">
                                  ${(unitPrice * item.quantity).toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </>
              )}

              {step === 'checkout' && (
                <form
                  id="checkout-form"
                  onSubmit={handleCheckoutSubmit}
                  className="space-y-4"
                >
                  <div className="p-3 bg-[#F3ECE3] border border-[#2C1E18]/10 flex items-start gap-2.5 text-xs text-[#2C1E18]">
                    <Info className="w-4 h-4 text-[#944F54] shrink-0 mt-0.5" />
                    <p>
                      Orders are recorded directly in the Beauty Vibe Daily store ledger for confirmation via Cash on Delivery or Direct Bank Transfer.
                    </p>
                  </div>

                  {formError && (
                    <p className="text-xs text-[#944F54] font-medium bg-[#F4E3E4] px-3 py-2">
                      {formError}
                    </p>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#2C1E18] mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) =>
                          setForm({ ...form, fullName: e.target.value })
                        }
                        placeholder="Maya Lin"
                        className="w-full px-3 py-2.5 bg-white border border-[#2C1E18]/15 text-sm focus:outline-none focus:border-[#B56B70]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#2C1E18] mb-1">
                          Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) =>
                            setForm({ ...form, email: e.target.value })
                          }
                          placeholder="maya@example.com"
                          className="w-full px-3 py-2.5 bg-white border border-[#2C1E18]/15 text-sm focus:outline-none focus:border-[#B56B70]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#2C1E18] mb-1">
                          Phone *
                        </label>
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) =>
                            setForm({ ...form, phone: e.target.value })
                          }
                          placeholder="+1 (555) 234-5678"
                          className="w-full px-3 py-2.5 bg-white border border-[#2C1E18]/15 text-sm focus:outline-none focus:border-[#B56B70]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#2C1E18] mb-1">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.address}
                        onChange={(e) =>
                          setForm({ ...form, address: e.target.value })
                        }
                        placeholder="240 Mercer Street, Apt 4B"
                        className="w-full px-3 py-2.5 bg-white border border-[#2C1E18]/15 text-sm focus:outline-none focus:border-[#B56B70]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#2C1E18] mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.city}
                          onChange={(e) =>
                            setForm({ ...form, city: e.target.value })
                          }
                          placeholder="New York"
                          className="w-full px-3 py-2.5 bg-white border border-[#2C1E18]/15 text-sm focus:outline-none focus:border-[#B56B70]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#2C1E18] mb-1">
                          Postal Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.postalCode}
                          onChange={(e) =>
                            setForm({ ...form, postalCode: e.target.value })
                          }
                          placeholder="10012"
                          className="w-full px-3 py-2.5 bg-white border border-[#2C1E18]/15 text-sm focus:outline-none focus:border-[#B56B70]"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[#2C1E18] mb-1.5">
                        Delivery Speed
                      </span>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, shippingMethod: 'standard' })
                          }
                          className={`p-2.5 border text-left text-xs ${
                            form.shippingMethod === 'standard'
                              ? 'border-[#2C1E18] bg-white'
                              : 'border-[#2C1E18]/15 text-[#6E5D55]'
                          }`}
                        >
                          <div className="font-semibold text-[#2C1E18]">
                            Standard (3–5d)
                          </div>
                          <div className="tabular-nums mt-0.5">
                            {subtotal >= settings.freeShippingThreshold
                              ? 'Complimentary'
                              : `$${settings.standardShippingFee.toFixed(2)}`}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, shippingMethod: 'express' })
                          }
                          className={`p-2.5 border text-left text-xs ${
                            form.shippingMethod === 'express'
                              ? 'border-[#2C1E18] bg-white'
                              : 'border-[#2C1E18]/15 text-[#6E5D55]'
                          }`}
                        >
                          <div className="font-semibold text-[#2C1E18]">
                            Express (1–2d)
                          </div>
                          <div className="tabular-nums mt-0.5">
                            ${settings.expressShippingFee.toFixed(2)}
                          </div>
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[#2C1E18] mb-1.5">
                        Payment Method
                      </span>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, paymentMethod: 'cod' })
                          }
                          className={`p-2.5 border text-left text-xs ${
                            form.paymentMethod === 'cod'
                              ? 'border-[#2C1E18] bg-white'
                              : 'border-[#2C1E18]/15 text-[#6E5D55]'
                          }`}
                        >
                          <div className="font-semibold text-[#2C1E18]">
                            Cash on Delivery
                          </div>
                          <div className="text-[11px] text-[#6E5D55] mt-0.5">
                            Pay at doorstep
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, paymentMethod: 'bank-transfer' })
                          }
                          className={`p-2.5 border text-left text-xs ${
                            form.paymentMethod === 'bank-transfer'
                              ? 'border-[#2C1E18] bg-white'
                              : 'border-[#2C1E18]/15 text-[#6E5D55]'
                          }`}
                        >
                          <div className="font-semibold text-[#2C1E18]">
                            Bank Transfer
                          </div>
                          <div className="text-[11px] text-[#6E5D55] mt-0.5">
                            Direct verification
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {step === 'confirmation' && latestOrder && (
                <div className="py-6 space-y-5">
                  <div className="flex items-center gap-3 text-[#5C6F5D]">
                    <CheckCircle2 className="w-7 h-7 shrink-0" />
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] font-semibold">
                        Order #{latestOrder.orderNumber}
                      </p>
                      <h3 className="font-serif text-2xl text-[#2C1E18] font-semibold">
                        Order Recorded Successfully
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-[#6E5D55] leading-relaxed">
                    Thank you, {latestOrder.customer.fullName}. Your order is
                    logged in our store system ({latestOrder.status}). Keep your
                    reference #{latestOrder.orderNumber} handy.
                  </p>

                  <div className="bg-white border border-[#2C1E18]/10 p-4 space-y-2.5 text-xs">
                    {latestOrder.items.map((item, i) => (
                      <div
                        key={`${item.productId}-${i}`}
                        className="flex justify-between gap-3"
                      >
                        <span className="text-[#2C1E18]">
                          {item.quantity}× {item.name}
                          {item.variantLabel ? ` (${item.variantLabel})` : ''}
                        </span>
                        <span className="tabular-nums font-medium">
                          ${(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2.5 border-t border-[#2C1E18]/10 flex justify-between font-semibold text-sm text-[#2C1E18]">
                      <span>Estimated Total</span>
                      <span className="tabular-nums">
                        ${latestOrder.total.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onNavigate({ page: 'shop', category: 'all' });
                    }}
                    className="w-full py-3 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase"
                  >
                    Continue Browsing
                  </button>
                </div>
              )}
            </div>

            {/* Footer Totals & CTA */}
            {cart.length > 0 && step !== 'confirmation' && (
              <div className="p-6 bg-white border-t border-[#2C1E18]/10 space-y-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#6E5D55]">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#2C1E18] font-medium">
                      ${subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#6E5D55]">
                    <span>Estimated Shipping</span>
                    <span className="tabular-nums text-[#2C1E18]">
                      {shipping === 0 ? 'Complimentary' : `$${shipping.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#2C1E18] pt-2 border-t border-[#2C1E18]/10">
                    <span>Total</span>
                    <span className="tabular-nums">${total.toFixed(2)}</span>
                  </div>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full py-3.5 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase transition-colors"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="px-4 py-3.5 border border-[#2C1E18]/20 text-xs font-semibold uppercase tracking-[0.1em] text-[#2C1E18]"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting}
                      className="flex-1 py-3.5 bg-[#2C1E18] hover:bg-[#944F54] disabled:opacity-60 text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase transition-colors"
                    >
                      {submitting ? 'Confirming...' : 'Place Order'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   2. WISHLIST DRAWER
   ============================================================================ */
interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onMoveToBag: (product: Product) => void;
  onNavigate: (route: ActiveRoute) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  open,
  onClose,
  wishlist,
  onToggleWishlist,
  onMoveToBag,
  onNavigate,
}) => {
  const { products } = useStore();
  const savedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2C1E18]/45 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Saved wishlist"
            className="relative w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-l border-[#2C1E18]/12"
          >
            <div className="px-6 py-5 border-b border-[#2C1E18]/10 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-[#944F54]" />
                <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
                  Saved Favorites
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close wishlist"
                className="p-2 text-[#6E5D55] hover:text-[#2C1E18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {savedProducts.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <Heart className="w-10 h-10 text-[#6E5D55]/35 mx-auto" strokeWidth={1.2} />
                  <h3 className="font-serif text-2xl text-[#2C1E18]">
                    Nothing saved yet
                  </h3>
                  <p className="text-xs text-[#6E5D55]">
                    Tap the heart icon on any product to curate your personal beauty shelf.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#2C1E18]/10">
                  {savedProducts.map((product) => (
                    <li key={product.id} className="py-4 flex gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate({ page: 'product', productSlug: product.slug });
                        }}
                        className="w-20 h-20 bg-[#F3ECE3] shrink-0 overflow-hidden"
                      >
                        <SafeImage
                          src={product.image}
                          alt={product.name}
                          className={`w-full h-full object-cover ${product.imageFocus || 'object-center'}`}
                          containerClassName="w-full h-full"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onNavigate({
                                page: 'product',
                                productSlug: product.slug,
                              });
                            }}
                            className="text-sm font-semibold text-[#2C1E18] hover:text-[#944F54] truncate text-left"
                          >
                            {product.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(product.id)}
                            aria-label="Remove from wishlist"
                            className="text-[#6E5D55] hover:text-[#944F54]"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#6E5D55] mt-0.5 tabular-nums">
                          ${product.price.toFixed(2)} · {CATEGORY_MAP[product.category]?.shortName}
                        </p>
                        <button
                          type="button"
                          onClick={() => onMoveToBag(product)}
                          className="mt-2.5 px-3 py-1.5 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors"
                        >
                          Move to Bag
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   3. SEARCH OVERLAY MODAL
   ============================================================================ */
interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: ActiveRoute) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  const { products } = useStore();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.shortNote.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [products, query]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2C1E18]/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-2xl bg-[#FAF7F2] border border-[#2C1E18]/15 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center px-5 py-4 bg-white border-b border-[#2C1E18]/10 gap-3">
              <Search className="w-4 h-4 text-[#6E5D55]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim()) {
                    onClose();
                    onNavigate({ page: 'shop', category: 'all', query });
                  }
                }}
                placeholder="Search perfumes, lipsticks, silk scrunchies, jewelry..."
                className="flex-1 bg-transparent text-sm text-[#2C1E18] placeholder:text-[#6E5D55] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1 text-[#6E5D55] hover:text-[#2C1E18]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[#6E5D55]">
                <span>{query ? 'Matching Finds' : 'Popular Searches'}</span>
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate({ page: 'shop', category: 'all', query });
                    }}
                    className="text-[#944F54] font-semibold"
                  >
                    View all in catalog →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {matches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate({ page: 'product', productSlug: p.slug });
                    }}
                    className="flex items-center gap-3 p-2 bg-white border border-[#2C1E18]/8 hover:border-[#B56B70] text-left transition-colors"
                  >
                    <div className="w-14 h-14 bg-[#F3ECE3] shrink-0 overflow-hidden">
                      <SafeImage
                        src={p.image}
                        alt={p.name}
                        className={`w-full h-full object-cover ${p.imageFocus || 'object-center'}`}
                        containerClassName="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-[0.1em] text-[#6E5D55] truncate">
                        {p.brand} · {p.subcategory}
                      </p>
                      <p className="text-sm font-medium text-[#2C1E18] truncate">
                        {p.name}
                      </p>
                      <p className="text-xs font-semibold text-[#944F54] tabular-nums">
                        ${p.price.toFixed(2)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   4. QUICK VIEW MODAL
   ============================================================================ */
interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    variantId?: string,
    variantLabel?: string
  ) => void;
  onOpenFullProduct: (slug: string) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onOpenFullProduct,
}) => {
  const [variantId, setVariantId] = useState<string | undefined>(undefined);

  if (!product) return null;

  const activeVariantId = variantId ?? product.variants?.[0]?.id;
  const activeVariant = product.variants?.find((v) => v.id === activeVariantId);
  const price = getEffectivePrice(product, activeVariantId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#2C1E18]/50 backdrop-blur-[2px]"
      />
      <div className="relative w-full max-w-2xl bg-[#FAF7F2] border border-[#2C1E18]/15 shadow-2xl grid grid-cols-1 sm:grid-cols-2 overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-white/90 border border-[#2C1E18]/10 flex items-center justify-center text-[#2C1E18] hover:text-[#944F54]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/3] sm:aspect-auto sm:h-full bg-[#F3ECE3]">
          <SafeImage
            src={product.image}
            alt={product.name}
            className={`w-full h-full object-cover ${product.imageFocus || 'object-center'}`}
            containerClassName="w-full h-full"
          />
        </div>

        <div className="p-6 sm:p-7 flex flex-col justify-between gap-4 bg-white">
          <div className="space-y-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E5D55]">
              {product.brand} · {product.subcategory}
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#2C1E18]">
              {product.name}
            </h3>
            <p className="text-lg font-semibold text-[#2C1E18] tabular-nums">
              ${price.toFixed(2)}
            </p>
            <p className="text-xs text-[#6E5D55] leading-relaxed">
              {product.description}
            </p>

            {product.variants && product.variants.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.12em] text-[#6E5D55]">
                  Option: {activeVariant?.label}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariantId(v.id)}
                      className={`px-2.5 py-1 text-xs border ${
                        v.id === activeVariantId
                          ? 'border-[#2C1E18] bg-[#FAF7F2] font-medium'
                          : 'border-[#2C1E18]/15 text-[#6E5D55]'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-[#2C1E18]/10">
            <button
              type="button"
              disabled={product.stockCount <= 0}
              onClick={() => {
                onAddToCart(
                  product,
                  1,
                  activeVariant?.id,
                  activeVariant?.label
                );
                onClose();
              }}
              className="w-full py-3 bg-[#2C1E18] hover:bg-[#944F54] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase transition-colors"
            >
              Add to Bag
            </button>
            <button
              type="button"
              onClick={() => {
                const slug = product.slug;
                onClose();
                onOpenFullProduct(slug);
              }}
              className="w-full py-2.5 text-xs font-medium text-[#6E5D55] hover:text-[#2C1E18] underline underline-offset-4"
            >
              View Full Product Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. ACCOUNT / SAVED DEMO ORDERS & POLICY INFO MODALS
   ============================================================================ */
interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  orders: DemoOrderRecord[];
  onOpenOwnerPortal: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  orders,
  onOpenOwnerPortal,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#2C1E18]/45 backdrop-blur-[2px]"
      />
      <div className="relative w-full max-w-lg bg-[#FAF7F2] border border-[#2C1E18]/15 p-6 sm:p-8 shadow-2xl max-h-[82vh] overflow-y-auto space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#2C1E18]/10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E5D55]">
              Account & Store Portal
            </p>
            <h3 className="font-serif text-2xl font-semibold text-[#2C1E18]">
              Orders & Owner Access
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-2 text-[#6E5D55] hover:text-[#2C1E18]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Owner / Admin Portal Direct Access Card */}
        <div className="bg-[#2C1E18] text-[#FAF7F2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#EEDADB]">
              <Lock className="w-3.5 h-3.5" />
              <span>Store Owner Only</span>
            </div>
            <p className="font-serif text-xl font-semibold">
              Owner Admin & Sales Ledger
            </p>
            <p className="text-xs text-[#FAF7F2]/75">
              Open sales hisaab, profit summary, order updates, inventory & expenses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenOwnerPortal();
            }}
            className="px-4 py-2.5 bg-[#FAF7F2] text-[#2C1E18] hover:bg-[#EEDADB] text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap shrink-0 transition-colors"
          >
            Open Admin →
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.14em] text-[#6E5D55] font-medium">
            Your Recent Storefront Orders
          </p>
          {orders.length === 0 ? (
            <p className="text-sm text-[#6E5D55] py-4 text-center bg-white border border-[#2C1E18]/8">
              No recent orders placed in this browser yet.
            </p>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.orderNumber}
                className="bg-white border border-[#2C1E18]/10 p-4 space-y-2 text-xs"
              >
                <div className="flex justify-between font-semibold text-[#2C1E18]">
                  <span>Order #{ord.orderNumber}</span>
                  <span className="tabular-nums">${ord.total.toFixed(2)}</span>
                </div>
                <p className="text-[#6E5D55]">
                  {ord.customer.fullName} · {ord.customer.city}
                </p>
                <p className="text-[11px] text-[#944F54]">{ord.status}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface InfoModalProps {
  title: string | null;
  onClose: () => void;
}

const POLICY_COPY: Record<string, string> = {
  'About Us':
    'Beauty Vibe Daily is a modern multi-category beauty and lifestyle destination inspired by everyday rituals—bringing together clean skincare, soft-focus cosmetics, signature fragrances, silk hair accessories, and tarnish-resistant jewelry in one curated boutique.',
  Contact:
    'Reach our concierge team Monday–Friday, 9am–6pm EST at concierge@beautyvibedaily.com or send us a direct message on Instagram @beau.tyvibedaily.',
  'Shipping & Delivery':
    'Orders ship within 1–2 business days in recyclable cream linen-textured packaging. Enjoy complimentary standard shipping on orders over $75.',
  'Returns & Refunds':
    'Unopened items in original packaging may be returned within 30 days of delivery for a full refund or store credit.',
  'Privacy Policy':
    'Your bag, wishlist, and checkout previews are stored locally in your browser during this storefront experience. No third-party tracking or live payment credentials are collected.',
  'Terms & Conditions':
    'This storefront presents a curated Beauty Vibe Daily catalog and local cart/wishlist persistence architecture ready for backend payment and inventory integration.',
};

export const InfoModal: React.FC<InfoModalProps> = ({ title, onClose }) => {
  if (!title) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#2C1E18]/45 backdrop-blur-[2px]"
      />
      <div className="relative w-full max-w-md bg-[#FAF7F2] border border-[#2C1E18]/15 p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-[#2C1E18]/10">
          <h3 className="font-serif text-2xl font-semibold text-[#2C1E18]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#6E5D55] hover:text-[#2C1E18]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-4 text-sm text-[#6E5D55] leading-relaxed">
          {POLICY_COPY[title] ??
            'Beauty Vibe Daily customer care information.'}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-2.5 bg-[#2C1E18] text-[#FAF7F2] text-xs font-semibold tracking-[0.14em] uppercase"
        >
          Close
        </button>
      </div>
    </div>
  );
};
