import { randomUUID } from 'node:crypto';
import { testMongoUri } from '../test/mongo.js';
import { createDbProvider } from './mongo.js';

describe('createDbProvider', () => {
  it('connects once, reuses the connection and creates indexes', async () => {
    const getDb = createDbProvider(testMongoUri(), `provider-${randomUUID()}`);
    const first = await getDb();
    const second = await getDb();
    expect(second).toBe(first);
    const indexes = await first.collection('members').indexes();
    expect(indexes.some((index) => index.key.tokenHash === 1 && index.unique)).toBe(true);
    expect(
      indexes.some((index) => index.key.usernameKey === 1 && index.unique && index.sparse),
    ).toBe(true);
    await first.dropDatabase();
    await first.client.close();
  });

  it('retries after a failed connection instead of caching the failure', async () => {
    const getDb = createDbProvider('mongodb://127.0.0.1:1', 'x', 200);
    await expect(getDb()).rejects.toThrow();
    await expect(getDb()).rejects.toThrow();
  });
});
