import { z } from 'zod';

export const displayName = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(40, 'Name must be 40 characters or fewer');

export const listName = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(60, 'Name must be 60 characters or fewer');

export const inviteCodeSchema = z.string().regex(/^[\w-]{12}$/, 'This invite link is not valid');
