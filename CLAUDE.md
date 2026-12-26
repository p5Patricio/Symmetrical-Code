# CLAUDE.md — Symmetrical Code (frontend)

Sitio público de Symmetrical Code, estudio de software en Guanajuato, México (etapa inicial). Meta: un sitio totalmente profesional que convierta visitas en cotizaciones por WhatsApp.

## Comandos (solo pnpm)
- `pnpm dev` — servidor local (Astro, :5173)
- `pnpm lint` · `pnpm test -- --run` · `pnpm build` — validar antes de dar algo por terminado
- Nunca `npm`/`yarn`; no crear `package-lock.json` ni `yarn.lock`.
- `pnpm build` = `astro check` (tipos) + `astro build` (una página HTML por ruta en `dist/`).

## Stack
Astro 7 (salida estática, sin React ni otro framework en el navegador) · TypeScript (strict) · Tailwind 3 · Lenis · three.js (solo el logo del footer, bajo demanda) · Vitest + Testing Library (DOM). Despliegue en Vercel (`vercel.json`).

## Dónde está qué
- `src/pages` — una ruta por archivo, casi vacía: solo elige idioma y vista. Español en la raíz, inglés en `src/pages/en`.
- `src/views` — las páginas de verdad (`HomeView`, `ProjectsView`, `ServiceView`, `LegalView`); reciben `lang`.
- `src/layouts/Base.astro` — `<head>`, menú, footer y chat de todas las páginas.
- `src/components/{layout,sections,service,projects,flute,ui,chat,legal}` — HTML y CSS. `src/scripts` — el comportamiento de cada uno, en TypeScript sin framework.
- `src/i18n/routes.ts` — mapa de rutas en los dos idiomas (de aquí salen los enlaces, `hreflang` y el sitemap). Textos: `src/i18n/locales/{es,en}.json`, se leen con `copyOf(lang)`.
- `src/data/{projects,services,seo,flowers,techLogos,contact}` — `seo.ts` tiene título y descripción de cada página en ambos idiomas.
- Marca y sistema de diseño: `DESIGN.md` — léelo antes de tocar UI.

## Reglas
1. **i18n**: todo texto visible existe en `es.json` y `en.json` con las mismas llaves. Español MX con "tú" (nunca voseo); inglés escrito de forma nativa, no literal. Los nombres de proyectos no se traducen.
2. **Contenido honesto**: sin métricas, clientes, testimonios, certificaciones, SLA ni "24/7" que no se puedan respaldar. "100%" solo para propiedad del código.
3. **UI**: un solo botón `primary` por vista; tokens CSS de `src/index.css`; forma de esquinas cortadas solo en `Button`; sin glassmorphism nuevo, sin WebGL salvo dos excepciones: el vidrio estriado de la landing y del hero de servicios (`Flute.astro`, motor en `src/lib/flute`) y el logo 3D del footer (`Logo3D`); las flores de los servicios son imágenes (`public/flora`), sin animaciones continuas nuevas; respetar `prefers-reduced-motion`.
4. **CSP estricta** en `vercel.json`: todo recurso externo nuevo se autoaloja o se agrega explícitamente al `*-src` correspondiente. Los scripts dentro del HTML viven en `src/layouts/inlineScripts.ts` y se permiten por hash; un test avisa si no coincide.
5. **Accesibilidad**: botones de solo icono con `aria-label`, foco visible, `aria-current` en la navegación activa, contraste ≥ 4.5:1.
6. **Ruta nueva**: agregarla en `src/i18n/routes.ts` (ambos idiomas) y `src/data/seo.ts`, y crear su archivo en `src/pages` y `src/pages/en`. El sitemap y `hreflang` se generan solos.

## Flujo de trabajo
- `main` tiene lo más reciente (5 commits por delante de `patodev`; el README todavía dice `patodev`). Confirma la rama con Patricio antes de empezar.
- Cambios pequeños, en rama propia, commits convencionales (`feat:`, `fix:`, `docs:`…). No hagas `git push`, despliegues ni PRs sin que se pida.
- Nunca leas ni imprimas `.env*` (solo `.env.example`).

## Deuda conocida (auditoría nov-2026)
- Contacto solo por WhatsApp y correo (sin formulario).
- `openspec/config.yaml` está desactualizado (dice que no hay test runner; ya hay Vitest).
