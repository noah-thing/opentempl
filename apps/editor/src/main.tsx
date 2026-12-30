import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/app.css';
import './styles/night.css';
import { applyTheme } from './ui/theme';
import { pingOncePerDay, startPresence } from './stats/client';
import { rememberVisit } from './home/news';

// The font stylesheet loads as print so it never blocks the first paint; the site's
// content policy refuses inline handlers, so it is switched on from here.
document.querySelectorAll<HTMLLinkElement>('link[data-late]').forEach((l) => (l.media = 'all'));

applyTheme();
rememberVisit();
pingOncePerDay();
startPresence();

// A tab left open across an update asks for files the new version no longer has. Loading the
// page again fixes it; once a minute at most, so a real outage cannot make it loop.
window.addEventListener('vite:preloadError', () => {
  if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem('opentempl:reloaded') ?? 0) < 60_000) return;
  sessionStorage.setItem('opentempl:reloaded', String(Date.now()));
  window.location.reload();
});

// Offline support in production builds (not in the desktop app, which is offline already).
if ('serviceWorker' in navigator && import.meta.env.PROD && !('tavlaDesktop' in window)) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
