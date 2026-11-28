import { tagsSchema } from './tags.js';

describe('tagsSchema', () => {
  it('normalizes and de-duplicates tags', () => {
    expect(tagsSchema.parse([' Thriller ', 'thriller', 'Rewatch'])).toEqual([
      'thriller',
      'rewatch',
    ]);
  });

  it('rejects too many or too long tags', () => {
    expect(tagsSchema.safeParse(Array.from({ length: 9 }, (_, i) => `t${i}`)).success).toBe(false);
    expect(tagsSchema.safeParse(['x'.repeat(25)]).success).toBe(false);
    expect(tagsSchema.safeParse(['  ']).success).toBe(false);
  });
});
