import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Another try helps when the server or the network is down, not when the server refuses the request
      retry: (failures, error) => failures < 2 && !(error.response?.status < 500),
    },
  },
});
