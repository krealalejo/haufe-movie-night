import request from 'supertest';
import { z } from 'zod';
import { createApp } from './app.js';

const noDb = () => Promise.reject(new Error('no db in this test'));
import { errorHandler, HttpError } from './http/errors.js';
import express from 'express';

describe('createApp', () => {
  it('answers the health check', async () => {
    const res = await request(createApp({ getDb: noDb })).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns 404 json for unknown routes', async () => {
    const res = await request(createApp({ getDb: noDb })).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });

  it('rejects malformed json bodies', async () => {
    const res = await request(createApp({ getDb: noDb }))
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Malformed JSON body' });
  });
});

describe('errorHandler', () => {
  function appThrowing(error: unknown) {
    const app = express();
    app.get('/boom', () => {
      throw error;
    });
    app.use(errorHandler);
    return app;
  }

  it('maps HttpError to its status', async () => {
    const res = await request(appThrowing(new HttpError(403, 'Forbidden'))).get('/boom');
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Forbidden' });
  });

  it('maps zod errors to 400 with issues', async () => {
    const result = z.object({ name: z.string() }).safeParse({});
    const res = await request(appThrowing(result.error)).get('/boom');
    expect(res.status).toBe(400);
    expect(res.body.issues[0].path).toBe('name');
  });

  it('hides unexpected errors behind a 500', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await request(appThrowing(new Error('secret detail'))).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Something went wrong' });
    spy.mockRestore();
  });
});
