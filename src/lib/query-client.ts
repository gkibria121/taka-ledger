import { QueryClient } from "@tanstack/react-query";

/**
 * The data source is local storage, so cached data never goes stale on its own.
 * Mutations and cross-tab storage events explicitly invalidate the cache.
 */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: false,
      },
    },
  });
}
