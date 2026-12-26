# CLAUDE.md — Symmetrical Code (frontend)

Sitio público de Symmetrical Code, estudio de software en Guanajuato, México (etapa inicial). Meta: un sitio totalmente profesional que convierta visitas en cotizaciones por WhatsApp.

## Comandos (solo pnpm)
- `pnpm dev` — servidor local (Vite, :5173)
- `pnpm lint` · `pnpm test -- --run` · `pnpm build` — validar antes de dar algo por terminado
- Nunca `npm`/`yarn`; no crear `package-lock.json` ni `yarn.lock`.
- `pnpm build` = tsc + vite build + build SSR + `scripts/prerender.mjs` (prerender de rutas canónicas).

## Stack
React 18 · TypeScript (strict) · Vite 8 · Tailwind 3 · react-router-dom 7 · i18next (es/en) · react-helmet-async · motion · Vitest + Testing Library. Despliegue en Vercel (`vercel.json`).

## Dónde está qué
- Rutas en `src/App.tsx`: `/`, `/proyectos`, `/servicios/:slug`, `/privacidad`, `/terminos`
- `src/components/{layout,sections,service,ui,chat,legal}` · `src/pages` · `src/data/{projects,services,seo,techLogos}`
- Textos: `src/i18n/locales/es.json` y `en.json` (mismas llaves en ambos)
- SEO por ruta: `src/data/seo.ts` (fuente única, la usa el prerender) · `public/{sitemap.xml,robots.txt,llms.txt}`
- Marca y sistema de diseño: `DESIGN.md` — léelo antes de tocar UI.

## Reglas
1. **i18n**: todo texto visible existe en `es.json` y `en.json` con las mismas llaves. Español MX con "tú" (nunca voseo); inglés escrito de forma nativa, no literal. Los nombres de proyectos no se traducen.
2. **Contenido honesto**: sin métricas, clientes, testimonios, certificaciones, SLA ni "24/7" que no se puedan respaldar. "100%" solo para propiedad del código.
3. **UI**: un solo botón `primary` por vista; tokens CSS de `src/index.css`; forma de esquinas cortadas solo en `Button`; sin glassmorphism nuevo, sin WebGL salvo tres excepciones: el vidrio estriado de la landing y del hero de servicios (`FluteCanvas`, motor en `src/lib/flute`), el logo 3D del footer (`Logo3D`) y la flor 3D de cada servicio (`FlowerStage`, modelos en `public/flora` generados con `scripts/flora` en Blender), sin animaciones continuas nuevas; respetar `prefers-reduced-motion`.
4. **CSP estricta** en `vercel.json`: todo recurso externo nuevo se autoaloja o se agrega explícitamente al `*-src` correspondiente.
5. **Accesibilidad**: botones de solo icono con `aria-label`, foco visible, `aria-current` en la navegación activa, contraste ≥ 4.5:1.
6. **Ruta nueva**: agregar entrada en `src/data/seo.ts`, `public/sitemap.xml`, rewrite en `vercel.json` y a las rutas de prerender.

## Flujo de trabajo
- `main` tiene lo más reciente (5 commits por delante de `patodev`; el README todavía dice `patodev`). Confirma la rama con Patricio antes de empezar.
- Cambios pequeños, en rama propia, commits convencionales (`feat:`, `fix:`, `docs:`…). No hagas `git push`, despliegues ni PRs sin que se pida.
- Nunca leas ni imprimas `.env*` (solo `.env.example`).

## Deuda conocida (auditoría nov-2026)
- Sin ruta comodín: una URL inexistente muestra página en blanco (falta página 404 y `<Route path="*">`).
- El número de WhatsApp vive en `src/data/contact.ts`; `ChatWidget` y `ContactModal` todavía tienen su propia copia.
- Contacto solo por WhatsApp (sin formulario); existe `ContactModal`.
- `openspec/config.yaml` está desactualizado (dice que no hay test runner; ya hay Vitest).
