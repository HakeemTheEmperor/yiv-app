// The TanStack Query client, layered on top of the yiv SDK (decisions/0007).
// A single place also enforces the auth rule: any 401 escaping a query or
// mutation bounces the user to the login route.

import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { YivError } from "../sdk";

/** loginPath is the local login route unauthenticated users land on. */
export const loginPath = "/login";

// On any 401, send the user to the login route (unless already there, to avoid
// a loop). A hard navigation clears stale in-memory state.
function handleAuthError(error: unknown): void {
  if (error instanceof YivError && error.status === 401) {
    if (window.location.pathname !== loginPath) {
      window.location.assign(loginPath);
    }
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleAuthError }),
  mutationCache: new MutationCache({ onError: handleAuthError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Don't retry our own API errors (401/404/validation); only transient ones.
      retry: (failureCount, error) => !(error instanceof YivError) && failureCount < 2,
    },
  },
});
