import express from 'express';
import type { DbProvider } from './db/mongo.js';
import { errorHandler, notFound } from './http/errors.js';
import type { MovieService } from './movies/service.js';
import { groupsRouter } from './routes/groups.js';
import { listsRouter } from './routes/lists.js';
import { membersRouter } from './routes/members.js';
import { moviesRouter } from './routes/movies.js';

export interface AppDeps {
  getDb: DbProvider;
  movies: MovieService;
}

export function createApp(deps: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '50kb' }));

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.use(membersRouter(deps.getDb));
  api.use(moviesRouter(deps.getDb, deps.movies));
  api.use(listsRouter(deps.getDb, deps.movies));
  api.use(groupsRouter(deps.getDb, deps.movies));

  app.use('/api', api);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
