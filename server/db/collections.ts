import type { Db } from 'mongodb';

export interface MemberDoc {
  _id: string;
  name: string;
  tokenHash: string;
  createdAt: Date;
}

export const collections = {
  members: (db: Db) => db.collection<MemberDoc>('members'),
};
