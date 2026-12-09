import mongoose, { Schema, Document, Types } from 'mongoose';
import { PRODUCT_CATEGORIES, ProductCategory } from './Product';

export interface INeedOffer {
  _id: Types.ObjectId;
  seller: Types.ObjectId;
  product?: Types.ObjectId;
  offerPrice: number;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: Date;
}

export interface INeedRequest extends Document {
  requester: Types.ObjectId;
  title: string;
  description: string;
  category: ProductCategory;
  maxBudget: number;
  urgency: 'Urgent (48h)' | 'This Week' | 'Flexible';
  preferredPickup?: Types.ObjectId;
  status: 'open' | 'fulfilled' | 'closed';
  offers: Types.DocumentArray<INeedOffer>;
  createdAt: Date;
  updatedAt: Date;
}

const needOfferSchema = new Schema<INeedOffer>(
  {
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
    },
    offerPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const needRequestSchema = new Schema<INeedRequest>(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Request title is required'],
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 8,
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      required: true,
    },
    maxBudget: {
      type: Number,
      required: [true, 'Maximum budget is required'],
      min: 0,
      max: 500000,
    },
    urgency: {
      type: String,
      enum: ['Urgent (48h)', 'This Week', 'Flexible'],
      default: 'This Week',
    },
    preferredPickup: {
      type: Schema.Types.ObjectId,
      ref: 'PickupLocation',
    },
    status: {
      type: String,
      enum: ['open', 'fulfilled', 'closed'],
      default: 'open',
      index: true,
    },
    offers: [needOfferSchema],
  },
  { timestamps: true }
);

export const NeedRequest = mongoose.model<INeedRequest>('NeedRequest', needRequestSchema);
