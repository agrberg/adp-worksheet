# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

A public static site with a 401(k) Actual Deferral Percentage (ADP) test calculator (`index.html`) and a documentation page (`docs.html`). The site has no backend. All math runs in the browser.

## Repository is public

- Use invented figures only. The one exception is a public regulation example, with a citation.
- Do not add an employer name, a vendor name, a person's name, or any real pay, deferral, or tax figure to any file, commit message, or issue.
- Commit with the noreply email. Check `git config user.email` first.
- Use public sources only (IRS, eCFR, Cornell LII, government sites). Cite each rule in the docs.

## Commands

```bash
npm ci
npm run dev            # dev server, base path /adp-worksheet/
npm test               # all vitest tests
npm run test:coverage  # vitest with a V8 coverage report
npx vitest run src/CalculatorApp.test.tsx   # one test file
npm run lint           # oxlint; a warning fails like an error
npm run format         # prettier --write
npm run format:check
npm run build          # tsc -b, then vite build
npm run e2e            # Playwright smoke test of the built site in Chromium
npm run e2e:a11y       # axe accessibility scan of the built site; CI reports it without blocking
```

Before you finish a change, run `format:check`, `lint`, `test`, and `build`. CI runs the same four plus `e2e`.

## Rules

- `src/engine/` must not import React or touch the DOM. It takes inputs and returns results.
- Add a calculator field: add an entry to the field registry and a docs anchor. A test fails otherwise.
- Shared styles and components come from `ledger-kit`. Change them in that repo, tag a release, and bump the tag in `package.json`. Keep here only what is specific to this app.
- Add a tax year: run the Tax year workflow or `npm run fetch-year` in ledger-tax (see "Add a tax year" in its [README](https://github.com/agrberg/ledger-tax#add-a-tax-year)), tag a release there, and bump the pin here. Then add the year to `PLAN_YEARS` in `src/engine/years/index.ts` and to the `PlanYear` type in `src/engine/types.ts`. The limits come from ledger-tax; change them there.
- The Content Security Policy tag is added at build time only, so it does not block the dev server.
- No runtime network request, analytics, or CDN font. Personal inputs stay in `localStorage`. They go into a share link only through the copy button that includes Part V. The other button leaves them out.

## Conventions

- TypeScript imports use the `.ts` and `.tsx` extension.
- Prettier: single quotes, 120 columns. Node version is in `.tool-versions`.
- Use a git worktree under `.claude/worktrees/` (gitignored) for changes. Keep one at a time: reuse it for follow-up changes to the same pull request, and remove it when the pull request merges, so stale ones do not pile up.
- Comments explain a reason, not an action.

<!-- ledger-kit:start -->

## Shared standards

Managed by ledger-kit. Edit them in the ledger-kit repo, then run `npx ledger-kit sync` here.

- Before you finish, run `npm run check` (format, lint, build, test). CI adds `npm run all` (check plus both Playwright suites).
- The repository is public: use invented figures only, with no real names, pay, or tax figures in any file, commit message, or issue.
- The site makes no network request, runs no analytics, and loads no CDN font. The build adds a strict Content-Security-Policy, and an end-to-end test fails on any outside request.
- The Node version lives in `.tool-versions` and nowhere else. Docs do not name a version.
- Prettier sets the style: single quotes, 120 columns.
- Names carry the meaning. A comment explains a reason, never an action.
- Tests sit beside the source and go through its public entry points. Do not add an export only for a test.
- Shared styles and components change in ledger-kit, which is tagged. An app bumps its pin only when it needs the change.
- A change that moves code updates `ARCHITECTURE.md` in the same pull request.

<!-- ledger-kit:end -->
