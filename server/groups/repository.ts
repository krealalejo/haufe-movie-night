import { randomUUID } from 'node:crypto';
import type { Db } from 'mongodb';
import type { Group, GroupSummary, Member, MovieDetail, Share } from '../../shared/types.js';
import { collections, type GroupDoc, type ShareDoc } from '../db/collections.js';
import { membershipRepository } from '../memberships/repository.js';

export const FEED_PAGE_SIZE = 30;

export function toGroup(doc: GroupDoc): Group {
  return { id: doc._id, name: doc.name, inviteCode: doc.inviteCode, members: doc.members };
}

export function toGroupSummary(doc: GroupDoc): GroupSummary {
  return { id: doc._id, name: doc.name, memberCount: doc.members.length };
}

export function toShare(doc: ShareDoc): Share {
  const { _id, sharedAt, ...rest } = doc;
  return { ...rest, id: _id, sharedAt: sharedAt.toISOString() };
}

export interface NewShare {
  movie: MovieDetail;
  comment: string;
  rating: number | null;
}

export function groupsRepository(db: Db) {
  const groups = collections.groups(db);
  const shares = collections.shares(db);
  const base = membershipRepository(groups);

  return {
    ...base,

    create: (name: string, owner: Member) => base.create(name, owner, {}),

    async countForMember(groupIds: string[], member: Member): Promise<number> {
      return groups.countDocuments({ _id: { $in: groupIds }, 'members.id': member.id });
    },

    async share(groupIds: string[], member: Member, share: NewShare): Promise<Share[]> {
      const sharedAt = new Date();
      const docs: ShareDoc[] = groupIds.map((groupId) => ({
        _id: randomUUID(),
        groupId,
        tmdbId: share.movie.tmdbId,
        title: share.movie.title,
        year: share.movie.year,
        posterUrl: share.movie.posterUrl,
        comment: share.comment,
        rating: share.rating,
        sharedBy: member,
        sharedAt,
      }));
      await shares.insertMany(docs);
      return docs.map(toShare);
    },

    async feed(groupId: string, before?: Date): Promise<Share[]> {
      const docs = await shares
        .find({ groupId, ...(before ? { sharedAt: { $lt: before } } : {}) })
        .sort({ sharedAt: -1, _id: 1 })
        .limit(FEED_PAGE_SIZE)
        .toArray();
      return docs.map(toShare);
    },
  };
}
