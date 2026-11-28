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
