# Projects and service pages in the landing's language

Objective: rebuild `/proyectos` and the six `/servicios/:slug` pages; keep each service's colour in the details.
Branch: feat/theme-wave-smooth-scroll (local, uncommitted) · Backup of the previous state: `refs/backup/pre-inner-pages` · Tests: `pnpm test -- --run`, `pnpm lint`, `pnpm build`.

## Specs
- **S1** "El de proyectos tienes total libertad de decidir el diseño".
- **S2** "cada servicio tiene un color en particular, entonces me gustaría conservar algunos detalles en la página de ese color".
- **S3** From the landing round: glass and logo do not react to the cursor; content is readable at once.

## Tasks
- [x] T1 (S1) Projects page, viewer and corrected project data · inline
- [x] T2 (S2,S3) Service pages: accent glass, flower hero, accent field, garden · inline
- [x] T3 Copy without claims the studio cannot back · inline
- [x] T4 Visual check, tests, lint, build, frame rate on both GPUs · inline

## Log
- L1 2026-12-23, user: "Sí, ahora continúa la página de servicios y proyectos. [...] igual tienes total libertad de crear el diseño que mejor Decidas que se vea espectacular para los usuarios y puedes usar cualquier herramienta que necesites."
- 2026-12-23: T1-T4 done; about 162 fps on both GPUs. Open: the correct public demo for Pokédex; repositories of Rey Asesino and FitTrack Pro are not public, so their links were removed.
- 2026-12-25, user: remove Intérprete LSM, NBA and FitTrack Pro; keep Mario's; WisprLocal is now WhispeRRust (repo renamed); Rey Asesino has its own site. Done with real screenshots. Open: Infinite Tic-Tac-Toe and Art Classifier were not named, so they stay.
