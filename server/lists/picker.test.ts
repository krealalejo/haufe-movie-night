import type { ListItem } from '../../shared/types.js';
import { pickTonight, rankItems } from './picker.js';

const member = { id: 'm1', name: 'Alex' };

function item(overrides: Partial<ListItem>): ListItem {
  return {
    tmdbId: 1,
    title: 'Movie',
    year: 2000,
    posterUrl: null,
    runtime: 100,
    tmdbRating: 7,
    genres: [],
    tags: [],
    note: '',
    addedBy: member,
    addedAt: '2026-01-01T00:00:00.000Z',
    watched: null,
    ...overrides,
  };
}

describe('rankItems', () => {
  it('puts higher rated first, unrated last, then oldest added first', () => {
    const items = [
      item({ tmdbId: 1, tmdbRating: null }),
      item({ tmdbId: 2, tmdbRating: 6 }),
      item({ tmdbId: 3, tmdbRating: 8, addedAt: '2026-03-01T00:00:00.000Z' }),
      item({ tmdbId: 4, tmdbRating: 8, addedAt: '2026-02-01T00:00:00.000Z' }),
    ];
    expect(items.sort(rankItems).map((i) => i.tmdbId)).toEqual([4, 3, 2, 1]);
  });
});

describe('pickTonight', () => {
  const items = [
    item({ tmdbId: 1, tags: ['thriller'], runtime: 95, tmdbRating: 7.5 }),
    item({ tmdbId: 2, tags: ['thriller'], runtime: 150, tmdbRating: 8.5 }),
    item({ tmdbId: 3, tags: ['comedy'], runtime: 90, tmdbRating: 6 }),
    item({ tmdbId: 4, tags: ['thriller'], runtime: null, tmdbRating: 9 }),
    item({
      tmdbId: 5,
      tags: ['thriller'],
      tmdbRating: 9.9,
      watched: { at: '2026-01-02T00:00:00.000Z', by: member, rating: 5 },
    }),
    item({ tmdbId: 6, tags: ['thriller'], runtime: 110, tmdbRating: 7 }),
    item({ tmdbId: 7, tags: ['thriller'], runtime: 100, tmdbRating: 5 }),
  ];

  it('skips watched movies and returns the top three ranked picks', () => {
    const result = pickTonight(items, {}, () => 0);
    expect(result.candidates).toBe(6);
    expect(result.picks.map((i) => i.tmdbId)).toEqual([4, 2, 1]);
    expect(result.surprise?.tmdbId).toBe(4);
  });

  it('filters by mood tag and max runtime, dropping unknown runtimes', () => {
    const result = pickTonight(items, { tag: 'thriller', maxRuntime: 120 }, () => 0.99);
    expect(result.picks.map((i) => i.tmdbId)).toEqual([1, 6, 7]);
    expect(result.surprise?.tmdbId).toBe(7);
  });

  it('returns nothing when no movie fits', () => {
    expect(pickTonight(items, { tag: 'horror' })).toEqual({
      picks: [],
      surprise: null,
      candidates: 0,
    });
  });

  it('uses Math.random by default', () => {
    const result = pickTonight(items, { tag: 'comedy' });
    expect(result.surprise?.tmdbId).toBe(3);
  });
});
