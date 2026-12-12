import { describe, expect, it } from 'vitest';
import { formatFreeUntil, stripHtml, truncateText } from '../shared/format';

describe('format utilities', () => {
  it('formats ISO date as Free until Month Day', () => {
    expect(formatFreeUntil('2026-12-10T16:00:00.000Z')).toBe('Free until Dec 10');
    expect(formatFreeUntil(null)).toBe('Limited time');
    expect(formatFreeUntil('not-a-date')).toBe('Limited time');
  });

  it('strips HTML tags and decodes common entities', () => {
    expect(stripHtml('<p>Hello &amp; <b>World</b></p>')).toBe('Hello & World');
  });

  it('truncates long strings with ellipsis', () => {
    expect(truncateText('Short', 20)).toBe('Short');
    expect(truncateText('A very long game description text', 15)).toBe('A very long ga…');
  });
});
