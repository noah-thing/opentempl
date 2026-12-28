import { describe, expect, it } from 'vitest';
import { bidiLevels, firstStrong, paragraphDirection, visualOrder, type Direction } from '../src/text/bidi';

// The words of a line in the order they appear from left to right.
function drawn(text: string, dir: Direction = 'rtl') {
  const levels = bidiLevels(text, dir);
  return visualOrder(levels).map((i) => text[i]).join('');
}
const flip = (t: string) => [...t].reverse().join('');

describe('right-to-left text', () => {
  it('puts the full stop on the left of a Hebrew line', () => {
    expect(drawn('שלום לכולם.')).toBe(flip('שלום לכולם.'));
  });
  it('keeps times and numbers readable', () => {
    expect(drawn('בשעה 18:30')).toBe('18:30 ' + flip('בשעה'));
  });
  it('keeps an English word in one piece', () => {
    expect(drawn('קובץ Word בלבד')).toBe(flip('בלבד') + ' Word ' + flip('קובץ'));
  });
  it('leaves English lines alone', () => {
    expect(drawn('Doors open (late) at 18:30.', 'ltr')).toBe('Doors open (late) at 18:30.');
  });
  it('picks the direction from the first letter', () => {
    expect(firstStrong('18:30 שיעור')).toBe('rtl');
    expect(paragraphDirection('18:30', 'תפילה\n18:30')).toBe('rtl');
    expect(paragraphDirection('Excel למתחילים', '', 'rtl')).toBe('rtl');
  });
});
