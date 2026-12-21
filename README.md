# Shoebox Sorted

**Self Assessment, sorted in an evening. Your bank data never leaves your browser.**

UK sole traders who did no bookkeeping all year face the 31 January Self Assessment
deadline. Shoebox Sorted imports a bank CSV, categorises transactions client-side into
income / allowable expenses / personal / needs-review, and exports a filing pack to type
into HMRC or hand to an accountant.

> Organiser only — not filing software, not tax advice. Verify figures against GOV.UK.

## Why
- ~5 million UK filers leave Self Assessment to January; £100 penalty from day one.
- Free incumbents require bank switching or subscriptions; this is one-off, no upload, no account.
- Privacy by design: parsing, categorisation and storage happen entirely in the browser.

## Features
- CSV import with column detection (signed amount or debit/credit), 5MB/20k-row caps
- Transparent keyword rules + learned rules; unknown items go to a review queue, never silently filed
- Duplicate and missing-month flags; totals by category
- Free tools: deadline countdown, document checklist, mileage & home-office simplified-expenses
  calculators (GOV.UK rates), payment-on-account calculator, MTD eligibility checker
- Season-pass export: filing-pack summary + categorised CSV (formula-injection escaped)

## Stack (zero-cost)
React 19 + TypeScript + Vite, static build for Cloudflare Pages (free, commercial use OK).
Licence validation via Cloudflare Worker + D1; payments via merchant of record (Paddle/Polar/Gumroad).
No LLM, no paid APIs, no analytics on financial data.

## Develop
```bash
npm install
npm run dev
npm run lint && npm run typecheck && npm test && npm run build
```
CI (GitHub Actions) runs lint, typecheck, tests and build on every push/PR.

## Docs
- `docs/CRITIQUE.md` — honest product critique incl. monetisability/WTP analysis
- `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/TOOLS.md`
