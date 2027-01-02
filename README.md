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

Deployed to **Cloudflare Pages** at `https://yiv.toluwalase.me`, with the API on
Render at `https://api-yiv.toluwalase.me` — subdomains of one parent domain so
the session cookie is first-party (`decisions/0008`, `0023`). The full operator
walkthrough + runbook is **`yiv-hq/docs/DEPLOY.md`**.

```sh
npm run build    # typecheck + production build -> dist/
```

- **Output:** `dist/` — static assets (Pages builds this on every push to `main`).
- **Routing:** it's a single-page app; Cloudflare Pages' built-in SPA behavior
  serves `index.html` for any non-asset path, so deep links / refreshes resolve
  with no `_redirects` file (a `/* /index.html 200` catch-all is rejected by
  Pages' validator as a redirect loop). On another static host, configure the
  equivalent `index.html` fallback.
- **API origin:** in production the SPA and API are on **different subdomains**,
  so the SDK reaches the API cross-origin via **CORS** (the API allows
  `APP_ORIGIN` with credentials). Set the build var
  **`VITE_API_URL=https://api-yiv.toluwalase.me`** — the SDK prefixes `/api` and
  `/auth` with it and sends credentials, so the first-party cookie rides the
  request. Leave it **empty in dev** (relative paths → the Vite proxy).

## Where things are decided

This repo follows `yiv-hq` — conventions, data model, API contract, design,
decisions (ADRs), and the build order. See `yiv-hq/CLAUDE.md`.
