// Right-to-left text. A compact version of the Unicode bidirectional algorithm
// (UAX #9) for text without explicit direction marks inside it, which is what
// people type on a poster: Hebrew or Arabic mixed with numbers and Latin words.

export type Direction = 'ltr' | 'rtl';
export type DirectionSetting = 'auto' | Direction;

type Cls = 'L' | 'R' | 'AL' | 'EN' | 'AN' | 'ES' | 'ET' | 'CS' | 'NSM' | 'WS' | 'ON';

const NSM = /\p{Mn}|\p{Me}|[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/u;
const HEBREW = /[\u0590-\u05FF\u07C0-\u085F\uFB1D-\uFB4F]/;
const ARABIC = /[\u0600-\u07BF\u0860-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LETTER = /[\p{L}\p{N}\p{Mc}]/u;
const ANY_RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;

function classOf(ch: string): Cls {
  if (ch === '\u200E') return 'L';
  if (ch === '\u200F') return 'R';
  if (/[0-9\u06F0-\u06F9]/.test(ch)) return 'EN';
  if (/[\u0660-\u0669\u066B\u066C]/.test(ch)) return 'AN';
  if (NSM.test(ch)) return 'NSM';
  if (HEBREW.test(ch)) return 'R';
  if (ch === '\u060C') return 'CS';
  if (ARABIC.test(ch)) return 'AL';
  if (/[+\-\u2212]/.test(ch)) return 'ES';
  if (/[,./:\u00A0\u202F]/.test(ch)) return 'CS';
  if (/[#$%\u00A2-\u00A5\u00B0\u00B1\u2030-\u2034\u20A0-\u20CF]/.test(ch)) return 'ET';
  if (/\s/.test(ch)) return 'WS';
  if (LETTER.test(ch)) return 'L';
  return 'ON';
}

export function hasRtl(text: string) {
  return ANY_RTL.test(text);
}

// Direction of the first letter that has one, or null (only numbers, signs...).
export function firstStrong(text: string): Direction | null {
  for (const ch of text) {
    const c = classOf(ch);
    if (c === 'L') return 'ltr';
    if (c === 'R' || c === 'AL') return 'rtl';
  }
  return null;
}

// A paragraph with no letters of its own ("18:30") follows the whole text.
export function paragraphDirection(para: string, whole: string, setting: DirectionSetting = 'auto'): Direction {
  if (setting !== 'auto') return setting;
  return firstStrong(para) ?? firstStrong(whole) ?? 'ltr';
}

const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', '\u2329': '\u232A', '\u27E8': '\u27E9' };
const CLOSERS = new Set(Object.values(PAIRS));

// One embedding level per UTF-16 unit. Even = left to right, odd = right to left.
export function bidiLevels(text: string, dir: Direction): Uint8Array {
  const n = text.length;
  const base = dir === 'rtl' ? 1 : 0;
  const e: Cls = base ? 'R' : 'L';
  const cls: Cls[] = new Array(n);
  for (let i = 0; i < n; ) {
    const ch = String.fromCodePoint(text.codePointAt(i)!);
    const c = classOf(ch);
    for (let k = 0; k < ch.length; k++) cls[i + k] = c;
    i += ch.length;
  }
  const orig = cls.slice();

  // W1-W3: marks follow their letter, digits after Arabic letters are Arabic.
  let prev: Cls = e;
  let strong: Cls = e;
  for (let i = 0; i < n; i++) {
    if (cls[i] === 'NSM') cls[i] = prev;
    prev = cls[i];
    if (cls[i] === 'L' || cls[i] === 'R' || cls[i] === 'AL') strong = cls[i];
    else if (cls[i] === 'EN' && strong === 'AL') cls[i] = 'AN';
  }
  for (let i = 0; i < n; i++) if (cls[i] === 'AL') cls[i] = 'R';
  // W4: one separator between two numbers of the same kind.
  for (let i = 1; i < n - 1; i++) {
    if (cls[i] === 'ES' && cls[i - 1] === 'EN' && cls[i + 1] === 'EN') cls[i] = 'EN';
    else if (cls[i] === 'CS' && cls[i - 1] === cls[i + 1] && (cls[i - 1] === 'EN' || cls[i - 1] === 'AN')) cls[i] = cls[i - 1];
  }
  // W5-W6: currency and percent signs join a number they touch.
  for (let i = 0; i < n; i++) {
    if (cls[i] !== 'ET') continue;
    let j = i;
    while (j < n && cls[j] === 'ET') j++;
    const joins = (i > 0 && cls[i - 1] === 'EN') || (j < n && cls[j] === 'EN');
    for (let k = i; k < j; k++) cls[k] = joins ? 'EN' : 'ON';
    i = j - 1;
  }
  strong = e;
  for (let i = 0; i < n; i++) {
    if (cls[i] === 'ES' || cls[i] === 'CS') cls[i] = 'ON';
    // W7
    if (cls[i] === 'L' || cls[i] === 'R') strong = cls[i];
    else if (cls[i] === 'EN' && strong === 'L') cls[i] = 'L';
  }

  const side = (c: Cls): 'L' | 'R' | null => (c === 'L' ? 'L' : c === 'R' || c === 'EN' || c === 'AN' ? 'R' : null);

  // N0: a pair of brackets takes one direction, so "(...)" never splits.
  const stack: [string, number][] = [];
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    if (cls[i] !== 'ON') continue;
    const ch = text[i];
    if (PAIRS[ch]) stack.push([PAIRS[ch], i]);
    else if (CLOSERS.has(ch)) {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k][0] === ch) {
          pairs.push([stack[k][1], i]);
          stack.length = k;
          break;
        }
      }
    }
  }
  pairs.sort((a, b) => a[0] - b[0]);
  for (const [o, c] of pairs) {
    let same = false;
    let other = false;
    for (let i = o + 1; i < c; i++) {
      const s = side(cls[i]);
      if (s === e) same = true;
      else if (s) other = true;
    }
    let to: 'L' | 'R' | null = null;
    if (same) to = e as 'L' | 'R';
    else if (other) {
      let before: 'L' | 'R' = e as 'L' | 'R';
      for (let i = o - 1; i >= 0; i--) {
        const s = side(cls[i]);
        if (s) {
          before = s;
          break;
        }
      }
      to = before !== e ? before : (e as 'L' | 'R');
    }
    if (to) {
      for (const at of [o, c]) {
        cls[at] = to;
        for (let k = at + 1; k < n && orig[k] === 'NSM'; k++) cls[k] = to;
      }
    }
  }

  // N1-N2: spaces and punctuation take the direction around them, or the paragraph's.
  for (let i = 0; i < n; i++) {
    if (cls[i] !== 'WS' && cls[i] !== 'ON') continue;
    let j = i;
    while (j < n && (cls[j] === 'WS' || cls[j] === 'ON')) j++;
    const a = i > 0 ? side(cls[i - 1]) : e;
    const b = j < n ? side(cls[j]) : e;
    for (let k = i; k < j; k++) cls[k] = a === b && a ? a : e;
    i = j - 1;
  }

  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const c = cls[i];
    if (base) out[i] = c === 'R' ? 1 : 2;
    else out[i] = c === 'L' ? 0 : c === 'R' ? 1 : 2;
  }
  return out;
}

// L2: given the level of each piece of a line in reading order, the order in
// which the pieces are drawn from left to right.
export function visualOrder(levels: ArrayLike<number>): number[] {
  const order = Array.from({ length: levels.length }, (_, i) => i);
  let hi = 0;
  let lowOdd = 255;
  for (let i = 0; i < levels.length; i++) {
    hi = Math.max(hi, levels[i]);
    if (levels[i] & 1) lowOdd = Math.min(lowOdd, levels[i]);
  }
  for (let lv = hi; lv >= lowOdd; lv--) {
    for (let i = 0; i < order.length; i++) {
      if (levels[order[i]] < lv) continue;
      let j = i;
      while (j < order.length && levels[order[j]] >= lv) j++;
      const part = order.slice(i, j).reverse();
      order.splice(i, part.length, ...part);
      i = j;
    }
  }
  return order;
}
