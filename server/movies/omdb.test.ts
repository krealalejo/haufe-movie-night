import { createOmdbClient } from './omdb.js';

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
}

describe('createOmdbClient', () => {
  it('maps known rating sources and drops unknown ones', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        Response: 'True',
        Ratings: [
          { Source: 'Internet Movie Database', Value: '8.7/10' },
          { Source: 'Rotten Tomatoes', Value: '83%' },
          { Source: 'Metacritic', Value: '73/100' },
          { Source: 'Somewhere else', Value: '5 stars' },
        ],
      }),
    );
    const ratings = await createOmdbClient('key', fetchFn).ratings('tt0133093');

    const [url] = fetchFn.mock.calls[0] as unknown as [URL];
    expect(url.searchParams.get('i')).toBe('tt0133093');
    expect(url.searchParams.get('apikey')).toBe('key');
    expect(ratings).toEqual([
      { source: 'IMDb', value: '8.7/10' },
      { source: 'Rotten Tomatoes', value: '83%' },
      { source: 'Metacritic', value: '73/100' },
    ]);
  });

  it('returns no ratings when OMDb does not know the movie', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ Response: 'False', Error: 'Not found' }));
    expect(await createOmdbClient('key', fetchFn).ratings('tt0')).toEqual([]);
  });

  it('returns no ratings when the payload has none', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ Response: 'True' }));
    expect(await createOmdbClient('key', fetchFn).ratings('tt0')).toEqual([]);
  });
});
