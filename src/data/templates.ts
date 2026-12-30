import type { MenuCategory, MenuItem, Restaurant, TenantTemplateId } from '../types/menu';
import { DEFAULT_CATEGORIES, DEFAULT_MENU_ITEMS, HERO_BANNER_SRC } from './menuData';

export const DEFAULT_RESTAURANT: Restaurant = {
  slug: 'rio-coffee',
  name: 'RIO COFFEE',
  tagline: 'Coffee from the Origin',
  location: 'Addis Ababa, Ethiopia',
  phone: '+251 91 123 4567',
  hours: 'Open daily · 07:30 – 21:00',
  heroImageUrl: HERO_BANNER_SRC,
  heroSteam: true,
  accentColor: '#D49A2A',
  ownerId: 'local-default',
  isPublished: true,
};

export const HERO_PRESETS = [
  {
    id: 'rio-beans',
    label: 'Roasted Beans & Espresso',
    url: '/src/assets/images/rio_origin_hero_1798285520005.jpg',
    hasSteam: true,
  },
  {
    id: 'burger-grill',
    label: 'Charcoal Burger Grill',
    url: '/src/assets/images/hero_burger_grill_1798222453041.jpg',
    hasSteam: false,
  },
  {
    id: 'coffee-bar',
    label: 'Coffee Pouring Bar',
    url: '/src/assets/images/family_coffee_hero_1798222998887.jpg',
    hasSteam: true,
  },
  {
    id: 'pizza-oven',
    label: 'Artisan Pizza',
    url: '/src/assets/images/rio_pizza_margherita_1798283906560.jpg',
    hasSteam: false,
  },
] as const;

export const ACCENT_PRESETS = [
  { label: 'Amber Gold', hex: '#D49A2A' },
  { label: 'Terracotta', hex: '#C85A32' },
  { label: 'Emerald', hex: '#2E7D5A' },
  { label: 'Cobalt', hex: '#2D6CDF' },
  { label: 'Rosewood', hex: '#B44B65' },
  { label: 'Slate Bronze', hex: '#A47148' },
] as const;

export interface TenantTemplate {
  id: TenantTemplateId;
  label: string;
  description: string;
  categories: MenuCategory[];
  items: MenuItem[];
}

const BURGER_CATEGORIES: MenuCategory[] = [
  { id: 'signature-burgers', label: 'Signature Burgers', sortOrder: 0 },
  { id: 'chicken-burgers', label: 'Chicken Burgers', sortOrder: 1 },
  { id: 'fries-sides', label: 'Fries & Sides', sortOrder: 2 },
  { id: 'cold-drinks', label: 'Cold Drinks', sortOrder: 3 },
  { id: 'milkshakes', label: 'Milkshakes', sortOrder: 4 },
];

const BURGER_ITEMS: MenuItem[] = [
  {
    id: 'classic-beef-burger',
    category: 'signature-burgers',
    title: 'Classic Beef Burger',
    price: 480,
    prepMinutes: 10,
    isHotDrink: false,
    isFasting: false,
    imageUrl: '/src/assets/images/classic_wow_burger_1798222455082.jpg',
    shortDesc: 'Flame-grilled beef, cheddar, house sauce',
    fullDesc: 'Juicy grilled beef patty topped with melted cheddar, crisp lettuce, fresh tomato, and signature sauce on a toasted bun.',
    sortOrder: 0,
  },
  {
    id: 'double-cheese-smash',
    category: 'signature-burgers',
    title: 'Double Cheese Smash',
    price: 620,
    prepMinutes: 12,
    isHotDrink: false,
    isFasting: false,
    imageUrl: '/src/assets/images/double_cheese_smash_1798222455261.jpg',
    shortDesc: 'Twin smashed patties & double cheddar',
    fullDesc: 'Two crispy-edged smashed beef patties layered with double cheddar, pickles, caramelized onions, and smoky burger sauce.',
    sortOrder: 1,
  },
  {
    id: 'crispy-chicken-burger',
    category: 'chicken-burgers',
    title: 'Crispy Chicken Burger',
    price: 540,
    prepMinutes: 10,
    isHotDrink: false,
    isFasting: false,
    imageUrl: '/src/assets/images/crispy_chicken_burger_1798222457104.jpg',
    shortDesc: 'Buttermilk fried chicken & garlic slaw',
    fullDesc: 'Golden crispy chicken fillet with crunchy house slaw, pickles, and creamy garlic mayo inside a soft brioche bun.',
    sortOrder: 2,
  },
  {
    id: 'golden-french-fries',
    category: 'fries-sides',
    title: 'Golden French Fries',
    price: 260,
    prepMinutes: 6,
    isHotDrink: false,
    isFasting: true,
    imageUrl: '/src/assets/images/golden_french_fries_1798222456114.jpg',
    shortDesc: 'Crisp salted potato fries',
    fullDesc: 'Double-fried golden potato strips tossed in sea salt and served crisp with dipping sauce.',
    sortOrder: 3,
  },
  {
    id: 'fresh-mint-mojito',
    category: 'cold-drinks',
    title: 'Fresh Mint Mojito',
    price: 260,
    prepMinutes: 4,
    isHotDrink: false,
    isFasting: true,
    imageUrl: '/src/assets/images/rio_mint_mojito_real_1798285527178.jpg',
    shortDesc: 'Chilled lime, fresh mint & sparkling soda',
    fullDesc: 'Refreshing non-alcoholic mocktail muddled with garden mint, lime wedges, cane syrup, and sparkling water over ice.',
    sortOrder: 4,
  },
  {
    id: 'oreo-milkshake',
    category: 'milkshakes',
    title: 'Oreo Milkshake',
    price: 390,
    prepMinutes: 5,
    isHotDrink: false,
    isFasting: false,
    imageUrl: '/src/assets/images/oreo_milkshake_1798222456079.jpg',
    shortDesc: 'Thick vanilla shake & crushed cookies',
    fullDesc: 'Rich vanilla ice cream spun thick with cold milk and crushed chocolate sandwich cookies.',
    sortOrder: 5,
  },
];

const STARTER_CATEGORIES: MenuCategory[] = [
  { id: 'starters', label: 'Starters', sortOrder: 0 },
  { id: 'mains', label: 'Main Dishes', sortOrder: 1 },
  { id: 'drinks', label: 'Drinks', sortOrder: 2 },
];

export const TENANT_TEMPLATES: TenantTemplate[] = [
  {
    id: 'blank',
    label: 'Blank Menu',
    description: 'Start clean with Starters, Main Dishes, and Drinks.',
    categories: STARTER_CATEGORIES,
    items: [],
  },
  {
    id: 'coffee_house',
    label: 'Coffee House (Full)',
    description: 'All 6 categories and 115 items ready to customize.',
    categories: DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, sortOrder: idx })),
    items: DEFAULT_MENU_ITEMS.map((item, idx) => ({ ...item, sortOrder: idx })),
  },
  {
    id: 'burger_grill',
    label: 'Burger & Grill',
    description: '5 burger categories with 6 starter signature items.',
    categories: BURGER_CATEGORIES,
    items: BURGER_ITEMS,
  },
];
