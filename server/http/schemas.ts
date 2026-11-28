import { z } from 'zod';

export const displayName = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(40, 'Name must be 40 characters or fewer');
