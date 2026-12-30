// Compiles yiv-hq/design/tokens.json into src/styles/tokens.css.
//
// tokens.json is the single source of truth (owned by yiv-hq). This script
// turns it into CSS custom properties — a light set under :root /
// [data-theme="light"] and dark overrides under [data-theme="dark"] — plus the
// type-style classes derived from the type scale.
//
// Two things aren't expressible as plain token values and live here as a small
// design-decision layer: the fluid spacing vars and the clamp() min/viewport
// pairs for the fluid display utilities (.t-year … .t-lead). Their max sizes
// still come from tokens.json, so changing the scale there flows through.
//
// Run: `npm run tokens` (also runs automatically before dev/build).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const TOKENS_JSON = resolve(here, '../../yiv-hq/design/tokens.json')
const OUT_CSS = resolve(here, '../src/styles/tokens.css')

// Fluid spacing vars + reading measure (not in tokens.json; design decision).
const FLUID_SPACE = {
  'space-block': 'clamp(24px,4vw,32px)',
  'space-section': 'clamp(40px,7vw,96px)',
  'page-pad': 'clamp(20px,5vw,64px)',
  measure: '66ch',
}

// Fluid display utilities: min size + viewport unit. Max is the style's
// fontSize from tokens.json. Keyed by the display style's name.
const FLUID_TYPE = {
  year: { min: '64px', vw: '8vw' },
  numeral: { min: '32px', vw: '4.5vw' },
  title: { min: '24px', vw: '3vw' },
  heading: { min: '20px', vw: '2.4vw' },
  lead: { min: '18px', vw: '2.2vw' },
}

// Fixed type-style class names (reference naming is slightly irregular).
const FIXED_CLASS = {
  year: 't-year-fixed',
  numeral: 'numeral',
  button: 'btn-text',
}

function resolveAlias(value, lightMap) {
  // "{accent}" → var(--accent)
  const m = /^\{(.+)\}$/.exec(value)
  return m ? `var(--${m[1]})` : value
}

function colorVars(tokens, theme) {
  const names = new Map(tokens.map((t) => [t.name, t.value[theme]]))
  return tokens
    .map((t) => `  --${t.name}:${resolveAlias(t.value[theme], names)};`)
    .join('\n')
}

function typeStyleDecls(style, family) {
  const parts = [
    `font-family:var(--font-${family})`,
    `font-weight:${style.fontWeight}`,
    `font-size:${style.fontSize}`,
    `line-height:${style.lineHeight}`,
  ]
  if (style.fontStyle) parts.splice(1, 0, `font-style:${style.fontStyle}`)
  if (style.letterSpacing) parts.push(`letter-spacing:${style.letterSpacing}`)
  return parts.join(';')
}

function build() {
  const tokens = JSON.parse(readFileSync(TOKENS_JSON, 'utf8'))
  const { color, type, spacing, radius, shadow, breakpoint } = tokens

  const fonts =
    `  --font-display:${type.families.display};\n` +
    `  --font-text:${type.families.text};`

  const space = spacing.tokens.map((t) => `--${t.name}:${t.value}`).join('; ')
  const rad = radius.tokens.map((t) => `--${t.name}:${t.value}`).join('; ')
  const bp = breakpoint.tokens.map((t) => `--${t.name}:${t.value}`).join('; ')
  const shadowLight = shadow.tokens.map((t) => `--${t.name}:${t.value.light}`).join('; ')
  const shadowDark = shadow.tokens.map((t) => `--${t.name}:${t.value.dark}`).join('; ')
  const fluidSpace = Object.entries(FLUID_SPACE)
    .map(([k, v]) => `  --${k}:${v};`)
    .join('\n')

  // Fixed type classes, from every group.
  const fixed = type.groups
    .flatMap((g) =>
      g.styles.map((s) => {
        const cls = FIXED_CLASS[s.name] ?? s.name
        return `.${cls}{${typeStyleDecls(s, g.family)}}`
      }),
    )
    .join('\n')

  // Fluid display utilities, from the display group only.
  const display = type.groups.find((g) => g.name === 'Display')
  const fluid = display.styles
    .filter((s) => FLUID_TYPE[s.name])
    .map((s) => {
      const { min, vw } = FLUID_TYPE[s.name]
      const base = typeStyleDecls(s, display.family)
        .split(';')
        .filter((d) => !d.startsWith('font-size:'))
        .join(';')
      return `.t-${s.name}{${base};font-size:clamp(${min},${vw},${s.fontSize})}`
    })
    .join('\n')

  const css = `/* YIV design tokens — GENERATED from yiv-hq/design/tokens.json by
   scripts/build-tokens.mjs. Do not edit by hand; edit tokens.json and re-run
   \`npm run tokens\`. Light under :root / [data-theme="light"]; dark overrides
   under [data-theme="dark"]. */

:root,
[data-theme="light"] {
${colorVars(color.tokens, 'light')}

${fonts}

  ${space};

  ${rad};
  ${shadowLight};

  ${bp};
${fluidSpace}
}

[data-theme="dark"] {
${colorVars(color.tokens, 'dark')}
  ${shadowDark};
}

/* Type styles (fixed sizes) */
${fixed}

/* Fluid display utilities — clamp(mobile, viewport, desktop) */
${fluid}
`

  mkdirSync(dirname(OUT_CSS), { recursive: true })
  writeFileSync(OUT_CSS, css)
  console.log(`tokens: wrote ${OUT_CSS}`)
}

build()
