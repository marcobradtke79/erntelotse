# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Erntelotse is a progressive web app for garden planning.

- Users create garden projects and draw the parcel, individual trees and shrubs, planting beds and other garden elements on a map.
- Inside planting beds they create areas associated with a type of plant, or place individual plants.
- The app stores the history of plants in a bed over the years and allows planning the next year.
- It gives hints on plant care: when to sow, plant, fertilize, prune, water and harvest.
- Besides the map view there is a calendar view and a dashboard with hints and suggestions for the current month.
- It is available in English, German, French, Spanish and Portuguese, chosen from the browser settings and changeable by the user.
- It is based on Vue and runs in the browser from a simple `index.html`. Data is stored as JSON in the browser and can be exported and imported.

## Status

Milestones 1–6 are implemented: foundation, map and drawing, beds and plantings, catalog of 62 plants with icons and hints (dashboard, calendar, plant pages, custom plants, climate), planning aids (crop rotation, neighbours, task states, journal, backup reminder), weather and PWA (Open-Meteo forecast, installable, offline, update notice). Publishing on GitHub Pages (deploy from `main`, repository root) is still open. There is no worldwide satellite background; open aerial photos are offered only where a keyless source with an open licence exists (so far North Rhine-Westphalia; see `docs/concept.md` §8). The specification is in `docs/`; read the relevant document before implementing anything:

- `docs/concept.md` – features, data model, plant catalog format, hint and planning rules, architecture
- `docs/design-rules.md` – colours, typography, icons, layout, map interaction, text and accessibility rules
- `docs/implementation-plan.md` – six milestones with scope, modules, acceptance criteria and tests

Work proceeds milestone by milestone. The "Rules for every milestone" section of the implementation plan is the definition of done.

## Commands

There is no build step, package manager or linter.

```
python3 tools/serve.py           # serve the repository root on port 8000, no caching
python3 tools/serve.py --open    # … and open it in the browser (--sw: with service worker, --lan: for a phone)
```

- App: `http://localhost:8000/`
- All tests: `http://localhost:8000/tests/` – the page title shows `✓ n/n passed`; `window.__testResults` holds `{ total, failed, failures }` for scripted checks
- Single test file or test: `http://localhost:8000/tests/?filter=<text>` (matches file, group or test name)
- Same tests without a browser: `node tests/node.mjs [filter]` (Node 22+, no npm) – the quickest check for `js/logic`, storage and i18n
- New test files must be added to `tests/files.js`; tests use `describe/test/expect` from `tests/harness.js`
- `node --check <file>` is a quick syntax check for view and component modules, which only run in the browser
- Plain `python3 -m http.server` also works but sends no cache headers, so Chrome may keep serving old CSS/JS after edits; `tools/serve.py` sends `Cache-Control: no-store`
- **After adding, removing or changing any app file, run `node tools/precache.mjs`**: it writes the precache list and a content-hash version into `sw.js`. `node tests/node.mjs` fails while it is out of date. Without a new version, installed apps never see the change.
- On localhost / 127.0.0.1 the service worker is not registered (and old registrations are removed), so edits show up directly. Add `?sw` before the hash (`http://localhost:8000/?sw#/dashboard`) to test offline start and updates.
- App icons: `python3 tools/app-icons.py assets/icons/app` renders the PNGs from the favicon design (needs Pillow). `python3 tools/social-image.py assets/social/preview.png` renders the preview image for shared links (not precached).
- Search engines: title, description, canonical address, Open Graph data, JSON-LD and a static fallback text are in `index.html` (English; the app replaces the fallback on start). The public address appears in `index.html` and `sitemap.xml`; `node tests/node.mjs` fails if they disagree. `.nojekyll` keeps GitHub Pages from publishing the Markdown files as pages. A `robots.txt` would be ignored on a project site (it only counts at the host root).

The app must be served over http(s); ES modules and the service worker do not work from `file://`.

## Code map

- `index.html` – import map and CSS; `js/main.js` initialises settings, theme, language and gardens, then mounts `js/App.js` (shell) with `js/router.js`.
- `js/services/storage.js` – `createStorage(backend)`; `js/services/appStorage.js` creates the app instance (memory fallback when localStorage is blocked). Tests use `createMemoryBackend()`.
- `js/stores/gardens.js` – garden index plus the active garden document. Change the active garden only through `mutateActive(fn)` or the drawing functions below (sets `updatedAt`, debounced save). Keep imported documents out of deep `reactive` state (see the reactivity pitfalls).
- `js/stores/toast.js` – stores and services report problems as message keys; `ToastHost` translates them. Logic modules return error codes, never text.
- `js/i18n/` – one message module per language; `tests/i18n.test.js` fails if keys, placeholders or plural forms differ between languages. Avoid `@` and `|` (vue-i18n syntax) except `|` for plurals.
- `js/navigation.js` – nav entries (primary entries are the phone bottom bar, secondary ones move to `/more`); `ABOUT_NAV` is the first entry (side navigation, on phones under `/more`). `js/views/AboutView.js` (`/about`) describes the app; `/` leads there while there is no garden, else to the dashboard. Legal pages: `js/views/ImprintView.js` (`/imprint`) and `PrivacyView.js` (`/privacy`), linked by `js/components/LegalLinks.js` from About and `/more`; the provider's details live only in `js/data/provider.js`. A new external request must be added to the privacy texts (`legal.privacyPage`).
- Map: `js/views/MapView.js` (garden) and `js/views/BedEditorView.js` (`/map/bed/:id`) hold UI state (tool, selection, edit mode) and write to the store; `js/components/map/GardenMap.js` is the only Leaflet code. It draws "items" (elements and the plantings of the shown period); in bed mode (`focusBedId`) only that bed's plantings are selectable/editable. It reports `create`/`change`/`select` events with metre geometry; `refresh(id)` redraws a shape whose change the parent rejected. Element types: `js/logic/elements.js`; plantings, periods, count estimate, keeping shapes in the bed, copy forward: `js/logic/plantings.js`; ISO date helpers: `js/logic/dates.js`; projection and shape maths: `js/logic/geometry.js`.
- A selected element is changed on the map in one of three modes – shape, move, rotate (`js/components/map/editModes.js`). The choice is offered twice with the same state (`editMode` in `MapView`): in the element panel and in the bar at the bottom of the map (`.edit-bar`), which also shows during the guided setup and is an icon pill on phones. Independently of the mode, a selected editable polygon (element or planting area) has a rotate handle drawn by `GardenMap` (`placeHandle`, maths in `rotationHandle`/`angleBetween`/`snapAngle` in `js/logic/geometry.js`): dragging it turns the layer and ends in the normal `commit`, so undo and the bed-fit check apply. While it is dragged Geoman's editing is off on that layer; the rebuild after the change brings the corner points back. Areas keep their number of corners in shape mode: middle points and corner removal exist only with `advanced` on (`GardenMap` prop, a ref in `MapView`/`BedEditorView` that is reset on every new selection); lines are not affected. For areas with up to 8 corners the element panel has one length field per side (a, b, c, …; `setEdgeLength` in `js/logic/geometry.js` moves the side's end corner) and the map labels carry the same letters – in simple mode they are clickable and focus the field, in advanced mode not, because they would cover the middle points.
- Drawing changes go through the gardens store (`addElement`, `updateElementGeometry`, `deleteElement`/`restoreElement`, `addPlantings`, `updatePlanting`, `deletePlanting`); each records an undo snapshot of elements and plantings together.
- Plants: built-in data in `js/data/plants.js` (+ `families.js`); names `plants.<id>`, care texts `careHints.<id>.<hint>`. `js/logic/catalog.js` merges built-ins, per-garden `plantOverrides` and `customPlants`; components must read plants via `js/stores/catalog.js` (`plantById`, `plantLabel`), not `getPlant`, or custom plants break. Adding a plant: data entry, neighbour pairs, name and care texts in five languages, and a `plant-<id>` symbol in `assets/icons/plants/plants.svg`; `tests/catalog.test.js` and `tests/i18n.test.js` check all of these. Plant icons: `js/components/PlantIcon.js` (custom plants get their category icon in their colour).
- Hints: `js/logic/hints.js` (`hintsFor`, `suggestions`, `proposedStart`) on top of `js/logic/climate.js` (ISO weeks, climate shift). Hints are derived on the fly; views: `DashboardView`, `CalendarView`; display helpers in `js/components/tasks/`. The calendar's Season (default, 13 weeks from `period.day`, week columns) and Year (month columns) views are the Gantt chart `js/components/gantt/GanttChart.js` (+ `GanttRow.js`) on `js/logic/gantt.js` (`ganttGroups`, `lanes`, `position`, `seasonRange`, `weekColumns`): it takes any range `{ from, to }`, only arranges plantings and hints, and stores nothing. `BedGanttDialog.js` shows it for one bed (`bedId`) from the map's bed panel and the bed editor; `js/composables/useSeason.js` holds the season window for both.
- Seed stock: `garden.seedStock` (schema version 3) changes through `addSeedEntry`, `updateSeedEntry`, `deleteSeedEntry`; `js/logic/seeds.js` derives the need from the plan (`seedNeed`, `shoppingList`) and takes/returns seeds (`takeSeeds`, `returnSeeds`). `setTaskState` does that for sowing tasks and stores what was taken in the task state. Page: `js/views/SeedsView.js` (`/seeds`).
- Planning aids: `js/logic/rotation.js` (rotation check, neighbours, badges, picker advice) and `js/logic/tasks.js` (task states, overdue, journal helpers). Task states and journal change through `setTaskState`, `addJournalEntry`, `updateJournalEntry`, `deleteJournalEntry` in the gardens store; marking a task done writes its journal entry. Exports go through `js/services/backup.js` (records `exportedAt` for the reminder).
- Weather: `js/logic/weatherRules.js` (frost, watering, rain notes; pure) and `js/services/weather.js` (Open-Meteo, position rounded to ~1 km, cache `erntelotse:weather:<id>`, 3 h max age, offline fallback up to 24 h) → `js/stores/weather.js` → `js/components/WeatherCard.js` on the dashboard. Switch: `settings.weather`.
- PWA: `manifest.webmanifest`, `sw.js` (cache-first for same-origin files, never for OSM tiles or other hosts), `js/services/pwa.js` (registration, install prompt, updates: a waiting worker is activated at once while the user has not clicked or typed since load, otherwise through the update toast; `checkForUpdate()` backs the settings button). A plain reload does not replace a service worker by itself – the page must send `skipWaiting` – so never rely on "reload to update" without this logic. `js/stores/network.js` tracks online/offline; offline the map uses the grid.
- Guided setup: `/map?setup=1` (opened after creating a garden) shows `js/components/map/SetupPanel.js` in the map panel – place → boundary → structures → beds → climate. MapView owns the tools and location mode; the panel only emits. The first step is derived from the garden (location, parcel), nothing is stored.
- Adding a planting (plant + period + area in a bed) always goes through `js/components/bed/AddPlantingDialog.js`; `BedEditorView` then creates it (whole bed) or starts the drawing tool, which carries `plantId`, `start` and `end`. Plantings may have a `preStart` (pre-cultivation before `start`, schema version 2): it never makes a planting visible in the bed (`visiblePlantings` ignores it) but drives the "sow indoors" hint, the hatched timeline stretch and the `raising` status. A plant's page starts the same dialog through `/map/bed/<id>?plant=<plantId>` with `proposedPeriod` (`js/logic/hints.js`). Its bed choice shows the free area per bed in that period (`freeArea` in `js/logic/plantings.js`). The bed panel's year timeline is `js/components/bed/BedTimeline.js` on `timelineBars` (`js/logic/plantings.js`).
- Aerial photo background: `js/data/aerialSources.js` lists WMS sources with a rough outline each; `aerialSourceFor(location, sources)` (`js/logic/aerial.js`) picks one, `MapView` offers the third background button and the setup's checkbox only then, and `GardenMap` creates the WMS layer on first use. Adding a region: check its licence (any use, no key), add an entry, extend `tests/aerial.test.js`, and name it in the privacy and settings texts.
- `js/stores/period.js` – the shown year and week (`day` = Monday of the week, `days` = 7; `day` null = whole year), shared by map, bed editor and calendar and moved by the timeline `js/components/PeriodBar.js`; `visiblePlantings(plantings, period)` returns what is in the ground in that span; when that is nothing for a bed in week view, `upcomingPlantings` gives the next group, which is drawn as previews (`ghost` items in `GardenMap`: dashed; in the bed editor clickable but not editable, on the garden map for every bed and not interactive) and named with a jump to its week (`BedOverview` in the bed editor, "Planned next" in `ShownPlants` on the garden map) – a planned bed must never look like an empty one; past years are read-only until unlocked per session.

## Vue reactivity pitfalls (hit five times)

- `structuredClone` throws on Vue proxies. Copy data with `JSON.parse(JSON.stringify(...))` (all stored data is JSON) – the store's save copy and the pure logic modules already do.
- `reactive.list = reactive.list.filter(...)` stores proxies inside the raw document, which then breaks saving. Filter the raw array: `toRaw(reactive.list).filter(...)`.
- A `watch` created while a component's `setup` runs stops when that component unmounts. Store-level watchers started lazily from a component need `effectScope(true).run(...)` (see `js/stores/weather.js`).

## Map pitfalls (each one cost a debugging round)

- Never bind `:class` (or anything Vue patches) on the element Leaflet is mounted on; Vue rewrites `class` and erases Leaflet's own classes. Bind on the wrapper.
- Build the map view (`setView`/`fitBounds`) before creating layers; line widths depend on the current scale.
- Jumps to far places use `setView(..., { animate: false })`, not `flyTo`: after long animated jumps Leaflet keeps tile levels with huge pixel offsets and tiles end up misplaced.
- Geoman keeps options passed to `layer.pm.enable()` on the layer: after `draggable: false`, `enableLayerDrag()` silently does nothing unless `setOptions({ draggable: true })` comes first.
- Element layers must let clicks bubble to the map, otherwise drawing on top of existing shapes cannot place points.
- Element names go into map labels as text nodes, never as HTML strings (names can come from imported files).
- In a hidden browser tab (automation) `requestAnimationFrame` does not run, so Leaflet fade/zoom animations never finish, and `setTimeout` is throttled to about 1 s; that is not an app bug. For timings, yield with a `MessageChannel` and look at long tasks.

## Fixed decisions

Do not change these without asking the user.

- **No build step.** Native ES modules; Vue 3 browser ESM build with template compiler; components are `.js` modules with template strings (no `.vue` files, no TypeScript, no npm).
- **Vendored libraries only** (`vendor/`, see `vendor/README.md`): Vue, vue-router in hash mode, vue-i18n (via the import map in `index.html`), Leaflet 1.9 and Leaflet-Geoman (classic scripts, loaded on first map use), the UI font. No CDN requests at runtime. Do not add a dependency without asking.
- **State** in small stores built on Vue `reactive`; no Pinia.
- **Persistence** in `localStorage` only, through `js/services/storage.js`. Garden documents carry a `schemaVersion`; any change to the stored format needs a migration and must keep older exports importable.
- **Stored values are metric and language-neutral** (metres, kilograms, ISO dates). Unit conversion and formatting happen only at display and input.
- **Geometry is stored in local metres** relative to the garden origin, not as latitude/longitude. Only the map component converts to Leaflet coordinates.
- **Layering:** views/components → stores → `js/logic` and `js/services`. Modules in `js/logic` are pure (no Vue, DOM, storage or network) and are the unit-tested core: geometry, units, climate, hints, rotation, companions, migrations.
- **Hints are derived, never stored.** Only the user's decision per task (done/skipped) is stored, under a deterministic task key.
- **No hard-coded UI text.** Every string, including plant names and hint texts, comes from `js/i18n/` and is added to all five languages in the same change.
- **Colours and spacing only through the tokens** in `css/tokens.css`; every component must work in light and dark theme, on phone and desktop widths.
- **External requests** are limited to OpenStreetMap tiles, the aerial photo sources in `js/data/aerialSources.js` (only while that background is chosen), Nominatim place search (on submit only, max one per second) and the Open-Meteo forecast; everything else works offline. OSM tiles must not be stored for offline use (tile policy).
- Hosted on GitHub Pages as static files, so all paths are relative.
