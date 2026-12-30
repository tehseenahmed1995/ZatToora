import mongoose from 'mongoose';
import { env } from './env';

/**
 * Single shared connection to MongoDB Atlas. Mongoose buffers model
 * operations until the connection is open, so services can be imported
 * freely at module load time.
 */
export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { autoIndex: true });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

/** Create indexes declared on schemas (idempotent) on boot. */
export async function syncIndexes(): Promise<void> {
  const models = mongoose.models;
  for (const name of Object.keys(models)) {
    await models[name].syncIndexes();
  }
}
