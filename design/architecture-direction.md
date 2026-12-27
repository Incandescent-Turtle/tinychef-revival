# Architecture direction (provisional)

Direction only; finalize against the spec. **Do not build any of this before the spec is reviewed.**

## Principles

- **The base game is a set of modules.** No privileged core; any module can be swapped.
- **Faithful base, mods for changes.** Personal tweaks (e.g. a daily spending cap, an investment system, "math homework earns coins") are mods.
- **Content vs mechanism.** JSON for data and tuning (recipes, levels, furniture, tunables, neighborhoods); TypeScript for logic (economy, cooking state machine, AI, saves, scheduling).
- **Agent-friendly.** Strict manifests, schema validation, and a headless test harness so AI coding agents can write and verify mods.

## Kernel (small)

Module loader (manifests, `requires`, load order), event bus, service registry, game clock (real time + fast-forward for offline catch-up), seeded deterministic RNG.

## Services and events

- **Services** own state and return decisions, e.g. `economy.canBuy(item) → { ok, reason, message }`, `economy.earn(amount, sourceTag)`. Versioned interfaces (`economy@1`).
- **Events** announce facts (`cookStarted`, `cookFinished`, `cookCancelled`, `dishServed`, `dayStarted`); veto events only where needed (`beforeSpend`). **Time events carry absolute timestamps** (`cookStarted.finishAt`) so notifications and catch-up work.
- **Service wrapping**: `registry.wrap(key, middleware, priority)` returns an unwrap handle; middleware `(args, next, ctx)` may short-circuit or modify args/result; deterministic ordering; only one mod may fully replace a method; a failing wrapper is skipped and logged.

## Mods

- Folder + `pack.json` manifest (`id`, `version`, `requires`, `wraps`, `listens`, `stateNamespace`, `config` schema). Validated with JSON Schema, including that runtime registrations match the declared ones.
- Mod state lives under `mods.<id>.*`; game state changes only through services.
- Two tiers: **JSON data packs** (safe anywhere; include a small declarative rule format with conditions and fixed actions `deny/modify/set/add/emit/log`) and **JS code mods** (compiled JS only; self-hosted/desktop builds, behind a trust prompt listing permissions).
- Declarative UI widgets in named slots with reactive bindings, so simple mods need no renderer code. One slot is the in-game news/updates board, which maintainers and mods post to (D19).
- Asset packs swap art/sound via a manifest (own art starting from free asset sets, variations as alternative packs; D28).
- SDK + CLI (`tcmod init/validate/test/dev/build/pack`) come after the game runs.

## Platform

- Web first, TypeScript, **PWA** (service-worker precache, offline play, update prompt). IndexedDB for local saves. Capacitor (mobile) / Electron or Tauri (desktop) wrappers only if needed.
- **Saves**: versioned JSON snapshot + timers + `lastSeenAt`; fast-forward on load. Local-first; syncs to a cloud when one is available, with revision checks and a "pick a save" conflict screen (no merge).
- **Hosting**: Firebase free tier (Hosting + Auth + Firestore) is the current plan; re-check quotas and pricing at build time.
- **Notifications** are an optional mod: a closed PWA cannot reliably schedule local alerts, so use in-app catch-up by default, with providers for Capacitor local notifications, `.ics` calendar export, or web push via a small external scheduler (iOS needs 16.4+ and a home-screen install).

## Code layout

```
src/kernel/    module loading, events, services, clock
src/modules/   the base game: cooking, economy, customers and so on
src/ui/        screens and HUD
mods/          example mods
```

Modules use each other only through services and events, never by importing each other's internals. The modding SDK and command line can become separate packages later, when modders need to install them without the game.
