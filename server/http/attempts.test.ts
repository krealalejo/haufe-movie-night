import type { Response } from 'express';
import { startTestDb, type TestDb } from '../test/mongo.js';
import { assertWithinLimits, clearAttempts, countAttempt, type AttemptLimit } from './attempts.js';
import { HttpError } from './errors.js';

describe('attempt limits', () => {
  let testDb: TestDb;
  const limits: AttemptLimit[] = [
    { key: 'pair', max: 2, windowMs: 60_000 },
    { key: 'wide', max: 3, windowMs: 120_000 },
  ];
  const start = new Date('2026-12-01T10:00:00Z');
  const later = (ms: number) => new Date(start.getTime() + ms);

  function fakeResponse() {
    const headers: Record<string, string> = {};
    const res = {
      set: (name: string, value: string) => {
        headers[name] = value;
        return res;
      },
    };
    return { res: res as unknown as Response, headers };
  }

  async function check(at: Date) {
    const { res, headers } = fakeResponse();
    const error = await assertWithinLimits(testDb.db, res, limits, at).catch((e: unknown) => e);
    return { error, headers };
  }

  beforeAll(async () => {
    testDb = await startTestDb();
  });

  afterEach(() => testDb.reset());
  afterAll(() => testDb.stop());

  it('allows attempts under every limit', async () => {
    await countAttempt(testDb.db, limits, start);
    const { error } = await check(start);
    expect(error).toBeUndefined();
  });

  it('blocks once a limit is reached and says when to retry', async () => {
    await countAttempt(testDb.db, limits, start);
    await countAttempt(testDb.db, limits, later(1000));
    const { error, headers } = await check(later(1000));
    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(429);
    expect((error as HttpError).message).toBe('Too many attempts. Try again in 1 minute.');
    expect(headers['Retry-After']).toBe('59');
  });

  it('keeps the window from the first attempt and starts over after it ends', async () => {
    await countAttempt(testDb.db, limits, start);
    await countAttempt(testDb.db, limits, later(30_000));
    expect((await check(later(59_000))).error).toBeInstanceOf(HttpError);
    expect((await check(later(60_000))).error).toBeUndefined();
    await countAttempt(testDb.db, limits.slice(0, 1), later(61_000));
    const doc = await testDb.db.collection('authAttempts').findOne({ _id: 'pair' as never });
    expect(doc?.count).toBe(1);
  });

  it('reports the latest block when several limits are reached', async () => {
    for (const at of [0, 1000, 2000]) {
      await countAttempt(testDb.db, limits, later(at));
    }
    const { error, headers } = await check(later(2000));
    expect((error as HttpError).message).toBe('Too many attempts. Try again in 2 minutes.');
    expect(headers['Retry-After']).toBe('118');
  });

  it('clears the named counters only', async () => {
    await countAttempt(testDb.db, limits, start);
    await clearAttempts(testDb.db, ['pair']);
    const keys = await testDb.db.collection('authAttempts').distinct('_id');
    expect(keys).toEqual(['wide']);
  });
});
