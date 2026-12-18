# Adding a tax year

Each file here holds the IRS dollar limits of one calendar year. `index.ts` is the registry.

## When the figures are available

The IRS publishes each year's limits in a cost-of-living notice around the previous October. Do not commit a projected figure.

## Steps

1. Find the notice in the Internal Revenue Bulletin (IRB). The IRS cost-of-living table page links each year's notice: <https://www.irs.gov/retirement-plans/cola-increases-for-dollar-limitations-on-benefits-and-contributions>.
2. Copy `2026.ts` to the new year. Read each of these four amounts in the notice itself and enter it:
   - `electiveDeferralLimit`: the section 402(g)(1) limit.
   - `compensationLimit`: the section 401(a)(17) limit.
   - `hceCompThreshold`: the section 414(q)(1)(B) amount.
   - `catchUpLimit`: the section 414(v)(2)(B)(i) amount.
3. Set `source` to the notice number and the URL of the IRB page that you read.
4. Add the file to `YEAR_LIMITS` in `index.ts`, newest first.
5. A plan year is offered when its own row and the row of the year before it exist. Add the year to `PLAN_YEARS` and to the `PlanYear` type in `types.ts`.
6. Run `npm test`. A test checks that every row has a notice and a URL.
