import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { layoutText, type LayoutLine } from '../src/text/layout';

// Every character is 10 wide, so positions can be read off by hand.
beforeAll(() => {
  const ctx = { font: '', measureText: (t: string) => ({ width: t.length * 10 }) };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
});
afterAll(() => vi.unstubAllGlobals());

const base = {
  fontFamily: 'Heebo', fontSize: 20, fontWeight: 400, italic: false, letterSpacing: 0,
  lineHeight: 1.2, align: 'right' as const, uppercase: false, list: 'none' as const, w: 200,
};
const leftToRight = (ln: LayoutLine) => [...ln.segments].sort((a, b) => a.x - b.x).map((s) => s.text.trim()).filter(Boolean);

describe('layout of right to left text', () => {
  it('places a bold word where it is read, not where it is stored', () => {
    const text = 'שיעור גדול היום';
    const [ln] = layoutText({ ...base, text, runs: [{ start: 6, end: 10, fontWeight: 700 }] }, 0).lines;
    expect(leftToRight(ln)).toEqual(['היום', 'גדול', 'שיעור']);
    expect(ln.segments[0].x + ln.segments[0].width).toBe(200);
  });

  it('stretches justified lines to both edges and starts the last line on the right', () => {
    const { lines } = layoutText({ ...base, align: 'justify', text: 'אחת שתיים שלוש ארבע חמש שש' }, 0);
    expect(lines).toHaveLength(2);
    expect(Math.min(...lines[0].segments.map((s) => s.x))).toBeCloseTo(0);
    expect(lines[0].segments[0].x + lines[0].segments[0].width).toBeCloseTo(200);
    expect(lines[1].x + lines[1].width).toBeCloseTo(200);
  });

  it('puts list numbers on the right and keeps the text clear of them', () => {
    const [ln] = layoutText({ ...base, list: 'number', text: 'ראשון' }, 0).lines;
    expect(ln.prefix).toBe('1.');
    expect(ln.prefixX).toBe(180);
    expect(ln.x + ln.width).toBeLessThan(180);
  });

  it('lays out English as one plain piece', () => {
    const out = layoutText({ ...base, align: 'left', text: 'Doors open at 18:30.' }, 0);
    expect(out.bidi).toBe(false);
    expect(out.lines[0].segments).toHaveLength(1);
    expect(out.lines[0].x).toBe(0);
  });
});
