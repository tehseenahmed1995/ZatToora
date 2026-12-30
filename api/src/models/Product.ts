import { Schema, model, Types } from 'mongoose';

export interface IProduct {
  businessId: Types.ObjectId;
  name: string;
  description?: string;
  /** Default unit price in integer halalas. */
  unitPrice: number;
  /** VAT percentage; Saudi standard rate is 15. */
  vatRate: number;
  unit?: string;
}

const productSchema = new Schema<IProduct>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    vatRate: { type: Number, required: true, default: 15, min: 0, max: 100 },
    unit: { type: String, trim: true },
  },
  { timestamps: true },
);

productSchema.index({ businessId: 1, name: 1 });

export const Product = model<IProduct>('Product', productSchema);
