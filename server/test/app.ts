import request from 'supertest';
import type { Express } from 'express';
import type { CatalogRow, MovieDetail, MovieSummary, Session } from '../../shared/types.js';
import { createApp, type AppDeps } from '../app.js';
import type { MovieService } from '../movies/service.js';

export function movieSummary(overrides: Partial<MovieSummary> = {}): MovieSummary {
  return {
    tmdbId: 603,
    title: 'The Matrix',
    year: 1999,
    posterUrl: 'https://image.tmdb.org/t/p/w342/matrix.jpg',
    overview: 'A hacker learns the truth.',
    tmdbRating: 8.2,
    ...overrides,
  };
}

export function movieDetail(overrides: Partial<MovieDetail> = {}): MovieDetail {
  return {
    ...movieSummary(),
    runtime: 136,
    genres: ['Action', 'Science Fiction'],
    imdbId: 'tt0133093',
    ratings: [{ source: 'TMDB', value: '8.2/10' }],
    providers: [],
    providersLink: null,
    region: 'ES',
    ...overrides,
  };
}

export function fakeMovies(
  catalog: MovieDetail[] = [movieDetail()],
  rows: CatalogRow[] = [{ genreId: 878, genre: 'Science Fiction', movies: [movieSummary()] }],
): MovieService {
  return {
    catalog: async () => rows,
    search: async (query) =>
      catalog.filter((movie) => movie.title.toLowerCase().includes(query.toLowerCase())),
    details: async (tmdbId) => {
      const movie = catalog.find((candidate) => candidate.tmdbId === tmdbId);
      if (!movie) {
        const { UpstreamError } = await import('../movies/fetchJson.js');
        throw new UpstreamError(404, 'TMDB');
      }
      return movie;
    },
  };
}

export function buildApp(overrides: Partial<AppDeps> = {}): Express {
  return createApp({
    getDb: () => Promise.reject(new Error('no db in this test')),
    movies: fakeMovies(),
    ...overrides,
  });
}

export async function signUp(app: Express, name = 'Alex'): Promise<Session> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: name, password: 'password123' });
  if (res.status !== 201) {
    throw new Error(`signUp failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Session;
}

export function bearer(session: Session): [string, string] {
  return ['Authorization', `Bearer ${session.token}`];
}
