import type {
  CatalogRow,
  Group,
  GroupSummary,
  InvitePreview,
  ListSummary,
  Member,
  MovieDetail,
  MovieSummary,
  Session,
  Share,
  TonightPicks,
  WatchList,
} from '../../shared/types';
import { request } from './client';

type Signal = AbortSignal | undefined;

export interface NewListItem {
  tmdbId: number;
  tags?: string[];
  note?: string;
}

export interface ListItemChanges {
  tags?: string[];
  note?: string;
}

export interface TonightFilters {
  tag?: string;
  maxRuntime?: number;
}

export interface NewShare {
  tmdbId: number;
  groupIds: string[];
  comment?: string;
  rating?: number | null;
}

const item = (listId: string, tmdbId: number) =>
  `/lists/${encodeURIComponent(listId)}/items/${tmdbId}`;

export const api = {
  register: (username: string, password: string) =>
    request<Session>('/auth/register', { method: 'POST', body: { username, password } }),
  logIn: (username: string, password: string) =>
    request<Session>('/auth/login', { method: 'POST', body: { username, password } }),
  getMe: (signal?: Signal) => request<Member>('/me', { signal }),
  deleteMe: () => request<void>('/me', { method: 'DELETE' }),

  searchMovies: (q: string, signal?: Signal) =>
    request<MovieSummary[]>('/movies/search', { query: { q }, signal }),
  getMovie: (tmdbId: number, signal?: Signal) =>
    request<MovieDetail>(`/movies/${tmdbId}`, { signal }),

  getCatalog: (signal?: Signal) => request<CatalogRow[]>('/catalog', { signal }),
  getLists: (signal?: Signal) => request<ListSummary[]>('/lists', { signal }),
  createList: (name: string) => request<WatchList>('/lists', { method: 'POST', body: { name } }),
  getList: (listId: string, signal?: Signal) =>
    request<WatchList>(`/lists/${encodeURIComponent(listId)}`, { signal }),
  previewListInvite: (inviteCode: string, signal?: Signal) =>
    request<InvitePreview>(`/lists/invite/${encodeURIComponent(inviteCode)}`, { signal }),
  joinList: (inviteCode: string) =>
    request<WatchList>('/lists/join', { method: 'POST', body: { inviteCode } }),
  getTonight: (listId: string, filters: TonightFilters = {}, signal?: Signal) =>
    request<TonightPicks>(`/lists/${encodeURIComponent(listId)}/tonight`, {
      query: { tag: filters.tag, maxRuntime: filters.maxRuntime },
      signal,
    }),
  addListItem: (listId: string, newItem: NewListItem) =>
    request<WatchList>(`/lists/${encodeURIComponent(listId)}/items`, {
      method: 'POST',
      body: newItem,
    }),
  updateListItem: (listId: string, tmdbId: number, changes: ListItemChanges) =>
    request<WatchList>(item(listId, tmdbId), { method: 'PATCH', body: changes }),
  removeListItem: (listId: string, tmdbId: number) =>
    request<WatchList>(item(listId, tmdbId), { method: 'DELETE' }),
  markWatched: (listId: string, tmdbId: number, rating: number | null) =>
    request<WatchList>(`${item(listId, tmdbId)}/watched`, { method: 'POST', body: { rating } }),
  unmarkWatched: (listId: string, tmdbId: number) =>
    request<WatchList>(`${item(listId, tmdbId)}/watched`, { method: 'DELETE' }),

  getGroups: (signal?: Signal) => request<GroupSummary[]>('/groups', { signal }),
  createGroup: (name: string) => request<Group>('/groups', { method: 'POST', body: { name } }),
  getGroup: (groupId: string, signal?: Signal) =>
    request<Group>(`/groups/${encodeURIComponent(groupId)}`, { signal }),
  previewGroupInvite: (inviteCode: string, signal?: Signal) =>
    request<InvitePreview>(`/groups/invite/${encodeURIComponent(inviteCode)}`, { signal }),
  joinGroup: (inviteCode: string) =>
    request<Group>('/groups/join', { method: 'POST', body: { inviteCode } }),
  getFeed: (groupId: string, before?: string, signal?: Signal) =>
    request<Share[]>(`/groups/${encodeURIComponent(groupId)}/feed`, {
      query: { before },
      signal,
    }),
  shareMovie: (share: NewShare) => request<Share[]>('/shares', { method: 'POST', body: share }),
};
