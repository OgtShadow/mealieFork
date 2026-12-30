import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { queryClient } from "../app/queryClient.js";
import { routes } from "../app/router.jsx";
import { theme } from "../theme/theme.js";

/** Renders the whole app at an address and returns its router. */
export function openApp(address) {
  const router = createMemoryRouter(routes, { initialEntries: [address] });
  render(
    <MantineProvider theme={theme} env="test">
      <QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>
    </MantineProvider>,
  );
  return router;
}
