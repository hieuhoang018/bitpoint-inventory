<<<<<<< HEAD
import { useSyncExternalStore } from 'react';
import type { NavigationActions } from './navigation';

export function useNavigation( navigation: NavigationActions ) {
  return useSyncExternalStore(
    navigation.subscribe,
    navigation.getState,
    navigation.getState,
  );
}
=======
import { useEffect, useSyncExternalStore } from 'react';
import { normalizePathname, parseRoute } from './parseRoute';

const navigationEvent = 'bitpoint:navigation';

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener);
  window.addEventListener(navigationEvent, listener);
  return () => {
    window.removeEventListener('popstate', listener);
    window.removeEventListener(navigationEvent, listener);
  };
}

function getUrl() {
  return window.location.pathname + window.location.search + window.location.hash;
}

export function navigate(href: string, replace = false) {
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) return;
  const nextUrl = url.pathname + url.search + url.hash;
  if (nextUrl === getUrl()) return;
  if (replace) window.history.replaceState(window.history.state, '', nextUrl);
  else window.history.pushState(null, '', nextUrl);
  window.dispatchEvent(new Event(navigationEvent));
}

export function useNavigation() {
  const url = useSyncExternalStore(subscribe, getUrl, () => '/items');
  const pathname = url.split(/[?#]/)[0];
  const route = parseRoute(pathname);

  useEffect(() => {
    const normalized = pathname === '/' ? '/items' : normalizePathname(pathname);
    if (normalized !== pathname) navigate(normalized + url.slice(pathname.length), true);
  }, [pathname, url]);

  return { route, pathname, navigate };
}
>>>>>>> frontend-phase-0
