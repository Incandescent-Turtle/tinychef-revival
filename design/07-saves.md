# 07 Saves, load path and offline catch-up

A versioned local snapshot with absolute timestamps, settled on load. Saves are local first and sync to a cloud when one is available (D22).

**Building this? Start at section 8**, the plan for the first version.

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
| purchase, starting to cook a dish, putting a dish on a serving table | save immediately |
| other significant events (level-up, new restaurant, expansion, recipe learned, prize won) | save within 1 s, debounced |
| manual | "Save now" in settings; export |
| load / start | write nothing until first autosave, except after a migration, which backs up first |

Writes are atomic (write new record, flip pointer); keep the last 3 autosaves as rolling backups.

## 4. Schema version and migration [proposed]
- Each module and mod saves its own section, with its own version number, and updates only that section when its format changes. `schemaVersion` covers the overall file.
- `schemaVersion` integer starting at 1 (the original "1.6" is not reused).
- Newer than the app knows: refuse ("update the game"), never overwrite. Older: run migrations in order, each a pure tested function; back up first. [mirrors original]
- Content ids missing from loaded packs: keep entry flagged `missing`, hide furniture or show a placeholder, never delete, so putting a mod back restores its items.
- A damaged save, or one from a newer version, at boot: open the saves menu and say why it can't be loaded (section 8, D50).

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
- Local: `localStorage` (D48), holding the latest document. Backups, the active slot id, device id and last pushed revision are added when they're needed. Local store is source of truth; the game never waits for the network. One save is open at a time, and the store holds several (D50). Offer a backup before a mod is turned on (D36). [proposed]
- Export: download `.json` (optionally gzip) with header `{format: "tinychef-save", schemaVersion, savedAt, checksum}` plus the document; the checksum only spots damaged files: if it doesn't match, warn and let the player load it anyway, so edited saves work (D36). Import: validate and migrate, offer "replace slot" or "import as new slot", show level/coins/`savedAt` first, back up the replaced slot. [proposed]
- Restaurant snapshot (for a possible later local visit): separate export of one restaurant (layout, level, name), no currency or mastery. [proposed, later]
- The local store and the cloud store are separate, swappable services, so another cloud can be used later. [proposed]
- Cloud sync, when a cloud is available (D22): one document per slot with `revision`, `savedAt`, `deviceId`; push after save when online (throttled 60 s), pull on start and tab visible; push carries `baseRevision`, accepted only on match, checked in a single database transaction. Conflict: no merge; "Pick a save" screen (last played, level, coins, bucks, thumbnail, and the last 10 or so things done on each since they split); the other kept 30 days as backup; if cloud `lastSeenAt` is later and local has no unsynced changes, pull silently. [proposed]

## 7. Import of an original 1.6 save
Not planned (D21): the original kept saves on TinyCo's servers, so players are unlikely to have a file.

## 8. First version: build plan [proposed]
The parts of this page to build first, and how. Steps 1 to 4 and the first part of step 5 are built. The saves menu, the second part of step 5, is next. Where this differs from the sections above, follow this for the first version.

### Where the code is
| File | Job |
|---|---|
| `src/saves/gameDocument.ts` | what's in the document, its version, and building one for a new game |
| `src/saves/GameSaver.ts` | when to save, and collecting the sections from the modules |
| `src/saves/saveStorage.ts` | reading and writing `localStorage` |
| `src/saves/testStarts.ts` | `?start=` |
| `src/kernel/Clock.ts` | when a hidden game stops, and when to reload |
| `src/main.tsx` | connects them: loads the document, creates the modules from it, and saves on leaving |

What doesn't work yet:
- There's no menu to switch between saves or start another one, and a save that can't be loaded leaves a blank page, with the reason only in the console (step 5).
- Food being carried or eaten when the game saves is missing from the save (step 7).
- Time away earns nothing (step 8).

### One document
The game always starts from one plain JSON document. A saved game is one. A new game builds one by adding `room.json` and `newGame.json` together, still read with `loadJson`. The rest of the game doesn't care which it was.

```ts
{
  version: 1,
  saveId,
  name,                                             // newGame.json
  lastSeenAt,                                       // when the game last ran
  restaurant: { columns, rows, door, furniture },   // room.json
  kitchen:    { dishes, food },                     // empty in a new game
  economy:    { coins },                            // newGame.json
  popularity: { percent },                          // newGame.json
  waiters:    { count },                            // newGame.json
}
```

- Each module gets its own section when it's created, and gives it back when the game saves. Only that module knows what's inside.
- A dish on a stove saves its `recipeId`, `finishAt` and `isReady`. One that finished while the game was closed becomes ready on the first step. Saving `isReady` means a dish that was already ready isn't announced again.
- People aren't saved. They walk in again.
- Food being carried or eaten goes back to the serving tables, one serving each (D49): to a table with the same dish, or else an empty one. If there's neither, that serving is lost. Change only the document, not the running game, because the game also saves during play. Nobody has paid for this food yet, so it can't be paid for twice.
- Recipes, eating times and other pack values aren't saved, so changing them affects existing games. The layout is saved, so editing `room.json` only affects new games.

### Storage
- Each save's document goes in `localStorage` as one entry (D48). Only `saveStorage.ts` touches it. Loading is async, so another store can replace it without changing the rest of the game.
- One part collects the document from the modules, and another stores it. A cloud backup can then upload the same document.
- Save when the tab is hidden or closed, when the player starts cooking a dish or puts one on a serving table, and every 60 seconds.
- `lastSeenAt` is when the last step ran, not when the game was saved. Once a hidden game stops (D44), saving it again doesn't lose the coins earned while away.
- Never overwrite a save that's damaged or from a newer version. Open the saves menu instead.

### Several saves
The game keeps several saves on the device and opens the last one played (D50). Only storing them and opening the last one is built so far.

**Storage**
- Each save has its own `localStorage` entry, with its id in the key: `tinychef-save-<saveId>`. The menu finds saves by their keys, so there's no separate list that could stop matching them.
- One more entry, `tinychef-last-played`, holds the id of the last save played. A new game is stored straight away, so the id always has a save behind it.
- The document has a `saveId` and a `name`. The menu step also adds the name and version of the game that wrote it. That part is only shown to the player: two forks can both have a version 3 that means different things. `version` still decides whether a save can be read.
- The single save from step 4 isn't carried over, because the game isn't hosted yet.

**Opening the game**
1. No saves: start a new game.
2. Otherwise open the last save played, without asking.
3. If that save can't be loaded or is gone, open the saves menu and say why. Don't open a different save without asking.

**The saves menu**
- A button in the game opens it.
- It lists each save's name, coins, when it was last played and its version, with buttons to play, rename and delete it. There's also a button for a new game.
- A save that can't be loaded stays in the list with the reason, such as "Uses save version 3. This game reads up to version 1." It can still be deleted.
- Switching saves the open game, remembers the chosen save and reloads the page, so there's only one way to load a game.
- `GameSaver` keeps the open save's name and writes it with every save, so renaming the open save has to go through it. Changing only the stored document would be undone by the next save.
- The open save can't be deleted, because the page saves again as it closes. Switch to another save first.
- Plain HTML and a little CSS are enough for now.
- Importing and exporting saves, cloud saves, and choosing mods can be added here later.

**Finding damaged saves**
- Creating the modules fails if a section is missing. Catch that and open the menu.
- A missing number doesn't fail: the game would run with broken coins and then save them. So also check that `lastSeenAt`, the coins, the popularity and the waiter count are numbers.
- A bug in the game can look like a damaged save, so say that it "couldn't be loaded", log the error and never delete it automatically.
- A pack file that doesn't load isn't a problem with the save, so don't blame the save for it.

### Test starts
Only in development, `?start=no-waiters,full-kitchen` starts a new game and puts those files on top. They're in `public/dev/starts/`. Each file holds only the sections it changes, such as `{ "waiters": { "count": 0 } }`.

- A file replaces whole sections. If two files have the same section, the last one wins.
- A test start never saves, so it can't overwrite a real game. It doesn't change which save was played last either.
- Until the saves menu is built, to start a real game over, removing the save and refreshing isn't enough, because the page saves again as it closes. Open `/?start=no-waiters`, run `localStorage.removeItem("tinychef-last-played")` in the console, then open the normal address.

### Coins while away
There are only two ways to come back:
- **Before the hidden game stops** (D44): it kept running, so the player carries on where they are.
- **After it stops, or after a refresh:** the game loads from the save. Both use the same code, so nothing is special about a hidden tab.

After loading, use the formula in section 2, step 3. The starting room has 4 seats with tables, so it sells 4 / 30 servings a second, or 8 a minute. Then show the "While you were gone" popup (`08-ui-flow.md` §5.1).

After paying for the time away, set the document's `lastSeenAt` to now before creating `GameSaver`. It keeps the old time until the first step runs, so closing the page before then would pay for the same time twice.

### Steps, one commit each
1. Start the game from one document, including food already in the kitchen.
2. Test starts with `?start=`.
3. Save the game every 60 seconds, and when the player starts cooking a dish or puts one on a serving table. Load it after a refresh. A save that can't be read stops the game with an error in the console.
4. Save when the tab is hidden or closed. Coming back after the hidden game stops reloads the page.
5. Several saves and the saves menu, including saves that can't be loaded (D50). Three commits:
   1. Store several saves and open the last one played.
   2. The saves menu.
   3. Check for damaged saves, and open the menu when a save can't be loaded.
6. Messages: toasts and popups (D51, `08-ui-flow.md` §5.1), with `beforeShowMessage` as the first event that can be cancelled (D52).
7. Keep food that's being carried or eaten (D49).
8. Earn coins while away, with the "While you were gone" popup.
9. Test saves and the coins earned while away together.

### Later
- **Cloud backup** (D22): the game still saves on the device first. When the player is signed in and online, the same document is uploaded at most once a minute. It also needs the fields in section 6 for choosing between two devices.
- **Several restaurants** (D2): the document holds one for now. Move its sections into the `restaurants[]` list in section 5 when neighborhoods are built, and update existing saves.
- **Export and import**, in the saves menu, and keeping the last 3 autosaves of each save as backups.
- **Two tabs open at once:** with the same save open, each overwrites the other's progress, so an old tab can undo newer progress. Do this before the game is hosted. One idea is a tab id: each tab makes one when it loads and stores it with the save. Before saving, a tab checks that the stored id is still its own. If it isn't, a newer tab has taken over, so the old one stops, doesn't save and shows a message.
- **Playing in two tabs at once**, each with a different save. Refreshing a tab opens whichever save was opened last, so each tab would need to remember its own, perhaps in `sessionStorage`. How this should work in practice isn't decided.
- **Safari on iPhone:** a game added to the Home Screen has separate storage from the browser, so it starts from nothing. Export and import or a cloud backup would fix it.
- **Asking the browser to keep the save** with `navigator.storage.persist()`.
