# System design / architecture
Static-first, privacy-by-design: all financial data processed in browser, IndexedDB/localStorage only.
- Frontend: React 19 + TypeScript + Vite, static build → Cloudflare Pages (free, commercial OK).
  NOT Vercel Hobby (non-commercial terms).
- Licence: Cloudflare Worker + D1 (free) validates keys issued by MoR webhook (Paddle/Polar/Gumroad).
  Client unlock is convenience, not DRM; export gated server-verified key stored locally.
  (Until MoR live: demo unlock code documented for beta, clearly marked.)
- No LLM, no analytics on financial data, Cloudflare Web Analytics (cookieless) optional.
- Security: CSP headers via public/_headers, no eval, CSV formula-injection escaping on export,
  XSS-safe rendering (React escaping, no dangerouslySetInnerHTML), file size/row caps.
- Tests: Vitest unit (CSV parse, categorise, calculators, export escaping), typecheck, ESLint.
- CI: GitHub Actions lint+typecheck+test+build on push/PR.
Design: warm paper/ink, deep green + amber accent, serif display + humanist sans,
no purple gradients, no glassmorphism, no generic AI-SaaS look. Mobile-first, 360px→desktop.
Palette: ink #1A2421, paper #FAF6EE, green #14532D / #166534, amber #D97706, red #B91C1C, muted #5B6B62.
