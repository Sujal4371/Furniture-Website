import mongoose from 'mongoose';
import env from './env.js';

export async function connectDB(uri = env.mongodbUri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: env.nodeEnv !== 'production',
  });

  if (env.nodeEnv !== 'test') {
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
