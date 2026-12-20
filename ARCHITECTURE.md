# Architecture

The site has two pages built from one Vite project. Both pages share the theme and the components.

| Page         | Entry               | Root component          |
| ------------ | ------------------- | ----------------------- |
| `index.html` | `src/main.tsx`      | `src/CalculatorApp.tsx` |
| `docs.html`  | `src/docs-main.tsx` | `src/docs/DocsApp.tsx`  |

## Layers

1. `src/engine/` is pure TypeScript. It does not import React and does not touch the DOM. `analyze(people, settings)` classifies people, runs the test, and computes the refund, the QNEC, and the safe harbor costs. `taxIllustration.ts` estimates the tax on a refund.
2. `src/state/` turns the inputs of the Form into engine input. `normalize.ts` is the only sanitizer. Storage, the share link, and the presets all use it. `toPeople.ts` expands cohort rows into people. `shareLink.ts` encodes Parts I and II, and Part V only when the person copies the full link. `personal.ts` and `you.ts` hold Part V.
3. `src/components/` holds the React parts of the Form. They read a view of the analysis and do no math of their own.
4. `src/docs/` holds the Instructions. `sections.ts` lists the sections. `content/` holds the text of each section. `sources.ts` lists every cited page.

## Registries that keep the pages in step

- `src/help/fields.ts` lists every input of the Form with its hint and its docs anchor. The `Field` component reads it, so each input shows the same hint and links to the same section.
- `src/docs/sections.ts` lists every docs section. A test fails if a field anchor does not match a section, or if a section has no content.
- `Claim` and `Quote` in `src/docs/blocks.tsx` require a `SourceId` by type, so a rule cannot appear without a link to its source.

## Tax years

`src/engine/years/` holds the IRS dollar limits of each year. `src/engine/years/README.md` lists the steps to add a year.

## Theme

`src/theme/tokens.css` sets the colors as CSS variables for a light and a dark theme. `src/theme/contrast.test.ts` checks the WCAG contrast of each pair of tokens.

## Build

The build adds a Content Security Policy meta tag with a Vite plugin. The tag is absent in the dev server. The base path is `/adp-worksheet/`.
