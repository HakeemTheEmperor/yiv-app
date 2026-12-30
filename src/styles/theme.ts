// Theme scaffolding: reads, applies, and persists the light/dark choice by
// setting data-theme on <html>. The design tokens (tokens.css) switch on that
// attribute, so this is the only JS the theme needs.

export type Theme = "light" | "dark";

const STORAGE_KEY = "yiv-theme";

/** The theme to use on load: a stored choice, else the OS preference. */
export function initialTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

/** Set data-theme on <html> and remember the choice. */
export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEY, theme);
}
