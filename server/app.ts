import express from 'express';
import type { DbProvider } from './db/mongo.js';
import { errorHandler, notFound } from './http/errors.js';
import { membersRouter } from './routes/members.js';

export interface AppDeps {
  getDb: DbProvider;
}

export function createApp(deps: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  api.use(membersRouter(deps.getDb));

  app.use('/api', api);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
