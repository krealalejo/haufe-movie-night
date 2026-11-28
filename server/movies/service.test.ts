import { createMovieService } from './service.js';
import type { OmdbClient } from './omdb.js';
import type { TmdbClient, TmdbDetail } from './tmdb.js';

const detail: TmdbDetail = {
  tmdbId: 603,
  title: 'The Matrix',
  year: 1999,
  posterUrl: null,
  overview: '',
  tmdbRating: 8.2,
  runtime: 136,
  genres: [],
  imdbId: 'tt0133093',
  providers: [],
  providersLink: null,
};

function tmdbWith(movie: TmdbDetail): TmdbClient {
  return { search: vi.fn(async () => []), details: vi.fn(async () => movie) };
}

describe('createMovieService', () => {
  it('delegates search to TMDB', async () => {
    const tmdb = tmdbWith(detail);
    await createMovieService({ tmdb, omdb: undefined, region: 'ES' }).search('matrix');
    expect(tmdb.search).toHaveBeenCalledWith('matrix');
  });

  it('merges TMDB and OMDb ratings for the configured region', async () => {
    const tmdb = tmdbWith(detail);
    const omdb: OmdbClient = {
      ratings: vi.fn(async () => [{ source: 'IMDb' as const, value: '8.7/10' }]),
    };
    const movie = await createMovieService({ tmdb, omdb, region: 'US' }).details(603);
    expect(tmdb.details).toHaveBeenCalledWith(603, 'US');
    expect(movie.region).toBe('US');
    expect(movie.ratings).toEqual([
      { source: 'TMDB', value: '8.2/10' },
      { source: 'IMDb', value: '8.7/10' },
    ]);
  });

  it('works without OMDb, without imdb id and without a TMDB rating', async () => {
    const omdb: OmdbClient = { ratings: vi.fn(async () => []) };
    const tmdb = tmdbWith({ ...detail, imdbId: null, tmdbRating: null });
    const movie = await createMovieService({ tmdb, omdb, region: 'ES' }).details(603);
    expect(movie.ratings).toEqual([]);
    expect(omdb.ratings).not.toHaveBeenCalled();
  });

  it('keeps going when OMDb fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const omdb: OmdbClient = {
      ratings: vi.fn(async () => {
        throw new Error('down');
      }),
    };
    const movie = await createMovieService({ tmdb: tmdbWith(detail), omdb, region: 'ES' }).details(
      603,
    );
    expect(movie.ratings).toEqual([{ source: 'TMDB', value: '8.2/10' }]);
    warn.mockRestore();
  });
});
