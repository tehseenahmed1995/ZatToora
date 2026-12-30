import { Schema, model, Types } from 'mongoose';

export interface IBusiness {
  ownerId: Types.ObjectId;
  nameAr: string;
  nameEn?: string;
  vatNumber: string;
  crNumber?: string;
  addressLine: string;
  city?: string;
  phone?: string;
  email?: string;
  logoPath?: string;
}

const businessSchema = new Schema<IBusiness>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    nameAr: { type: String, required: true, trim: true },
    nameEn: { type: String, trim: true },
    vatNumber: { type: String, required: true, match: /^\d{15}$/ },
    crNumber: { type: String, trim: true },
    addressLine: { type: String, required: true, trim: true },
    city: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    logoPath: { type: String },
  },
  { timestamps: true },
);

businessSchema.index({ ownerId: 1 });

export const Business = model<IBusiness>('Business', businessSchema);
