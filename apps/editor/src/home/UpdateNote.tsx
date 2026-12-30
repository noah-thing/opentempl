import './update-note.css';
import { useEffect, useState } from 'react';
import { Icon } from '../ui/icons';
import { findNews, markSeen, type News } from './news';

export function UpdateNote() {
  const [news, setNews] = useState<(News & { version: string }) | null>(null);
  useEffect(() => {
    let live = true;
    // After the page has settled, so it never competes with what someone came to do.
    const t = setTimeout(() => findNews().then((n) => live && setNews(n)), 1500);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, []);
  if (!news) return null;
  const done = () => {
    markSeen(news.version);
    setNews(null);
  };
  return (
    <aside className="update-note" role="status">
      <button className="icon-btn" onClick={done} title="Close">
        <Icon name="close" size={16} />
      </button>
      <h2>{news.title}</h2>
      <p>{news.text}</p>
      <a href={news.href} target="_blank" rel="noreferrer" onClick={done}>
        {news.action}
      </a>
    </aside>
  );
}
