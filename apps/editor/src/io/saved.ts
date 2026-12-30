import type { Editor } from '../editor/Editor';
import { cloneElements, newId } from '../doc/design';
import type { Asset, DesignSnapshot, Element, Id, Page } from '../doc/types';
import { scaleGroup } from '../canvas/transform';
import { aabb, unionRects } from '../lib/geom';
import { db } from './db';

// Parts of a design kept for later: a logo, a lockup, a styled button. They live on this
// device next to the brand kit and drop into any design with one click.

export interface Saved {
  id: string;
  name: string;
  elements: Element[];
  assets: Asset[]; // the photos those elements use, so they work in a design that never had them
  thumb: Blob;
  width: number;
  height: number;
  addedAt: number;
}

const PREFIX = 'saved:';
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export function onSavedChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export async function listSaved(): Promise<Saved[]> {
  return (await db.withPrefix<Saved>('brand', PREFIX)).sort((a, b) => b.addedAt - a.addedAt);
}

export async function removeSaved(id: string) {
  await db.del('brand', PREFIX + id);
  changed();
}

export const photoOf = (el: Element): Id | null => (el.type === 'image' ? el.assetId : el.type === 'shape' && el.fill.type === 'image' ? el.fill.assetId : null);

function nameFor(els: Element[]) {
  const text = els.find((e) => e.type === 'text');
  if (text?.type === 'text' && text.text.trim()) return text.text.trim().split('\n')[0].slice(0, 40);
  if (els.length > 1) return `${els.length} items`;
  return { image: 'Photo', shape: 'Shape', line: 'Line', svg: 'Graphic', table: 'Table', chart: 'Chart', qr: 'QR code' }[els[0].type as string] ?? 'Item';
}

export async function saveSelection(editor: Editor): Promise<Saved | null> {
  const page = editor.s.pages[editor.state.activePageId!];
  const picked = new Set(editor.state.selection);
  const els = page?.elementIds.filter((id) => picked.has(id)).map((id) => editor.s.elements[id]) ?? [];
  if (!els.length) return null;
  const b = unionRects(els.map((e) => aabb(e)))!;
  const elements = els.map((e) => ({ ...structuredClone(e), x: e.x - b.x, y: e.y - b.y, locked: false, anim: null }) as Element);
  const assets = [...new Set(elements.map(photoOf))].map((id) => id && editor.doc.getAsset(id)).filter((a): a is Asset => !!a);

  const pad = Math.max(b.w, b.h) * 0.04;
  // Drawn on the page's own colour, or white words would vanish.
  const seeThrough = page.background.type !== 'solid' && page.background.type !== 'linear' && page.background.type !== 'radial';
  const sheet: Page = { ...page, id: 'saved', background: seeThrough ? { type: 'solid', color: '#C9C9D1' } : page.background, elementIds: elements.map((e) => e.id) };
  const width = Math.max(1, b.w + pad * 2);
  const height = Math.max(1, b.h + pad * 2);
  const snap: DesignSnapshot = {
    ...editor.s,
    meta: { ...editor.s.meta, width, height },
    pageOrder: [sheet.id],
    pages: { [sheet.id]: sheet },
    elements: Object.fromEntries(elements.map((e) => [e.id, { ...e, x: e.x + pad, y: e.y + pad } as Element])),
  };
  const { renderPageBlob } = await import('../export/render');
  const thumb = await renderPageBlob(editor.doc, snap, sheet.id, { type: 'png', scale: Math.min(2, 360 / Math.max(width, height)) });

  const item: Saved = { id: newId(), name: nameFor(elements), elements, assets, thumb, width: Math.max(1, b.w), height: Math.max(1, b.h), addedAt: Date.now() };
  await db.set('brand', PREFIX + item.id, item);
  changed();
  return item;
}

export function insertSaved(editor: Editor, item: Saved, at?: { x: number; y: number }) {
  for (const a of item.assets) if (!editor.doc.getAsset(a.id)) editor.doc.addAsset(a);
  // Kept at the size it was made, unless that would spill over a smaller page.
  const page = editor.pageSize();
  const k = Math.min(1, (page.w * 0.9) / item.width, (page.h * 0.9) / item.height);
  const patches = scaleGroup(item.elements, { x: 0, y: 0, w: item.width, h: item.height }, { x: 0, y: 0, w: item.width * k, h: item.height * k });
  // Several parts arrive as one group, so the whole thing moves together.
  const group = item.elements.length > 1 && !item.elements[0].groupId ? newId() : undefined;
  const copies = cloneElements(item.elements.map((e) => ({ ...e, ...patches[e.id], groupId: group ?? e.groupId }) as Element));
  return editor.add(copies, { at });
}
