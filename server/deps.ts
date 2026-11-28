import type { AppDeps } from './app.js';
import { loadConfig } from './config.js';
import { createDbProvider } from './db/mongo.js';
import { createOmdbClient } from './movies/omdb.js';
import { createMovieService } from './movies/service.js';
import { createTmdbClient } from './movies/tmdb.js';

export function depsFromEnv(env: NodeJS.ProcessEnv = process.env): AppDeps {
  const config = loadConfig(env);
  return {
    getDb: createDbProvider(config.mongoUri, config.mongoDb),
    movies: createMovieService({
      tmdb: createTmdbClient(config.tmdbToken),
      omdb: config.omdbApiKey ? createOmdbClient(config.omdbApiKey) : undefined,
      region: config.watchRegion,
    }),
  };
}
