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

The IRS dollar limits of each year come from [`ledger-tax`](https://github.com/agrberg/ledger-tax) (`src/retirement/`), a git dependency pinned to a release tag. [`docs/sources.md`](https://github.com/agrberg/ledger-tax/blob/main/docs/sources.md) says where each limit comes from. `src/engine/years/index.ts` re-exports them and holds the plan years this app offers.

## Theme

The look is shared with the other tax sites through [`ledger-kit`](https://github.com/agrberg/ledger-kit), a git dependency pinned to a release tag.

- The package supplies the color tokens for the light and dark themes, the base element rules, buttons, popovers, dialog, result stamp and documentation styles. It also supplies `PartHeader`, `CopyButton`, `SiteHeader`, `ThemeToggle`, `ResultStamp` and `NumberInput` components, and the script that applies a saved theme before the first paint.
- `src/theme/*.css` holds only what is specific to this app: the form grid, the workforce table, the preset menu, the worksheet lines and the charts. `src/index.css` loads these files into the `components` layer, so they cascade against the package's rules by specificity.
- `src/components/ResultStamp.tsx` maps a plan status to the package's stamp. `Field` and `LineRow` stay local because they read the field registry and carry the `data-field` and `data-line` hooks.
- `src/theme/contrast.test.ts` reads the package's tokens and checks the WCAG contrast of each pair.

## Build

Vite plugins add two things. One adds a Content Security Policy meta tag, which the dev server does not get. The `ledgerTheme()` plugin from the package serves the early theme script as an external script in `<head>`, which keeps the policy free of inline scripts. The base path is `/adp-worksheet/`.
