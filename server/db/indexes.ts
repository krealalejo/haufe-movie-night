import type { Db } from 'mongodb';

export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection('members').createIndex({ tokenHash: 1 }, { unique: true });
}
