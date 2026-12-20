# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

A public static site with a 401(k) Actual Deferral Percentage (ADP) test calculator (`index.html`) and a documentation page (`docs.html`). The site has no backend. All math runs in the browser.

## Repository is public

- Use invented figures only. The one exception is a public regulation example, with a citation.
- Do not add an employer name, a vendor name, a person's name, or any real pay, deferral, or tax figure to any file, commit message, or issue.
- Keep a local, untracked `.scrub-terms` file (one case-insensitive term per line). Run `npm run scrub` before every commit and before every push. The pre-push hook runs it. `npm run prepare` installs the hook.
- Commit with the noreply email. Check `git config user.email` first.
- Use public sources only (IRS, eCFR, Cornell LII, government sites). Cite each rule in the docs.

## Commands

```bash
npm ci
npm run dev            # dev server, base path /adp-worksheet/
npm test               # all vitest tests
npx vitest run scripts/check-scrub.test.ts   # one test file
npm run lint           # oxlint; a warning fails like an error
npm run format         # prettier --write
npm run format:check
npm run build          # tsc -b, then vite build
npm run e2e            # Playwright smoke test of the built site in Chromium
npm run scrub          # scrub gate
```

Before you finish a change, run `format:check`, `lint`, `test`, `build`, and `scrub`. CI runs the first four plus `e2e`.

## Rules

- `src/engine/` must not import React or touch the DOM. It takes inputs and returns results.
- Add a calculator field: add an entry to the field registry and a docs anchor. A test fails otherwise.
- Add a tax year: follow `src/engine/years/README.md` and cite the IRS notice.
- The Content Security Policy tag is added at build time only, so it does not block the dev server.
- No runtime network request, analytics, or CDN font. Personal inputs stay in `localStorage`. They go into a share link only through the copy button that includes Part V. The other button leaves them out.

## Conventions

- TypeScript imports use the `.ts` and `.tsx` extension.
- Prettier: single quotes, 120 columns. Node version is in `.tool-versions`.
- Use git worktrees under `.claude/worktrees/` (gitignored) for all work after the scaffold commit.
- Comments explain a reason, not an action.
