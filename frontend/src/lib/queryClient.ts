import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,          // 30 s — data becomes stale quickly for live inventory
      retry: 1,
      refetchOnWindowFocus: true,  // refresh when user returns to browser tab
      refetchOnMount: true,        // always fetch fresh on page mount
    },
  },
})
