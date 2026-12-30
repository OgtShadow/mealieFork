import "@mantine/core/styles.css";
import "../theme/tokens.css";
import "../theme/global.css";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { loadMessages } from "../i18n/i18n.js";
import { cssVariablesResolver, theme } from "../theme/theme.js";
import { router } from "./router.jsx";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });

loadMessages().then(() => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </MantineProvider>
    </StrictMode>,
  );
});
