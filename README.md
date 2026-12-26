# Symmetrical Code — Frontend

Sitio web oficial de **Symmetrical Code**, un Software Studio en etapa inicial. La página comunica una propuesta honesta: construir productos digitales con claridad, equilibrio entre diseño y código, y una base preparada para crecer.

> **Rama activa:** `patodev`  
> **Sistema de diseño e identidad de marca:** [`DESIGN.md`](./DESIGN.md)  
> **Package manager obligatorio:** `pnpm`  
> **No usar:** `npm install`, `npm run`, `package-lock.json` ni `yarn.lock` en este frontend.

El sitio está hecho con [Astro](https://astro.build): cada página es HTML estático y solo carga el JavaScript que usa.

## Quick path para colaboradores

```bash
# 1. Clonar el repositorio
git clone https://github.com/p5Patricio/Symmetrical-Code.git
cd Symmetrical-Code

# 2. Trabajar sobre la rama activa
git checkout patodev

# 3. Instalar dependencias
pnpm install

# 4. Ejecutar en desarrollo
pnpm dev

# 5. Validar antes de subir cambios
pnpm lint
pnpm test -- --run
pnpm build
```

La app local normalmente abre en:

```txt
http://localhost:5173
```

Si ese puerto está ocupado, Astro usará el siguiente disponible y lo mostrará en la terminal.

## Sistema de marca actual

| Área | Decisión actual |
| --- | --- |
| Concepto | Simetría: las composiciones se ven igual giradas 180°. Vidrio estriado que se mueve con el scroll. |
| Tokens de color | Custom properties en `src/index.css`, con overrides para tema claro bajo `html.light`. |
| Tipografía | Autoalojada vía `@fontsource-variable`: **Mona Sans** (títulos y cuerpo), **Syne** (nombre de la marca y páginas legales) y **Geist Mono** (detalles). |
| Botones | Familia única `src/components/ui/Button.astro` (dos esquinas cortadas a 45°), variantes `primary` / `secondary` / `link` / `icon`. |
| Package manager | El frontend usa exclusivamente PNPM. |
| Idiomas | Todo texto visible debe existir en español e inglés dentro de `src/i18n/locales/`. |

## Cómo se utiliza la página

La landing está pensada como una página pública para explicar qué ofrece Symmetrical Code y guiar al visitante hacia contacto.

| Sección | Propósito | Archivo principal |
| --- | --- | --- |
| Inicio | Presenta el estudio y forma el logo con el scroll. | `src/components/sections/HeroSection.astro` |
| Servicios | Los seis servicios, cada uno con su color y su flor. | `src/components/sections/ServicesSection.astro` |
| Proyectos | Proyectos destacados. | `src/components/sections/ProjectsSection.astro` |
| Proceso | Las cuatro fases de trabajo. | `src/components/sections/ProjectWorkflow.astro` |
| Equipo | Quiénes construyen el software. | `src/components/sections/TeamSection.astro` |
| Contacto | Cierre con WhatsApp y correo. | `src/components/sections/ClosingSection.astro` |

### Navegación

El español vive en la raíz y el inglés en `/en`. Todas las rutas están en `src/i18n/routes.ts`.

| Página | Español | Inglés |
| --- | --- | --- |
| Inicio | `/` | `/en` |
| Proyectos | `/proyectos` | `/en/projects` |
| Servicio | `/servicios/:slug` | `/en/services/:slug` |
| Privacidad | `/privacidad` | `/en/privacy` |
| Términos | `/terminos` | `/en/terms` |

Cualquier otra dirección muestra la página 404.

## Reglas de contenido

Para mantener la comunicación coherente con la etapa actual del estudio:

- Evitar frases que impliquen clientes, experiencia comprobada o métricas que todavía no se tienen.
- Preferir mensajes sobre claridad, acompañamiento, proceso, diseño útil y código limpio.
- No volver a agregar chips de tecnologías en el hero/inicio salvo que se decida explícitamente.
- Si se cambia un texto visible, actualizar `es.json` y `en.json` con las mismas llaves.

## Flujo de trabajo recomendado

1. Crear cambios pequeños y fáciles de revisar.
2. Validar con PNPM:
   ```bash
   pnpm lint
   pnpm test -- --run
   pnpm build
   ```
3. Revisar visualmente en navegador con `pnpm dev`.
4. Hacer commit a `patodev`.
5. Subir cambios:
   ```bash
   git push origin patodev
   ```

## Estructura útil

```txt
src/
├── pages/         # Una ruta por archivo (inglés en pages/en)
├── views/         # Contenido de cada página, compartido por los dos idiomas
├── layouts/       # <head>, menú, footer y chat
├── components/    # HTML y CSS de cada pieza (.astro)
├── scripts/       # Comportamiento en el navegador (TypeScript)
├── lib/           # Motor del vidrio y logo 3D
├── data/          # Proyectos, servicios, SEO, contacto
├── i18n/          # Rutas y textos ES/EN
└── test/          # Pruebas Vitest
```

## Scripts disponibles

| Comando | Uso |
| --- | --- |
| `pnpm dev` | Levanta el servidor local de desarrollo. |
| `pnpm lint` | Revisa reglas de ESLint. |
| `pnpm test -- --run` | Ejecuta pruebas una sola vez. |
| `pnpm build` | Revisa tipos y genera el sitio estático en `dist/`. |
| `pnpm preview` | Sirve el build generado localmente. |

## Checklist antes de entregar

- [ ] No se agregó `package-lock.json` ni comandos de npm.
- [ ] `pnpm lint` pasa.
- [ ] `pnpm test -- --run` pasa.
- [ ] `pnpm build` pasa.
- [ ] La página se revisó visualmente en navegador.
- [ ] Los textos nuevos existen en español e inglés.

## Licencia

MIT — Symmetrical Code Team
