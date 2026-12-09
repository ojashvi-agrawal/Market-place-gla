import mongoose, { Schema, Document, Types } from 'mongoose';

export const ORDER_STATUSES = [
  'pending',
  'accepted',
  'ready_for_pickup',
  'completed',
  'declined',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrder extends Document {
  buyer: Types.ObjectId;
  seller: Types.ObjectId;
  product: Types.ObjectId;
  amount: number;
  pickupLocation: Types.ObjectId;
  preferredSlot: string;
  buyerNote: string;
  sellerNote: string;
  status: OrderStatus;
  meetupCode: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    buyer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    pickupLocation: {
      type: Schema.Types.ObjectId,
      ref: 'PickupLocation',
      required: true,
    },
    preferredSlot: {
      type: String,
      required: [true, 'Preferred pickup time slot is required'],
      trim: true,
      maxlength: 100,
    },
    buyerNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    sellerNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
      index: true,
    },
    meetupCode: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

export const Order = mongoose.model<IOrder>('Order', orderSchema);
