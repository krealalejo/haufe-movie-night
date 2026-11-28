import type { AppDeps } from './app.js';
import { loadConfig } from './config.js';
import { createDbProvider } from './db/mongo.js';

export function depsFromEnv(env: NodeJS.ProcessEnv = process.env): AppDeps {
  const config = loadConfig(env);
  return {
    getDb: createDbProvider(config.mongoUri, config.mongoDb),
  };
}
