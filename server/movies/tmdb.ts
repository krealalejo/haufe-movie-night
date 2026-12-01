import type { MovieSummary, ProviderKind, WatchProvider } from '../../shared/types.js';
import { fetchJson, type FetchFn } from './fetchJson.js';

const API = 'https://api.themoviedb.org/3';
const IMAGES = 'https://image.tmdb.org/t/p';

interface TmdbMovie {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
  overview?: string;
  vote_average?: number;
  vote_count?: number;
}

interface TmdbProvider {
  provider_name: string;
  logo_path: string | null;
}

interface TmdbRegionProviders {
  link?: string;
  flatrate?: TmdbProvider[];
  rent?: TmdbProvider[];
  buy?: TmdbProvider[];
}

interface TmdbMovieDetail extends TmdbMovie {
  runtime: number | null;
  imdb_id: string | null;
  genres: { id: number; name: string }[];
  'watch/providers'?: { results: Record<string, TmdbRegionProviders> };
}

export interface TmdbDetail extends MovieSummary {
  runtime: number | null;
  genres: string[];
  imdbId: string | null;
  providers: WatchProvider[];
  providersLink: string | null;
}

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbClient {
  search(query: string): Promise<MovieSummary[]>;
  details(tmdbId: number, region: string): Promise<TmdbDetail>;
  genres(): Promise<TmdbGenre[]>;
  popularInGenre(genreId: number): Promise<MovieSummary[]>;
}

export function imageUrl(path: string | null, size: 'w92' | 'w342'): string | null {
  return path ? `${IMAGES}/${size}${path}` : null;
}

function toSummary(movie: TmdbMovie): MovieSummary {
  const year = movie.release_date ? Number(movie.release_date.slice(0, 4)) : NaN;
  return {
    tmdbId: movie.id,
    title: movie.title,
    year: Number.isFinite(year) ? year : null,
    posterUrl: imageUrl(movie.poster_path, 'w342'),
    overview: movie.overview ?? '',
    tmdbRating: movie.vote_count ? Math.round((movie.vote_average ?? 0) * 10) / 10 : null,
  };
}

function toProviders(region: TmdbRegionProviders | undefined): WatchProvider[] {
  if (!region) {
    return [];
  }
  const groups: [ProviderKind, TmdbProvider[] | undefined][] = [
    ['stream', region.flatrate],
    ['rent', region.rent],
    ['buy', region.buy],
  ];
  return groups.flatMap(([kind, providers]) =>
    (providers ?? []).map((provider) => ({
      name: provider.provider_name.trim(),
      logoUrl: imageUrl(provider.logo_path, 'w92'),
      kind,
    })),
  );
}

export function createTmdbClient(token: string, fetchFn: FetchFn = fetch): TmdbClient {
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };

  return {
    async search(query) {
      const url = new URL(`${API}/search/movie`);
      url.search = new URLSearchParams({
        query,
        include_adult: 'false',
        language: 'en-US',
        page: '1',
      }).toString();
      const body = await fetchJson<{ results: TmdbMovie[] }>(fetchFn, 'TMDB', url, { headers });
      return body.results.map(toSummary);
    },

    async details(tmdbId, region) {
      const url = new URL(`${API}/movie/${tmdbId}`);
      url.search = new URLSearchParams({
        language: 'en-US',
        append_to_response: 'watch/providers',
      }).toString();
      const movie = await fetchJson<TmdbMovieDetail>(fetchFn, 'TMDB', url, { headers });
      const regional = movie['watch/providers']?.results[region];
      return {
        ...toSummary(movie),
        runtime: movie.runtime || null,
        genres: movie.genres.map((genre) => genre.name),
        imdbId: movie.imdb_id || null,
        providers: toProviders(regional),
        providersLink: regional?.link ?? null,
      };
    },

    async genres() {
      const url = new URL(`${API}/genre/movie/list`);
      url.search = new URLSearchParams({ language: 'en-US' }).toString();
      const body = await fetchJson<{ genres: TmdbGenre[] }>(fetchFn, 'TMDB', url, { headers });
      return body.genres;
    },

    async popularInGenre(genreId) {
      const url = new URL(`${API}/discover/movie`);
      url.search = new URLSearchParams({
        with_genres: String(genreId),
        sort_by: 'popularity.desc',
        'vote_count.gte': '100',
        include_adult: 'false',
        language: 'en-US',
        page: '1',
      }).toString();
      const body = await fetchJson<{ results: TmdbMovie[] }>(fetchFn, 'TMDB', url, { headers });
      return body.results.map(toSummary);
    },
  };
}
