import request from 'supertest';
import type { Express } from 'express';
import type { Session } from '../../shared/types.js';
import { UpstreamError } from '../movies/fetchJson.js';
import type { MovieService } from '../movies/service.js';
import { bearer, buildApp, fakeMovies, movieSummary, signUp } from '../test/app.js';
import { startTestDb, type TestDb } from '../test/mongo.js';

describe('movies routes', () => {
  let testDb: TestDb;
  let app: Express;
  let session: Session;

  beforeAll(async () => {
    testDb = await startTestDb();
    app = buildApp({ getDb: testDb.getDb });
    session = await signUp(app);
  });

  afterAll(() => testDb.stop());

  it('requires a member', async () => {
    const res = await request(app).get('/api/movies/search?q=matrix');
    expect(res.status).toBe(401);
  });

  it('searches movies', async () => {
    const res = await request(app)
      .get('/api/movies/search?q=matrix')
      .set(...bearer(session));
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('private, max-age=300');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('The Matrix');
  });

  it('validates the search text', async () => {
    const res = await request(app)
      .get('/api/movies/search?q=%20')
      .set(...bearer(session));
    expect(res.status).toBe(400);
  });

  it('returns movie details', async () => {
    const res = await request(app)
      .get('/api/movies/603')
      .set(...bearer(session));
    expect(res.status).toBe(200);
    expect(res.body.runtime).toBe(136);
  });

  it('validates the movie id', async () => {
    const res = await request(app)
      .get('/api/movies/abc')
      .set(...bearer(session));
    expect(res.status).toBe(400);
  });

  it('maps an upstream 404 to a 404', async () => {
    const res = await request(app)
      .get('/api/movies/999')
      .set(...bearer(session));
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Movie not found');
  });

  it('maps other upstream failures to a readable 502', async () => {
    const broken: MovieService = {
      ...fakeMovies(),
      search: async () => {
        throw new UpstreamError(503, 'TMDB');
      },
    };
    const brokenApp = buildApp({ getDb: testDb.getDb, movies: broken });
    const res = await request(brokenApp)
      .get('/api/movies/search?q=x')
      .set(...bearer(session));
    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/not answering/);
  });

  it('lets unexpected errors reach the error handler', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken: MovieService = {
      ...fakeMovies(),
      details: async () => {
        throw new Error('bug');
      },
    };
    const brokenApp = buildApp({ getDb: testDb.getDb, movies: broken });
    const res = await request(brokenApp)
      .get('/api/movies/1')
      .set(...bearer(session));
    expect(res.status).toBe(500);
    error.mockRestore();
  });

  describe('GET /api/catalog', () => {
    it('requires a member', async () => {
      const res = await request(app).get('/api/catalog');
      expect(res.status).toBe(401);
    });

    it('returns the rows with an hour of browser caching', async () => {
      const res = await request(app)
        .get('/api/catalog')
        .set(...bearer(session));
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toBe('private, max-age=3600');
      expect(res.body).toEqual([
        { genreId: 878, genre: 'Science Fiction', movies: [movieSummary()] },
      ]);
    });

    it('answers 502 when TMDB is down', async () => {
      const broken: MovieService = {
        ...fakeMovies(),
        catalog: async () => {
          throw new UpstreamError(503, 'TMDB');
        },
      };
      const res = await request(buildApp({ getDb: testDb.getDb, movies: broken }))
        .get('/api/catalog')
        .set(...bearer(session));
      expect(res.status).toBe(502);
    });
  });
});
