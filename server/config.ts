import { z } from 'zod';

const envSchema = z.object({
  MONGODB_URI: z.string({ error: 'MONGODB_URI is required' }).min(1, 'MONGODB_URI is required'),
  MONGODB_DB: z.string().min(1).default('movie-night'),
  TMDB_TOKEN: z.string({ error: 'TMDB_TOKEN is required' }).min(1, 'TMDB_TOKEN is required'),
  OMDB_API_KEY: z.string().min(1).optional(),
  WATCH_REGION: z
    .string()
    .regex(/^[A-Z]{2}$/, 'WATCH_REGION must be an ISO 3166-1 code like ES')
    .default('ES'),
});

export type Config = {
  mongoUri: string;
  mongoDb: string;
  tmdbToken: string;
  omdbApiKey: string | undefined;
  watchRegion: string;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.parse({
    ...env,
    OMDB_API_KEY: env.OMDB_API_KEY || undefined,
    MONGODB_DB: env.MONGODB_DB || undefined,
    WATCH_REGION: env.WATCH_REGION || undefined,
  });
  return {
    mongoUri: parsed.MONGODB_URI,
    mongoDb: parsed.MONGODB_DB,
    tmdbToken: parsed.TMDB_TOKEN,
    omdbApiKey: parsed.OMDB_API_KEY,
    watchRegion: parsed.WATCH_REGION,
  };
}
