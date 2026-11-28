import express from 'express';
import { errorHandler, notFound } from './http/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '50kb' }));

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', api);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
