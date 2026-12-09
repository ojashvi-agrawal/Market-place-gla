import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  universityId: string;
  department: string;
  year: string;
  hostelOrBlock: string;
  phone: string;
  bio: string;
  ratingAverage: number;
  ratingCount: number;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    universityId: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    department: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'B.Tech CSE',
    },
    year: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '2nd Year',
    },
    hostelOrBlock: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'Day Scholar',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
