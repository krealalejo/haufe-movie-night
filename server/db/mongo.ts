import { MongoClient, type Db } from 'mongodb';
import { ensureIndexes } from './indexes.js';

export type DbProvider = () => Promise<Db>;

export function createDbProvider(
  uri: string,
  dbName: string,
  serverSelectionTimeoutMS = 5000,
): DbProvider {
  let pending: Promise<Db> | undefined;
  return () => {
    pending ??= connect(uri, dbName, serverSelectionTimeoutMS).catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

async function connect(uri: string, dbName: string, serverSelectionTimeoutMS: number): Promise<Db> {
  const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS });
  await client.connect();
  const db = client.db(dbName);
  await ensureIndexes(db);
  return db;
}
