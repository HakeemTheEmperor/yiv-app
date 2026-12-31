# yiv-app

The **YIV** web client — a React + Vite + TypeScript SPA. YIV is a year-recorder
(roadmap + records + year-end wrapped). v1 adds a second surface — a
chronological **Journal** of records with image uploads — alongside the
**Roadmap**, with a year/edition switcher scoping both.

## Stack

- React 19 + Vite + TypeScript
- CSS Modules over design tokens (editorial / almanac look, full light + dark)
- A namespaced `yiv` client SDK (`src/sdk`), TanStack Query hooks (`src/api`),
  React Router, dnd-kit (see `yiv-hq/decisions/0007`)

## Running (from a clean clone)

Prerequisites: **Node 18+** and the API running locally (see
`yiv-server/README.md` — start Postgres and the Go server first).

```sh
npm install
npm run dev      # compiles tokens, then serves on http://localhost:5173
```

Open `http://localhost:5173` and sign in with GitHub. In dev, Vite proxies `/api`
and `/auth` to the Go server at `http://localhost:8080` (override with the
`YIV_API_TARGET` env var — see `vite.config.ts`), so the browser talks to one
origin and the session cookie is first-party.

The app has two surfaces — **Roadmap** and **Journal** — switched from the
masthead (desktop) or the paper bottom bar (mobile); the year carets and the
edition picker set the edition that scopes both. Run `make seed` in `yiv-server`
to populate a demo roadmap and journal (with one image) to click through.

The light/dark choice is persisted (`localStorage`, `data-theme` on `<html>`),
and the UI respects `prefers-reduced-motion` and `prefers-color-scheme`.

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
  sdk/          namespaced yiv client SDK over fetch (p-201)
  api/          TanStack Query client + hooks over the SDK (p-201)
  components/   design-system components (p-202)
  routes/       pages / routing (p-203+)
  styles/       base.css, generated tokens.css, theme.ts
  App.tsx       routes shell
```

## Deploy

Target is TBD, but the shape (see `yiv-hq/decisions/0008`): the SPA is static
files served from a subdomain under the same parent domain as the API (e.g.
`app.yiv.app` with the API at `api.yiv.app`).

```sh
npm run build    # typecheck + production build -> dist/
```

- **Output:** `dist/` — static assets to upload to any static host / CDN.
- **Routing:** it's a single-page app, so configure the host to serve
  `index.html` for unknown paths (SPA fallback).
- **API origin:** in production the SPA and API share a parent domain, so
  requests go to `/api` and `/auth` on the same origin as the page — no build-
  time API URL is needed. (The Vite dev proxy is dev-only.)

## Where things are decided

This repo follows `yiv-hq` — conventions, data model, API contract, design,
decisions (ADRs), and the build order. See `yiv-hq/CLAUDE.md`.
