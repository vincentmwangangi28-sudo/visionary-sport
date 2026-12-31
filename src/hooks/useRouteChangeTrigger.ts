import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export const ROUTE_CHANGE_AD_EVENT = 'predictpro:route-change-ad';

export type RouteChangeTriggerSource = 'route' | 'search' | 'popstate' | 'custom';

export interface RouteChangeTriggerEvent {
  id: number;
  key: string;
  pathname: string;
  search: string;
  source: RouteChangeTriggerSource;
  timestamp: number;
}

/**
 * Programmatically notifies the global between-pages ad controller when an
 * in-app navigation action occurs (e.g. major tab switch, modal flow, or filter jump).
 */
export function dispatchRouteChangeAdTrigger(reason = 'navigation'): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(ROUTE_CHANGE_AD_EVENT, {
        detail: {
          reason,
          pathname: window.location.pathname,
          search: window.location.search,
          timestamp: Date.now(),
        },
      })
    );
  } catch {
    // Non-blocking in restricted environments
  }
}

/**
 * Unified listener for all SPA navigation flows:
 * - React Router pathname transitions
 * - Search/filter query changes (e.g. ?league=39, ?date=...)
 * - Browser back/forward popstate events
 * - Custom programmatic navigation triggers (`dispatchRouteChangeAdTrigger`)
 *
 * Skips the initial landing pageview so first-paint UX and organic search landings stay clean.
 */
export function useRouteChangeTrigger(): RouteChangeTriggerEvent | null {
  const { pathname, search } = useLocation();
  const [lastTrigger, setLastTrigger] = useState<RouteChangeTriggerEvent | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const pendingSourceRef = useRef<RouteChangeTriggerSource | null>(null);
  const seqRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPopState = () => {
      pendingSourceRef.current = 'popstate';
    };

    const onCustomTrigger = (event: Event) => {
      const detail = (event as CustomEvent<{ reason?: string; pathname?: string; search?: string; timestamp?: number }>).detail;
      const customPath = detail?.pathname ?? window.location.pathname;
      const customSearch = detail?.search ?? window.location.search;
      const reason = detail?.reason ?? 'custom';
      seqRef.current += 1;
      setLastTrigger({
        id: seqRef.current,
        key: `${customPath}${customSearch}#${reason}`,
        pathname: customPath,
        search: customSearch,
        source: 'custom',
        timestamp: detail?.timestamp ?? Date.now(),
      });
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener(ROUTE_CHANGE_AD_EVENT, onCustomTrigger);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener(ROUTE_CHANGE_AD_EVENT, onCustomTrigger);
    };
  }, []);

  useEffect(() => {
    const nextKey = `${pathname}${search}`;
    if (lastKeyRef.current === null) {
      lastKeyRef.current = nextKey;
      pendingSourceRef.current = null;
      return;
    }

    if (lastKeyRef.current === nextKey) {
      return;
    }

    const prevPathname = lastKeyRef.current.split('?')[0];
    const source: RouteChangeTriggerSource =
      pendingSourceRef.current ?? (prevPathname !== pathname ? 'route' : 'search');
    pendingSourceRef.current = null;
    lastKeyRef.current = nextKey;

    seqRef.current += 1;
    setLastTrigger({
      id: seqRef.current,
      key: nextKey,
      pathname,
      search,
      source,
      timestamp: Date.now(),
    });
  }, [pathname, search]);

  return lastTrigger;
}
