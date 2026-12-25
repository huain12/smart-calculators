# Smart Calculator Hub

20 free advanced online calculators with charts, amortization schedules, formulas and worked examples.
Live: https://huain12.github.io/smart-calculators/

Calculators: Percentage, Age, BMI, Loan, Mortgage, Compound Interest, Salary, Discount, Sales Tax,
Tip, Date Difference, Time Duration, Hours–Minutes–Seconds, Fraction, Average, Scientific
(custom parser, no eval), Unit Converter, Profit & Loss, Fuel Cost, Investment Return.

All calculations run locally in the browser. No backend, no login, no paid APIs.

## Deployment (GitHub Pages)
1. Create public repo `smart-calculators`.
2. Add `.github/workflows/extract.yml` (extracts the uploaded zip to repo root, deletes zip, commits).
3. Upload `smart-calculators.zip` to the repo root; the workflow publishes the files.
4. Settings → Pages → Deploy from branch `main`, folder `/ (root)`.

## Google Search Console
1. Add URL-prefix property `https://huain12.github.io/smart-calculators/`.
2. Verify with the HTML file method (place the file in the repo root, keep it permanently).
3. Submit sitemap: `https://huain12.github.io/smart-calculators/sitemap.xml`.

## Bing Webmaster Tools
Import the verified site from Google Search Console, then submit the same sitemap URL.

## Ads
Adsterra only, configured in `ads-config.js` (10 banner slots + Popunder + Social Bar per page).
No Monetag. Replace keys in that file to change publisher codes.

## Tests
`node test.js` — 73 independently verified calculation tests including leap years, overnight
durations, zero-interest loans and zero denominators.
