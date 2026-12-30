import { beforeAll, describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import type { Element } from '../src/doc/types';

// Just enough browser for the editor to run: every letter is ten units wide.
const g = globalThis as unknown as Record<string, unknown>;
const ctx = { font: '', letterSpacing: '', measureText: (t: string) => ({ width: [...t].length * 10, fontBoundingBoxAscent: 8, fontBoundingBoxDescent: 2 }) };
let clipboard = '';
g.window = { innerWidth: 1200, setTimeout, clearTimeout, addEventListener() {}, removeEventListener() {} };
g.document = { createElement: () => ({ getContext: () => ctx, style: {} }), addEventListener() {}, fonts: { add() {}, addEventListener() {}, load: async () => [] }, head: { append() {}, appendChild() {} } };
g.localStorage = { getItem: () => null, setItem() {} };
Object.defineProperty(g, 'navigator', { value: { userAgent: 'test', clipboard: { writeText: async (s: string) => void (clipboard = s) } }, configurable: true });

let DesignDoc: typeof import('../src/doc/design').DesignDoc;
let Editor: typeof import('../src/editor/Editor').Editor;
let make: typeof import('../src/doc/factory');
let layout: typeof import('../src/text/layout');
let transform: typeof import('../src/canvas/transform');

beforeAll(async () => {
  ({ DesignDoc } = await import('../src/doc/design'));
  ({ Editor } = await import('../src/editor/Editor'));
  make = await import('../src/doc/factory');
  layout = await import('../src/text/layout');
  transform = await import('../src/canvas/transform');
});

const open = () => {
  const doc = new DesignDoc(new Y.Doc());
  const page = doc.addPage();
  const editor = new Editor(doc);
  doc.undo.clear();
  const on = (id = page) => doc.snapshot.pages[id].elementIds.map((i) => doc.snapshot.elements[i]);
  return { doc, editor, page, on };
};

describe('undo', () => {
  it('takes a drag back in one step, even with a pause in the middle', async () => {
    const { doc, page } = open();
    const a = make.makeShape('rect', { x: 0, y: 0 });
    doc.addElement(page, a);
    doc.undo.stopCapturing();
    doc.beginGesture();
    doc.updateElement(a.id, { x: 50 } as Partial<Element>);
    await new Promise((r) => setTimeout(r, 650));
    doc.updateElement(a.id, { x: 300 } as Partial<Element>);
    doc.endGesture();
    doc.undo.undo();
    expect(doc.snapshot.elements[a.id].x).toBe(0);
  });

  it('brings comments back with a deleted page', () => {
    const { doc, editor } = open();
    const second = doc.addPage();
    doc.setComment({ id: 'c', pageId: second, x: 0, y: 0, author: 'a', color: '#000', text: 'keep', at: 1, resolved: false, replies: [] });
    doc.undo.stopCapturing();
    editor.deletePage(second);
    editor.undo();
    expect(doc.snapshot.pages[second]).toBeTruthy();
    expect(Object.keys(doc.snapshot.comments)).toEqual(['c']);
  });
});

describe('two people at once', () => {
  it('never shows an element or a page twice', () => {
    const { doc, page } = open();
    for (let i = 0; i < 3; i++) doc.addElement(page, make.makeShape('rect', { id: `e${i}` }));
    const other = new DesignDoc(new Y.Doc());
    const swap = () => {
      Y.applyUpdate(other.ydoc, Y.encodeStateAsUpdate(doc.ydoc));
      Y.applyUpdate(doc.ydoc, Y.encodeStateAsUpdate(other.ydoc));
    };
    swap();
    doc.reorder(['e0'], 'front');
    other.reorder(['e2'], 'back');
    swap();
    expect([...doc.snapshot.pages[page].elementIds].sort()).toEqual(['e0', 'e1', 'e2']);
    expect(other.snapshot.pages[page].elementIds).toEqual(doc.snapshot.pages[page].elementIds);

    doc.addPage();
    const third = doc.addPage();
    swap();
    doc.movePage(third, 0);
    other.movePage(third, 1);
    swap();
    expect(doc.snapshot.pageOrder).toHaveLength(3);
    expect(new Set(doc.snapshot.pageOrder).size).toBe(3);
  });
});

describe('copy and paste', () => {
  it('prefers text copied in another app over an older copy here', async () => {
    const { doc, editor, page, on } = open();
    const a = make.makeShape('rect', { x: 100, y: 100 });
    doc.addElement(page, a);
    editor.ui.set({ selection: [a.id] });
    editor.copy();
    await Promise.resolve();
    expect(await editor.paste('hello from another app')).toBe(false);
    expect(on()).toHaveLength(1);
  });

  it('does not stack copies exactly on top of each other', async () => {
    const { doc, editor, page, on } = open();
    const a = make.makeShape('rect', { x: 100, y: 100 });
    doc.addElement(page, a);
    editor.ui.set({ selection: [a.id] });
    editor.copy();
    await Promise.resolve();
    for (let i = 0; i < 4; i++) await editor.paste(clipboard);
    expect(new Set(on().map((e) => `${e.x},${e.y}`)).size).toBe(5);
  });
});

describe('selections', () => {
  it('keeps a group together when aligning it with something else', () => {
    const { doc, editor, page } = open();
    doc.addElement(page, make.makeShape('rect', { id: 's', x: 300, y: 300, w: 200, h: 200, groupId: 'g' }));
    doc.addElement(page, make.makeText({ id: 't', x: 320, y: 320, w: 160, h: 40, groupId: 'g' }));
    doc.addElement(page, make.makeShape('rect', { id: 'o', x: 50, y: 700, w: 100, h: 100 }));
    editor.select(['s', 'o']);
    editor.align('left');
    const { s, t } = doc.snapshot.elements;
    expect(t.x - s.x).toBe(20);
    expect(s.x).toBe(50);
  });

  it('leaves hidden and locked things alone', () => {
    const { doc, editor, page, on } = open();
    doc.addElement(page, make.makeShape('rect', { id: 'hidden', hidden: true }));
    doc.addElement(page, make.makeShape('rect', { id: 'seen' }));
    editor.selectAll();
    editor.deleteSelected();
    expect(on().map((e) => e.id)).toEqual(['hidden']);
  });

  it('keeps text centred when its side is dragged with Option held', () => {
    const t = make.makeText({ x: 100, y: 100, w: 400, h: 60 });
    const r = transform.resizeElement(t, 'e', { x: 480, y: 130 }, { shift: false, alt: true }) as { x: number; w: number };
    expect(r.x + r.w / 2).toBeCloseTo(300);
  });
});

describe('text', () => {
  it('never cuts an emoji in half when a word is too long for its box', () => {
    const lines = layout.layoutText(make.makeText({ text: '🔥👩‍👩‍👧🔥🔥🔥🔥', w: 25 }), 1).lines.map((l) => l.text);
    expect(lines.join('')).toBe('🔥👩‍👩‍👧🔥🔥🔥🔥');
    for (const l of lines) expect(l).not.toMatch(/^[\udc00-\udfff\u200d]|[\ud800-\udbff\u200d]$/);
  });

  it('hands whole paragraphs with their styles to PowerPoint', () => {
    const el = make.makeText({ text: 'one two\nthree', runs: [{ start: 4, end: 7, fontWeight: 700 }] });
    const p = layout.styledParagraphs(el);
    expect(p.map((x) => x.pieces.map((y) => y.text))).toEqual([['one ', 'two'], ['three']]);
    expect(p[0].pieces[1].style.fontWeight).toBe(700);
  });
});
