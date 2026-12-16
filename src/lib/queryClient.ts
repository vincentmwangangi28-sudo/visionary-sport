import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { logger } from './logger';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      try {
        const queryKeyStr = Array.isArray(query.queryKey) ? query.queryKey.join('/') : String(query.queryKey);
        logger.logNetworkError(`query:${queryKeyStr}`, error, {
          queryKey: query.queryKey,
          stateStatus: query.state.status,
        });
      } catch {
        // Safe guard
      }
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      try {
        const mutationKeyStr = mutation.options.mutationKey
          ? (Array.isArray(mutation.options.mutationKey) ? mutation.options.mutationKey.join('/') : String(mutation.options.mutationKey))
          : 'anonymous_mutation';
        logger.logNetworkError(`mutation:${mutationKeyStr}`, error, {
          mutationKey: mutation.options.mutationKey,
        });
      } catch {
        // Safe guard
      }
    },
  }),
  defaultOptions: {
    queries: {
      // Keep data fresh for 3 minutes, cache for 10min
      staleTime: 3 * 60_000,
      gcTime: 10 * 60_000,
      // Never aggressively retry HTTP 4xx, 429, 503, or aborted timeouts
      retry: (failureCount, error: unknown) => {
        if (failureCount >= 1) return false;
        const msg = error instanceof Error ? error.message.toLowerCase() : '';
        const status = typeof (error as any)?.statusCode === 'number'
          ? (error as any).statusCode
          : typeof (error as any)?.status === 'number'
            ? (error as any).status
            : null;
        if (status && [400, 401, 403, 404, 413, 429, 503, 504].includes(status)) return false;
        if (msg.includes('abort') || msg.includes('timeout') || msg.includes('offline')) return false;
        return true;
      },
      retryDelay: (attempt) => Math.min(1500 * 2 ** attempt, 6_000),
      // Prevent CPU and network thrashing on tab focus/reconnect
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

// Prefetch helpers
export const prefetchPredictions = () =>
  queryClient.prefetchQuery({
    queryKey: ['predictions', 'list', 1],
    staleTime: 60_000,
  });
