import { createTmdbClient, imageUrl } from './tmdb.js';
import { UpstreamError } from './fetchJson.js';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('imageUrl', () => {
  it('builds sized image urls and keeps null paths null', () => {
    expect(imageUrl('/a.jpg', 'w342')).toBe('https://image.tmdb.org/t/p/w342/a.jpg');
    expect(imageUrl(null, 'w92')).toBeNull();
  });
});

describe('createTmdbClient', () => {
  it('searches movies with the bearer token and maps results', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        results: [
          {
            id: 1,
            title: 'Alien',
            release_date: '1979-05-25',
            poster_path: '/alien.jpg',
            overview: 'In space no one can hear you scream.',
            vote_average: 8.16,
            vote_count: 100,
          },
          { id: 2, title: 'Untitled', release_date: '', poster_path: null, vote_count: 0 },
        ],
      }),
    );
    const results = await createTmdbClient('secret', fetchFn).search('alien');

    const [url, init] = fetchFn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.pathname).toBe('/3/search/movie');
    expect(url.searchParams.get('query')).toBe('alien');
    expect(url.searchParams.get('include_adult')).toBe('false');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret');
    expect(results).toEqual([
      {
        tmdbId: 1,
        title: 'Alien',
        year: 1979,
        posterUrl: 'https://image.tmdb.org/t/p/w342/alien.jpg',
        overview: 'In space no one can hear you scream.',
        tmdbRating: 8.2,
      },
      { tmdbId: 2, title: 'Untitled', year: null, posterUrl: null, overview: '', tmdbRating: null },
    ]);
  });

  it('loads details with regional watch providers and trims their names', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        id: 603,
        title: 'The Matrix',
        release_date: '1999-03-31',
        poster_path: '/m.jpg',
        overview: 'Wake up.',
        vote_average: 8.2,
        vote_count: 10,
        runtime: 136,
        imdb_id: 'tt0133093',
        genres: [{ id: 28, name: 'Action' }],
        'watch/providers': {
          results: {
            ES: {
              link: 'https://www.themoviedb.org/movie/603/watch?locale=ES',
              flatrate: [{ provider_name: 'Max', logo_path: '/max.png' }],
              rent: [{ provider_name: '  Apple TV ', logo_path: null }],
            },
          },
        },
      }),
    );
    const movie = await createTmdbClient('secret', fetchFn).details(603, 'ES');

    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.pathname).toBe('/3/movie/603');
    expect(url.searchParams.get('append_to_response')).toBe('watch/providers');
    expect(movie).toMatchObject({
      tmdbId: 603,
      runtime: 136,
      genres: ['Action'],
      imdbId: 'tt0133093',
      providersLink: 'https://www.themoviedb.org/movie/603/watch?locale=ES',
      providers: [
        { name: 'Max', logoUrl: 'https://image.tmdb.org/t/p/w92/max.png', kind: 'stream' },
        { name: 'Apple TV', logoUrl: null, kind: 'rent' },
      ],
    });
  });

  it('handles movies without providers, runtime or imdb id', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        id: 9,
        title: 'Obscure',
        poster_path: null,
        runtime: 0,
        imdb_id: '',
        genres: [],
      }),
    );
    const movie = await createTmdbClient('secret', fetchFn).details(9, 'ES');
    expect(movie).toMatchObject({
      runtime: null,
      imdbId: null,
      providers: [],
      providersLink: null,
    });
  });

  it('throws an UpstreamError on non-ok responses', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ status_message: 'nope' }, 404));
    await expect(createTmdbClient('secret', fetchFn).details(1, 'ES')).rejects.toEqual(
      new UpstreamError(404, 'TMDB'),
    );
  });

  it('lists movie genres', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ genres: [{ id: 28, name: 'Action' }] }));
    const genres = await createTmdbClient('secret', fetchFn).genres();

    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.pathname).toBe('/3/genre/movie/list');
    expect(genres).toEqual([{ id: 28, name: 'Action' }]);
  });

  it('loads the most popular well-rated movies of a genre', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        results: [
          { id: 1, title: 'Alien', release_date: '1979-05-25', poster_path: null, vote_count: 0 },
        ],
      }),
    );
    const movies = await createTmdbClient('secret', fetchFn).popularInGenre(878);

    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.pathname).toBe('/3/discover/movie');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      with_genres: '878',
      sort_by: 'popularity.desc',
      'vote_count.gte': '100',
      include_adult: 'false',
    });
    expect(movies).toEqual([
      { tmdbId: 1, title: 'Alien', year: 1979, posterUrl: null, overview: '', tmdbRating: null },
    ]);
  });
});
