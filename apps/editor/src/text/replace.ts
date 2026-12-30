import type { TextRun } from '../doc/types';

// Replaces matches in styled text. Bold and coloured words keep their style, and new
// words take the style of the first letter they replace.
export function replaceStyled(text: string, runs: TextRun[] | undefined, find: RegExp, to: string, limit = Infinity) {
  const edits: { start: number; end: number; at: number }[] = [];
  let out = '';
  let last = 0;
  for (const m of text.matchAll(new RegExp(find.source, find.flags.includes('g') ? find.flags : find.flags + 'g'))) {
    if (edits.length >= limit) break;
    out += text.slice(last, m.index);
    edits.push({ start: m.index, end: m.index + m[0].length, at: out.length });
    out += to;
    last = m.index + m[0].length;
  }
  out += text.slice(last);

  // An offset inside a match lands at the end of what replaced it.
  const move = (p: number) => {
    let shift = 0;
    for (const e of edits) {
      if (p <= e.start) break;
      if (p < e.end) return e.at + to.length;
      shift = e.at + to.length - e.end;
    }
    return p + shift;
  };
  const moved = runs?.map((r) => ({ ...r, start: move(r.start), end: move(r.end) })).filter((r) => r.end > r.start);
  return { text: out, runs: moved?.length ? moved : undefined, count: edits.length };
}
