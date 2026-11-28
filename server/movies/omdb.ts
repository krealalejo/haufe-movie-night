import type { Rating, RatingSource } from '../../shared/types.js';
import { fetchJson, type FetchFn } from './fetchJson.js';

interface OmdbResponse {
  Response: 'True' | 'False';
  Ratings?: { Source: string; Value: string }[];
}

const SOURCES: Record<string, RatingSource> = {
  'Internet Movie Database': 'IMDb',
  'Rotten Tomatoes': 'Rotten Tomatoes',
  Metacritic: 'Metacritic',
};

export interface OmdbClient {
  ratings(imdbId: string): Promise<Rating[]>;
}

export function createOmdbClient(apiKey: string, fetchFn: FetchFn = fetch): OmdbClient {
  return {
    async ratings(imdbId) {
      const url = new URL('https://www.omdbapi.com/');
      url.search = new URLSearchParams({ i: imdbId, apikey: apiKey }).toString();
      const body = await fetchJson<OmdbResponse>(fetchFn, 'OMDb', url);
      if (body.Response !== 'True') {
        return [];
      }
      return (body.Ratings ?? []).flatMap((rating) => {
        const source = SOURCES[rating.Source];
        return source ? [{ source, value: rating.Value }] : [];
      });
    },
  };
}
