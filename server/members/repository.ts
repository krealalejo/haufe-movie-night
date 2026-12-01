import { randomUUID } from 'node:crypto';
import { MongoServerError, type Db } from 'mongodb';
import type { Member, Session } from '../../shared/types.js';
import { collections } from '../db/collections.js';
import { hashPassword, verifyAgainstNothing, verifyPassword } from './passwords.js';
import { generateToken, hashToken } from './tokens.js';

export function usernameKey(username: string): string {
  return username.normalize('NFKC').toLowerCase();
}

export async function registerMember(
  db: Db,
  username: string,
  password: string,
): Promise<Session | null> {
  const token = generateToken();
  const member: Member = { id: randomUUID(), name: username };
  try {
    await collections.members(db).insertOne({
      _id: member.id,
      name: member.name,
      usernameKey: usernameKey(username),
      passwordHash: await hashPassword(password),
      tokenHash: hashToken(token),
      createdAt: new Date(),
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return null;
    }
    throw error;
  }
  return { member, token };
}

export async function logInMember(
  db: Db,
  username: string,
  password: string,
): Promise<Session | null> {
  const members = collections.members(db);
  const doc = await members.findOne({ usernameKey: usernameKey(username) });
  const valid = doc?.passwordHash
    ? await verifyPassword(password, doc.passwordHash)
    : await verifyAgainstNothing(password);
  if (!doc || !valid) {
    return null;
  }
  const token = generateToken();
  await members.updateOne({ _id: doc._id }, { $set: { tokenHash: hashToken(token) } });
  return { member: { id: doc._id, name: doc.name }, token };
}

export async function findMemberByToken(db: Db, token: string): Promise<Member | null> {
  const doc = await collections.members(db).findOne({ tokenHash: hashToken(token) });
  return doc ? { id: doc._id, name: doc.name } : null;
}

export async function deleteMember(db: Db, member: Member): Promise<void> {
  const lists = collections.lists(db);
  const groups = collections.groups(db);
  const shares = collections.shares(db);
  const leave = { $pull: { members: { id: member.id } } };
  const empty = { members: { $size: 0 } };

  await collections.members(db).deleteOne({ _id: member.id });
  await Promise.all([
    lists.updateMany({ 'members.id': member.id }, leave),
    groups.updateMany({ 'members.id': member.id }, leave),
  ]);

  const emptyGroupIds = await groups.distinct('_id', empty);
  await Promise.all([
    lists.deleteMany(empty),
    groups.deleteMany({ _id: { $in: emptyGroupIds } }),
    shares.deleteMany({
      $or: [{ groupId: { $in: emptyGroupIds } }, { 'sharedBy.id': member.id }],
    }),
  ]);
}
