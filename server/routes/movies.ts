import { Router } from 'express';
import { z } from 'zod';
import type { DbProvider } from '../db/mongo.js';
import { requireMember } from '../http/auth.js';
import { toHttpError } from '../movies/upstream.js';
import type { MovieService } from '../movies/service.js';

const searchQuery = z.object({ q: z.string().trim().min(1, 'Search text is required').max(100) });
const movieParams = z.object({ tmdbId: z.coerce.number().int().positive() });

export function moviesRouter(getDb: DbProvider, movies: MovieService): Router {
  const router = Router();
  router.use('/movies', requireMember(getDb));

  router.get('/catalog', requireMember(getDb), async (_req, res) => {
    const rows = await movies.catalog().catch(toHttpError);
    res.set('Cache-Control', 'private, max-age=3600').json(rows);
  });

  router.get('/movies/search', async (req, res) => {
    const { q } = searchQuery.parse(req.query);
    const results = await movies.search(q).catch(toHttpError);
    res.set('Cache-Control', 'private, max-age=300').json(results);
  });

  router.get('/movies/:tmdbId', async (req, res) => {
    const { tmdbId } = movieParams.parse(req.params);
    const movie = await movies.details(tmdbId).catch(toHttpError);
    res.set('Cache-Control', 'private, max-age=3600').json(movie);
  });

  return router;
}
