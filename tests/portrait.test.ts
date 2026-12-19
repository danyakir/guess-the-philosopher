import { describe, expect, it } from 'vitest';
import { pickPortrait } from '../scripts/portrait';

const page = 'https://en.wikipedia.org/wiki/Plato';

describe('pickPortrait', () => {
  it('prefers the thumbnail and credits the Wikipedia page', () => {
    expect(
      pickPortrait({
        thumbnail: { source: 'https://x/thumb.jpg' },
        originalimage: { source: 'https://x/orig.jpg' },
        content_urls: { desktop: { page } },
      }),
    ).toEqual({ url: 'https://x/thumb.jpg', credit: page });
  });
  it('falls back to the original image', () => {
    expect(
      pickPortrait({ originalimage: { source: 'https://x/orig.jpg' }, content_urls: { desktop: { page } } })?.url,
    ).toBe('https://x/orig.jpg');
  });
  it('returns null when there is no image', () => {
    expect(pickPortrait({ content_urls: { desktop: { page } } })).toBeNull();
  });
});
