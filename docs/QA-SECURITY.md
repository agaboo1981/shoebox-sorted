# QA + security audit (21 Dec 2026)
Pass: eslint clean, tsc strict clean, 13/13 vitest, production build OK (76KB gzip JS).
- XSS: React escaping only, no dangerouslySetInnerHTML; CSP default-src self, frame-ancestors none.
- CSV injection: export escapes leading = + - @ tab CR (tested).
- CSV parse: quoted fields tested, 5MB + 20k row caps, description truncated.
- Licence: client-side unlock is convenience only — a determined user can bypass in devtools.
  Real gate must be Worker+D1 validation once MoR live; do not claim DRM. Known limitation.
- Data: localStorage only, clear-data button, no network calls with financial data.
- OpenCode free-model review attempted twice; timed out/no output — not relied upon.
Remaining: real-bank CSV beta (Monzo/Starling/Barclays formats), MoR checkout wiring,
Worker licence endpoint, domain + Cloudflare Pages deploy, Paddle/Polar application (Joshua identity).
