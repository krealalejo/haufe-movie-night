import { randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import type { Member, Session } from '../../shared/types.js';
import { collections } from '../db/collections.js';
import { generateToken, hashToken } from './tokens.js';

export async function createMember(db: Db, name: string): Promise<Session> {
  const token = generateToken();
  const member: Member = { id: randomUUID(), name };
  await collections.members(db).insertOne({
    _id: member.id,
    name: member.name,
    tokenHash: hashToken(token),
    createdAt: new Date(),
  });
  return { member, token };
}

export async function findMemberByToken(db: Db, token: string): Promise<Member | null> {
  const doc = await collections.members(db).findOne({ tokenHash: hashToken(token) });
  return doc ? { id: doc._id, name: doc.name } : null;
}
