# ADP Worksheet

A calculator for the 401(k) actual deferral percentage (ADP) test, and a page of instructions that cites the public rules. All math runs in your browser. The site sends no data anywhere.

- `index.html` is the Form. Choose an example or enter your own cohorts. The Form fills in the worksheet lines, shows the result, and shows ways to correct a failed test.
- `docs.html` is the Instructions. Each line of the Form and each input links to a section with a citation.

Education, not tax or legal advice. Not an IRS form. All figures in the examples are invented.

## Privacy

- The site makes no network request after it loads. The build adds a Content Security Policy that blocks outside requests.
- The plan settings go in the share link and in `localStorage`. Your personal inputs in Part V stay in `localStorage`. The share link holds them, so you can fill in the Form for someone else. The link without Part V leaves them out.
- Choose "Clear my data" to remove both.
- The light or dark theme choice is also kept in `localStorage`. "Clear my data" leaves it.

## Develop

```bash
npm ci
npm run dev            # dev server at /adp-worksheet/
npm test               # unit and component tests
npm run build          # type check, then build
npm run e2e            # browser smoke tests of the built site
```

See [CLAUDE.md](CLAUDE.md) for the full command list and the rules for changes. See [ARCHITECTURE.md](ARCHITECTURE.md) for how the code fits together.

## License

MIT
