# yiv-app

The **YIV** web client — a React + Vite + TypeScript SPA. YIV is a year-recorder
(roadmap + records + year-end wrapped); v0 is the roadmap module.

## Stack

- React 19 + Vite + TypeScript
- CSS Modules over design tokens (editorial / almanac look, full light + dark)
- Planned: a namespaced `yiv` client SDK (`src/api`), TanStack Query, React
  Router, dnd-kit (see `yiv-hq/decisions/0007`)

## Design tokens

`yiv-hq/design/tokens.json` is the source of truth for the design system.
`scripts/build-tokens.mjs` compiles it to `src/styles/tokens.css` (CSS custom
properties for light/dark, plus the type-style classes and fluid utilities).
That file is generated — edit `tokens.json` and re-run, never the CSS.

```sh
npm install
npm run dev      # compiles tokens, then serves the app
npm run tokens   # recompile tokens.css on its own
npm run build    # typecheck + production build
```

The theme is set by `data-theme` on `<html>` (see `src/styles/theme.ts`);
`tokens.css` switches the palette on it.

## Structure

```
scripts/build-tokens.mjs   tokens.json -> tokens.css
src/
  api/          yiv SDK + query hooks (p-201)
  components/   design-system components (p-202)
  routes/       pages / routing (p-203+)
  styles/       base.css, generated tokens.css, theme.ts
  App.tsx       base layout shell
```

## Where things are decided

This repo follows `yiv-hq` — conventions, data model, API contract, design,
decisions (ADRs), and the build order. See `yiv-hq/CLAUDE.md`.
