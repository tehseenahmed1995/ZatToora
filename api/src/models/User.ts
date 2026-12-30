import { Schema, model, Types } from 'mongoose';

export interface IUser {
  email: string;
  name: string;
  passwordHash: string;
  role: 'owner' | 'accountant';
  businessId: Types.ObjectId;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['owner', 'accountant'], default: 'owner' },
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  },
  { timestamps: true },
);

// Unique email: one login identity, no duplicate accounts.
userSchema.index({ email: 1 }, { unique: true });

export const User = model<IUser>('User', userSchema);
