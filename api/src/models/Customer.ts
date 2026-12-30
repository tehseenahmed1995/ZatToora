import { Schema, model, Types } from 'mongoose';

export interface ICustomer {
  businessId: Types.ObjectId;
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

const customerSchema = new Schema<ICustomer>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true },
    vatNumber: { type: String, match: /^\d{15}$/ },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

// Search + list per business.
customerSchema.index({ businessId: 1, name: 1 });

export const Customer = model<ICustomer>('Customer', customerSchema);
