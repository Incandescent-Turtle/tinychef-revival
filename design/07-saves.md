# 07 Saves, load path and offline catch-up

A versioned local snapshot with absolute timestamps, settled on load. Saves are local first and sync to a cloud when one is available (D22).

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Principles
- One JSON document plus metadata; human-readable, versioned, schema-validated on load. [proposed]
- Every timed thing stores an absolute wall-clock timestamp (UTC ms): `timerRemaining` becomes `finishAt`. Catch-up is `now - lastSeenAt`. [proposed] reason: no drift while closed.
- `lastSeenAt` is written on every save and on suspend, and is the only value used to work out time away (`savedAt` is just for display); replaces the server's `time_slept`. [proposed]
- State changes only through services; mods store data under `mods.<id>.*`; unknown mod namespaces are preserved and written back. [proposed]
- Derived data (unlocks, shop locks, door, floor grid, chair pairing, people) is not saved. [original]
- Unknown keys tolerated, missing keys take defaults from `NewGame`; additive fields need no version bump. [original]

## 2. Fast-forward on load
`dt = max(0, now - lastSeenAt)`; clock rollback gives dt = 0 (light rollback guard, D22).
1. Run offline settle when `dt > 60 s` or on every cold load. [original]
2. Per restaurant, settle every restaurant fully in one pass (D23; original did active first, others in chunks). Stoves loop transitions until `dt` is consumed: cooking past `finishAt` becomes done, and `finishAt` is then set to the moment it will spoil (cook end + `spoilTime`); done past that `finishAt` becomes spoiled; cleaning completes. `spoilTime` is added once, never again on load. Spoilage while away is kept. [original; proposed for multi-restaurant]
3. Serving tables then sell down as in the original: servings S, rate = `min(pairedChairs, customerCap) / averageVisitTime` (30 s live), `runsOut = S / rate`; if `dt >= runsOut` cash out all tables, else each in proportion `dt / runsOut`; each portion pays `servingPrice` coins and no XP; no give-ups, no table spoilage, no tips. Stoves settle first (nothing moves stove to table unattended). [original]
4. `dt` not capped by default; config `Offline.maxAwaySeconds` (default none) lets a mod cap it (D22). [proposed]
5. People cleared on load; waiters respawn from saved `waiterCount`; popularity restored. [original]
6. Level changes during away queue the level-up splash; rewards come from the normal XP service. [original]
7. Coins-earned welcome-back modal when coins or bucks rose during catch-up, plus the spoiled-food modal if dishes spoiled (D9). [original]
8. Time-limited features (Academy sessions, seasonal items, wheel timers) use absolute `expiresAt` evaluated at load with the same `now`; device clock replaces the server clock. [proposed]

## 3. Save triggers [proposed]
| Trigger | Action |
|---|---|
| every 60 s while playing | autosave to the local store (original: same 60 s timer) |
| tab/app hidden (`visibilitychange` hidden, `pagehide`) | immediate save, write `lastSeenAt` |
| purchase, starting a cook, serving a dish | save immediately |
| other significant events (level-up, new restaurant, expansion, recipe learned, prize won) | save within 1 s, debounced |
| manual | "Save now" in settings; export |
| load / start | write nothing until first autosave, except after a migration, which backs up first |

Writes are atomic (write new record, flip pointer); keep the last 3 autosaves as rolling backups.

## 4. Schema version and migration [proposed]
- Each module and mod saves its own section, with its own version number, and updates only that section when its format changes. `schemaVersion` covers the overall file.
- `schemaVersion` integer starting at 1 (the original "1.6" is not reused).
- Newer than the app knows: refuse ("update the game"), never overwrite. Older: run migrations in order, each a pure tested function; back up first. [mirrors original]
- Content ids missing from loaded packs: keep entry flagged `missing`, hide furniture or show a placeholder, never delete, so putting a mod back restores its items.
- Corrupt or unknown save at boot: error modal with Export save / Start new game.

## 5. Schema outline (fields only) [proposed]
Top level: `schemaVersion`, `saveId`, `createdAt`, `savedAt`, `lastSeenAt`, `revision` (cloud counter), `appVersion`, `packs`, `name`, `player`, `restaurants[]`, `mastery`, `flags`, `academy`, `prizes`, `social`, `mods`. Settings are stored separately (below).
- `player`: `coins`, `bucks`, `xp`, `level`, `counters`, `restaurantSlotsUnlocked`. One balance per currency (D20).
- `restaurants[i]` (real array; one entry in v1, D2): `id`, `neighborhoodId`, `name`, `mapSize` [x,y], `popularity`, `wall`, `floor` (furniture-style entries with `furnitureId`), `furniture[]`, `waiterCount`, `maxNumberOfStoves`, `maxNumberOfServingTables`. [original key set]
- `furniture[]` item: `id` (unique to that item and never reused, so events, reminders and mods can refer to one particular stove or table), `kind` (stove, table, chair, servingTable, decoration, wallDecoration), `furnitureId`, `x`, `y`, `angle`, `pricePaid`, `bucksPaid`, `activity` (optional).
- `activity`: stove has `status` (0-6), `recipeId`, `finishAt` (cook end, spoil end or clean end); serving table has `status`, `recipeId`, `servings`, `finishAt` (clean end when dirty).
- `mastery`: `totalStars`, `serveCounts`, `academyCounts`, `learnedAcademyRecipes[]`, `sessionAcademyRecipes[]` (with `expiresAt`), `unlockedCookbooks[]` (cached; rebuilt anyway). Academy fields only when Academy is enabled (after v1, D1).
- `academy`: `currentOffer` {`recipeId`, `startedAt`, `expiresAt`, `cooksDone`}, `history[]`; only when enabled.
- `prizes`: `inventory[]`, `winCounts`, `progress` (wheel id to won prize ids), `ownedItems`; empty until the wheel and box are built (D4).
- `flags`: `tutorialDone`, `tutorialStep`, `seenIntro[]`, `welcomeBackShownAt`.
- `social`: empty object in v1; reserved (page 06 section 5).
- Not in the save: `settings` (volumes, notification opt-ins, language), stored separately so a cloud pull does not change them (D22).
- `mods`: map of `<modId>` to state.
- Not saved: people, AI state, door, floor grid, chair pairing, shop lock state, derived unlocks, `foodRunsOutSeconds`.

## 6. Storage, export/import, cloud
- Local: IndexedDB, `saves` store (per slot: latest document plus backups) and `meta` store (active slot id, device id, last pushed revision). Local store is source of truth; the game never waits for the network. One active save in v1; the store allows several. Offer a backup before a mod is turned on (D36). [proposed]
- Export: download `.json` (optionally gzip) with header `{format: "tinychef-save", schemaVersion, savedAt, checksum}` plus the document; the checksum only spots damaged files: if it doesn't match, warn and let the player load it anyway, so edited saves work (D36). Import: validate and migrate, offer "replace slot" or "import as new slot", show level/coins/`savedAt` first, back up the replaced slot. [proposed]
- Restaurant snapshot (for a possible later local visit): separate export of one restaurant (layout, level, name), no currency or mastery. [proposed, later]
- The local store and the cloud store are separate, swappable services, so another cloud can be used later. [proposed]
- Cloud sync, when a cloud is available (D22): one document per slot with `revision`, `savedAt`, `deviceId`; push after save when online (throttled 60 s), pull on start and tab visible; push carries `baseRevision`, accepted only on match, checked in a single database transaction. Conflict: no merge; "Pick a save" screen (last played, level, coins, bucks, thumbnail, and the last 10 or so things done on each since they split); the other kept 30 days as backup; if cloud `lastSeenAt` is later and local has no unsynced changes, pull silently. [proposed]

## 7. Import of an original 1.6 save
Not planned (D21): the original kept saves on TinyCo's servers, so players are unlikely to have a file.
