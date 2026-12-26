# Astro migration

Objective: rebuild the site on Astro so each page ships only the JavaScript it needs, with the same look and behaviour.
Branch: `feat/astro` (worktree `../Symmetrical-Code-worktrees/astro`, cut from `feat/theme-wave-smooth-scroll`) · Delivery: ask-on-risk · Tests: `pnpm test -- --run`, `pnpm lint`, `pnpm build`.

## Specs

- **S1 — Astro.** "si seria bueno integrar astro". Every page is an Astro page. No React, router or translation library reaches the browser.
- **S2 — Same site.** Same look, texts, motion, themes and keyboard behaviour as `feat/theme-wave-smooth-scroll`, on desktop, phone and with reduced motion. Spanish URLs do not change.
- **S3 — Both languages.** English keeps working. It now has its own URLs under `/en` (assumption: static pages need one URL per language), linked with `hreflang` and present in the sitemap.
- **S4 — The language is respected.** Whoever has the browser in English still lands on English from `/`, and a manual choice wins. No cookies: the privacy page says "Este sitio no usa cookies".
- **S5 — Security.** The CSP keeps `script-src` without `unsafe-inline`; every inline script has its hash in `vercel.json`, checked by a test.
- **S6 — Unknown URLs** show a 404 page instead of a blank one (known debt in `CLAUDE.md`).
- **S7 — `main` stays untouched.** "Por ahora seguiremos sin tocar main." No push, no deploy.

## Tasks

- [x] T1 — S1, S3, S4, S5: project setup, languages, routes, page head, sitemap (inline)
- [x] T2 — S1, S2: shared shell: navigation, theme, smooth scroll, chat, footer, 3D logo (inline)
- [x] T3 — S1, S2: glass engine host and landing sections (inline)
- [x] T4 — S1, S2, S6: services, projects, legal and 404 pages (inline)
- [x] T5 — S1–S6: tests, visual comparison with the previous version, load measurements, docs (inline)

Risk: item 5 (delivery): build, dependencies and `vercel.json` change. Independent verifier at the end.

## Log

- **L1 (2026-12-25), user request, verbatim:** "Muy bien entonces si seria bueno integrar astro, tambien quise ver las flores en el navegador pero cuando abro http://localhost:5173/ la pagina aparece en blanco"
- L2: the blank page was a stale module in the running dev server (`src/data/flowers.ts` served empty); saving the file again fixed it.
- L3: all interactive parts were already imperative (canvas, observers, scroll), so they become small TypeScript modules instead of React islands. `ContactModal`, `motion` and `react-snap` had no users.

### Close (2026-12-25)

- Commits: `c3f9ce9` flowers, `9256c93` Astro site, `ab8fd36` docs and redirect rule, `45c93ba` fixes from the independent verification.
- Checks on `45c93ba`: lint clean, 201/201 tests, 0 type errors, 21 pages built, lockfile consistent. Browser walk with the rules of `vercel.json` applied locally: no failures.
- Load on a simulated slow phone (4x CPU, 1.6 Mbps), React -> Astro. Home: JS 207 -> 28 KB, blocking 1014-1218 -> 340-388 ms, LCP 1.6-2.0 -> 1.4-1.8 s. AWS page: JS 207 -> 25 KB, blocking 750-980 -> 306-337 ms, LCP 1.72 -> 1.5-1.6 s. Terms: JS 207 -> 14 KB, blocking 500-611 -> 145-219 ms, LCP 1.25-1.30 -> 1.13-1.16 s. Scroll stays at 165 fps.
- Independent verifier (risk item 5) found four defects, all fixed: the project dialog broke when a filter left one project; Back restored the old theme; choosing Spanish failed outside the production host; `render-logo.mjs` lost its `vite` dependency. The first three have tests that failed before the fix.
- Accepted differences: changing language loads the other page, so the scroll position is lost; only `/` redirects by browser language, other addresses keep the language of their URL; `/en/<unknown>` shows the bilingual 404 with the Spanish menu.
- Not checked: a real Vercel deployment, Safari, Firefox, real phones.
- `gentle-ai review assess`: medium, `under_budget`, no review due (assessed at `ab8fd36`).
