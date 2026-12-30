import { Schema, model, Types } from 'mongoose';

export interface ICounter {
  businessId: Types.ObjectId;
  year: number;
  seq: number;
}

const counterSchema = new Schema<ICounter>({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  year: { type: Number, required: true },
  seq: { type: Number, required: true, default: 0 },
});

// One sequence stream per business per year.
counterSchema.index({ businessId: 1, year: 1 }, { unique: true });

export const Counter = model<ICounter>('Counter', counterSchema);
