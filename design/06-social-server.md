# 06 Local-first services, config loading, cloud sync, social

The remake has no game server. Config, saves, new-game state, clock and tutorial flag come from a local module with a stable interface, so the game never knows whether data came from disk or a cloud.

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Service table
| Service | Original | Remake |
|---|---|---|
| Config | live `config` + `configFiles`, checksummed cache [original] | Data tables (cached device values, bundled 1.6.6 where the cache has nothing; D29) plus overlay packs (section 2). No network, no checksum purge. |
| Values missing from bundle | server config [original] | Each gets a default in its owning design page's data table, using the original default where sensible. A later overlay replaces it. No value at all: an educated guess, labelled and kept as data; a missing key never switches a system off (D16). [placeholder] |
| New-game template | server-made default save [original] | Data file `NewGame` (values in page 02/05). "Reset game" rebuilds from it. [proposed] |
| Save store | server [original] | Local store, page 07. [proposed] |
| Time away | server `time_slept` [unknown in original] | Local `now - lastSeenAt`. [proposed] |
| Server clock | `Server.UtcTimeStamp` + seconds since launch [original] | Device clock for timed events (seasonal, Academy expiry); a config overlay may pin a date for testing. [proposed] |
| Purchased currency | server-validated IAP | none (page 02). [proposed] |
| Tutorial flag | sent by the server at login | `flags.tutorialDone` in the save. [proposed] |
| Force/soft upgrade | save version too new; `Upgrade.*` [original] | Refuse a save with a newer schema, never overwrite it. No soft-upgrade alert. [proposed] |
| Downloads | needed/wanted files, `FileDownloadConfig` [original] | Content packs installed explicitly; no silent downloads. Service worker precaches the base app. [proposed] |
| Tracking | server analytics | None by default; optional local event log mod; nothing leaves the device. [proposed] |
| Splash, featured offers, live-ops | server-driven | Dropped. An in-game news/updates board instead: maintainers post game updates and mods can post to it (D19). |
| Social | server | section 5 |

## 2. Config and overlay loading [proposed]
- Config is a tree read by dotted key path (`A.B.C`), as in the original. [original]
- Layers, lowest to highest: base game data, then each enabled overlay/mod pack in load order. Merge key by key, later wins. Dictionaries merge recursively, arrays replace wholesale, `""` or null deletes a key. [original; merge semantics inferred there]
- Overlay forms: a pack file, an inline dictionary, or an update list (the original's three override paths: `configTree` file, `adHocConfigs`, `configQueueUpdates`). Pack model (D18).
- A missing config-only key uses its default or a labelled educated guess (D16). Config-only key families (not bundled in any build): `Neighborhoods`, `NeighborhoodConfig.*`, `NeighborhoodSlotOffers`, `StoveSlots`, `ServingTableSlots`, `AcademyConfig.*`, `AcademyRecipes`, `PrizeWheel*`, `MysteryBoxLoot`, `SocialLevel`, `SocialTinyChef.*`, `Social.*`, `WorldMap.*`, `Settings.*`, `Upgrade.*`, `SplashMessage.*`, `Server.UtcTimeStamp`, `Level.peopleCaps`. [placeholder]
- `Social.enabled` defaults false when missing. [original]

### 2.1 Cached original config
A cached copy of the original config (the files an old device keeps in `Library/Caches/filesCache/`) converts to ordinary overlays: one per config file, in the original layer order, with queued updates at the bottom. Its values replace placeholders. Same mechanism as mods, no special code path. [proposed]

## 3. Cloud sync (D22)
A thin service (Firebase free tier is the current plan, re-check at build time) storing one save document per account with a revision counter. Details in page 07 section 6. The game works fully with it disabled or unreachable; a connection error is never a blocking modal.

## 4. Out of scope
A stand-in server for the original app: not planned.

## 5. Social (not in v1; D5)
Original: TinyID accounts, friends, community, news feed, visiting a read-only copy of another save, and a daily tip jar paying coins plus a social-XP track; gated by `Social.enabled` and a live server. Customers never tip. [original]
v1 builds none of it and shows no HUD social or tip buttons. Reserved: save field `social` (empty object; `socialXp`, `socialLevel`, `tipping` inside when enabled) and config key `Social.enabled` (page 07).
To revisit later, possibly as mods: multiplayer through an external server, NPC neighbors, loading in restaurants that other players share. Original tip numbers: 25 coins per tip, 50 tips given and 20 received per day, 229 social levels [original, live].
