import type { Db } from 'mongodb';
import type { Member } from '../../shared/types.js';
import type { MembershipDoc } from '../memberships/repository.js';

export interface MemberDoc {
  _id: string;
  name: string;
  tokenHash: string;
  createdAt: Date;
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

export const collections = {
  members: (db: Db) => db.collection<MemberDoc>('members'),
  lists: (db: Db) => db.collection<ListDoc>('lists'),
};
