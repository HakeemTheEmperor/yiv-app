import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/base.css";
import { applyTheme, initialTheme } from "./styles/theme";
import App from "./App.tsx";

// Set the theme before first paint so there's no flash of the wrong palette.
applyTheme(initialTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
