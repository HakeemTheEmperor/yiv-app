import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import "./styles/base.css";
import { applyTheme, initialTheme } from "./styles/theme";
import { queryClient } from "./api/queryClient";
import App from "./App.tsx";

// Set the theme before first paint so there's no flash of the wrong palette.
applyTheme(initialTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
