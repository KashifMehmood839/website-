import React, { useState } from 'react';
import { Check, Instagram } from 'lucide-react';
import { saveNewsletterSubscriber } from '../services/commerceAdapter';
import { ActiveRoute } from '../types/commerce';

interface FooterProps {
  onNavigate: (route: ActiveRoute) => void;
  onOpenPolicy: (title: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenPolicy }) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleFooterNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    saveNewsletterSubscriber(email);
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-[#2C1E18] text-[#FAF7F2] border-t border-[#2C1E18]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-serif text-2xl font-semibold tracking-[0.06em]">
              BEAUTY VIBE DAILY
            </h2>
            <p className="text-sm text-[#FAF7F2]/75 leading-relaxed max-w-sm">
              Your destination for beauty, self-care, accessories, and everyday
              favorites.
            </p>

            {/* Social Links */}
            <div className="pt-2 flex items-center gap-4 text-xs uppercase tracking-[0.12em]">
              <a
                href="https://www.instagram.com/beau.tyvibedaily/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#FAF7F2]/85 hover:text-[#EEDADB] transition-colors"
              >
                <Instagram className="w-4 h-4" />
                <span>Instagram</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenPolicy('Contact')}
                className="text-[#FAF7F2]/85 hover:text-[#EEDADB] transition-colors"
              >
                TikTok
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicy('Contact')}
                className="text-[#FAF7F2]/85 hover:text-[#EEDADB] transition-colors"
              >
                Facebook
              </button>
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.16em] text-[#C4A470] font-semibold">
              Shop
            </h3>
            <ul className="space-y-2 text-sm text-[#FAF7F2]/80">
              {[
                { label: 'Shop All', cat: 'all' as const },
                { label: 'Skincare', cat: 'skincare' as const },
                { label: 'Makeup', cat: 'makeup' as const },
                { label: 'Hair Care', cat: 'hair-care' as const },
                { label: 'Fragrances', cat: 'fragrance' as const },
                { label: 'Body Care', cat: 'body-care' as const },
                { label: 'Accessories', cat: 'beauty-accessories' as const },
                { label: 'Gift Sets', cat: 'gift-sets' as const },
              ].map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'shop', category: link.cat })
                    }
                    className="hover:text-[#EEDADB] transition-colors text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.16em] text-[#C4A470] font-semibold">
              Care & Info
            </h3>
            <ul className="space-y-2 text-sm text-[#FAF7F2]/80">
              {[
                'About Us',
                'Contact',
                'Shipping & Delivery',
                'Returns & Refunds',
                'Privacy Policy',
                'Terms & Conditions',
              ].map((item) => (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => onOpenPolicy(item)}
                    className="hover:text-[#EEDADB] transition-colors text-left"
                  >
                    {item}
                  </button>
                </li>
              ))}
              <li className="pt-2 border-t border-[#FAF7F2]/12">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'owner-ledger' })}
                  className="text-xs uppercase tracking-[0.12em] text-[#C4A470] hover:text-[#FAF7F2] transition-colors text-left"
                >
                  Owner Sales Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Footer Newsletter */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs uppercase tracking-[0.16em] text-[#C4A470] font-semibold">
              The Daily Note
            </h3>
            <p className="text-sm text-[#FAF7F2]/75">
              First access to new beauty drops, curated gift edits, and seasonal finds.
            </p>
            <form onSubmit={handleFooterNewsletter} className="space-y-2 pt-1">
              <div className="flex">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  aria-label="Footer newsletter email"
                  className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#FAF7F2]/10 border border-[#FAF7F2]/20 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/50 focus:outline-none focus:border-[#C4A470]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#FAF7F2] text-[#2C1E18] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#EEDADB] transition-colors shrink-0"
                >
                  Join
                </button>
              </div>
              {error && <p className="text-xs text-[#EEDADB]">{error}</p>}
              {subscribed && (
                <p className="text-xs text-[#EEDADB] inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>You’re on the list.</span>
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Legal + Payment Badges */}
        <div className="mt-12 pt-8 border-t border-[#FAF7F2]/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF7F2]/60">
          <p>© {new Date().getFullYear()} Beauty Vibe Daily. All rights reserved.</p>

          <div className="flex items-center gap-2.5" aria-label="Supported payment methods">
            {['VISA', 'MASTERCARD', 'AMEX', 'APPLE PAY', 'SHOP PAY'].map(
              (method) => (
                <span
                  key={method}
                  className="px-2 py-1 border border-[#FAF7F2]/20 text-[10px] tracking-[0.08em] text-[#FAF7F2]/80"
                >
                  {method}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
