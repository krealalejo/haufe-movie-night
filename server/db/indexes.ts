import type { Db } from 'mongodb';

export async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection('members').createIndex({ tokenHash: 1 }, { unique: true }),
    db.collection('members').createIndex({ usernameKey: 1 }, { unique: true, sparse: true }),
    db.collection('authAttempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('lists').createIndex({ inviteCode: 1 }, { unique: true }),
    db.collection('lists').createIndex({ 'members.id': 1, createdAt: -1 }),
    db.collection('groups').createIndex({ inviteCode: 1 }, { unique: true }),
    db.collection('groups').createIndex({ 'members.id': 1, createdAt: -1 }),
    db.collection('shares').createIndex({ groupId: 1, sharedAt: -1 }),
  ]);
}
