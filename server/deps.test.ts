import { depsFromEnv } from './deps.js';

describe('depsFromEnv', () => {
  it('builds app dependencies from the environment', () => {
    const deps = depsFromEnv({ MONGODB_URI: 'mongodb://localhost:27017', TMDB_TOKEN: 't' });
    expect(typeof deps.getDb).toBe('function');
  });

  it('throws on missing configuration', () => {
    expect(() => depsFromEnv({})).toThrow();
  });
});
