import "@mantine/core/styles.css";
import "../theme/tokens.css";
import "../theme/global.css";
import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { loadMessages } from "../i18n/i18n.js";
import { cssVariablesResolver, theme } from "../theme/theme.js";
import { followThemeColor } from "../theme/themeColor.js";
import { queryClient } from "./queryClient.js";
import { createRouter } from "./router.jsx";
import { startServiceWorker } from "./serviceWorker.js";
import { startSession } from "./session.js";

await loadMessages();
startSession();
followThemeColor();
void startServiceWorker();
const router = createRouter();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MantineProvider>
  </StrictMode>,
);
