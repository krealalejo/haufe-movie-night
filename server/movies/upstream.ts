import { HttpError } from '../http/errors.js';
import { UpstreamError } from './fetchJson.js';

export function toHttpError(error: unknown): never {
  if (error instanceof UpstreamError) {
    if (error.status === 404) {
      throw new HttpError(404, 'Movie not found');
    }
    throw new HttpError(502, 'The movie database is not answering right now. Try again shortly.');
  }
  throw error;
}
