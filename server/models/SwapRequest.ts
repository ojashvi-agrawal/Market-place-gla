import mongoose, { Schema, Document, Types } from 'mongoose';

export const SWAP_STATUSES = ['pending', 'accepted', 'completed', 'declined', 'cancelled'] as const;
export type SwapStatus = (typeof SWAP_STATUSES)[number];

export interface ISwapRequest extends Document {
  proposer: Types.ObjectId;
  receiver: Types.ObjectId;
  requestedProduct: Types.ObjectId;
  offeredProduct: Types.ObjectId;
  cashAdjustment: number;
  pickupLocation: Types.ObjectId;
  message: string;
  status: SwapStatus;
  createdAt: Date;
  updatedAt: Date;
}

const swapRequestSchema = new Schema<ISwapRequest>(
  {
    proposer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiver: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestedProduct: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    offeredProduct: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    cashAdjustment: {
      type: Number,
      default: 0,
      min: -100000,
      max: 100000,
    },
    pickupLocation: {
      type: Schema.Types.ObjectId,
      ref: 'PickupLocation',
      required: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: SWAP_STATUSES,
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true }
);

export const SwapRequest = mongoose.model<ISwapRequest>('SwapRequest', swapRequestSchema);
