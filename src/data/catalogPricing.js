export const FREE_SHIPPING_THRESHOLD = 75;
export const STANDARD_SHIPPING_FEE = 8;
export const EXPRESS_SHIPPING_FEE = 18;

export const CATALOG_PRICING = [
  {
    id: 'bvd-gift-01',
    name: 'The Everyday Glow Gift Box',
    category: 'gift-sets',
    price: 128,
    variants: [
      { id: 'v-rose', label: 'Blush Rosewood Edit', priceDelta: 0 },
      { id: 'v-nude', label: 'Warm Champagne Edit', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-mk-01',
    name: 'Velvet Suede Matte Lipstick',
    category: 'makeup',
    price: 28,
    variants: [
      { id: 'v-rosewood', label: '01 Parisian Rosewood', priceDelta: 0 },
      { id: 'v-petal', label: '02 Soft Petal Nude', priceDelta: 0 },
      { id: 'v-berry', label: '03 Spiced Fig', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-mk-02',
    name: 'Silk Cloud Cream Blush Duo',
    category: 'makeup',
    price: 34,
    variants: [
      { id: 'v-bloom', label: 'Rose Bloom', priceDelta: 0 },
      { id: 'v-peach', label: 'Apricot Sun', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-mk-03',
    name: 'Champagne Hour 4-Pan Eye Quad',
    category: 'makeup',
    price: 46,
    variants: [
      { id: 'v-champagne', label: 'Champagne & Cocoa', priceDelta: 0 },
      { id: 'v-rose', label: 'Mauve Cashmere', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-mk-04',
    name: 'Luminous Silk Skin Tint SPF 30',
    category: 'makeup',
    price: 42,
    variants: [
      { id: 'v-light', label: 'Light Neutral', priceDelta: 0 },
      { id: 'v-medium', label: 'Medium Warm', priceDelta: 0 },
      { id: 'v-tan', label: 'Rich Golden', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-fr-01',
    name: 'Aura Frosted Eau de Parfum',
    category: 'fragrance',
    price: 86,
    variants: [
      { id: 'v-50ml', label: '50ml Bottle', priceDelta: 0 },
      { id: 'v-100ml', label: '100ml Deluxe', priceDelta: 32 },
    ],
  },
  {
    id: 'bvd-fr-02',
    name: 'Terra Santal & White Amber Mist',
    category: 'fragrance',
    price: 48,
    variants: [
      { id: 'v-100ml', label: '100ml Fine Mist', priceDelta: 0 },
      { id: 'v-travel', label: '15ml Travel Duo', priceDelta: -16 },
    ],
  },
  {
    id: 'bvd-sk-01',
    name: 'Botanical Dew Barrier Serum',
    category: 'skincare',
    price: 54,
    variants: [
      { id: 'v-30ml', label: '30ml Dropper', priceDelta: 0 },
      { id: 'v-50ml', label: '50ml Jumbo', priceDelta: 22 },
    ],
  },
  {
    id: 'bvd-sk-02',
    name: 'Honey Ceramide Cloud Cream',
    category: 'skincare',
    price: 49,
    variants: [
      { id: 'v-50ml', label: '50ml Glass Jar', priceDelta: 0 },
      { id: 'v-refill', label: '50ml Refill Pod', priceDelta: -8 },
    ],
  },
  {
    id: 'bvd-sk-03',
    name: 'Peptide Pillow Lip Mask',
    category: 'skincare',
    price: 22,
    variants: [
      { id: 'v-vanilla', label: 'Vanilla Bean', priceDelta: 0 },
      { id: 'v-rose', label: 'Rose Honey', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-bd-01',
    name: 'Whipped Shea & Almond Body Soufflé',
    category: 'body-care',
    price: 38,
    variants: [{ id: 'v-200ml', label: '200ml Jar', priceDelta: 0 }],
  },
  {
    id: 'bvd-bd-02',
    name: 'Sunlit Neroli Dry Body Oil',
    category: 'body-care',
    price: 44,
    variants: [{ id: 'v-100ml', label: '100ml Glass Pump', priceDelta: 0 }],
  },
  {
    id: 'bvd-hr-01',
    name: 'Camellia Gloss Repair Hair Oil',
    category: 'hair-care',
    price: 39,
    variants: [{ id: 'v-50ml', label: '50ml Bottle', priceDelta: 0 }],
  },
  {
    id: 'bvd-hr-02',
    name: 'Tortoiseshell Matte Claw Clip Set',
    category: 'hair-care',
    price: 24,
    variants: [
      { id: 'v-amber', label: 'Warm Amber Duo', priceDelta: 0 },
      { id: 'v-ivory', label: 'Cream & Espresso Duo', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-ac-01',
    name: 'Quilted Cloud Vanity Travel Pouch',
    category: 'beauty-accessories',
    price: 45,
    variants: [
      { id: 'v-cream', label: 'Oatmeal Cream', priceDelta: 0 },
      { id: 'v-blush', label: 'Dusty Blush', priceDelta: 0 },
    ],
  },
  {
    id: 'bvd-ac-02',
    name: 'Mulberry Silk Scrunchie Trio',
    category: 'beauty-accessories',
    price: 26,
    variants: [{ id: 'v-neutrals', label: 'Champagne Neutrals', priceDelta: 0 }],
  },
  {
    id: 'bvd-jw-01',
    name: '18k Molten Dome Everyday Hoops',
    category: 'jewelry',
    price: 58,
    variants: [{ id: 'v-gold', label: '18k Gold Vermeil', priceDelta: 0 }],
  },
  {
    id: 'bvd-jw-02',
    name: 'Layered Herringbone & Pearl Chain',
    category: 'jewelry',
    price: 64,
    variants: [{ id: 'v-16in', label: '16–18 in Adjustable', priceDelta: 0 }],
  },
  {
    id: 'bvd-tl-01',
    name: 'Rose Quartz Sculpting Gua Sha',
    category: 'beauty-tools',
    price: 32,
    variants: [{ id: 'v-quartz', label: 'Natural Rose Quartz', priceDelta: 0 }],
  },
  {
    id: 'bvd-bt-01',
    name: 'Santal & Fig Ceramic Ritual Candle',
    category: 'bath-self-care',
    price: 36,
    variants: [{ id: 'v-220g', label: '220g (48hr Burn)', priceDelta: 0 }],
  },
];
