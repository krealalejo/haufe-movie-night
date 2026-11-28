import { Router } from 'express';
import { z } from 'zod';
import type { DbProvider } from '../db/mongo.js';
import { requireMember } from '../http/auth.js';
import { HttpError } from '../http/errors.js';
import { UpstreamError } from '../movies/fetchJson.js';
import type { MovieService } from '../movies/service.js';

const searchQuery = z.object({ q: z.string().trim().min(1, 'Search text is required').max(100) });
const movieParams = z.object({ tmdbId: z.coerce.number().int().positive() });

function upstream(error: unknown): never {
  if (error instanceof UpstreamError) {
    if (error.status === 404) {
      throw new HttpError(404, 'Movie not found');
    }
    throw new HttpError(502, 'The movie database is not answering right now. Try again shortly.');
  }
  throw error;
}

export function moviesRouter(getDb: DbProvider, movies: MovieService): Router {
  const router = Router();
  router.use('/movies', requireMember(getDb));

  router.get('/movies/search', async (req, res) => {
    const { q } = searchQuery.parse(req.query);
    const results = await movies.search(q).catch(upstream);
    res.set('Cache-Control', 'private, max-age=300').json(results);
  });

  router.get('/movies/:tmdbId', async (req, res) => {
    const { tmdbId } = movieParams.parse(req.params);
    const movie = await movies.details(tmdbId).catch(upstream);
    res.set('Cache-Control', 'private, max-age=3600').json(movie);
  });

  return router;
}
