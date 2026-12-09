import { ProductItem } from '../types';

export const STOREFRONT_CATEGORIES = [
  'Electronics',
  'Books & Education',
  'Notes & Study Materials',
  'Stationery',
  'Hostel Essentials',
  'Fashion',
  'Sports & Fitness',
  'Cycles & Transport',
  'Room Essentials',
  'Gaming',
  'Others',
] as const;

export type StorefrontCategory = (typeof STOREFRONT_CATEGORIES)[number];
export type SimpleCondition = 'New' | 'Like New' | 'Used';

export interface MarketplaceProduct extends ProductItem {
  storefrontCategory: StorefrontCategory;
  simpleCondition: SimpleCondition;
  isDemo?: boolean;
  isTrending?: boolean;
  isMostWanted?: boolean;
  isStudentEssential?: boolean;
}

export const CATEGORY_META: Record<
  StorefrontCategory,
  { subtitle: string; image: string }
> = {
  Electronics: {
    subtitle: 'Laptops, headphones, power banks, keyboards',
    image: '/src/assets/images/product_audio_accessories_1796814112645.jpg',
  },
  'Books & Education': {
    subtitle: 'Engineering texts, coding, novels, GATE prep',
    image: '/src/assets/images/product_engineering_books_1796813506266.jpg',
  },
  'Notes & Study Materials': {
    subtitle: 'Handwritten notes, lab files, PYQ papers',
    image: '/src/assets/images/product_notes_stationery_1796814110837.jpg',
  },
  Stationery: {
    subtitle: 'Calculators, notebooks, drafters, pens',
    image: '/src/assets/images/product_scientific_kit_1796813509277.jpg',
  },
  'Hostel Essentials': {
    subtitle: 'Lamps, extension boards, kettles, storage',
    image: '/src/assets/images/product_hostel_lamp_1796813508249.jpg',
  },
  Fashion: {
    subtitle: 'Jackets, sneakers, backpacks, watches',
    image: '/src/assets/images/product_fashion_campus_1796814111743.jpg',
  },
  'Sports & Fitness': {
    subtitle: 'Badminton rackets, footballs, gym gear',
    image: '/src/assets/images/product_sports_fitness_1796814111597.jpg',
  },
  'Cycles & Transport': {
    subtitle: 'Campus bicycles, locks, helmets',
    image: '/src/assets/images/product_bicycle_campus_1796813506451.jpg',
  },
  'Room Essentials': {
    subtitle: 'Study tables, chairs, organizers, decor',
    image: '/src/assets/images/product_room_setup_1796814110474.jpg',
  },
  Gaming: {
    subtitle: 'Controllers, gaming mice, mechanical decks',
    image: '/src/assets/images/product_gaming_gear_1796814110237.jpg',
  },
  Others: {
    subtitle: 'Musical instruments, art kits, misc gear',
    image: '/src/assets/images/hero_campus_marketplace_1796813507151.jpg',
  },
};

export function mapBackendToStorefrontCategory(backendCat: string, title = ''): StorefrontCategory {
  const lower = title.toLowerCase();
  if (lower.includes('note') || lower.includes('lab file') || lower.includes('paper')) {
    return 'Notes & Study Materials';
  }
  if (lower.includes('calculator') || lower.includes('drafter') || lower.includes('pen')) {
    return 'Stationery';
  }
  if (lower.includes('keyboard') && lower.includes('gaming')) {
    return 'Gaming';
  }
  switch (backendCat) {
    case 'Electronics':
      return 'Electronics';
    case 'Books & Notes':
      return 'Books & Education';
    case 'Hostel Essentials':
      return 'Hostel Essentials';
    case 'Cycles & Mobility':
      return 'Cycles & Transport';
    case 'Lab & Drafting':
      return 'Stationery';
    case 'Apparel & Gear':
      return 'Fashion';
    default:
      return 'Others';
  }
}

export function mapStorefrontToBackendCategory(sf: StorefrontCategory): string {
  switch (sf) {
    case 'Electronics':
    case 'Gaming':
      return 'Electronics';
    case 'Books & Education':
    case 'Notes & Study Materials':
      return 'Books & Notes';
    case 'Stationery':
      return 'Lab & Drafting';
    case 'Hostel Essentials':
    case 'Room Essentials':
      return 'Hostel Essentials';
    case 'Cycles & Transport':
      return 'Cycles & Mobility';
    case 'Fashion':
      return 'Apparel & Gear';
    default:
      return 'Other';
  }
}

export function mapToSimpleCondition(cond: string): SimpleCondition {
  if (cond === 'Brand New' || cond === 'New') return 'New';
  if (cond === 'Like New') return 'Like New';
  return 'Used';
}

export function enrichLiveProduct(p: ProductItem, index = 0): MarketplaceProduct {
  return {
    ...p,
    storefrontCategory: mapBackendToStorefrontCategory(p.category, p.title),
    simpleCondition: mapToSimpleCondition(p.condition),
    isDemo: false,
    isTrending: index < 3 || p.views >= 2,
    isMostWanted: Boolean(p.originalPrice && p.originalPrice > p.price * 1.4),
    isStudentEssential: ['Books & Notes', 'Lab & Drafting', 'Hostel Essentials'].includes(
      p.category
    ),
  };
}

// Clearly labeled frontend-only demo showcase catalog across all 11 GLA categories
// (Zero fake reviews or fabricated seller ratings — ratingAverage/ratingCount stay 0)
const DEMO_NOW = new Date('2026-12-08T10:00:00Z').toISOString();

function demoPickup(name: string, zone: string) {
  return {
    _id: `demo-pickup-${name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    zone,
    landmarks: `Standard GLA meetup spot at ${name}.`,
    timings: '09:00 AM – 06:30 PM',
    safetyNote: 'Public campus commons · Daylight inspection recommended',
  };
}

export const DEMO_PRODUCTS: MarketplaceProduct[] = [
  {
    _id: 'demo-notes-dsa-pack',
    seller: {
      _id: 'demo-seller-1',
      name: 'Sample Listing · CSE 3rd Year',
      department: 'B.Tech CSE',
      year: '3rd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Complete 4th Sem Handwritten Notes + Solved PYQs (OS, DBMS, CN)',
    description:
      'Sample showcase listing: Spiral-bound handwritten lecture notes covering Unit 1–5 with previous 4 years of GLA mid-term and end-term question papers.',
    price: 90,
    originalPrice: 250,
    category: 'Books & Notes',
    storefrontCategory: 'Notes & Study Materials',
    condition: 'Good',
    simpleCondition: 'Used',
    imageUrl: '/src/assets/images/product_notes_stationery_1796814110837.jpg',
    pickupLocation: demoPickup('Central Library Atrium', 'Library Wing'),
    allowSwap: false,
    swapPreferences: '',
    status: 'available',
    views: 42,
    createdAt: DEMO_NOW,
    isDemo: true,
    isTrending: true,
    isMostWanted: true,
    isStudentEssential: true,
  },
  {
    _id: 'demo-stationery-notebooks',
    seller: {
      _id: 'demo-seller-2',
      name: 'Sample Listing · ME 2nd Year',
      department: 'B.Tech Mechanical',
      year: '2nd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Pack of 3 Unruled A4 Spiral Lab Notebooks + Gel Pens & Highlighter',
    description:
      'Sample showcase listing: Unused thick-GSM spiral notebooks left over from semester bundle, paired with two matte black gel pens.',
    price: 85,
    originalPrice: 180,
    category: 'Lab & Drafting',
    storefrontCategory: 'Stationery',
    condition: 'Brand New',
    simpleCondition: 'New',
    imageUrl: '/src/assets/images/product_notes_stationery_1796814110837.jpg',
    pickupLocation: demoPickup('AB-1 Central Courtyard', 'Academic Block 1'),
    allowSwap: false,
    swapPreferences: '',
    status: 'available',
    views: 31,
    createdAt: DEMO_NOW,
    isDemo: true,
    isStudentEssential: true,
  },
  {
    _id: 'demo-electronics-audio',
    seller: {
      _id: 'demo-seller-3',
      name: 'Sample Listing · ECE 4th Year',
      department: 'B.Tech ECE',
      year: '4th Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'ANC Over-Ear Wireless Headphones + 20,000mAh Fast Power Bank',
    description:
      'Sample showcase listing: Clean matte charcoal headphones with 35-hour battery life and USB-C aluminum power bank for long campus lab days.',
    price: 2450,
    originalPrice: 5499,
    category: 'Electronics',
    storefrontCategory: 'Electronics',
    condition: 'Like New',
    simpleCondition: 'Like New',
    imageUrl: '/src/assets/images/product_audio_accessories_1796814112645.jpg',
    pickupLocation: demoPickup('AB-3 Innovation Lobby', 'Engineering & Labs'),
    allowSwap: true,
    swapPreferences: 'Open to mechanical keyboard or smartwatch',
    status: 'available',
    views: 58,
    createdAt: DEMO_NOW,
    isDemo: true,
    isTrending: true,
    isMostWanted: true,
  },
  {
    _id: 'demo-hostel-extension',
    seller: {
      _id: 'demo-seller-4',
      name: 'Sample Listing · MBA 1st Year',
      department: 'MBA',
      year: '1st Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: '4-Socket Surge Extension Board + 6 Heavy Duty Wardrobe Hangers',
    description:
      'Sample showcase listing: Essential hostel move-in combo with 2m cord and individual switches, ideal for Wing-A/B/C rooms.',
    price: 340,
    originalPrice: 699,
    category: 'Hostel Essentials',
    storefrontCategory: 'Hostel Essentials',
    condition: 'Like New',
    simpleCondition: 'Like New',
    imageUrl: '/src/assets/images/product_hostel_lamp_1796813508249.jpg',
    pickupLocation: demoPickup('Hostel Block-C Gate', 'Residential Wing'),
    allowSwap: false,
    swapPreferences: '',
    status: 'available',
    views: 27,
    createdAt: DEMO_NOW,
    isDemo: true,
    isStudentEssential: true,
  },
  {
    _id: 'demo-fashion-backpack',
    seller: {
      _id: 'demo-seller-5',
      name: 'Sample Listing · BBA 3rd Year',
      department: 'BBA',
      year: '3rd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Olive Canvas Laptop Backpack (15.6") + Charcoal Varsity Jacket (L)',
    description:
      'Sample showcase listing: Water-resistant daily campus backpack with padded sleeve and lightly worn heavyweight fleece varsity jacket.',
    price: 1290,
    originalPrice: 3200,
    category: 'Apparel & Gear',
    storefrontCategory: 'Fashion',
    condition: 'Like New',
    simpleCondition: 'Like New',
    imageUrl: '/src/assets/images/product_fashion_campus_1796814111743.jpg',
    pickupLocation: demoPickup('Campus Food Court Patio', 'Central Plaza'),
    allowSwap: true,
    swapPreferences: 'Open to sneakers (UK 9) or cricket gear',
    status: 'available',
    views: 39,
    createdAt: DEMO_NOW,
    isDemo: true,
    isTrending: true,
  },
  {
    _id: 'demo-sports-badminton',
    seller: {
      _id: 'demo-seller-6',
      name: 'Sample Listing · CSE 2nd Year',
      department: 'B.Tech CSE',
      year: '2nd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Yonex Graphite Badminton Racket + Shuttle Tube & Grip Tape',
    description:
      'Sample showcase listing: Strung at 24 lbs tension with fresh overgrip and 5 feather shuttles ready for evening court matches.',
    price: 980,
    originalPrice: 2150,
    category: 'Other',
    storefrontCategory: 'Sports & Fitness',
    condition: 'Good',
    simpleCondition: 'Used',
    imageUrl: '/src/assets/images/product_sports_fitness_1796814111597.jpg',
    pickupLocation: demoPickup('KC Ground Gazebo', 'Student Commons'),
    allowSwap: true,
    swapPreferences: 'Open to football or gym dumbbells',
    status: 'available',
    views: 44,
    createdAt: DEMO_NOW,
    isDemo: true,
    isMostWanted: true,
  },
  {
    _id: 'demo-room-study-desk',
    seller: {
      _id: 'demo-seller-7',
      name: 'Sample Listing · B.Pharm 4th Year',
      department: 'B.Pharm',
      year: '4th Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Solid Oak Study Desk + Ergonomic Mesh Chair & Woven Storage Bins',
    description:
      'Sample showcase listing: Graduating senior room clearance bundle — sturdy wooden study table, breathable mesh chair, and 3 storage baskets.',
    price: 3800,
    originalPrice: 8900,
    category: 'Hostel Essentials',
    storefrontCategory: 'Room Essentials',
    condition: 'Good',
    simpleCondition: 'Used',
    imageUrl: '/src/assets/images/product_room_setup_1796814110474.jpg',
    pickupLocation: demoPickup('Hostel Block-C Gate', 'Residential Wing'),
    allowSwap: false,
    swapPreferences: '',
    status: 'available',
    views: 51,
    createdAt: DEMO_NOW,
    isDemo: true,
    isMostWanted: true,
  },
  {
    _id: 'demo-gaming-controller',
    seller: {
      _id: 'demo-seller-8',
      name: 'Sample Listing · MCA 2nd Year',
      department: 'MCA',
      year: '2nd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Dual-Mode Wireless Gaming Controller + Lightweight Gaming Mouse',
    description:
      'Sample showcase listing: Zero stick drift, USB-C rechargeable controller paired with 63g wireless mouse for weekend FIFA and Valorant sessions.',
    price: 1650,
    originalPrice: 3699,
    category: 'Electronics',
    storefrontCategory: 'Gaming',
    condition: 'Like New',
    simpleCondition: 'Like New',
    imageUrl: '/src/assets/images/product_gaming_gear_1796814110237.jpg',
    pickupLocation: demoPickup('AB-3 Innovation Lobby', 'Engineering & Labs'),
    allowSwap: true,
    swapPreferences: 'Open to mechanical keyboard or SSD',
    status: 'available',
    views: 49,
    createdAt: DEMO_NOW,
    isDemo: true,
    isTrending: true,
  },
  {
    _id: 'demo-notes-practical-files',
    seller: {
      _id: 'demo-seller-9',
      name: 'Sample Listing · Civil 3rd Year',
      department: 'B.Tech Civil',
      year: '3rd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'Engineering Mechanics Lab File Folder + Precision Compass Set',
    description:
      'Sample showcase listing: Hardcover practical assignment binder and stainless steel drawing compass for first-year engineering labs.',
    price: 220,
    originalPrice: 480,
    category: 'Books & Notes',
    storefrontCategory: 'Notes & Study Materials',
    condition: 'Good',
    simpleCondition: 'Used',
    imageUrl: '/src/assets/images/product_notes_stationery_1796814110837.jpg',
    pickupLocation: demoPickup('AB-1 Central Courtyard', 'Academic Block 1'),
    allowSwap: false,
    swapPreferences: '',
    status: 'available',
    views: 21,
    createdAt: DEMO_NOW,
    isDemo: true,
    isStudentEssential: true,
  },
  {
    _id: 'demo-others-guitar-art',
    seller: {
      _id: 'demo-seller-10',
      name: 'Sample Listing · BCA 2nd Year',
      department: 'BCA',
      year: '2nd Year',
      hostelOrBlock: 'Campus Demo',
      ratingAverage: 0,
      ratingCount: 0,
    },
    title: 'A3 Sketching Portfolio + Micron Pens & Campus Art Kit',
    description:
      'Sample showcase listing: Complete architectural sketching & campus club art kit with archival fine-liners and hardcover sketchbook.',
    price: 450,
    originalPrice: 950,
    category: 'Other',
    storefrontCategory: 'Others',
    condition: 'Like New',
    simpleCondition: 'Like New',
    imageUrl: '/src/assets/images/hero_campus_marketplace_1796813507151.jpg',
    pickupLocation: demoPickup('Campus Food Court Patio', 'Central Plaza'),
    allowSwap: true,
    swapPreferences: 'Open to fiction novels or Bluetooth speaker',
    status: 'available',
    views: 19,
    createdAt: DEMO_NOW,
    isDemo: true,
  },
];
