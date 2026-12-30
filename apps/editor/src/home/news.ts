import pkg from '../../package.json';
import { REPO_URL, SITE_URL } from '../links';

// The note people see once after an update. Someone new has nothing to be told, so it is only for
// browsers that were here before.

export interface News {
  title: string;
  text: string;
  action: string;
  href: string;
}

const SEEN = 'opentempl:news';

const WHATS_NEW: News & { version: string } = {
  version: '0.1.1',
  title: 'A little better than last time',
  text: 'Hi again. We fixed a pile of bugs and tidied up Generate. You can also keep things in My Assets now, use your own fonts in every export, and write in Hebrew and Arabic. You are already on the newest version.',
  action: 'See what changed',
  href: `${REPO_URL}/releases/tag/v0.1.1`,
};

let returning = false;

/** Call before anything else writes to storage. */
export function rememberVisit() {
  try {
    returning = localStorage.length > 0;
    if (!returning) localStorage.setItem(SEEN, pkg.version);
  } catch {
    // no storage, so there is no way to show it only once
  }
}

export function markSeen(what: string) {
  try {
    localStorage.setItem(SEEN, what);
  } catch {
    // shows again next time
  }
}

export function newer(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('-')[0].split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

let release: Promise<{ tag_name?: string } | null> | null = null;

export async function findNews(): Promise<(News & { version: string }) | null> {
  let seen: string | null = null;
  try {
    seen = localStorage.getItem(SEEN);
  } catch {
    return null;
  }
  // The desktop app does not update itself, so it asks GitHub for the newest release, once each time it starts.
  if (window.tavlaDesktop) {
    release ??= fetch(`${REPO_URL.replace('github.com', 'api.github.com/repos')}/releases/latest`, { credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((r) => (r.ok ? (r.json() as Promise<{ tag_name?: string }>) : null))
      .catch(() => null);
    const latest = await release;
    const version = latest?.tag_name?.replace(/^v/, '');
    if (version && newer(version, pkg.version) && seen !== version)
      return {
        version,
        title: 'There is a newer OpenTempl',
        text: `Version ${version} is out with fixes and improvements, and this copy is ${pkg.version}. Your designs stay right where they are.`,
        action: 'Get the update',
        href: `${SITE_URL}/download`,
      };
  }
  return returning && WHATS_NEW.version === pkg.version && (!seen || newer(pkg.version, seen)) ? WHATS_NEW : null;
}
