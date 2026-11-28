import { z } from 'zod';

export const MAX_TAGS = 8;

export const tagsSchema = z
  .array(z.string().trim().toLowerCase().min(1).max(24, 'Tags must be 24 characters or fewer'))
  .max(MAX_TAGS, `Use at most ${MAX_TAGS} tags`)
  .transform((tags) => [...new Set(tags)]);
