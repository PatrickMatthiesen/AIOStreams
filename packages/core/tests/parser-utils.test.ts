import { partial_ratio } from 'fuzzball';
import { describe, expect, it, vi } from 'vitest';
import { normaliseTitle, titleMatch } from '../src/parser/utils.js';

vi.mock('../src/utils/index.js', () => ({
  createLogger: () => ({ silly: vi.fn() }),
}));

describe('title matching', () => {
  it('matches a normalised title among alternatives', () => {
    expect(
      titleMatch(
        normaliseTitle('Amélie'),
        ['Other', 'Amelie'].map(normaliseTitle),
        {
          threshold: 0.9,
        }
      )
    ).toBe(true);
  });

  it('rejects unrelated titles and empty candidate lists', () => {
    expect(titleMatch('amelie', ['xyz'], { threshold: 0.8 })).toBe(false);
    expect(titleMatch('amelie', [], { threshold: 0.8 })).toBe(false);
  });

  it('matches a title within a longer stream title with partial scoring', () => {
    const options = { threshold: 0.9, scorer: partial_ratio };
    expect(
      titleMatch('the grand adventure 1080p', ['grand adventure'], options)
    ).toBe(true);
    expect(
      titleMatch('the grand adventure 1080p', ['small boat'], options)
    ).toBe(false);
  });
});
