# Decisions

Choices made for the remake, cited as `(D<n>)` in the design pages. Four are still open; the rest are settled.

## Open

**D11. Exchanging bucks for coins.** Not in the base game for now. Version 0.1 had an exchange and 1.6.6 removed it, but the live rate table still exists (11 level tiers, 60 to 800 coins per buck).
- (a) no exchange
- (b) a simple exchange screen in the base game
- (c) a mod, e.g. in the core mod pack

**D31. The 400-star cookbook.** The 12 live books hold 127 dishes, worth 381 stars. The last book holds 10 of them, so only 351 stars can be earned before it opens, but it needs 400. Players may have reached 400 with stars kept from retired or event dishes `[inferred]`.
- (a) keep 400; the book stays locked
- (b) lower it to 351 or less
- (c) keep 400 and make enough dishes outside the books cookable

**D32. Academy dishes in an offline game.** Live Academy dishes expired on real dates (the last in September 2012, about one per day). Taken literally, all of them are expired and cost 100 bucks each to revive. How the original listed a revived dish is `[unknown]`. Needed before the Academy is built (D1). These can be combined:
- (a) rotate them
- (b) add them all permanently
- (c) make them purchasable

**D33. Shipping the game's content.** The design pages describe the recipe, furniture, cookbook and level tables but don't include them in full. Not needed for the first playable version, which uses a handful of rows.
- (a) publish the original values as the base data pack
- (b) ship our own values, tuned to play like the original
- (c) ship our own values, and let players load original values they supply themselves

## Settled

| # | Topic | Decision |
|---|---|---|
| D1 | Academy | After v1, once the core game works and D32 is settled. Leave room for it. |
| D2 | Restaurants | v1 has one restaurant, designed so more can be added. Neighborhoods come next. |
| D3 | Chef Bucks and unlocks | As in the original. Bucks are earned in the game and never sold; mods may add ways to earn them. Slots are free at their level, and bucks unlock them early. Waiters cost what they did in the original. |
| D4 | Prize wheel and mystery box | After v1, on by default. The original costs, prizes and odds are known. |
| D5 | Social | Not in v1. Revisit later, possibly as mods: multiplayer through an external server, computer-run neighbors, or loading restaurants other players share. |
| D6 | Prep mini-game | A mod, planned for the core mod pack. Not in the base game. |
| D7 | Content | Everything known: 272 recipes, 12 cookbooks and 800 furniture items. Academy dishes follow D1. |
| D8 | Serving | Both tap and drag work; tap is the default. |
| D9 | Returning to the game | The original coins-earned popup, plus the spoiled-food popup. |
| D10 | Chef Bucks supply | Level-ups pay 1 buck each (263 in total). Mods can add more. |
| D12 | Spoilage | Kept: a dish spoils after twice its cook time, with a minimum of 1 hour. Bucks can recover it. |
| D13 | XP | Live recipe and furniture XP. |
| D14 | Customer caps | Live `peopleCaps`. `minPeople` is 2, the original's default, because the live config doesn't set it. |
| D15 | Furniture prices | Live prices. |
| D16 | Missing values | Never drop or switch off a system because a value is missing. Use an educated guess, labelled as one and kept as replaceable data. |
| D17 | Level-up pay | Every level crossed pays. |
| D18 | Config | A base pack plus ordered overlay packs. |
| D19 | News board | Replaces the original's live events and promotions. Maintainers post updates, and mods can post too. |
| D20 | Balances | One coin balance and one bucks balance. |
| D21 | Importing original saves | Not planned. The original kept saves on TinyCo's servers. |
| D22 | Saves | Local first, synced to a cloud when one is available. Settings live outside the save. Time away has no cap, with a light guard against turning the clock back. |
| D23 | Offline catch-up | With several restaurants, settle all of them fully. |
| D24 | New game | The live 6x8 starting room and layout, with 1,000 coins and 15 bucks until the real starting balances are known. |
| D25 | HUD counters | Display only, unless an exchange is added (D11). |
| D26 | Popup order | As in the original: a lower `modalPriority` is more important (medium confidence). |
| D27 | TinyCo's art and sound | The game never ships it, and the original files are never in the repo. Two exceptions, both credited to their owners: the original logo in the README, and screenshots of the remake using original art, in the README and progress book. |
| D28 | Art packs | The game ships its own art, starting from free asset sets. Other styles are alternative packs. |
| D29 | Which values to use | Live values first. Values built into 1.6.6, or guesses, only where there is no live value. |
| D30 | XP curve | Two live versions are known, labelled by the start of their checksums. Both ship and can be swapped. `7c1c48f1` is slower (level 10 at 38,500 XP) and `ae3178e1` is faster (8,350). Which was served last is `[unknown]`; the default is `ae3178e1` `[proposed]`. |
| D34 | Simulation and drawing | Kept completely separate. The simulation runs without a screen. |
| D35 | How it's drawn | PixiJS for the restaurant; web UI for menus, popups and counters. |
| D36 | Save files | One save open at a time (D50). The whole game exports to a single file, and players can swap, back up or edit those files freely. |
| D37 | Tools | TypeScript, Vite, Vitest, PixiJS and Preact. |
| D38 | Time | The simulation runs in fixed steps, 10 per second. Time away uses formulas, not replayed steps. |
| D39 | Module data | Plain JSON. Anyone can read it; only the module that owns it changes it. |
| D40 | Safe changes | Spending has one path, so a mod's checks can't be skipped. Anything with several steps checks everything before it changes anything. |
| D41 | Text | Always looked up by key, with one file per language in each pack. Mods may use plain text. |
| D42 | Packs | One pack can hold values, text and assets. Missing assets show a labelled block. |
| D43 | Turning mods on or off | Saves and reloads the game. |
| D44 | Hidden tab | `[proposed]` The game runs normally for 2 minutes (`secondsUntilAway`), then stops and counts as time away. When you come back, the restaurant starts empty and new customers arrive, as in the original. The original counted anything over 60 seconds. Reason: switching tabs is more casual than leaving a phone app. |
| D45 | Plates | The plates on customers' tables get a small module of their own, which customers, waiters and the player all ask. |
| D46 | Quirks | Copy the original's quirks, unless one punishes the player for something they can't see or copying it gains nothing. Three aren't copied: repeated popularity loss when the way out is blocked, idle waiters avoiding the last row and column, and waiters stuck waiting for food that ran out. Listed in `quirks.md`. |
| D47 | Waiters cleaning | `[proposed]` Waiters use their cleaning pictures while they clean. The original has the pictures but never shows them. Reason: players can see what the waiter is doing. |
| D48 | Where saves are stored | `localStorage`, as one JSON document. Reason: the save is small, and writing it finishes before the tab closes. It can be swapped for IndexedDB if mods need more than about 5 MB. |
| D49 | Food being carried or eaten | Goes back to the serving tables in the save. Reason: people aren't saved, so a refresh would lose food nobody has paid for yet. |
| D50 | Several saves | The device keeps several saves. The game opens the last one played, and a button in the game opens a menu to switch between them. Reason: most players have one save and shouldn't have to choose it each time. |
| D51 | Messages | One system shows every toast and popup. The game and mods both use it, and it announces events. Mods can also stop a message before it shows (D52). |
| D52 | Cancelling actions | Mods can cancel anything that happens in the game, through an event announced before it. Saving is the one exception, because blocking it could lose progress. Reason: what a mod does to the game is up to its maker. Each event is added when its action is built or next changed. |
