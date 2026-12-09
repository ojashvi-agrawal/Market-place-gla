import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const externalUri = process.env.MONGODB_URI?.trim();

  if (externalUri) {
    await mongoose.connect(externalUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log('[db] Connected to external MongoDB via MONGODB_URI');
    return;
  }

  const dbPath = path.resolve(process.cwd(), '.data', 'mongodb');
  fs.mkdirSync(dbPath, { recursive: true });

  try {
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
  } catch (err) {
    console.warn('[db] Persistent embedded MongoDB fallback to in-memory:', (err as Error).message);
    memoryServer = await MongoMemoryServer.create();
  }

  const uri = memoryServer.getUri('gla_market');
  await mongoose.connect(uri);
  console.log('[db] Connected to local MongoDB instance');
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
