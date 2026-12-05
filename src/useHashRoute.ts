import { useEffect, useState } from 'react';

/**
 * Hash routes work on GitHub Pages (no server rewrites needed), give every
 * article a shareable link, and make the browser Back button work.
 *   #/               feed
 *   #/article/<id>   one article
 *   #/about          about page
 */
export type Route =
  | { name: 'feed' }
  | { name: 'article'; id: string }
  | { name: 'about' };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '');
  const article = path.match(/^\/article\/(.+)$/);
  if (article) return { name: 'article', id: decodeURIComponent(article[1]) };
  if (path === '/about') return { name: 'about' };
  return { name: 'feed' };
}

export function navigate(path: string) {
  if (window.location.hash !== `#${path}`) window.location.hash = path;
}

export const articleUrl = (id: string) =>
  `${window.location.origin}${window.location.pathname}#/article/${encodeURIComponent(id)}`;

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      const next = parseHash(window.location.hash);
      setRoute(next);
      // New page: start at the top (feed keeps its scroll on Back is a nice-to-have, not needed).
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
