import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { runSeed } from './utils/seed.js';

async function startServer() {
  try {
    try {
      await connectDB();
    } catch (dbErr) {
      if (env.nodeEnv !== 'development') {
        throw dbErr;
      }
      console.warn(
        `MongoDB connection failed (${dbErr.message}). Falling back to in-memory MongoDB for development...`
      );
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      await connectDB(mongod.getUri());
      await runSeed({ closeConnection: false, skipConnect: true });
      console.log('In-memory MongoDB ready and seeded with SMF Furnitures catalog.');
    }

    app.listen(env.port, () => {
      console.log(`SMF Furnitures API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
