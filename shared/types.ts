export interface Member {
  id: string;
  name: string;
}

export interface Session {
  member: Member;
  token: string;
}

export interface MovieSummary {
  tmdbId: number;
  title: string;
  year: number | null;
  posterUrl: string | null;
  overview: string;
  tmdbRating: number | null;
}

export interface CatalogRow {
  genreId: number;
  genre: string;
  movies: MovieSummary[];
}

export type RatingSource = 'TMDB' | 'IMDb' | 'Rotten Tomatoes' | 'Metacritic';

export interface Rating {
  source: RatingSource;
  value: string;
}

export type ProviderKind = 'stream' | 'rent' | 'buy';

export interface WatchProvider {
  name: string;
  logoUrl: string | null;
  kind: ProviderKind;
}

export interface MovieDetail extends MovieSummary {
  runtime: number | null;
  genres: string[];
  imdbId: string | null;
  ratings: Rating[];
  providers: WatchProvider[];
  providersLink: string | null;
  region: string;
}

export interface Watched {
  at: string;
  by: Member;
  rating: number | null;
}

export interface ListItem {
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
  addedAt: string;
  watched: Watched | null;
}

export interface WatchList {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
  items: ListItem[];
}

export interface ListSummary {
  id: string;
  name: string;
  memberCount: number;
  pendingCount: number;
  watchedCount: number;
}

export interface InvitePreview {
  name: string;
  memberCount: number;
}

export interface TonightPicks {
  picks: ListItem[];
  surprise: ListItem | null;
  candidates: number;
}

export interface Group {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
}

export interface GroupSummary {
  id: string;
  name: string;
  memberCount: number;
}

export interface Share {
  id: string;
  groupId: string;
  tmdbId: number;
  title: string;
  year: number | null;
  posterUrl: string | null;
  comment: string;
  rating: number | null;
  sharedBy: Member;
  sharedAt: string;
}
