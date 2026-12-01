import type {
  ListItem,
  ListSummary,
  Member,
  MovieDetail,
  MovieSummary,
  WatchList,
} from '../../shared/types';
import { TEST_SESSION } from './session';

export const ALIEN: MovieSummary = {
  tmdbId: 348,
  title: 'Alien',
  year: 1979,
  posterUrl: 'https://image.tmdb.org/t/p/w342/alien.jpg',
  overview: 'In space no one can hear you scream.',
  tmdbRating: 8.2,
};

export const ALIEN_DETAIL: MovieDetail = {
  ...ALIEN,
  runtime: 117,
  genres: ['Horror', 'Science Fiction'],
  imdbId: 'tt0078748',
  ratings: [
    { source: 'TMDB', value: '8.2/10' },
    { source: 'IMDb', value: '8.5/10' },
    { source: 'Rotten Tomatoes', value: '93%' },
  ],
  providers: [
    { name: 'Disney Plus', logoUrl: 'https://image.tmdb.org/t/p/w92/disney.png', kind: 'stream' },
    { name: 'Apple TV', logoUrl: null, kind: 'rent' },
    { name: 'Google Play Movies', logoUrl: null, kind: 'buy' },
  ],
  providersLink: 'https://www.themoviedb.org/movie/348/watch?locale=ES',
  region: 'ES',
};

export const LISTS: ListSummary[] = [
  { id: 'list-1', name: 'With Sam', memberCount: 2, pendingCount: 3, watchedCount: 1 },
  { id: 'list-2', name: 'Rewatch classics', memberCount: 1, pendingCount: 0, watchedCount: 4 },
];

export function watchList(id: string, name: string): WatchList {
  return { id, name, inviteCode: 'abcdefghijkl', members: [TEST_SESSION.member], items: [] };
}

export const SAM: Member = { id: 'member-2', name: 'Sam' };

export function listItem(overrides: Partial<ListItem> = {}): ListItem {
  return {
    tmdbId: ALIEN.tmdbId,
    title: ALIEN.title,
    year: ALIEN.year,
    posterUrl: ALIEN.posterUrl,
    runtime: 117,
    tmdbRating: ALIEN.tmdbRating,
    genres: ['Horror'],
    tags: ['scary'],
    note: 'Sam loves it',
    addedBy: SAM,
    addedAt: '2026-11-20T20:00:00.000Z',
    watched: null,
    ...overrides,
  };
}

export const HEAT = listItem({
  tmdbId: 949,
  title: 'Heat',
  year: 1995,
  posterUrl: null,
  runtime: 170,
  tmdbRating: null,
  tags: ['long', 'crime'],
  note: '',
  addedBy: TEST_SESSION.member,
  watched: { at: '2026-11-28T21:30:00.000Z', by: TEST_SESSION.member, rating: 4 },
});

export function fullList(): WatchList {
  return {
    ...watchList('list-1', 'With Sam'),
    members: [TEST_SESSION.member, SAM],
    items: [listItem(), HEAT],
  };
}
