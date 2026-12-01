import type { Db } from 'mongodb';
import type { Member } from '../../shared/types.js';
import type { MembershipDoc } from '../memberships/repository.js';

export interface MemberDoc {
  _id: string;
  name: string;
  usernameKey?: string;
  passwordHash?: string;
  tokenHash: string;
  createdAt: Date;
}

export interface AuthAttemptDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}

export interface ListItemDoc {
  tmdbId: number;
  title: string;
  year: number | null;
  posterUrl: string | null;
  runtime: number | null;
  tmdbRating: number | null;
  genres: string[];
  tags: string[];
  note: string;
  addedBy: Member;
  addedAt: Date;
  watched: { at: Date; by: Member; rating: number | null } | null;
}

export interface ListDoc extends MembershipDoc {
  items: ListItemDoc[];
}

export type GroupDoc = MembershipDoc;

export interface ShareDoc {
  _id: string;
  groupId: string;
  tmdbId: number;
  title: string;
  year: number | null;
  posterUrl: string | null;
  comment: string;
  rating: number | null;
  sharedBy: Member;
  sharedAt: Date;
}

export const collections = {
  members: (db: Db) => db.collection<MemberDoc>('members'),
  lists: (db: Db) => db.collection<ListDoc>('lists'),
  groups: (db: Db) => db.collection<GroupDoc>('groups'),
  shares: (db: Db) => db.collection<ShareDoc>('shares'),
  authAttempts: (db: Db) => db.collection<AuthAttemptDoc>('authAttempts'),
};
