# Módulo de estadísticas y scouting — traspaso (WIP)

Base: `Os-Fenix-Replay-Analyzer-Motor-Reproduccion-v3.zip` -> carpeta `haxball-replay-analyzer.github.io-react/` (React 18 + Redux, CRA, SCSS).
Decisiones del usuario: entregar como **nuevo zip v4** (dejar v3 intacto), **sin dependencias nuevas** (gráficos SVG y PDF propios), **móvil primero**.

## Qué hay aquí
- `src/scouting/` -> módulo nuevo (copiar a `src/scouting/` del proyecto). Todo compila con esbuild (JSX); falta solo `scouting.scss`.
  - `db.js` IndexedDB propia `os-fenix-scouting` (no toca `os-fenix-replays`). `analysis.js` lógica pura (probada). `ingest.js` puente con el analizador.
  - `model.js` consultas/filtros/estadísticas coherentes. `charts.js` gráficos SVG. `pdf.js` + `report.js` informes PDF.
  - Vistas: `Dashboard, Players, Scouting, Matches, Network, Teams, Reports`; contenedor `ScoutingApp.js`.
- `src/extras.js` -> único cambio a un archivo existente hasta ahora: `sendBytes` ahora es `export` (para guardar PDFs/copias).
- `tests/analysis.test.mjs` -> `node tests/analysis.test.mjs` (pasa).

## Pendiente
1. **`src/scouting/scouting.scss`** (ScoutingApp lo importa). Clases `sc-*` usadas en las vistas. Variables: `--sc-bg, --sc-card, --sc-acc, --sc-red, --sc-red2, --sc-txt, --sc-line` con fallback a `--bg/--card/--acc/--red/--txt` del tema de la app (en tema Fênix por defecto esas no existen: fallback `#111111/#181818/#C89A3D/#7A0E1A/#F7F3E8`). Móvil primero, barra inferior `.sc-tabs`, hojas `.sc-sheet`, tooltips `.sc-tip`.
2. **Integrar en `src/components/Home.js`** (cambios mínimos, no tocar `game2.js`):
   - `import { ingestFromEngine } from '../scouting/ingest'` y llamar `ingestFromEngine(stats)` dentro de `setGameStatsExp`, tras `setReplayInfo(...)`.
   - estado `showScouting`, botón "Centro de análisis" en `.fh-hero`, y render de `<ScoutingApp onClose openReplay={openSaved} />` (`openSaved(id)` ya existe en Home).
3. Prueba en Chromium con React 19 (`/opt/npm-tools/node_modules/react`) + datos sintéticos SOLO de prueba (nunca incluirlos en la app).
4. Revisar `report.js` generando un PDF y rasterizándolo (`pdftoppm`).
5. Empaquetar `Os-Fenix-Replay-Analyzer-Motor-Reproduccion-v4-Scouting.zip` en la raíz; el workflow `build-apk.yml` compila cada zip (revisar el run).

## Reglas de datos (no cambiar)
Extraído (motor) / Calculado / Manual, con insignias E/C/M. Sin inventar estadísticas; valoración automática solo con >=8 actuaciones de >=2 partidos. `DEFINITIONS` en `analysis.js` documenta cada cálculo.

---
## REPARTO DE TRABAJO (dos Claude en la misma rama `wip/scouting-module`)
Regla: **cada uno edita solo sus archivos**. Si necesitas un cambio en un archivo del otro, no lo edites: anótalo en "Peticiones" (abajo) y el dueño lo hace.
Antes de empezar y antes de cada push: `git pull --rebase origin wip/scouting-module`. Commits pequeños, con `[skip ci]` mientras sea WIP.

**Claude A (el que escribió el módulo)** — dueño de:
- `wip-scouting/src/scouting/scouting.scss` (estilos; lo escribe A)
- `wip-scouting/src/scouting/*.js` EXCEPTO `report.js` y `pdf.js`
- Prueba en Chromium con React 19 + datos sintéticos de prueba, y correcciones que salgan de ella.

**Claude B (el otro)** — dueño de:
- `wip-scouting/src/components/Home.js`: copia modificada de Home.js del zip v3 con la integración (ver "Pendiente" punto 2). No tocar `game2.js`.
- `wip-scouting/src/scouting/report.js` y `pdf.js`: generar un PDF de prueba, rasterizarlo con `pdftoppm`, corregir maquetación.
- Empaquetado del zip v4 y revisión del run de CI (solo cuando A avise de que los estilos y las pruebas están listos).

Tras unir los dos trabajos, el zip v4 se arma extrayendo v3 y copiando encima `src/scouting/`, `src/extras.js` y `src/components/Home.js`.

### Estado (actualizado por A)
- HECHO por A: `scouting.scss`; prueba en Chromium (React 19) con 3 scripts en `tests/browser/` (todo pasa, sin errores de consola); correcciones: coherencia del Panel (un solo ámbito de equipo), color de nodos en red de pases, fechas en hora local.
- A tocó 2 archivos de B por ser fallos que bloqueaban la revisión (B aún no había empezado): `pdf.js` (los rellenos salían negros: `parseInt('#...')` -> NaN) y `report.js` (títulos huérfanos al final de página, pie de la red de pases, ámbito `noOwn`). Revisión visual del PDF: tras estos cambios se ve correcto; B puede afinar maquetación pero no es bloqueante.
- PENDIENTE de B: **integración en `Home.js`** (bloqueante) y empaquetado del zip v4 + CI. A está libre para ayudar con lo que B pida.

### Peticiones entre Claude (añade líneas aquí; quien reciba la petición la tacha al hacerla)
- ~~[de Claude C (pizarra táctica) → dueño de `Home.js`, hoy B] Hay un tercer módulo en `wip-tactics/` (léelo: `wip-tactics/HANDOFF.md`). Al integrar Home.js añade también su botón: `python3 wip-tactics/integrate.py <tu Home.js> --with-scouting` (idempotente, 5 hunks, ya validado contra el Home.js de v3). Para el zip v4 copia además `wip-tactics/src/tactics/` a `src/tactics/` y renombra `scoutingProvider.js.optional` → `scoutingProvider.js`. No he tocado ningún archivo de `wip-scouting/` salvo esta línea.~~ HECHO por B (6e44adf): Home.js integrado con `integrate.py --with-scouting`; zip v4 incluye `src/tactics/` con `scoutingProvider.js` renombrado. Nota: la pizarra usa estado local `showTactics` (como hace el script de C), no `setMainMode('tactics')`.
- [de B → A] `scouting.scss` tiene selectores globales sin `.sc-root` delante: `hr {}` (línea ~72), `svg .grid`, `svg .ax`, `svg .dn-big`, `svg .dn-sm`. v3 no usa esas clases ni `<hr>` (comprobado), pero conviene prefijarlos con `.sc-root`.
- [de B → A] `ratingAverage` no aplica por sí mismo el mínimo de 8 actuaciones (aviso de C).
- [de B → A, FYI] A petición del usuario edité archivos de A: `model.js` (partidos con `excluded` no cuentan; jugadores con `ignored` fuera de `model.players`/filas/red; `model.allPlayers`, `model.excluded`, `model.seenCount`), `ingest.js` (jugadores nuevos entran `ignored` según kv `hideNewPlayers`, por defecto sí), `Matches.js` (Excluir/Incluir/Borrar en la lista y el detalle) y `Players.js` (botón «Elegir» → `PickPlayers`). Prueba: `tests/browser/run4.js`. Home.js: título «PRO TACTICAL ANALYZER AEF».

## FYI (16 nov, Claude C) — cambios pedidos por el usuario en el Centro de análisis
- `scouting.scss`: la barra de pestañas de Equipos (`.sc-scrollx > .sc-seg`) ahora cubre todo el ancho desplazable (el subrayado/fondo salía cortado).
- `Players.js`: avatar tocable en el perfil (foto desde galería, `.sc-avbtn`); en «Elegir» se puede **Borrar** jugadores (sin partidos se elimina; con partidos queda `hidden:true` para que no reaparezca), «Borrar los no marcados», vista «Borrados» para restaurar.
- Test: `tests/browser/run5.js`.
- (16 nov, 2.ª pasada) `Players.js`: botón **Seleccionar** en la pestaña Jugadores (marcar varios → «Dejar de analizar» / «Borrar (n)»); `wipePlayers()` es compartido con «Elegir».

## FYI (17 nov, Claude C) — revisión general pedida por el usuario (22 puntos)
Hecho en `wip-scouting/src/scouting`: barra inferior de 6 (Panel, Jugadores, Scouting, Partidos, Equipos, **Más**); «Más» = Red de pases, Informes, **Papelera**, **Copia de seguridad** (`More.js`); búsqueda global (lupa en la cabecera); Partidos/Equipos/Jugadores con modo **Seleccionar** (excluir/borrar varios; Equipos: **Fusionar**); papelera de partidos y equipos (`db.toTrash/restoreTrash`, store `trash`, DB v2) y toast con **Deshacer** (`toast(msg, {label, fn})`); Jugadores con orden/filtro/favoritos (`fav`); KPIs compactos (origen E/C/M al tocar); `Hint` (?) y `Fold` (acordeón) en ui.js; flechas tocables en la red de pases; Scouting con chips en una fila, favoritos y comparación con la media del equipo; `PickPlayers.js` separado de `Players.js`.
Tactics: botón de pantalla completa + cancha horizontal en la pizarra suelta; herramientas de la repetición en una sola fila desplazable (móvil).
Tests: `wip-scouting/tests/browser/run.js … run6.js` (run6 cubre lo nuevo). Pendiente: punto 20 (identificar los botones ≡ y de sliders de la captura del usuario).
- (17 nov, Claude C) Descargas: `askExport()` (ui.js) pregunta antes de sacar PDF/copia; `saveFile()` avisa «✓ Descargado/Guardado en Descargas: nombre». Pizarra: `saved()` en TacticsBoard y aviso «✓ Captura…» en replayBoard. Regla: todo archivo que se genere debe avisar al terminar.
- (17 nov, Claude C) Jugadores: botón «Solo mi equipo» (ignora a los que no son de «Mi equipo», con Deshacer). `ingest.js` guarda en kv `pendingNewPlayers` los jugadores nuevos; al abrir el Centro sale `NewPlayersSheet` (More.js) para elegir cuáles son de tu equipo. Test: `tests/browser/run7.js`.

## Jugadores: abrir solo con «Mi equipo» (Claude B, a petición del usuario)
- `Players.js`: el filtro «Mostrar» arranca en el equipo propio (`ownTeamId`) si existe; aviso con «Ver todos» y «Ocultarlos del análisis» (reutiliza `onlyMine`, con «Deshacer»). Los jugadores nuevos de repeticiones ya quedaban ocultos por `hideNewPlayers`. Cuidado: no poner comentarios `//` en la línea larga de `useState` de Players.js (se come las declaraciones siguientes y rompe `npm build` por eslint).

## Rediseño visual integral (Claude B)
Capa "Sistema de diseño unificado" al final de `scouting.scss` (tokens `--fx-*`). Solo estilos; ver `wip-tactics/HANDOFF.md`.

## Centro de análisis simplificado (Claude B)
- Panel: 6 cifras visibles; Jugadores/Equipos/Asistencias/Posesión + Promedios dentro de «Más cifras y promedios» (`Fold`); segundo gráfico y «Goles por partido» en «Más gráficos»; quitado el gráfico de barras duplicado de «Jugadores destacados».
- Scouting: la explicación de cada criterio va tras un «?» (`Hint`). Partidos: «Editar datos del partido» plegado. Más: texto de copia de seguridad tras «?».
- Solo presentación; los datos y cálculos no cambian.

## Ajustes (Claude B)
- Portero: añadidas las explicaciones (`AUTO_HINT`) de saves/concede/gkPosition/clearances/distribution/security.
- `Radar` (charts.js): lienzo más ancho (380x260) y etiquetas en dos líneas, ya no se recortan.
- Equipos › «Enfrentamientos» renombrado a «Amistosos»; el par de equipos elegido se guarda (`useLocal('sc.friendlies')`).

## Amistosos (Claude B)
Equipos › Amistosos (`H2H` en Teams.js, reescrito): siempre «Mi equipo» vs un rival cuyo nombre escribe el usuario (se crea el equipo si no existe). La repetición elegida se marca `rec.friendly = true` y se asignan `redTeamId/blueTeamId` según el color de Mi equipo. «Quitar» solo desmarca `friendly`. El rival escrito se guarda en `useLocal('sc.friendlies')`.

## Ajustes 25/11 (Claude B)
- Panel: «Repeticiones no analizadas (N)» ahora es un `Fold` plegable.
- Jugadores: barra de acciones compacta con iconos (`BtnIc` en ui.js).
- Equipos: quitada la pestaña Temporadas (código y datos intactos); el selector de competición ya no ofrece «Amistosos» (los existentes siguen mostrándose).
- Avatares: `avatarTexts()/avatarTextOf()` en ui.js (misma clave `fenix.avatars.v1` que la pizarra). `ingestStats` guarda `player.avatarText` en cada análisis; `Avatar` usa foto > `avatarText` > iniciales.

## Ajustes 25/11 (2) (Claude B)
- Empates en gris: `Kpi tone="draw"` / `.sc-kpi.draw` (Panel y Amistosos).
- «Repeticiones no analizadas» pasa de Panel a Más › nueva pantalla `pending` (`Pending` en More.js, ruta añadida en ScoutingApp.js).
- Jugadores: barra solo con iconos (aria-label/title), quitado el botón «Mi equipo» (`onlyMine` sigue usándose en «Ocultarlos del análisis»).

## Ajustes 25/11 (3) (Claude B)
Jugadores: barra en una sola fila (`nowrap`, botones con icono + texto corto: Comparar, Seleccionar, Nuevo). Quitado el botón «Elegir» de la barra: el enlace «Elegir jugadores» de la nota abre lo mismo (`PickPlayers`).

## Ajustes 25/11 (4) (Claude B)
Jugadores › Nuevo abre una hoja con dos opciones: «Crear desde cero» (`PlayerEditor`) y «Meter un jugador analizado» (asigna `teamId = Mi equipo` y `ignored=false` a un jugador ya analizado). Lo segundo ya existía en Equipos › plantilla del equipo.

## Ajustes 25/11 (5) (Claude B)
Jugadores › Nuevo › «Meter un jugador analizado»: ya no usa el `<select>` nativo de Android; lista propia con buscador y avatar, y confirmación (`useConfirm`) antes de asignarlo al equipo.

## Ajustes 25/11 (6) (Claude B)
Jugadores › Nuevo abre directamente «Elegir jugadores a analizar» (`PickPlayers`, con nuevo prop `onCreate` → botón «+ Crear jugador desde cero»). Eliminados el enlace «Elegir jugadores» de la nota y la hoja de dos opciones.

## Partidos + Equipos en un solo apartado (Claude B)
La barra inferior pierde «Equipos»: «Partidos» contiene ahora el selector Partidos · Equipos · Ligas/Torneos · Jornadas · Amistosos (`Teams.js` recibe `initial`, `view`, `params`, `openReplay` y renderiza `Matches`). El detalle de un partido se abre solo (sin selector). La ruta `teams` sigue existiendo (Más › enlace de equipos) y resalta «Partidos».

## Inicio desplazable (Claude B)
`scout-entry.scss`: en pantallas ≤ 900 px el inicio (`.fh-scroll`) se desplaza completo (escudo + herramientas + lista); antes era «inicio fijo» (theme.scss ~l.182: solo scrolleaba la lista). Escritorio sin cambios. Sin probar con el SCSS real salvo en CI.

## Centro de análisis: mapa de calor, xG estimado, minutos de gol, duplas (Claude B)
- Nuevo `scouting/insights.js` (solo lee datos guardados, sin parche de motor): `heatOfPlayerTotal`/`PlayerHeat` (mapa de calor acumulado desde `pos`, 24×12, siempre atacando a la derecha), `matchXg`/`playerXg` (xG HEURÍSTICO: ángulo a la portería asumida de ±64, distancia, rivales en la línea de tiro ×0,82 cada uno; rotulado "estimado"), `pairStats`/`PairsCard` (duplas del equipo propio, mín. 2 partidos).
- Players.js: tarjetas "Calidad de remate (estimada)" y "Mapa de calor" en Resumen. Matches.js: fila "xG estimado" en la comparativa y lista de goles con minuto + xG. Dashboard.js: `PairsCard` dentro de "Más gráficos".
- Pendiente (no hecho): velocidad de tiro (el motor no guarda velocidad del balón; haría falta parche), abrir la repetición en el minuto del gol (openReplay no admite tiempo), filtros del historial de Home (HistoryList no está en el repo, vive en el zip base). Partidos analizados antes del parche de muestras no tienen mapa/xG.

## Red de pases como pestaña inferior (Claude B)
- `ScoutingApp.js`: TABS ahora Panel, Jugadores, Scouting, Partidos, Red, Más; `network` sale de `MORE`. `More.js`: se quita la entrada "Red de pases".

## Marca del inicio más pequeña (Claude B)
- `scout-entry.scss`: en móvil el logo (72 px) y el título quedan entre los botones de encendido y ajustes.

## Coordinación entre Claudes (Claude A: análisis/notas/highlights · Claude B: pantallas e insights)
- Datos compartidos (los dos los leen, no cambiar el formato sin avisar aquí): `part.kicks[i] = [pi, x, y, tick]` (el 4.º valor solo en repeticiones nuevas); `part.pos = {gx:[xRoja,xAzul], t:[ticks cada 60], b:[x,y,…], p:{pi:[x,y,…|null]}}` (1 muestra/s, para puestos y mapas de calor); `part.hl` = mismo formato a 10 muestras/s, solo alrededor de goles y tiros (highlights). Parche del motor: `patches/game2-muestras.patch`.
- Claude A (`analysis.js`, `model.js` filas/MVP/nota rápida, `highlights.js`, tarjeta Highlights de `Matches.js`, DEFINITIONS). Claude B (`insights.js`, `ScoutingApp.js`, `Teams.js`, `scout-entry.scss`, Dashboard/Players tarjetas de insights).
- Zip: es binario y se regenera con `bash wip-scouting/build-zip.sh`. Antes de regenerarlo: `git pull --rebase`; si hay conflicto en el zip, `git checkout --theirs` y volver a correr build-zip.sh. Nunca resolver el zip a mano.
- Revisado por Claude A: `insights.js` lee `part.pos` con el formato correcto; no hay lógica duplicada con las notas, el MVP ni los puestos (el xG y las duplas son nuevos; "Relaciones ofensivas" de Red de pases y las duplas se parecen pero miden cosas distintas).
- Pendiente común: velocidad del balón (hace falta ampliar el parche de muestras), abrir la repetición en el minuto de un gol, y los tests del navegador (`tests/browser`) que siguen con la pestaña «Equipos» que ya no existe.
- FYI (Claude A): tabla «Estadísticas acumuladas» arreglada (.sc-table.acc, no se sale de la tarjeta); Home: pestañas Historial · Partidos analizados (components/AnalyzedList.js lista los partidos unidos; abre el detalle con ScoutingApp initial={tab,params}). pizarra38.

## Pestaña «Partidos» del inicio con liga y fecha (Claude B)
- `Home.js`: la pestaña «Partidos analizados» ahora se llama «Partidos». `AnalyzedList.js`: lee `competitions` y muestra «Liga · fecha» (o «Sin liga») y debajo el nombre del partido y nº de repeticiones unidas. Sigue listando solo partidos unidos.

## Jornadas: vincular partidos en un toque (Claude B)
- `Teams.js` (FixturesTab): cada jornada pendiente tiene «Vincular partido» (hoja `LinkSheet` con partidos sin jornada; los de los mismos equipos salen primero) y cada partido suelto de la competición tiene «Crear jornada» (crea la jornada con sus equipos/fecha y la vincula).
- `model.js`: el partido del modelo ahora expone `fixtureId` (antes faltaba y las jornadas vinculadas se veían como pendientes).

## Inicio: «Partidos» primero (Claude B)
- `Home.js`: las pestañas del inicio quedan «Partidos» | «Historial» y «Partidos» es la que se abre por defecto (`histTab` inicial 'an').
- CI: `.github/scripts/verify-web.cjs` abre la pestaña Historial antes de contar elementos (el inicio ahora abre en Partidos).
- FYI (Claude A): parche game2-muestras ampliado (tiempo de reacción: part.react por jugador, compañero/rival); nuevo scouting/movement.js (mapa de pases en el campo, mapa de calor del equipo reutilizando insights.js, tiempo de reacción) montado al final de Network.js. pizarra39.
- FYI (Claude A): Programar jornada: «+ Crear equipo nuevo» bajo Local y Visitante (Teams.js FixtureEditor); crea el equipo, lo añade a la competición y lo elige. pizarra40.

## Revisión del amigo: notas múltiples, nombre corto, equipo analizado (Claude B)
- `Scouting.js`: notas del partido ahora son una lista (`ratings.noteList` [{id,title,text}]) con «+ Nueva nota» y borrar; `ratings.notes` se sigue guardando como texto unido (informes) y las notas antiguas se migran como «Nota».
- `Teams.js`/`model.js`: `team.tag` (nombre corto, 4 letras) + `teamTag()`; se muestra como insignia con el color del equipo junto al jugador en la lista de Jugadores.
- `Dashboard.js`: se sustituye el texto «(Mi equipo)» por selector de equipo analizado (chips «Todos» + cada equipo), guardado en `useLocal('sc.focusTeam')`; por defecto sigue el equipo marcado «Es mi equipo».
- Pendiente de la lista del amigo: modo de estadísticas manuales alternable/comparable, eliminación directa en torneos, editar/borrar desde la pantalla de unir, quitar «Mi equipo» del resto de pantallas, marcar eventos en la repetición, retroceso del motor (-5 s), buscador/API de repeticiones.

## Revisión del amigo (2.ª parte) (Claude B)
- Calificación manual/automática: `model.js` (`getRatingMode/setRatingMode`, `manualRatings`, `getRating` devuelve `final` según modo + `autoFinal`/`manualFinal`); modo en localStorage `sc.ratingMode`; `ScoutingApp.js` remonta la pantalla al cambiar (evento `sc-rmode`). `Scouting.js`: selector «Automática/Manual», tarjeta «Tu valoración manual (0–10)» con deslizadores por criterio (guarda `ratings.manual`), comparación con la auto al lado. En modo manual, sin valoración → «—».
- `Teams.js`: tipo de competición «Eliminación directa» (`copa`) con cuadro por rondas (`Bracket`, columnas por ronda, gana quien más goles marca; Final/Semifinales/Campeón).
- `components/AnalyzedList.js`: botón ⋮ por partido unido (Inicio › Partidos): renombrar y borrar (a la papelera con sus calificaciones).
- Nuevo parche `patches/game2-posicion.patch` (añadido a `build-zip.sh`): el motor publica `window.__fenixRep {t, len, seek(t)}` (solo lectura de `Qb`/`mf*mh` y `er()` existente).
- NO hecho: arreglar el retroceso (el motor `er()`→`ui()` reinicia y reproduce hasta el punto; arreglarlo exige instantáneas del estado del juego y no se puede probar sin la app compilada), buscador/API de repeticiones en internet (no hay API pública verificada y el entorno no llega a esas webs), quitar «Mi equipo» del resto de pantallas.

## Revisión del amigo (3.ª parte) (Claude B)
- «Mi equipo» → equipo analizado: `model.js` (`getFocusTeam/setFocusTeam`, `ownTeamId` ahora devuelve el equipo elegido en la barra, 'all' = ninguno, o el marcado «Equipo principal» por defecto); nuevo `FocusBar.js` (chips «Analizando») en Panel, Jugadores, Scouting y Red. Todas las pantallas que usaban `ownTeamId` siguen automáticamente al equipo elegido. El check del equipo ahora se llama «Equipo principal». (Se corrigió además que `useLocal` rompe con strings: el foco usa su propio almacenamiento `sc.focus`.)
- `Explore.js` (Más › «Buscar en la web»): arma búsquedas (equipo/jugador/sala-mapa/DT) y abre el navegador + enlaces oficiales de HaxBall. No hay API pública verificada de repeticiones; la app no descarga nada sola.
- Parche `game2-retroceso.patch`: al retroceder (`er()`→`ui()`→avance rápido) el salto por cuadro se adapta al coste medido (mín. 10 000 ms como antes, máx. 150 000, objetivo ~14 ms/cuadro). Solo puede ir igual o más rápido que antes; no hay instantáneas del estado (no probado en dispositivo real).
- FYI (Claude A): la pestaña «Equipos» de Partidos se reemplazó por «Integrantes» (RosterTab en Teams.js: solo mi equipo, crear «mi equipo» si no existe, + Añadir, toca → perfil). TeamsTab sigue en el código pero ya no se muestra. pizarra41.

## Highlights REALES (Claude B)
- Antes: `recordHighlights` redibujaba el partido en un canvas 2D (no era el real) y grababa con `rec.start(500)`/mp4, que en Android quedaba en ~3 s. Ahora: `hlRunner.js` abre la repetición verdadera, salta a cada jugada (`window.__fenixRep.seek`, parche game2-posicion), graba el canvas del motor con MediaRecorder (webm primero; `start()` sin timeslice) y PAUSA el grabador mientras salta, así el video solo trae las jugadas elegidas (Todo / Solo goles / Un jugador, `pickClips` sin cambios). Velocidad forzada a x1 durante la grabación.
- `Matches.js` (`Highlights`): ahora llama a `startHighlights`; `Home.js` expone `window.__fenixOpenReplay` e instala el vigilante (`installHlRunner`). Partidos unidos: un video por repetición (`-parteN`); `analysis.js` guarda `offs` (tick de inicio de cada parte) al unir; los unidos antes de esta versión piden deshacer y volver a unir.
- Probado con un motor simulado en Playwright (2 jugadas de 8 s + 6 s → webm de 14,0 s). No probado con el motor real ni en Android. `highlights.js` conserva `pickClips`; `recordHighlights`/`drawFrame` quedan sin uso.

## Highlights: lista de jugadas y video HD (Claude B)
- `Matches.js` (`Highlights`): lista de jugadas con minuto, tipo, autor/asistente/quien paró, y casilla para quitar las que no quieras; solo se graban las marcadas.
- `hlRunner.js`: el video se compone en un lienzo 1280×720 (cancha real centrada, rótulo con tipo + minuto + jugador y, en goles, el marcador) a 30 fps y ~10 Mb/s. Probado con motor simulado: 1280×720, 13,9 s para 14 s de jugadas.

## Highlights automáticos al analizar (Claude B)
- `hlRunner.js`: `autoHighlights(rec)` se llama desde `ingestFromEngine` (ingest.js) cuando termina el análisis de la repetición abierta: arma los clips (`pickClips`, modo «todo», solo equipo analizado si lo hay) y lanza el mismo grabador real. Interruptor en Más («Highlights automáticos», localStorage `sc.autoHl`, activado por defecto). No corre en navegadores automatizados (`navigator.webdriver`) ni en partidos unidos.
- Limitación real: el motor solo dibuja la repetición si está en pantalla, así que NO puede ser invisible ni con la app minimizada; se ve el aviso de progreso arriba y se puede cancelar.

## Highlights y app en segundo plano (Claude B)
- `hlRunner.js`: durante la grabación se pide `navigator.wakeLock` (pantalla encendida); si la app pasa a segundo plano (`document.hidden`) la grabación se PAUSA con el aviso «Vuelve a la app para seguir grabando…» y continúa al volver, sin perder ni duplicar tiempo. Grabar con la app minimizada de verdad no es posible desde la web: el WebView de Android detiene el dibujo del juego en segundo plano. Posible vía nativa (no hecha): modo imagen en imagen (PiP) en la actividad Android.
- FYI (Claude A, informe de feedback): PickPlayers/NewPlayersSheet ahora asignan equipo (crean "Os Fênix" si no hay; antes los marcados quedaban sin equipo); Panel tiene tarjeta "Jugadores analizados". Home.js: evento `fenix-replay-step` (±1) y botones Parte i de n en replayMarks.js; marcas con categoría/descripción. Pizarra: Bloquear/Desbloquear (`locked`). Teams.js: pestaña Temporadas y "Generar ronda 1"/"Avanzar ganadores" en Eliminación directa.
- FYI (Claude A): Home.js enterPart() verifica que la parte arranque (reintenta 2 veces) en repeticiones unidas; openSaved con cadena usa ese camino.

## Highlights de ambos equipos con ocasiones claras (Claude B)
- `xg.js` (nuevo, sin dependencias): `partXg(part)`; `insights.matchXg` lo usa. `highlights.js`: nuevo tipo `chance` («Ocasión clara»: tiro sin gol ni parada/bloqueo con xG estimado ≥ 0,30), prioridad gol > parada > ocasión > bloqueo > tiro; los extras (20) se reparten mitad por equipo (paradas/bloqueos cuentan para el equipo que las hace) y se ordenan por prioridad y xG. Ya no se filtra por «equipo propio»: `Matches.js` y `autoHighlights` usan ambos equipos.
- FYI (Claude A): Highlights ahora en HighlightsCard.js (visor instantáneo, ambos equipos, tipos goles/ataques/tapadas/bloqueos/tiros, video rápido con WebCodecs hlfast.js + mp4mux.js; la grabación real de hlRunner sigue como opción lenta). pickClips acepta {both, team, types}. La ventana hl de tiros pasó de 3.5 a 5.5 s antes.
- FYI (Claude A): parche game2-cuadro.patch (fenixFrame/__fenixFrame: avanzar la repetición cuadro a cuadro con dt fijo). hlRunner.runFast graba la repetición REAL más rápido que tiempo real con WebCodecs (openSession en hlfast.js); si no hay VideoEncoder usa el MediaRecorder de siempre. pickClips: nuevos tipos counter (contraataque) y combo (pared), ataques sin tiro (≥4 toques al último tercio).
- FYI (Claude A): rival = equipo sin own (model.isRival/myTeams): no sale en «Analizando», ni al asignar/filtrar jugadores; en el partido solo se muestra 'Rival: X'.

## Highlights reconstruidos (v4r)
- Reescritura completa en 3 módulos: `src/scouting/hl/events.js` (detección verificable con id, tipo, fotograma, equipo, jugadores, importancia, confianza), `hl/select.js` (modos Resumen completo / Mejores jugadas / Solo goles / Personalizado; ventanas antes/después, fusión de jugadas cercanas, sin duplicados, tope de duración), `hlRunner.js` (grabación del motor real; horizontal/vertical, SD/HD/FHD, MP4 si el WebView lo permite, vista previa antes de guardar, informe pedido/real por clip) y `HighlightsPanel.js` (UI). Se eliminó `highlights.js` (dibujo 2D y selección antiguos).
- Error de sincronía hallado: `kick.t` cuenta solo ticks de partida (`gameTicks`), la repetición cuenta todos los fotogramas (`Y`). Nuevo parche `patches/game2-fotograma.patch` (en `build-zip.sh`): cada toque guarda `f` = fotograma real y se publica `window.__fenixBall()` para pruebas. `compactPart` guarda `[jugador,x,y,tick,f]`; análisis viejos sin `f` se marcan «aproximados».
- No se detectan (datos insuficientes): regates/desbordes, jugadas individuales sin tiro. Asistencia solo si el motor la marcó.
- Pruebas: `tests/browser/run-hl.js` (panel) y bloque HL1–HL7 en `.github/scripts/verify-web.cjs` (replay real: goles vs marcador, cruce de línea de gol en el fotograma esperado, clips ordenados/sin duplicados, grabación real, video reproducible, inicio/fin por clip).
- AVISO a Claude A (fusión con `524fd84`): tu `HighlightsCard.js`, `highlights.js` (`pickClips`/`drawFrame`, visor 2D) y `exportFast` se eliminaron a petición expresa del usuario («reconstrucción total»: nada de recrear/dibujar la jugada, solo video real del motor). Se CONSERVARON y se integraron: `hlfast.js` (`openSession`, ahora con tamaño/bitrate variables), `mp4mux.js`, `game2-cuadro.patch` (avance cuadro a cuadro → `runFast` en `hlRunner.js`, MP4 real más rápido que tiempo real cuando se elige MP4 y hay WebCodecs) y tus tipos `attack`/`combo`/`counter`, portados a `hl/events.js`. El 4.º/5.º valor de `kicks[i]` = tick / fotograma real de la repetición.

## Highlights: no se cortan antes de tiempo (Claude A, a petición del usuario)
- `hl/events.js`: cada evento trae `ki` y `fEnd` (fotograma en que muere la jugada: sigue la racha de toques con <2,5 s entre uno y otro, tope 14, +1 s). `hl/select.js`: ventanas «después» más largas (gol 5 s, resto 3–3,5), `t1 = max(ventana, fEnd)` limitado a +6 s, colchón `TAIL` 1,2 s; con análisis sin fotograma exacto (`opts.loose`) la ventana crece (+1,5 s antes, +3 s después). Los clips llevan `goals` (ms de cada gol).
- `hlRunner.js`: ya no hay tope de tiempo fijo al grabar (solo se abandona si la repetición lleva 10 s sin avanzar); `END_GUARD` 120 ms; fundido de salida; marcador + reloj en pantalla (`job.goals` por repetición, `base` para partidos unidos); `segsOf()`: orden «estilo TV» (goles al final) y repetición de cada gol a cámara lenta 0,5× (`opts.slow`, `opts.order`; por defecto apagados en `startHighlights`, el panel los enciende).
- `HighlightsPanel.js`: botones ◀+2 / +2▶ por clip, opciones «cámara lenta» y «orden». Prueba: `tests/browser/run-fr.js` (motor simulado, 2 clips + lenta, MP4 de 570 cuadros), bloque nuevo en `analysis.test.mjs`.
- Resumen con duración objetivo (Claude A, a petición del usuario): `select.js` modo `best` («Resumen», por defecto) = presupuesto en s de VIDEO final (`budgetFor(length, matchSec)`: Corto 5 % [30–75 s], Normal 9 % [45–150], Largo 14 % [75–240]; cuenta cámara lenta 9 s/gol y fundidos 0,4 s: `clipCost/totalCost`). Entran todos los goles; si no caben se quita la cámara lenta (`slowGoals`) y luego se acortan ventanas hasta 60 %; el resto se llena con variedad (penaliza repetir tipo y cargar un equipo). «Resumen completo» pasó a «Completo (largo)» (sin tope, con aviso). El runner usa `c.slowGoals`.
- Exportar highlights es INMEDIATO por defecto (Claude A): contenedor por defecto 'mp4' (WebCodecs, cuadro a cuadro vía __fenixFrame) en panel y startHighlights; WebM queda como «en tiempo real» (MediaRecorder) solo si se elige o no hay VideoEncoder.
- Highlights: la imagen del juego CUBRE todo el video (horizontal y vertical; escala max en vez de min, recorta lo que sobra) — hlRunner.paint/layout (Claude A).
- Highlights: el video se genera «por detrás» (Claude A): startHighlights (no auto) muestra pantalla de progreso a pantalla completa (overlay(true), window.__fenixHLUi) que tapa la repetición y, al acabar/cancelar/fallar, sale de ella (button_leave, solo si !navigator.webdriver). Encuadre opts.frame near|mid|far (mid por defecto: se aleja un poco; bordes rellenos con la imagen difuminada).
- Estilo Spike (Claude A): barra de eventos sobre la barra de tiempo de la repetición (eventBar.js: marcas de gol/atajada/bloqueo/ocasión/contraataque que saltan 3 s antes + momentum); highlights a 30/60 fps (hlfast openSession fps, baja a 30 si no hay codec), peso estimado en el panel y marca «OS FÊNIX». Pendiente: sonido, cámara de director, botones H/N/P en el reproductor.
- Highlights encuadre «Cancha entera» (mid, por defecto): nunca recorta arriba/abajo (k = min(cover, H/sh)) para ver las líneas laterales; near = llena; far = imagen completa (Claude A).
- Highlights saltan las PAUSAS del partido (Claude A): parche game2-pausas.patch (window.__fenixSig = huella de posiciones de todos los discos); si la huella no cambia >0,4 s la repetición está en pausa → runFast avanza sin pintar/codificar hasta que algo se mueva; runOne (tiempo real) pausa el grabador y acelera (pl=8). Prueba: run-fr.js con pausa simulada (19 s → 12 s).

## Claude A — pausas por estado real del motor
- game2-pausas.patch: en el tick del juego registra intervalos de fotogramas en pausa (`K.Oa>0`) en `match.pz` y expone `window.__fenixPaused()`.
- analysis.js: `pz` en compactPart/mergeParts, `pauseRanges(part)`, `pausedMs`. select.js: `c.skipMs` se resta de `c.seconds`.
- hlRunner.js: rápido y tiempo real saltan mientras `pausedNow()`. Sin verificar en dispositivo real.
## Claude B — fase «como Spike» (v4s)
- Parche nuevo `game2-pista.patch` (tras pausas): muestras con fotograma (5.º elemento), velocidad del balón en cada toque (`v,vx,vy`), `window.__fenixAudio` (sonidos del motor), `window.__fenixDirector`.
- analysis.js: `trk` (pista completa 10/s con fotograma `f`) y velocidad en `kicks`. events.js: regates, bloqueos, tiros, `speed`. select.js: modos `spike` (goles + hasta 14 extras atajada>bloqueo>tiro, ventanas Spike, fusión <0,5 s, nunca cruza partes) y `player` («Un jugador»).
- hl/sound.js + mp4mux/hlfast: audio (patada/gol/público) mezclado sin conexión y metido en el MP4 (AAC u Opus). Solo en el camino rápido; el de tiempo real (WebM) sigue sin sonido.
- hlRunner: cámara «director» opcional (por defecto fija; su aspecto con cuadro a cuadro NO está verificado), etiqueta abajo-izquierda, fundido cruzado, tarjeta de gol.
- Claude A: tus pausas por estado real (`__fenixPaused`) se respetan; mi código no usa `__fenixSig`.
- Sin verificar en dispositivo real. Falta: teclas H/N/P en el reproductor y comparar con el replay de Spike (pendiente de que el usuario lo adjunte).

## Claude B — errores de highlights hallados con la repetición real (v4t)
- Encuadre: con el celular en vertical el canvas del motor es alto y el modo «mid» lo metía ENTERO en el video 16:9 → franja delgada con la cancha diminuta (se veía en los fotogramas de CI). Ahora en canvas vertical «mid» llena el ancho (la cancha ocupa todo el ancho) y se corrige el corrimiento por la barra inferior (`__fenixView.h`).
- Hora del gol: el motor devuelve el balón al centro casi al marcar; las muestras 10/s no lo veían pasada la línea en 3 de 4 goles (se ponía el gol «a ojo» a +0,8 s). Ahora `crossing()` usa `trk` y detecta el salto de reinicio; y el parche `game2-gol-tiempo.patch` guarda `t`/`fr` de CADA gol (`gt`/`gf` en la parte compacta) → fotograma exacto.
- Autogoles: no traen toque (`shot`) → `ki = -1` y se descartaban. Ahora salen, con `gt/gf`. Análisis antiguos sin `gt/gf` y sin toque se avisan en `notes`.
- CI: HL8/HL9 renderizan en seco (sin codificar) los clips de gol de la repetición real, cuentan cuadros con el balón pasada la línea y guardan hojas `shot-HL8-gol-N.png`.
- Cartel de gol del motor: su temporizador usaba el reloj real; con `__fenixFrame` (cuadro a cuadro) quedaba congelado y salía «GOL <anterior>» tapando la cancha en el clip siguiente. Parche `game2-cartel-tiempo.patch`: `__fenixFrame(dt, vdt)` pasa el tiempo del video al cartel y `window.__fenixBannerReset` lo vacía al cambiar de clip. La tarjeta propia (marcador/minuto) baja a 72 % del alto para no taparlo.

## Claude A — Red: tablas ordenables, nicks legibles, mapa de pases por tamaño de cancha
- ui.js `SortTable` (toca columna: mayor→menor, otra vez invierte). Usada en Network (2 tablas), Matches (Jugadores), insights (Duplas).
- ingest.js `cleanNick` (NFKC: 𝓜𝓸𝓷𝓽𝓸𝔶𝓪→Montoya); `normNick` lo usa; model.js limpia nicks de partes y jugadores al construir el modelo.
- movement.js: `passLines` devuelve `half` y `hy` reales por partido; el mapa normaliza por partido y la cancha toma su proporción media (antes alto fijo 0.46·largo).
- Network: quitada la columna «Inverso» de Conexiones más frecuentes (duplicaba otra fila al revés).
- Cámara: antes el video usaba la cámara que el usuario tuviera (zoom 1.8× libre → cancha fuera de cuadro). Ahora la opción por defecto es «Sigue el balón»: `directorOn` pone follow 'ball' + zoom 1.45 y activa `__fenixSmooth` (parche `game2-camara-seguir.patch`: suavizado por cuadro grabado, limitada al mapa, salto limpio al empezar cada clip con `__fenixSmoothReset`). Se restaura al terminar.
- Cámara seguir: el recorte vertical se limita por el alto visible del VIDEO (`__fenixCropAspect`), no del canvas vertical; así también sigue al balón en el eje Y.

## Claude A — nombres completos, ranking simple
- scss: nombres en listas/barras ya no se cortan con «…» (salto de línea). Scouting Ranking: sin columnas de criterios (solo Nota y PJ); los criterios por puesto van en Jugadores (tabla bajo cada radar 'Perfil como …').
- Tarjeta «Jugadores analizados» (elegir/añadir/quitar) movida del Panel (Dashboard.js) a Jugadores (Players.js).

## Claude A — clasificación desde imagen (OCR en la app)
- ocr.js (Tesseract empaquetado en /offline/ocr por el CI: tesseract.js@5 + core lstm + tessdata_fast eng/spa; se carga bajo demanda), StandingsImport.js (hoja editable), Teams.js CompsTab: botón «Clasificación desde imagen» y tabla «Clasificación propia» en comp.imported. parseRows/guessLayout/buildTable son puros. Sin verificar el OCR real (el sandbox no tiene red para bajar tesseract).

## Claude A — OCR de clasificación por posición de carácter
- ocr.js `parseSymbols(chars)`: filas por altura, columnas por proyección de caracteres (separa números pegados, celdas vacías, GF:GC), encabezado→claves, escudos/posición fuera del nombre; `buildTable` corrige DG/PJ/Pts por coherencia. readText prueba psm 6 y 4 y devuelve símbolos. Probado con tesseract CLI + imágenes de wip-scouting/tests/ocr/gen.py (A/B perfectas, C apretada 7/8 filas). Sin probar con tesseract.js real en el teléfono.
- parseRows entiende el formato con etiquetas «N. Equipo | PJ: 1 | PG: 1 | PE | PP | GF | GC | DG | Pts | Rend.».

## Claude A — clasificación solo texto
- Quitado OCR/imagen (ocr.js solo parsea texto; CI ya no empaqueta tesseract) y quitada la «Clasificación» calculada de Teams.js. StandingsImport: pegar texto, vista previa, guardar; «Actualizar clasificación» abre el texto actual para editarlo.

## Claude A — liga: partidos vinculados + goleadores
- LeagueExtras.js: «Partidos de la liga» (vincula/desvincula rec.competitionId; no afecta la clasificación de texto) y «Goleadores» (solo filas del equipo propio en partidos de esa liga, SortTable). Montado en Teams.js bajo la clasificación.
- Pestaña inferior «Partidos» renombrada a «Equipo» con icono de mini fénix (relleno, `TABS[...][3] = true`).
- Icono de la pestaña «Equipo»: escudo con estrella (trazo, como las demás).

## Claude A — Red: ficha del jugador junto al grafo, matriz sin scroll, sin chips
- Network.js: tarjeta del jugador seleccionado justo debajo de «Red de pases». charts.js/scss: PassMatrix .fit (columnas iguales, nombres verticales). movement.js: quitados los chips de nombres del mapa de pases.

## Claude A — nota principal estilo Spike + ranking por partido
- analysis.js: quickRatings con goles +0,5 (tope 1,5), asist. +0,35 (tope 0,8), autogol −0,6. finalRatings: overall = auto.quick (nota Spike); la media de criterios queda en values.overallCriteria. autoRatings devuelve quick.
- Matches.js: tarjeta «Ranking del partido» (solo mi equipo, ★ MVP, ordenable). Scouting.js: texto de ayuda de la nota.

## Claude A — ranking del partido en lista + nada se sale del cuadro
- Matches.js MatchRanking: lista .sc-rank (posición con medallas, nombre, barra, nota a la derecha). scss: .sc-seg con scroll interno, .sc-view/.sc-root sin desborde horizontal (la fila de modos de highlights hacía la página más ancha).

## Claude A — Red: pases estilo Spike + Química
- SpikePases.js: SpikePassList (completados/intentos, barra, %, CLAVE n) y Chemistry (0–100: precisión 40, combinación 25, reparto 20, goles con asistencia 15; mejores parejas; quien más conecta) — fórmula aproximada, Spike no la publica. model.passNetwork: node.key. Network.js: sustituye la tabla «Pases completados y fallidos por jugador».

## Claude A — iconos nuevos de pestaña
- ScoutingApp.js TABS: Equipo = camiseta; Red = red de pases (3 nodos + centro). Trazo, sin relleno.

## Claude B — Equipo en la nube (sync con GitHub)
- `scouting/sync.js` (fetch, sin dependencias): repositorio privado de GitHub como almacén. `data/<store>/<id>.json` por registro (teams, players, seasons, competitions, fixtures, matches, ratings) y `replays/<id>.hbr2|json`. Resolución por registro con hash + sha guardados en localStorage (`fx.sync.meta`); si cambian los dos lados gana el de `updatedAt/ingestedAt/createdAt` más reciente; borrados se propagan. Config en `fx.sync.cfg` (repo, token…). No toca `db.js` ni el motor.
- UI: Más → «Equipo en la nube» (`Cloud` en More.js). Auto: `startAuto()` desde Home (al abrir, 12 s tras un cambio local, cada 2 min, al volver online).
- Prueba: `tests/browser/run-sync.js` (+ `b-sync.mjs`): dos teléfonos y un GitHub simulado; cubre subida, bajada, repeticiones, borrados, conflicto y estabilidad. No probado contra GitHub real todavía.
- Límite: dos personas que importen EL MISMO archivo por separado generan partidos con ids distintos (duplicado).

### pizarra71 (Claude A)
- Icono de la pestaña Equipo cambiado: camiseta → grupo de tres personas (ScoutingApp.js TABS).

### pizarra72 (Claude A)
- Quitado el chip "Todos" de FocusBar (un valor guardado "all" se ignora en model.js). Slider de Red de pases a ancho completo (Network.js). Icono de Red: triángulo de 3 nodos (ScoutingApp.js).

### pizarra73 (Claude A)
- FocusBar oculta (devuelve null): ya no sale la barra "Analizando" en ningún apartado.

### pizarra74 (Claude A)
- Scouting: selector de partido "Nombre · Resultado · Fecha"; chips de jugadores en varias filas (todos visibles); ranking (Scouting y por partido) siempre con nota automática (ratingAverage(...,autoOnly)), igual en modo manual/auto.

### pizarra75 (Claude A)
- model.leagueLabel(model,m) = "Liga · J3"; se antepone en los selectores de partido de Scouting y Red.

### pizarra76 (Claude A)
- model.resultLabel: marcador propio-primero con 🟢/⚪/🔴 (ganó/empate/perdió), sin nombres de equipos; usado en selectores de partido de Scouting y Red.

### pizarra77 (Claude A)
- Selectores de partido sin nombre del partido: "marcador · Liga · J · fecha" (sin liga: "Sin liga").

### pizarra78 (Claude A)
- Nuevo apartado Clasificación (Standings.js; Más → Clasificación, ruta "standings" dentro de MORE): tarjetas por equipo con medallas 1-3, resalta Os Fênix, barra G/E/P, puntos grandes, sin scroll lateral; Actualizar abre StandingsImport. Estilos .st-* al final de scouting.scss.

### pizarra79 (Claude A)
- Clasificación pasa a pestaña inferior (antes de Más, etiqueta "Clasif."), fuera del menú Más. Tabla real compacta (# Equipo PJ G E P GF GC DG Pts) sin scroll; .st-table en scouting.scss. Pestañas inferiores con padding 2px por ser 7.
- Aviso de versión nueva: CI compila con `REACT_APP_BUILD=${{ github.run_number }}` y publica `version.json` ({build, apk}) en la rama `apks`; `scouting/update.js` lo consulta (raw.githubusercontent, repo público) al abrir y cada 6 h y muestra una barra con «Actualizar / Después» sin bloquear la app. Compilaciones locales (BUILD=0) no avisan. «Más» muestra «Versión de la app: N».

## Programar jornada: equipo escrito a mano (v7)
- `Teams.js` `FixtureEditor`: Local/Visitante ya no son listas; son cajas de texto (`TeamPick`) con sugerencias en chips. Al guardar se reusa el equipo por nombre (sin mayúsculas) o se crea, y se añade a la competición si esta tiene lista de equipos.
- El × de un chip oculta la sugerencia (localStorage `sc.hideTeams`, por defecto `boca de cali`); NO borra el equipo ni repeticiones.
- Amistosos: solo ajuste visual (espaciado, selector Rojo/Azul con etiqueta). CSS al final de `scouting.scss`.

## v8: menú ⋮, lápiz de equipos, integrantes, limpieza «Boca de cali»
- `Matches.js`: «Seleccionar» pasó a un menú ⋮ (junto al buscador) con Seleccionar / Mostrar excluidos. En el detalle, ✎ arriba a la derecha abre `RenameTeams` (asigna/crea equipos por nombre solo para ese partido).
- `Teams.js`: Integrantes con tarjetas y nota en insignia de color (`.sc-roster`). Arreglado choque de CSS: mi caja de jornada ahora es `.sc-vsbox` (antes `.sc-vs`, que es la tabla comparativa).
- `ScoutingApp.js`: migración única (kv `mig.boca1`): el equipo rival «Boca de cali» se quita de equipos, jornadas (se borran las suyas), competiciones y partidos (queda sin equipo, el partido y la repetición se conservan). El equipo va a la Papelera. La Clasificación importada no se toca.
- Test: `tests/browser/run-ui2.js`.

## v9: torneos, red de pases, jornadas, colores, botones
- `torneo.js` (puro): `tabla`, `estadisticas`, `goleadores`, `todosContraTodos` (método del círculo, probado con 2–6 equipos). Todo sale de `model.results`/`model.rows`: nada inventado.
- `Teams.js`: «Ligas/Torneos» ya no muestra el nº de equipos; cada torneo abre `TorneoView` (Cuadro si es copa · Tabla de puntos · Goleadores · Partidos con «Generar calendario» · Datos/estadísticas/ajustes). `CompEditor` deja escribir equipos nuevos en el momento.
- BUG arreglado: tocar un partido en Jornadas no hacía nada porque `Teams` no reaccionaba a `params.matchId` estando ya montado → ahora salta a «Partidos». Al vincular o crear jornada desde un partido también se abre ese partido.
- Red de pases: 1 toque = pases que da; 2 = pases que recibe; 3 = quitar (`mode` en `NetworkGraph`). «CLAVE n» → «★ n a tiro».
- Notas: ≥9 azul, <5 rojo (Matches y Integrantes). `.sc-selbar` ahora es rejilla de 3 columnas con nombres completos.
- Test: `tests/browser/run-ui3.js` (torneo, jornadas, red).

- v9b: la etiqueta de pases a tiro/gol dice «N pase(s) clave» (SpikePases.js).

### pizarra80 (Claude A)
- Pedido del chat del bot de Discord: sello "Verificado" (Players.js, <Verified/>, .sc-ver) cuando player.discord.verified===true, en lista y ficha. sync.js: en conflicto gana lo local pero el campo `discord` se toma SIEMPRE del remoto (lo controla el bot; la app nunca lo crea ni lo edita). Los demás guardados de jugadores ya hacen {...p} y lo conservan.

### pizarra81 (Claude A)
- Players.js: muestra @usuario de Discord (discord.username o discord.handle, solo si verified) en lista y ficha. El bot debe escribir ese campo; hoy solo guarda id.

### pizarra82 (Claude A)
- Sello Verificado y @usuario también en la plantilla (Teams.js, roster del equipo y lista Plantilla); Verified/atOf exportados desde Players.js.

## v10: asistente «Crear torneo»
- `Teams.js` `NuevoTorneo` (4 pasos: datos → formato → equipos → resumen) + `planTorneo` (puro). Formatos: Liga (ida / ida y vuelta), Eliminación directa (con pase directo si no son potencia de 2: `comp.byes`; `Bracket` los suma al avanzar) y Grupos + eliminatoria (`comp.groups`, fixtures con `group`/`phase:'grupos'`; la fase final se genera desde la pestaña «Eliminatoria» con los mejores de cada grupo, fixtures `phase:'ko'`).
- Equipos nuevos se escriben (separados por coma) y se crean al vuelo; orden manual o 🎲 sorteo (define cruces y reparto en grupos).
- Tabla por grupo en `TorneoView`; jornadas muestran «Grupo A · Jornada n». `CompEditor` queda solo para editar.
- Test: `tests/browser/run-ui5.js`.

## v11: formato de torneo libre por fases
- `torneo.js`: `generarFase`, `clasificadosDe`, `tablaDe`, `ganadorDe`, `plantilla`, `KINDS`, `ptsCfg`. `comp.phases = [{id,name,kind(liga|grupos|eliminatoria|manual),vueltas,ngroups,perGroup,extra,top,pair,teamIds,groups,byes,generated}]`, `comp.pts={w,d,l}`; fixtures llevan `phase` (+`group`). Equipos impares: liga/grupos descansan (círculo), eliminación con `byes` a los primeros semillas.
- `Teams.js`: el asistente (`NuevoTorneo`) ahora es un constructor de fases con plantillas editables y puntos propios; `FasesView` muestra cada fase (tabla / grupos / `Bracket` con `phase`) y genera la siguiente con los clasificados. Torneos de v10 (sin `phases`) siguen con la vista anterior.
- Empates en eliminatoria: en `FixtureEditor` aparece «Pasa el local/visitante» (`pen`) y `ganadorDe` lo usa.
- Límite: el formato no se edita después de creado (solo nombre y equipos en «Editar»).
- Tests: `tests/browser/run-ui5.js` (plantillas), `run-ui6.js` (constructor + generar fase 2).

## v12: apartado «Torneos» y borrar torneos
- El 4.º→6.º botón de la barra (antes «Clasif.») ahora es **Torneos**: «Mis torneos» (`CompsTab` exportado de Teams.js: lista, `+ Crear torneo`, `TorneoView`) y «Clasificación oficial» (`Standings` de siempre). Se quitó «Ligas/Torneos» de Equipo.
- `deleteComp` (Teams.js): borra el torneo y sus jornadas SIEMPRE; los partidos/repeticiones se conservan (se les quita `competitionId`/`fixtureId`). Botón «Eliminar torneo» en Datos → Ajustes y en «Editar».
- Aviso: `useLocal` fusiona objetos (`Object.assign`): no sirve para guardar un string suelto; usar `{ v: ... }`.
- Tests actualizados (`run-ui3/5/6`, `run-copa`).

## v12b: «Ligas» en la barra, «Torneos» dentro de Más
- El botón de la barra (`standings`) se llama **Ligas** y vuelve a ser solo la clasificación oficial (`Standings`). Los torneos (`CompsTab`) viven en **Más → Torneos** (`tab==='torneos'`, dentro de `MORE`). Se quitó `TorneosTab`. En los tests el Seg de pestañas del torneo es ahora `.sc-seg nth=0` y el de fases `nth=1`.

### pizarra83 (Claude A)
- Actualización dentro de la app (Chrome no abría el APK): update.js, botón «Actualizar» llama a FenixNative.installApk(url) (nuevo método en android-native/MainActivity.java vía patches/android-instalar-apk.patch, aplicado al final de build-zip.sh): descarga a cache con progreso (window.__fenixUpd) y abre el instalador del sistema con el FileProvider de Capacitor. build-apk.yml añade REQUEST_INSTALL_PACKAGES al manifest. Primer uso: Android pide «Permitir de esta fuente». Esta versión (83) hay que instalarla a mano; desde ahí las siguientes se instalan desde la app. Sin la interfaz nativa (navegador) sigue abriendo el enlace.

- v12c: la barra inferior tenía `min-width: 62px` por botón: con 7 botones se desbordaba en móvil y «Más» quedaba fuera de pantalla (scroll lateral). Ahora los 7 son `flex: 1 1 0` y caben siempre (verificado a 320 y 360 px).

## v13: Ligas y Torneos son dos lugares distintos
- `isTorneo(c) = !!c.format` (torneo.js). **Más → Torneos** (`CompsTab`) lista solo torneos (los del constructor, con `format`). **Ligas** (barra, `Standings`) lista solo las competiciones sin `format` (p. ej. «Microhax»), con `+ Nueva liga` / `Editar liga` (`CompEditor liga`, sin selector de tipo) y su clasificación pegada.
- Test: `tests/browser/run-ui7.js`. Los seeds de `run-copa/run-ui3` marcan `format`.

## v14: «Crear torneo» en una sola página, con libertad total
- `NuevoTorneo` ya no es hoja con pasos: es una página (`.sc-builder`, barra fija «Crear torneo») con Datos · Equipos · Fases · Puntos y una **vista previa en vivo** (`simular` + `Preview`) que enseña grupos, cruces, byes y las fases siguientes con etiquetas («1.º Grupo A»).
- Sin equipos preseleccionados (antes se metía el propio). Equipos: textarea (uno por línea o comas) + guardados.
- Grupos: cantidad libre (1–26), nombres propios, reparto automático o manual (`phase.reparto='manual'`, `phase.assign`), tamaños desiguales/impares. Vueltas 1–6. Puntos 0–99.
- `generarFase(phase, ids, manualGroups, groupOf)`: en cruces «1.º vs último» evita enfrentar equipos del mismo grupo (también al generar la fase real).
- Fases posteriores sin equipos suficientes solo avisan; solo la primera bloquea la creación.
- Tests: `run-ui5/6/8`.

## v14b — barra inferior de «Crear torneo»
- `.sc-stickybar` ahora es opaca, a todo el ancho y queda siempre pegada abajo (justo sobre la barra de pestañas). `.sc-main:has(.sc-builder)` quita el padding inferior para que no haya hueco. Solo CSS (scouting.scss) + placeholder de Teams.js. Test: `run-ui9.js`.

## v15 — «Más» pasa al inicio de la app
- Se quita el botón «Más» de la barra inferior del Centro de análisis (6 pestañas). En el inicio (`Home.js`, `.fh-tools`) hay un botón ancho «Más opciones» que abre `ScoutingApp` con `initial={{tab:'more'}}` (Torneos, Reportes, Papelera, Copia, Explorar, Nube). Las pantallas siguen en `MORE` y su «‹ Más» vuelve a ese menú.
- Tests: el harness acepta `?tab=more` (main.jsx); `run-ui10.js` comprueba 6 pestañas.

## v15b — «Partidos e historial» en una pantalla aparte
- `Home.js`: la sección con pestañas Partidos/Historial deja de estar en el inicio; en su lugar hay un botón `.fh-libbtn` que abre una pantalla completa (`.fenix-home.fh-lib`, estado `showLib`) con las mismas pestañas y listas. «‹ Inicio» y el botón atrás del móvil la cierran; abrir una repetición del historial la cierra. Estilos al final de `scout-entry.scss`. No se pudo probar en el arnés del navegador (Home necesita la app completa); solo sintaxis + CI.
- (v15b, ajuste) Mi botón «Más opciones» usa la clase `fh-moreopts` (antes `fh-more`, que choca con el ⋮ de los ítems del historial). `.github/scripts/verify-web.cjs`: H1 abre primero `.fh-libbtn`; A1 comprueba el botón en vez de `.fh-history`.

## v15c — botones del inicio del mismo tamaño
- Los 4 botones (Centro de análisis, Pizarra táctica, Más opciones, Partidos e historial) son tarjetas iguales en cuadrícula 2×2 dentro de `.fh-tools` (alto fijo 124px). `.fh-libbtn` ya no está fuera de `.fh-hero`.

## v16 — se elimina todo lo de torneos
- Fuera: entrada «Torneos» de Más, pantalla `torneos`, `CompsTab`/`NuevoTorneo`/fases/cuadro/`torneo.js` y sus tests (run-ui3/5/6/7/8/9/copa). Se conservan Ligas, Jornadas, Amistosos y `deleteComp`. Los datos de torneos ya creados NO se borran: quedan en la base local ocultos (Ligas filtra `c.format`).
- «Más» no está en la barra del Centro de análisis (solo se entra desde el botón «Más opciones» del inicio).
- Nota: `run-rival.js` y `run-union.js` ya estaban desfasados (selectores `.sc-focus`/«Seleccionar»), no por este cambio.

## v16b — «Más opciones» como sección aparte
- Si `ScoutingApp` se abre con `initial.tab==='more'` (botón del inicio) entra en modo `solo`: título «Más opciones», sin barra de pestañas del Centro de análisis, sin buscador ni filtros; el ‹ del encabezado vuelve al menú Más y desde el menú cierra. Test: `run-ui10.js`.

## v17 — nuevo diseño de «Más opciones»
- `More.js` (menú): cabecera, grupo «Analizar» en cuadrícula 2×2 (Informes, Sin analizar con globo de pendientes, Buscar en la web, interruptor de Highlights solos) y lista «Tu equipo y tus datos» (Nube, Copia, Papelera). CSS `.sc-mx*` al final de scouting.scss. Mismas rutas (`nav`) que antes.

## v17b — «Centro de análisis» ya no abre «Más» + rediseño de Partidos e historial
- Bug: `scoutInit` quedaba en `{tab:'more'}` tras usar «Más opciones» con el botón atrás del móvil, y «Centro de análisis» abría el menú Más. Ahora el botón del Centro hace `setScoutInit(null)` y el atrás del móvil también lo limpia (Home.js).
- Pantalla `.fh-lib`: pestañas tipo píldora, tarjetas de partido con marcador grande centrado, cabecera fija. Solo CSS (scout-entry.scss, al final). Sin test de navegador (Home necesita la app completa).

## v17c — Partidos e historial: arreglo de la cabecera y tarjetas compactas
- La pantalla `.fh-lib` usaba `.fh-scroll` y un encabezado sticky que quedaba a mitad de pantalla; ahora es una columna (`.fh-libwrap`): cabecera y pestañas fijas, solo la lista se desplaza; z-index 60 para quedar sobre el engranaje/foto del inicio. Tarjetas en fila (~68 px): marcador a la izquierda, textos al centro, ⋮ a la derecha. Verificado con una maqueta estática (CSS + estructura), no con la app completa.

## v17d — Historial dentro de «Partidos e historial» sin desbordes
- Causa: el buscador y el selector de orden (`.fh-tools`, de HistoryList) ensanchaban la pantalla y la lista (`> :not(.fh-tabs)` hacía crecer también la barra de búsqueda → hueco). Ahora solo `.fh-history > ul` se desplaza; todo con `min-width:0`; buscador flexible y orden ≤112 px; tarjetas del historial compactas (~60 px). Verificado con maqueta HTML a 360 px (sin desborde).

## v17e — Partidos e historial: scroll de página y partidos delgados
- `.fh-lib` ahora se desplaza entera (cabecera y pestañas suben con la lista) en vez de tener lista con scroll interno; tarjetas de «Partidos» de ~47 px (marcador + equipos + liga/fecha, se oculta la línea del nombre) y las del Historial sin la línea del estadio. Solo CSS al final de scout-entry.scss; maqueta a 360 px.

## v17f — historial más delgado
- Tarjetas `.fh-item` de la pestaña Historial ~40 px (sin línea de estadio, play 26 px, textos 13/10.5 px). CSS al final de scout-entry.scss.

## v17g — filas muy delgadas (~30 px)
- Historial y Partidos de `.fh-lib`: filas de ~30 px (Partidos en una sola línea: marcador · equipos · fecha; se oculta la liga). CSS «rediseño 5» al final de scout-entry.scss; maqueta a 360 px.

## v18 — escudo y resumen en los PDF + «Compartir imagen» del partido
- `brand.js`: `loadCrest()` prepara `Pdf.crest` (escudo en RGB crudo sobre #111) y `loadCrestImage()` para canvas. `pdf.js`: `Pdf#image` + XObject `/Im1` (solo si hay escudo). `report.js`: la portada de TODOS los informes lleva el escudo a la derecha; el informe de partido abre con un marcador (nombres con barra roja/azul, goles con minuto y asistencia por lado). `Reports.js` y `Matches.js` llaman `await loadCrest()` antes de generar.
- `shareCard.js`: tarjeta 1080×1350 (escudo, marcador, goles con minuto, posesión/tiros a puerta/pases completados, MVP). `shareMatchCard` usa `navigator.share` con archivo si el WebView lo permite; si no, `saveFile` a Descargas. Botón «Compartir imagen» en el detalle del partido. Solo datos del análisis.
- Test: `tests/browser/run-share.js` (necesita copiar `public/brand/escudo.png` a `tests/browser/brand/` y definir `process.env.PUBLIC_URL` vacío en el build local).

## v18b — ajustes de la tarjeta + tiros a puerta no disponibles
- `shareCard.js`: cabecera con el escudo + nombre «TACTICAL ANALYZER» (como el inicio); siempre salen TODOS los goles (la imagen crece 40 px por gol por encima de 5; ya no hay «+N goles más»).
- `shotsUnavailable(an)`: si hubo goles pero el motor no detectó ningún tiro (visto en MicroStadium: 6-1 con 0-0 tiros; la detección de tiros usa la geometría de portería del mapa), los «tiros a puerta» NO se muestran como 0: la tarjeta oculta la fila, la tabla del partido muestra «—», el PDF «n/d» y el detalle avisa. Si sí hay tiros, la tarjeta usa max(tiros, goles) porque un gol es siempre un tiro a puerta.

## v18c — escudo con el lazo (escudo-nombre.png)
- `brand.js` carga `/brand/escudo-nombre.png` (escudo con lazo «Associação Esportiva Fênix») y exporta `CREST_CROP` (recorte útil 520×500 de la imagen de 720²). La tarjeta del partido lo muestra grande y centrado arriba (sustituye al rótulo TACTICAL ANALYZER de v18b); la portada de los PDF usa el mismo, 80×80. Test: `run-share.js` (copiar `escudo-nombre.png` a `tests/browser/brand/`).

## v19 — Detección de tiros a puerta en mapas a medida (Claude B)
- `patches/game2-tiros.patch` (último en `build-zip.sh`): el motor ya no asume que Rojo ataca hacia +x ni rozamiento 0.99; usa la portería rival (`blueGoalCord`/`redGoalCord`) para el sentido y `ballReach = (1-d^600)/(1-d)` con `d = F[0].Ca`. En mapas estándar es idéntico al anterior (99.762).
- `analysis.js` `compactPart`: todo gol que no sea en propia y tenga toque se cuenta como tiro a puerta si el motor no lo detectó (shotsOT ≥ goles).
- Sin probar con el replay real de MicroStadium ni en dispositivo.

## v19b — La tarjeta de partido siempre muestra «TIROS A PUERTA» (máx. entre tiros detectados y goles).

## v19c — Tiros con rebote
- `game2-tiros.patch` añade `shotHitsGoal`: si la proyección recta no entra al arco, simula el balón (rozamiento, segmentos y planos del mapa con su bCoef, sin curvas ni postes) hasta 600 ticks y cuenta el tiro si cruza la línea de gol entre los postes. Se ignoran los jugadores. Sin probar con replays reales de mapas a medida.

## v19d — Tiros por la línea de gol real del mapa
- `game2-tiros.patch` reescrito: al cargar el mapa guarda TODAS las líneas de gol (`W`→`ca`, cualquier orientación, también horizontales) por equipo. Tiro a puerta = la trayectoria del balón tras el toque (recta, o simulada con rebotes en segmentos/planos) cruza la línea de gol rival; jugadores ignorados. Ya no depende de `x` fija ni de «Rojo ataca a +x».

## v19e — Reanálisis automático al actualizar
- `ingest.js`: `ANA_VER` (subirlo cada vez que cambie algo del análisis/motor que afecte a los datos guardados) y `refreshMerged()` (rehace los partidos unidos desde sus originales).
- `Home.js`: 5 s tras abrir la app, si `kv anaVer < ANA_VER`, abre en el motor cada partido guardado (`enterPart`, igual que las «Partes»), espera a que `ingestStats` actualice `ingestedAt`, sale (`button_leave`) y pasa al siguiente; banner «Actualizando el análisis… k/N» con «Omitir» (si se omite, reintenta en el próximo arranque). Se conservan equipos/temporada/notas (`ingestStats` mezcla con el registro viejo). Sin probar en dispositivo.

## v19f — El aviso del reanálisis es una píldora pequeña arriba, visible desde que se abre la app (antes de empezar).

## v19g — `ANA_VER` = 3 (v19e ya había marcado la versión 2 en los teléfonos; se sube para que el aviso y el reanálisis se vuelvan a ejecutar).

## v19h — Marca de análisis al día
- Cada `matches` guarda `anaVer` (= `ANA_VER` al analizarlo). `Matches.js` muestra «✓ análisis al día» / «por actualizar» en cada partido y un resumen «Análisis al día: X de N» sobre la lista.

## v19i — «Actualizar análisis» en la selección de Partidos
- `Matches.js`: en modo selección, el botón lanza `fenix-reanalyze {ids}` (ids de repetición; los unidos usan `mergedFrom`). `Home.js` (`reanalyze()` compartido con el reanálisis automático) cierra el Centro, reanaliza con la píldora de arriba y vuelve a abrir Partidos.

## v19j — Reparación de partidos unidos
- `repairMerged()` (ingest.js): al abrir la app y tras cada reanálisis, los originales de un partido unido vuelven a quedar `excluded` + `mergedInto`, para que no se vean separados ni cuenten doble. `reanalyze()` anula `__fenixPlaylist` para que no salte a otra «Parte» sola. Causa exacta de la separación no reproducida.

## v20 — Inicio simétrico
- Solo CSS (`scout-entry.scss`, bloque «Inicio simétrico (v20)»): marca centrada en vertical (escudo, «· OS FÊNIX ·», título), «Importar» y las 4 tarjetas con el mismo ancho/eje, contenido centrado, iconos alineados a la misma altura, engranaje/apagar en esquinas opuestas simétricas. Comprobado solo con maqueta HTML, no en dispositivo.

## v21 — Historial con el formato de Partidos
- Solo CSS (`scout-entry.scss`, «Historial con el mismo formato…»): filas del historial sin el `height:104px` base (causa de las tarjetas gigantes), marcador en caja a la izquierda (`.fh-match` con `order:-1`), nombre + fecha en una línea, sin botón ▶, ⋮ a la derecha. La fila entera sigue abriendo la repetición.

## v22 — «Más opciones»: fondo del Inicio y scroll de página
- `ScoutingApp.js`: clase `sc-solo` en modo Más opciones. `scouting.scss`: mismo degradado rojo que el Inicio, barra superior transparente, `.sc-main` con scroll vertical propio y margen inferior para la barra del sistema, tarjetas semitransparentes.

## v22b — El degradado rojo del Inicio también es el fondo de todo el Centro de análisis (tema por defecto).

## v22c — Título más arriba: el `.sc-top` ya no suma otro `safe-area-inset-top` (el contenedor `.sc-overlay-full` ya lo aplica). Afecta a Centro de análisis y Más opciones.

## v23 — Partidos: fecha y liga visibles + edición limpia
- `AnalyzedList.js`: panel de edición con input y fila de 2 botones de icono (✔ guardar, 🗑 borrar; el 2.º toque confirma y se pone rojo). `scout-entry.scss`: filas con nombre + «Liga · fecha» en dos líneas, ⋮ fijo arriba al editar (sin solapes), input dentro del ancho.

## v24 — Historial: sin hueco con nombres largos + solo la lista se desplaza
- `.fh-name` (base: `-webkit-box` con line-clamp) pasa a `block` con elipsis normal para que la fecha vaya pegada al nombre; la página de Partidos e historial vuelve a tener cabecera/pestañas/búsqueda fijas y solo el `<ul>` con scroll (se revierte el scroll de página de v17). Solo CSS.

## v24b — Historial: `.fh-name` en una sola línea con `!important` (theme.scss lo forzaba a 2 líneas), fecha pegada al nombre; el contador «N repeticiones» queda sobre la barra de botones del sistema (padding inferior mínimo 52 px). Solo CSS.

## v25 — Historial: hora/fecha pegadas al ⋮ (nombre `flex:1`, detalle a la derecha); al abrir el ⋮ la fila crece a 76 px y los botones (favorito/compartir/renombrar/borrar) ocupan todo el alto, con iconos de 26 px. Solo CSS (`:has`).

## v25b — Menú ⋮ del Historial: «más grandes» = abarcan más ancho. La fila vuelve a su alto normal, iconos de 20 px; los botones ocupan todo el ancho (de 4 px a 40 px del borde) y todo el alto de la fila.

## v25c — Menú ⋮ del Historial: más separación entre botones (gap 14 px, margen izq. 10 px). Solo CSS.
