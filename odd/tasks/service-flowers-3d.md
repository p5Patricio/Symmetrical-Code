# Service flowers 3D

> Superseded on 2026-12-25: the user replaced the 3D models with photographs and the lotus with a blue poppy. See "Service flowers" in `DESIGN.md`.

Objective: replace each service's accent color with a real-life flower (image on landing cards, detailed scroll-following 3D model on the service page) and turn the automation service into AWS cloud implementations.
Branch: feat/theme-wave-smooth-scroll (local only, no commits until the user asks) · Delivery: ask-on-risk · Test runner: Vitest (`pnpm test -- --run`), plus `pnpm lint` and `pnpm build`.

## Specs

- **S1 — Six services, six flowers.** "conservaríamos solo 6 servicios y 6 flores, incluyendo azucena, rosa, girasol, orquidiafelaenopsis, Flore de Loto y flor de sakura". Proposed assignment (assumption, pending the user's confirmation):
  - software-empresarial → lily (azucena)
  - inteligencia-artificial → Phalaenopsis orchid
  - desarrollo-web-movil → sunflower
  - ciberseguridad → rose (thorns as protection)
  - diseno-ui-ux → sakura, modeled as a branch with a cluster of blossoms
  - automatizacion-analitica → lotus, renamed to AWS cloud (S2)
- **S2 — Automation becomes AWS.** "El que si vamos a reestructurar por completo es el de automatización, analítica y reportes, ese lo vamos a convertir en... Implementaciones en la nube de AWS. Y dentro explicaremos que en la nube se pueden hacer Reportes, ciberseguridad. Desarrollo de IA, implementación de IA, automatizaciones, hay muchas cosas que se pueden hacer en la nube de AWS así que explicaremos hasta qué punto podemos llegar en la página dedicada al servicio."
  - Content must stay honest: no certifications, SLAs or metrics we cannot back up (CLAUDE.md rule 2).
  - Changing the slug requires a 301 redirect from `/servicios/automatizacion-analitica` in `vercel.json`, plus updates to `seo.ts`, the sitemap, `llms.txt`, the Schema.org graph, i18n es/en and the footer.
- **S3 — The AI service stays as it is.** "el servicio de implementación de ia a tu negocio lo vamos a mantener igual."
- **S4 — Web/mobile absorbs 3D on the web.** "ya existe el servicio de desarrollo web y móvil, ahí podríamos poner dentro de las características que trabajamos con diseños 3D en web en ese servicio".
- **S5 — Landing cards use a flower image.** "Para las tarjetas que están en la landing page de cada servicio, no necesito un modelo 3D ahí, podemos usar una simple imagen de la flor."
  - Transparent WebP stills rendered with Blender Cycles, in two sizes, replacing the colored icon and accent.
- **S6 — Detailed 3D model on the service page.** "cuando... Abras la página dedicada al servicio en particular, la flor aparezca en un modelo 3d mucho más grande, mucho más detallado y que acompañe el scroll del usuario alrededor de toda la información de la página de ese servicio."
  - Lazy-loaded live three.js, scroll-linked from bud to bloom, with rotation and camera movement.
  - Renders only on demand; reduced motion or a weak device falls back to the still image.
- **S7 — Cursor interaction.** "Quiero que los modelos 3D sean muy bien diseñados, incluso que pueda interactuar con el cursor."
- **S8 — Real-life flowers, made striking.** "las flores van a tener que estar basadas en las de la vida real. Respetando sus colores, pero haciendo el modelo 3D mucho más llamativo y con un gran diseño para el usuario."
- **S9 — Blender for detail, delegated to agents.** "si quiero que usemos blender para obtener un mejor detalle en los modelos, así que instalalo y busca algunas skills en github que sean útiles para el modelado en blender. De nuevo, para el desarrollo de todo esto, puedes usar agentes de antigravity."
- **S10 — Color replaced by flowers.** "actualmente cada servicio cuenta con un color representativo, pero este color lo vamos a cambiar por las flores."
  - A small accent derived from each flower's palette may remain for dots and eyebrows, at ≥ 4.5:1 contrast.
- **Constraints.**
  - Update CLAUDE.md rule 3 and DESIGN.md so the WebGL exception covers the service flowers.
  - Keep the CSP unchanged by exporting glTF with WebP textures and no WASM decoders.
  - Mobile Lighthouse must not drop below 82.

## Tasks

| ID | Specs | Route | Status | Evidence |
|----|-------|-------|--------|----------|
| T1 | S9 | inline | done | Blender 5.3.1 in ~/opt with wrapper ~/.local/bin/blender (libSM/libICE extracted to ~/opt/blender-libs); CUDA on RTX 4060 detected |
| T2 | S9 | agy Neon research | done | 9 EL4CTEO/blender-skills (MIT, reviewed: no network/telemetry) installed in .claude/skills/blender-* |
| T3 | S2, S3, S4 | agy Neon writer | done | nube-aws slug + 301, AI block byte-identical, honest copy audited; 50/50 tests, tsc 0 |
| T4 | S1, S8 | inline | done | scripts/flora/{flora.py,build.py,stills.mjs,preview.mjs} + lotus.py; Bud shape key verified at 0/0.5/1 |
| T5 | S1, S8 | 5 agy Neon writers in parallel | done | lily 20.1k tris/0.90MB, orchid 31.4k/1.42MB, sunflower 40.1k/1.78MB, rose 37.4k/1.75MB, sakura 30.0k/1.72MB; writers stayed in their surfaces; bud/half/bloom reviewed |
| T6 | S5, S10 | inline | done | 160w card stills (6-10 KB each); flower-derived accents ≥4.5:1 both themes |
| T7 | S6, S7 | inline | done | 6 pages live in headless Chrome, no console errors; foliage regex fix (Leaves) |
| T8 | all | inline | done | 56/56 tests, tsc 0, lint = 2 pre-existing errors, build+prerender OK; Lighthouse mobile home 79-80 (81 without flower images, A/B), /servicios/nube-aws 86-87 |

## Log

- **L1 (2026-12-08):** "Lo que quiero hacer ahora es algo bastante más ambicioso en la sección de los servicios Básicamente lo que quiero hacer es un modelo 3d de una flor diferente para cada uno de los servicios. Quiero que esa flor esté representada en las tarjetitas de los servicios de la landing page, pero que cuando... Abras la página dedicada al servicio en particular, la flor aparezca en un modelo 3d mucho más grande, mucho más detallado y que acompañe el scroll del usuario alrededor de toda la información de la página de ese servicio. Obviamente habría que buscar que flores son las mejores que causen un impacto visual en el usuario con su modelo 3d Las que sin duda tienen que estar son las azucenas, las rosas, los girasoles y los tulipanes. nos faltarían dos Flores a decidir, porque de hecho para los servicios quiero hacer un pequeño cambio. Necesitamos agregar a los servicios configuración completa de AWS y modelado de 3D en páginas web Así que arma un plan para la implementación de esto. Como te darás cuenta, actualmente cada servicio cuenta con un color representativo, pero este color lo vamos a cambiar por las flores. Y obviamente las flores van a tener que estar basadas en las de la vida real. Respetando sus colores, pero haciendo el modelo 3D mucho más llamativo y con un gran diseño para el usuario. usa un equipo de agentes de antigravity con neon"
- **L2 (2026-12-08):** "Vale, los dos nuevos servicios que te mencioné, podemos incorporarlos a los que ya existen, por ejemplo ya existe el servicio de desarrollo web y móvil, ahí podríamos poner dentro de las características que trabajamos con diseños 3D en web en ese servicio y también Está el servicio de implementaciones de IA para negocios y ahí podríamos restructurar el servicio para que sea implementacion en la nube, específicamente en AWS. que es donde tenemos conocimientos. Y aquí quiero que me seas muy honesto. Quiero que los modelos 3D sean muy bien diseñados, incluso que pueda interactuar con el cursor. Y para esto quiero saber si necesitamos Blender, porque lo podemos descargar y de hecho Cluade Code ya puede trabajar con Blender bastante bien. Así conservaríamos solo 6 servicios y 6 flores, incluyendo azucena, rosa, girasol, orquidiafelaenopsis, Flore de Loto y flor de sakura"
- **L3 (2026-12-08):** "Vamos a hacer un pequeño cambio, el servicio de implementación de ia a tu negocio lo vamos a mantener igual. El que si vamos a reestructurar por completo es el de automatización, analítica y reportes, ese lo vamos a convertir en... Implementaciones en la nube de AWS. [...] Para las tarjetas que están en la landing page de cada servicio, no necesito un modelo 3D ahí, podemos usar una simple imagen de la flor. Pero si quiero que usemos blender para obtener un mejor detalle en los modelos, así que instalalo y busca algunas skills en github que sean útiles para el modelado en blender. De nuevo, para el desarrollo de todo esto, puedes usar agentes de antigravity."
- **L4:** Research decisions:
  - The tulip was dropped by the user in L2.
  - Sakura is modeled as a branch cluster, because a single five-petal blossom has low 3D impact.
  - glTF exports use WebP textures and no WASM decoders, so the CSP stays unchanged.
  - Landing cards avoid live WebGL because of context limits and mobile performance.
  - GSAP is rejected; `motion` useScroll plus Lenis is already in place.
- L5: Lotus quality bar reached after 6 visual iterations (circular petal roll instead of parabolic cup; bud tiers nested by radius; stamens tucked in bud). Web: GLTFLoader bounds are inflated by morph deltas -> measure with expandByObject(obj, true). NeutralToneMapping keeps petal saturation close to Cycles; AgX washed it out. Desktop layout reserves the right 38% for the flower so it never covers text.
- L6: All six flowers delivered. Home mobile perf is 79-80 vs the 82 target; A/B without card images gives 81, so flowers cost ~1-2 points (46 KB, low priority) and the rest is pre-existing. Nothing committed (user keeps development local).
- L7 (2026-12-08, user, verbatim): "Vale antes de optimizar los modelos 3d no me terminan de convencer en cuanto al detalle, tampoco la manera en que giran cuando hago scroll ya que no deja ver como la flor se abre al usuario, por favor hay que ajustarlo, para que le diseño sea mucho mas detallado y tambien seria bueno ver como quedarian los modelos usando three.js porque se ven demsiado realistas y no es precisamente lo que estoy buscando si no que el diseño sea atractivo a la vista"
- L8: Scroll fix: rotation order YXZ -> XYZ (spin around the flower's own stem, then lean), tilt ~1.0 rad so the face looks at the visitor while it opens (src/lib/flora/pose.ts, stage.ts). New src/lib/flora/looks.ts with four looks (real, toon, glow, pearl) adding shader petal detail (fan veins, midrib, ink border, rim, glowing veins, cool shadows). Lab: http://localhost:5173/scripts/flora/lab.html. Live pages still use `real` until the user picks a look. Next: user picks a look, then raise geometric detail in Blender for that look.

- L9 (2026-12-09, user, verbatim): "Toon (ilustrado)"
- L10: Toon applied to live pages (FlowerStage look 'toon'): hard rim band, darker petal base, NeutralToneMapping so white lily keeps shading. Blender petal density x1.6 via build.py --density (rose DENSITY 1.25); species grids use F.grid_size / F.scaled_grid. GLBs compacted in flora.compact_glb (KHR_mesh_quantization: uint8 colors, int8 normals, uint16 UVs; no morph normals): lily 0.57, orchid 1.69, sunflower 1.89, rose 1.67, sakura 1.93, lotus 1.79 MB with ~1.6-2.9x the triangles. Card/static stills now captured from the lab in toon (brand/flora/toon, stills.mjs default src). Checks: 56/56 tests, tsc 0, lint = 2 pre-existing errors, build OK, AWS and cybersecurity pages live with no console errors. Lighthouse not re-run (card images stayed 6-12 KB). Nothing committed.
