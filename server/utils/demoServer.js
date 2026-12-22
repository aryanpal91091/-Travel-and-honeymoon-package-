import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { runSeed } from './seed.js';

async function startDemo() {
  console.log('Starting embedded MongoDB for WanderWise AI demo...');
  const mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  await connectDB(uri);
  console.log('Connected to embedded MongoDB.');

  await runSeed();
  console.log('Demo database seeded successfully.');

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`\nWanderWise AI Demo API running at http://localhost:${env.port}`);
    console.log(`Frontend URL: ${env.clientUrl}`);
    console.log('Demo Traveler: traveler@wanderwise.ai / Traveler@123');
    console.log(`Demo Admin:    ${env.adminEmail} / ${env.adminPassword}\n`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDB();
      await mongoServer.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startDemo().catch((err) => {
  console.error('Demo startup failed:', err);
  process.exit(1);
});
