import { db } from '../io/db';
import type { Brief } from './prompt';

// The pictures Generate has made on this device. They cost money or a trip to ChatGPT, so
// they stay after a reload. Kept in the 'brand' store under a prefix: a store of their own
// would need a new database version, which hangs while an older tab is open.

export interface Made {
  id: string;
  blob: Blob;
  lookId: string;
  brief: Brief;
  at: number;
}

const PREFIX = 'made:';
const KEEP = 24;

export async function listMade(): Promise<Made[]> {
  const all = await db.withPrefix<Made>('brand', PREFIX);
  return all.sort((a, b) => b.at - a.at);
}

export async function addMade(items: Made[]) {
  // Reference pictures are links that only live as long as the page.
  for (const m of items) await db.set('brand', PREFIX + m.id, { ...m, brief: { ...m.brief, refs: [] } });
  for (const old of (await listMade()).slice(KEEP)) await removeMade(old.id);
}

export const removeMade = (id: string) => db.del('brand', PREFIX + id);
