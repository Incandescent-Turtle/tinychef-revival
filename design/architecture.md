# Architecture

How the game is built. The modules are listed in `modules.md`, and how mods work is in `modding.md`.

## Principles

- **The base game is a set of modules.** Any of them can be swapped, and mods use the same system.
- **Faithful base, mods for changes.** Changes to how the game plays are mods.
- **Values in JSON, rules in TypeScript.** Recipes, prices and levels are data; how cooking works is code.
- **The game and the drawing are separate.** See below.
- **Readable code.** Clear names, small functions and a simple structure, so anyone can follow how a system works. Working isn't enough.
- **Easy to test and extend**, by people and by AI coding agents.

## The big picture

```
 player ──> UI and drawing ──asks──> modules ──> each one's own data
                  ^                     │
                  └───── announces ─────┘
```

The player does something, and the UI asks a module to do it. The module decides, updates its data and announces what happened. The UI and other modules react.

## Simulation and drawing (D34, D35)

- The simulation is the modules and the kernel. It never draws, and it runs without a screen, so it can be tested on its own and reused to work out time away.
- PixiJS draws the restaurant. Web UI does the menus, popups and counters. Anything attached to a spot in the room, such as cooking bubbles or floating coins, is drawn in the restaurant.
- Neither changes the game directly; they only ask modules to.
- Dragging furniture from the shop into the room crosses from one to the other, so prototype it early.

## Kernel

The small core that everything runs on:
- **Loader**: reads each module's or mod's description, checks what it needs and starts them in order.
- **Events and services**: how modules talk to each other (below).
- **Clock**: fixed steps and real time (see "Time").
- **Random numbers** that can be repeated from a seed, so tests give the same result every time.
- **Data packs** (`01-data-formats.md`) and **saves** (`07-saves.md`). The kernel does the saving, but each module decides what goes in its section, and where saves are stored can be swapped.

## How modules talk

**Services: asking a module to do something.** The module owns its data and gives an answer.

```ts
economy.canBuy({ cost: 50, currency: "coins" })
// { ok: false, reason: "coins",
//   message: { key: "economy.notEnough", params: { currency: "coins" } } }

economy.earn({ amount: 25, source: "customer" })
// the source says where the coins came from
```

Every service function takes one object with named values. That's what wrappers receive as `args`, and what JSON rules read as `args.cost`.

**Refusals carry a text key**, not a sentence, and the UI turns it into words (see "Text and assets").

Services have versions (`economy@1`), so a mod can say which one it was written for.

**Events: announcing that something happened**, such as `cookFinished` or `dishPutOnServingTable`. Any module or mod can react. How they work, and the full list, are in `events.md`.

**Wrapping and replacing.** Mods can step in around a service, or take it over. Examples are in `modding.md`.

- Service functions are called through the registry, which runs any wrappers in order. Each one gets `(args, next, ctx)`.
- Order is by priority, then load order, so it's always the same.
- Only one mod may replace a given function or module.
- A wrapper that fails is skipped and logged. If it had already called `next`, that result is kept, so the original never runs twice.
- Turning a mod on or off saves the game and reloads it, so nothing has to be unhooked while the game runs.

Modules never import each other's internals.

## Data: anyone can read it, only its owner changes it (D39)

Each module keeps its data as plain JSON, so saving just means writing it out. The UI, mods and JSON rules can read any of it, such as `economy.coins`. Only the module that owns it can change it.

## Changing things safely (D40)

- **One path for spending.** `economy.spend` always asks `canBuy` first, through the registry, then announces `beforeSpend`, and only then takes the coins. A mod that wraps `canBuy` can't be bypassed.
- **Check first, change last.** Something with several steps, like buying a stove, makes every check before it changes anything, so it never stops halfway.

## Time (D38)

- The simulation runs in fixed steps, 10 per second. The drawing smooths the movement in between. The same start and the same inputs always give the same result.
- Timers, such as a dish cooking, store the real time they finish (`07-saves.md`).
- When the tab is hidden, the game runs normally for `secondsUntilAway`, then stops (D44). When the player comes back, the page reloads and the game starts from the save (`07-saves.md` §8).
- Time away is worked out with the formulas in `07-saves.md`, not by replaying every step.

## Text and assets (D41, D42)

A pack is a folder that can hold any mix of values, text and assets. The base game is the first pack; mods, languages and art styles stack on top, and later packs win.

```
my-pack/
  pack.json
  config/Recipes.json      values
  strings/en.json          text
  assets/manifest.json     asset ids and their files
  assets/dishes/...
```

**Text**
- Code uses keys, never sentences: `t("ui.levelup.title", { level: 5 })`.
- Content gets its keys from its id. Garlic Bread's name is `recipe.garlicbread.name`, so a language pack can translate it without touching the recipe.
- Mods can also write plain text. It works, but can't be translated.
- Missing text falls back to the plain text in the data, if there is any, then English, then the key itself.
- Plurals and number formats use what's built into the browser, not a library.

**Assets**
- Code uses asset ids, never file names (`09-audio-art.md`).
- A missing asset shows a labelled coloured block, so the game runs before the art exists.
- The UI, the room and people load up front. Dish art loads when it's first needed.

## Mods: technical details

- `pack.json` holds `id`, `version`, `requires`, `wraps`, `listens`, `stateNamespace` and a `config` schema. It's checked with JSON Schema, and what a mod does at runtime must match what it lists.
- Mod data is saved under `mods.<id>.*`.
- JSON rules are checked against a fixed schema too, and refused with the file and rule named if they don't match.
- JSON rules run through the same wrapping and events as code mods, so there is only one system to build and test.
- The command-line tool is `tcmod init/validate/test/dev/build/pack`.

## Tools (D37)

| Job | Tool |
|---|---|
| Language | TypeScript |
| Running and building | Vite |
| Tests | Vitest |
| Restaurant | PixiJS, with pixi-viewport for panning and zooming |
| Menus and popups | Preact |

## Platform

- **Web first**, as an installable app that works offline and asks before updating. A service worker keeps the app and its art on the device (`vite-plugin-pwa` can generate it).
- **Phone and desktop** versions can wrap the same code later if needed: Capacitor for phones, Electron or Tauri for desktop. In Electron, keep `nodeIntegration` off and `contextIsolation` on, because it runs other people's mods.
- **Hosting**: Firebase's free plan (hosting, sign-in and the Firestore database) is the plan, with no paid services needed. Check limits and prices before building on it: going over a free limit can switch that service off for the rest of the month, and running our own server code (Cloud Functions) needs a paid plan. Host only the game's own files there; player data goes in the database.
- **Notifications** are an optional mod. A closed web app can't reliably schedule its own alerts, so by default the game catches you up when you return. How it works:
  - It listens to `cookStarted` and `cookCancelled`, and calls `schedule({ id, fireAt, title, body })` or `cancel({ id })`.
  - Each reminder's id comes from the stove it's about, so a new one replaces the old one instead of doubling up.
  - It can send through a message in the game (default), phone notifications in a wrapped app, a calendar file, or web push. Web push needs a small server, and on iPhone the game must be installed to the home screen (iOS 16.4 or later).
  - A web push server gets only the reminder's id, where to send it, a time and a generic message such as "A dish is ready". It never sees save data.
  - The desktop version can notify while it's running.
  - Web push needs the `network` permission, so that part is a code mod.
  - It rebuilds its reminders each time the game loads, in case any were missed.

## Code layout

```
src/kernel/    loading, events, services, clock
src/modules/   the base game: kitchen, economy, customers and so on
src/saves/     the saved document, saving, loading and test starts
src/drawing/   draws the restaurant (PixiJS)
src/ui/        menus, popups and counters (Preact)
mods/          example mods
```

The modding toolkit can become a separate package later, when modders need to install it without the game.
