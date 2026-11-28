import { loadConfig } from './config.js';

const base = { MONGODB_URI: 'mongodb://localhost:27017', TMDB_TOKEN: 'token' };

describe('loadConfig', () => {
  it('applies defaults for optional values', () => {
    expect(loadConfig(base)).toEqual({
      mongoUri: 'mongodb://localhost:27017',
      mongoDb: 'movie-night',
      tmdbToken: 'token',
      omdbApiKey: undefined,
      watchRegion: 'ES',
    });
  });

  it('treats empty optional strings as missing', () => {
    const config = loadConfig({ ...base, OMDB_API_KEY: '', WATCH_REGION: '', MONGODB_DB: '' });
    expect(config.omdbApiKey).toBeUndefined();
    expect(config.watchRegion).toBe('ES');
    expect(config.mongoDb).toBe('movie-night');
  });

  it('reads every provided value', () => {
    const config = loadConfig({
      ...base,
      MONGODB_DB: 'custom',
      OMDB_API_KEY: 'omdb',
      WATCH_REGION: 'US',
    });
    expect(config).toMatchObject({ mongoDb: 'custom', omdbApiKey: 'omdb', watchRegion: 'US' });
  });

  it('fails fast when required values are missing', () => {
    expect(() => loadConfig({})).toThrow(/MONGODB_URI is required/);
  });

  it('rejects malformed regions', () => {
    expect(() => loadConfig({ ...base, WATCH_REGION: 'spain' })).toThrow(/WATCH_REGION/);
  });
});
