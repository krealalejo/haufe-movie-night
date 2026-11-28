import { randomUUID } from 'node:crypto';
import { MongoClient, type Db } from 'mongodb';
import { inject } from 'vitest';
import { ensureIndexes } from '../db/indexes.js';
import type { DbProvider } from '../db/mongo.js';

export interface TestDb {
  getDb: DbProvider;
  db: Db;
  uri: string;
  reset: () => Promise<void>;
  stop: () => Promise<void>;
}

export function testMongoUri(): string {
  return inject('mongoUri');
}

export async function startTestDb(): Promise<TestDb> {
  const uri = testMongoUri();
  const client = await MongoClient.connect(uri);
  const db = client.db(`test-${randomUUID()}`);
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
      await db.dropDatabase();
      await client.close();
    },
  };
}
