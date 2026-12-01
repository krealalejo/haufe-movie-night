import { formatDate, formatRuntime, movieHref } from './format';

describe('formatRuntime', () => {
  it.each([
    [null, null],
    [0, null],
    [45, '45 min'],
    [120, '2 h'],
    [117, '1 h 57 min'],
  ])('formats %s as %s', (minutes, expected) => {
    expect(formatRuntime(minutes)).toBe(expected);
  });
});

describe('movieHref', () => {
  it('links to the movie and keeps the chosen list', () => {
    expect(movieHref(348)).toBe('/movies/348');
    expect(movieHref(348, null)).toBe('/movies/348');
    expect(movieHref(348, 'list 1')).toBe('/movies/348?list=list%201');
  });
});

describe('formatDate', () => {
  it('writes the day, month name and year', () => {
    expect(formatDate('2026-11-28T12:00:00.000Z')).toBe('28 November 2026');
  });
});
