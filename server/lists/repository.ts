import type { Db } from 'mongodb';
import type { ListItem, ListSummary, Member, MovieDetail, WatchList } from '../../shared/types.js';
import { collections, type ListDoc, type ListItemDoc } from '../db/collections.js';
import { membershipRepository } from '../memberships/repository.js';

export function toListItem(doc: ListItemDoc): ListItem {
  return {
    ...doc,
    addedAt: doc.addedAt.toISOString(),
    watched: doc.watched ? { ...doc.watched, at: doc.watched.at.toISOString() } : null,
  };
}

export function toWatchList(doc: ListDoc): WatchList {
  return {
    id: doc._id,
    name: doc.name,
    inviteCode: doc.inviteCode,
    members: doc.members,
    items: doc.items.map(toListItem),
  };
}

export function toListSummary(doc: ListDoc): ListSummary {
  const watchedCount = doc.items.filter((item) => item.watched).length;
  return {
    id: doc._id,
    name: doc.name,
    memberCount: doc.members.length,
    pendingCount: doc.items.length - watchedCount,
    watchedCount,
  };
}

export interface NewItem {
  movie: MovieDetail;
  tags: string[];
  note: string;
}

export function listsRepository(db: Db) {
  const lists = collections.lists(db);
  const base = membershipRepository(lists);

  async function updateItem(
    listId: string,
    member: Member,
    tmdbId: number,
    set: Record<string, unknown>,
  ): Promise<ListDoc | null> {
    const fields = Object.fromEntries(
      Object.entries(set).map(([key, value]) => [`items.$.${key}`, value]),
    );
    return lists.findOneAndUpdate(
      { ...base.byIdForMember(listId, member), 'items.tmdbId': tmdbId },
      { $set: fields },
      { returnDocument: 'after' },
    );
  }

  return {
    ...base,

    create: (name: string, owner: Member) => base.create(name, owner, { items: [] }),

    async addItem(listId: string, member: Member, item: NewItem): Promise<ListDoc | null> {
      const { movie } = item;
      const doc: ListItemDoc = {
        tmdbId: movie.tmdbId,
        title: movie.title,
        year: movie.year,
        posterUrl: movie.posterUrl,
        runtime: movie.runtime,
        tmdbRating: movie.tmdbRating,
        genres: movie.genres,
        tags: item.tags,
        note: item.note,
        addedBy: member,
        addedAt: new Date(),
        watched: null,
      };
      return lists.findOneAndUpdate(
        { ...base.byIdForMember(listId, member), 'items.tmdbId': { $ne: movie.tmdbId } },
        { $push: { items: doc } },
        { returnDocument: 'after' },
      );
    },

    updateItem,

    markWatched: (listId: string, member: Member, tmdbId: number, rating: number | null) =>
      updateItem(listId, member, tmdbId, {
        watched: { at: new Date(), by: member, rating },
      }),

    unmarkWatched: (listId: string, member: Member, tmdbId: number) =>
      updateItem(listId, member, tmdbId, { watched: null }),

    removeItem: (listId: string, member: Member, tmdbId: number) =>
      lists.findOneAndUpdate(
        { ...base.byIdForMember(listId, member), 'items.tmdbId': tmdbId },
        { $pull: { items: { tmdbId } } },
        { returnDocument: 'after' },
      ),
  };
}
