export const PRODUCT_CATEGORIES = [
  'Electronics',
  'Books & Notes',
  'Hostel Essentials',
  'Cycles & Mobility',
  'Lab & Drafting',
  'Apparel & Gear',
  'Other',
] as const;

export const PRODUCT_CONDITIONS = ['Brand New', 'Like New', 'Good', 'Fair'] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type ProductCondition = (typeof PRODUCT_CONDITIONS)[number];
export type ProductStatus = 'available' | 'reserved' | 'sold';

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  universityId?: string;
  department: string;
  year: string;
  hostelOrBlock: string;
  phone?: string;
  bio?: string;
  ratingAverage: number;
  ratingCount: number;
  createdAt?: string;
}

export interface PickupLocationItem {
  _id: string;
  name: string;
  zone: string;
  landmarks: string;
  timings: string;
  safetyNote: string;
  activeListingsCount?: number;
  openNeedsCount?: number;
}

export interface ProductItem {
  _id: string;
  seller: {
    _id: string;
    name: string;
    department: string;
    year: string;
    hostelOrBlock: string;
    bio?: string;
    ratingAverage: number;
    ratingCount: number;
  };
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  condition: ProductCondition;
  imageUrl: string;
  pickupLocation: PickupLocationItem;
  allowSwap: boolean;
  swapPreferences: string;
  status: ProductStatus;
  views: number;
  createdAt: string;
}

export interface OrderItem {
  _id: string;
  buyer: any;
  seller: any;
  product: {
    _id: string;
    title: string;
    price: number;
    imageUrl: string;
    category: string;
    condition: string;
    status: string;
  } | null;
  amount: number;
  pickupLocation: PickupLocationItem;
  preferredSlot: string;
  buyerNote: string;
  sellerNote: string;
  status: 'pending' | 'accepted' | 'ready_for_pickup' | 'completed' | 'declined' | 'cancelled';
  meetupCode: string;
  hasReviewed?: boolean;
  createdAt: string;
}

export interface NeedOfferItem {
  _id: string;
  seller: {
    _id: string;
    name: string;
    department: string;
    year: string;
    hostelOrBlock: string;
    ratingAverage: number;
    ratingCount: number;
  };
  product?: {
    _id: string;
    title: string;
    price: number;
    imageUrl: string;
    status: string;
  };
  offerPrice: number;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface NeedRequestItem {
  _id: string;
  requester: {
    _id: string;
    name: string;
    department: string;
    year: string;
    hostelOrBlock: string;
    ratingAverage: number;
    ratingCount: number;
  };
  title: string;
  description: string;
  category: ProductCategory;
  maxBudget: number;
  urgency: 'Urgent (48h)' | 'This Week' | 'Flexible';
  preferredPickup?: PickupLocationItem;
  status: 'open' | 'fulfilled' | 'closed';
  offers: NeedOfferItem[];
  createdAt: string;
}

export interface SwapRequestItem {
  _id: string;
  proposer: any;
  receiver: any;
  requestedProduct: any;
  offeredProduct: any;
  cashAdjustment: number;
  pickupLocation: PickupLocationItem;
  message: string;
  status: 'pending' | 'accepted' | 'completed' | 'declined' | 'cancelled';
  createdAt: string;
}

export interface ReviewItem {
  _id: string;
  reviewer: {
    _id: string;
    name: string;
    department: string;
    year: string;
  };
  reviewee?: {
    _id: string;
    name: string;
    department: string;
    year: string;
    ratingAverage: number;
    ratingCount: number;
  };
  product?: {
    _id: string;
    title: string;
    price: number;
  };
  rating: number;
  comment: string;
  tags: string[];
  createdAt: string;
}
