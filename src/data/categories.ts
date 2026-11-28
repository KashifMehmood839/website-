import { CategoryDefinition, CategorySlug } from '../types/commerce';

export const IMAGES = {
  hero: '/src/assets/images/hero_beauty_vibe_1795851554355.jpg',
  skincare: '/src/assets/images/beauty_skincare_bodycare_1795851555221.jpg',
  makeup: '/src/assets/images/beauty_makeup_collection_1795851555569.jpg',
  fragrance: '/src/assets/images/beauty_fragrance_perfume_1795851555976.jpg',
  hairAccessories: '/src/assets/images/beauty_hair_accessories_1795851556369.jpg',
  jewelryTools: '/src/assets/images/beauty_jewelry_tools_1795851556524.jpg',
} as const;

export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: 'skincare',
    name: 'Skincare & Glow Rituals',
    shortName: 'Skincare',
    tagline: 'Barrier-first drops & hydration',
    description:
      'Dewy botanical serums, ceramide creams, and gentle daily cleansers curated for calm, luminous skin.',
    image: IMAGES.skincare,
    imageFocus: 'object-center',
    subcategories: ['Serums', 'Moisturizers', 'Lip & Eye Care', 'Cleansers'],
  },
  {
    slug: 'makeup',
    name: 'Makeup & Cosmetics',
    shortName: 'Makeup',
    tagline: 'Soft-focus color for daily wear',
    description:
      'Satin suede lipsticks, weightless cream blushes, champagne eye quads, and cushion glow foundations.',
    image: IMAGES.makeup,
    imageFocus: 'object-center',
    subcategories: ['Lip Color', 'Cheek & Glow', 'Eye Palettes', 'Complexion'],
  },
  {
    slug: 'hair-care',
    name: 'Hair Care & Styling',
    shortName: 'Hair Care',
    tagline: 'Weightless shine & silk hold',
    description:
      'Cold-pressed botanical hair oils, repairing silk masks, and effortless claw clips for glossy waves.',
    image: IMAGES.hairAccessories,
    imageFocus: 'object-left',
    subcategories: ['Hair Oils', 'Masks & Mist', 'Claw Clips & Silk'],
  },
  {
    slug: 'fragrance',
    name: 'Fragrance & Body Mist',
    shortName: 'Fragrance',
    tagline: 'Clean skin scents & warm amber',
    description:
      'Modern eau de parfum bottles, airy peony mists, and travel roll-ons crafted to linger gently all day.',
    image: IMAGES.fragrance,
    imageFocus: 'object-center',
    subcategories: ['Eau de Parfum', 'Body Mist', 'Travel Roll-Ons'],
  },
  {
    slug: 'body-care',
    name: 'Body Care & Oils',
    shortName: 'Body Care',
    tagline: 'Whipped shea & sunlit oils',
    description:
      'Velvet whipped body butters, nourishing dry body oils, and gentle sugar polishes for head-to-toe softness.',
    image: IMAGES.skincare,
    imageFocus: 'object-right',
    subcategories: ['Body Oils', 'Body Cream', 'Body Polish'],
  },
  {
    slug: 'beauty-accessories',
    name: 'Beauty Accessories',
    shortName: 'Accessories',
    tagline: 'Pouches, mirrors & vanity accents',
    description:
      'Quilted vegan-leather vanity cases, brushed travel mirrors, and silk scrunchies made for daily bags.',
    image: IMAGES.hairAccessories,
    imageFocus: 'object-right',
    subcategories: ['Travel Pouches', 'Silk Scrunchies', 'Vanity Mirrors'],
  },
  {
    slug: 'jewelry',
    name: 'Everyday Jewelry',
    shortName: 'Jewelry',
    tagline: '18k gold-plated modern pieces',
    description:
      'Water-resistant sculpted hoops, dainty layered herringbone chains, and everyday ear cuffs.',
    image: IMAGES.jewelryTools,
    imageFocus: 'object-left',
    subcategories: ['Hoop Earrings', 'Layered Necklaces', 'Rings & Cuffs'],
  },
  {
    slug: 'beauty-tools',
    name: 'Beauty Tools & Brushes',
    shortName: 'Beauty Tools',
    tagline: 'Sculpting stones & plush brushes',
    description:
      'Hand-carved rose quartz gua sha stones, cloud-soft vegan cheek brushes, and precision lash curlers.',
    image: IMAGES.jewelryTools,
    imageFocus: 'object-center',
    subcategories: ['Gua Sha & Rollers', 'Makeup Brushes', 'Lash & Brow Tools'],
  },
  {
    slug: 'bath-self-care',
    name: 'Bath, Candles & Self-Care',
    shortName: 'Bath & Candles',
    tagline: 'Evening wind-down essentials',
    description:
      'Slow-burning santal ceramic candles, mineral bath soaks, and calming linen mists for quiet nights.',
    image: IMAGES.jewelryTools,
    imageFocus: 'object-right',
    subcategories: ['Scented Candles', 'Bath Soaks', 'Aromatherapy'],
  },
  {
    slug: 'gift-sets',
    name: 'Curated Gift Sets',
    shortName: 'Gift Sets',
    tagline: 'Ready-to-gift beauty boxes',
    description:
      'Signature keepsake boxes pairing perfume, velvet lip color, skincare drops, and gold hoops.',
    image: IMAGES.hero,
    imageFocus: 'object-center',
    subcategories: ['Signature Boxes', 'Bridal & Celebrations', 'Travel Edits'],
  },
];

export const CATEGORY_MAP: Record<CategorySlug, CategoryDefinition> =
  CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.slug] = cat;
      return acc;
    },
    {} as Record<CategorySlug, CategoryDefinition>
  );
