import { QueryClient } from "@tanstack/react-query";

/**
 * Entries and descriptions are persisted in Supabase PostgreSQL via Next.js
 * API routes. Refetching on window focus keeps multiple open tabs fresh.
 */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: true,
        retry: false,
      },
    },
  });
}
