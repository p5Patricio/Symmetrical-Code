# Landing rebuild: 180° symmetry in fluted glass

Objective: replace the generic landing with an uncommon, interactive one built on the logo's own rule (180° rotational symmetry).
Branch: feat/theme-wave-smooth-scroll (local, no commits until the user asks; `main` untouched) · Backup of the previous state: `refs/backup/pre-landing-rebuild` · Tests: `pnpm test -- --run`, `pnpm lint`, `pnpm build`.

## Specs
- **S1** "quiero que hagamos algo fuera de lo comun y casi no visto, quiero algo innovador que sea espectacular en diseño"; DESIGN.md rules may be ignored.
- **S2** "para el tema oscuro de la pagina usaremos el cian, azul y blanco y para el tema claro usaremos el cian, azul y negro".
- **S3** "haz una reconstruccion completa de la landing page y muestrame el resultado".
- **S4** Review https://www.reactbits.dev/get-started/index "y veas si alguno de sus componentes nos pueden servir".
- **S5** "quiero que hagas una comprobacion visual".
- **S6** Reference video: fluted glass columns refracting one flowing ribbon, light glow tied to the glass.
- **S7** "si las columnas se van a estar moviendo de arriba abajo, deben de hacerlo fluidamente. O dejarlas totalmente estáticas hasta que el scroll active su movimiento."
- **S8** "se ve un poco raro que el simétrico sea una palabra mucho más grande que code"; "reestructurar nuestro ícono y el nombre de la agencia, para que cause mucho más impacto y se vea mucho más premium y cuidado al detalle".
- **S9** "la pequeña gradiente de color que hay de azul, se ve la línea totalmente Cortada al hacer scroll".
- **S10** "el pequeño subrayado azul de cada servicio que dice "ver servicio completo" tuviera el color representativo de ese servicio".
- **S11** "tener los 6 servicios así pegados de página a página no me termina de convencer del todo. Dame algunas propuestas de cómo reestructurar esta sección"; "el scroll también se ve cómo corta esa sección de las columnas de vídeo. Muy repentinamente".

## Tasks
- [x] T1 (S1,S2,S6) WebGL2 flute engine + hero that closes into the mark · inline
- [x] T2 (S1,S3) Services as six glass flutes · inline
- [x] T3 (S1,S3) Projects stage with counter-moving strips · inline
- [x] T4 (S3,S4) Process axis, team with proximity type (React Bits), closing · inline
- [x] T5 (S5) Visual check: dark/light, desktop/mobile, reduced motion; lint, tests, build · inline
- [x] T6 (S7) Glass still at rest, moved only by scroll, sub-pixel edges · inline
- [x] T7 (S8,S9) Hero lockup SYMMETRICAL / logo / CODE and finite halo · inline
- [x] T8 (S10) Underline in each service colour · inline
- [x] T9 (S11) Three working proposals in `propuestas.local/servicios.html` (git-ignored) · inline
- [x] T10 (S11) "Escenario" in the real page: pinned stage, `createShutter`, pictures behind the glass, frames paced with GPU fences · inline

## Log
- L1 2026-12-23, user: "haz una reconstruccion completa de la landing page y muestrame el resultado, puedes usar cualquier herramienta que necesites y trabajar como mejor te parezca".
- 2026-12-23: T1-T5 done. Checked in Edge at 1440, 1024 and 390 px, both themes, ES/EN and reduced motion, about 160 fps, no console errors. Lint, tests and build pass. Nothing committed; backup at refs/backup/pre-landing-rebuild.
- 2026-12-23: glass light moved to one small pass per frame; stacked frames fixed (user confirmed).
- 2026-12-23, user: remove the cursor interaction from the glass and the logo, use the SVG logo, rebuild services so every service reads clearly. Done; 67 tests, lint and build pass. Nothing committed.
- L2 2026-12-25, user: "Respecto al diseño de la landing, me estoy dando cuenta de que las columnas de vidrio dan pequeños saltitos al moverse de arriba abajo, pero esos pequeños saltos se ven poco fluidos, se ve El salto muy repentino. Entonces, si las columnas se van a estar moviendo de arriba abajo, deben de hacerlo fluidamente. O dejarlas totalmente estáticas hasta que el scroll active su movimiento.
  También en esta sección de la página que te comparto en la imagen, donde está el título de Simmetrical Code con el icono de nuestro logo, se ve un poco raro que el simétrico sea una palabra mucho más grande que code. Y pues si estamos hablando del código simétrico, también deberíamos considerar que esta sección no está del todo simétrica. Y también cuando hace scroll, la pequeña gradiente de color que hay de azul, se ve la línea totalmente Cortada al hacer scroll. Entonces me gustaría corregirlo ahí, de alguna manera reestructurar nuestro ícono y el nombre de la agencia, para que cause mucho más impacto y se vea mucho más premium y cuidado al detalle de la landing page.
  También justo abajo están las secciones de los servicios. Y me gustaría que el pequeño subrayado azul de cada servicio que dice "ver servicio completo" tuviera el color representativo de ese servicio, que ya sabemos que está basado en las flores. Y de hecho tener los 6 servicios así pegados de página a página no me termina de convencer del todo. Dame algunas propuestas de cómo reestructurar esta sección porque las Columnas de vídeo siguen teniendo el mismo problema de que si van a estar subiendo y bajando, debe de ser un movimiento mucho más fluido o que no se estén moviendo hasta que haga scroll. Y en este caso el scroll también se ve cómo corta esa sección de las columnas de vídeo. Muy repentinamente. Entonces me gustaría trabajar en eso"
- 2026-12-25: T6-T9 done. Cause of the jumps: whole-pixel column edges plus time-driven drift. Measured at 1525x694 @1.25: edges move at most 0.55 css px in 3 s at rest and no step above 2 px while scrolling. On the integrated GPU: 162 fps, longest gap 49 ms, 5-10 ms of pending GPU work in every glass scene.
- 2026-12-25: checked in Edge at 1525, 1440, 1024 and 390 px, both themes, ES/EN and reduced motion, no console errors or overflow. 105 tests, lint and build pass. The underline test was written after its code. Orchid still rendered again: its leaf was cut at the left border.
- 2026-12-25: proposals A "Jardín" (about 1.9 screens), B "Pares" (3.5, recommended) and C "Escenario" (5.1, pinned). Their heavier shader queued up to 6 s of GPU work at 165 Hz until frames waited for a fence and the flower loops stopped at the flowers in use; port both with the pick.
- 2026-12-25: `src/components/ui/CutCard.css` and `SectionHeading.css` no longer have importers; not deleted, pending the user's word. Nothing committed.
- L3 2026-12-25, user: "Escenario". Promised with it: the glass never stays shut over the picture when the scroll stops halfway, and the section enters without a hitch.
- 2026-12-25: T10 done, tests first (RED seen for shutter, frame queue, profile and section). The old test "flowers on the service pages only" was removed: the pick puts them on the landing. Per-column tint uses `frame.accent.reach`.
- 2026-12-25: integrated GPU at 1525x694 @1.25: 165 fps, longest gap 7 ms on approach and 24 ms while riding, 1-5 ms of pending GPU work in every glass scene. Compiled site with a 4x slower CPU: 127-152 fps, longest gap 42 ms, no long tasks.
- 2026-12-25: checked in Edge at 1920, 1525, 1440, 1366x560, 844x390, 768, 390 and 360 px, both themes, ES/EN, reduced motion, no WebGL, no JavaScript, keyboard and accessibility tree. Not tested on a real phone, Safari or Firefox. Nothing committed.
