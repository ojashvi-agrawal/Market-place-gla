import mongoose, { Schema, Document } from 'mongoose';

export interface IPickupLocation extends Document {
  name: string;
  zone: string;
  landmarks: string;
  timings: string;
  safetyNote: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pickupLocationSchema = new Schema<IPickupLocation>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 100,
    },
    zone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    landmarks: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    timings: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    safetyNote: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const PickupLocation = mongoose.model<IPickupLocation>('PickupLocation', pickupLocationSchema);
