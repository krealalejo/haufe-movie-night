import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient, type Db } from 'mongodb';
import { ensureIndexes } from '../db/indexes.js';
import type { DbProvider } from '../db/mongo.js';

export interface TestDb {
  getDb: DbProvider;
  db: Db;
  uri: string;
  reset: () => Promise<void>;
  stop: () => Promise<void>;
}

export async function startTestDb(): Promise<TestDb> {
  const server = await MongoMemoryServer.create();
  const uri = server.getUri();
  const client = await MongoClient.connect(uri);
  const db = client.db('movie-night-test');
  await ensureIndexes(db);
  return {
    db,
    uri,
    getDb: () => Promise.resolve(db),
    reset: async () => {
      const all = await db.collections();
      await Promise.all(all.map((collection) => collection.deleteMany({})));
    },
    stop: async () => {
      await client.close();
      await server.stop();
    },
  };
}
