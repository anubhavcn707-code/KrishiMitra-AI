import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export async function connectDatabase() {
  if (!env.mongodbUri || env.mongodbUri.includes('<username>')) {
    console.warn('[MongoDB] MONGODB_URI not configured. Database writes will fail until configured in server/.env');
    return false;
  }

  if (isConnected && mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    console.log('[MongoDB] Connected to MongoDB Atlas');
    return true;
  } catch (err) {
    isConnected = false;
    console.error('[MongoDB] Connection error:', err.message);
    return false;
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
