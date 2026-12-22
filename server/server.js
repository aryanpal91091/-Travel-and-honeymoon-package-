import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

const app = createApp();

async function startServer() {
  let memoryServer = null;

  try {
    try {
      await connectDB();
      console.log(`Connected to MongoDB (${env.mongodbUri.replace(/\/\/[^@]+@/, '//***@')})`);
    } catch (dbErr) {
      if (env.isProduction) {
        throw dbErr;
      }
      console.warn(
        `Local MongoDB unavailable (${dbErr.message}). Starting embedded MongoDB and seeding data...`
      );
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const { runSeed } = await import('./utils/seed.js');
      memoryServer = await MongoMemoryServer.create();
      await connectDB(memoryServer.getUri());
      await runSeed();
      console.log('Embedded MongoDB connected and seeded.');
    }

    const server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`WanderWise AI Server running on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log('Shutting down gracefully...');
      server.close(async () => {
        await disconnectDB();
        if (memoryServer) {
          await memoryServer.stop();
        }
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
