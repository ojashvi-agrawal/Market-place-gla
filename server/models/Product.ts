import mongoose, { Schema, Document, Types } from 'mongoose';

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
export const PRODUCT_STATUSES = ['available', 'reserved', 'sold'] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type ProductCondition = (typeof PRODUCT_CONDITIONS)[number];
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export interface IProduct extends Document {
  seller: Types.ObjectId;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  condition: ProductCondition;
  imageUrl: string;
  pickupLocation: Types.ObjectId;
  allowSwap: boolean;
  swapPreferences: string;
  status: ProductStatus;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      max: [500000, 'Price exceeds campus listing cap'],
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      required: true,
      index: true,
    },
    condition: {
      type: String,
      enum: PRODUCT_CONDITIONS,
      required: true,
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    pickupLocation: {
      type: Schema.Types.ObjectId,
      ref: 'PickupLocation',
      required: true,
    },
    allowSwap: {
      type: Boolean,
      default: true,
    },
    swapPreferences: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: 'available',
      index: true,
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ title: 'text', description: 'text' });

export const Product = mongoose.model<IProduct>('Product', productSchema);
