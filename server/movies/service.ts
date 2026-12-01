import type { CatalogRow, MovieDetail, MovieSummary, Rating } from '../../shared/types.js';
import type { OmdbClient } from './omdb.js';
import type { TmdbClient } from './tmdb.js';

export interface MovieService {
  search(query: string): Promise<MovieSummary[]>;
  details(tmdbId: number): Promise<MovieDetail>;
  catalog(): Promise<CatalogRow[]>;
}

export interface MovieServiceDeps {
  tmdb: TmdbClient;
  omdb: OmdbClient | undefined;
  region: string;
}

export function createMovieService({ tmdb, omdb, region }: MovieServiceDeps): MovieService {
  async function externalRatings(imdbId: string | null): Promise<Rating[]> {
    if (!omdb || !imdbId) {
      return [];
    }
    try {
      return await omdb.ratings(imdbId);
    } catch (error) {
      console.warn('OMDb ratings unavailable', error);
      return [];
    }
  }

  return {
    search: (query) => tmdb.search(query),

    async details(tmdbId) {
      const movie = await tmdb.details(tmdbId, region);
      const ratings: Rating[] = [];
      if (movie.tmdbRating !== null) {
        ratings.push({ source: 'TMDB', value: `${movie.tmdbRating}/10` });
      }
      ratings.push(...(await externalRatings(movie.imdbId)));
      return { ...movie, ratings, region };
    },

    async catalog() {
      const genres = await tmdb.genres();
      const rows = await Promise.allSettled(
        genres.map(async (genre) => ({
          genreId: genre.id,
          genre: genre.name,
          movies: await tmdb.popularInGenre(genre.id),
        })),
      );
      const loaded = rows.flatMap((row) =>
        row.status === 'fulfilled' && row.value.movies.length > 0 ? [row.value] : [],
      );
      const failure = rows.find((row) => row.status === 'rejected');
      if (loaded.length === 0 && failure) {
        throw failure.reason;
      }
      return loaded;
    },
  };
}
