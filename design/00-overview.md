# 00 Overview

Tiny Chef was a 2010 iOS game about running a restaurant. You cook dishes on real-time timers, from seconds to days, and set them out on serving tables. Waiters carry them to customers, customers pay, and you spend the coins on better recipes, furniture and a bigger room. The timers keep running while you're away, so leave a dish too long and it spoils.

These pages describe how the remake should work, based on how the original did. Start here, then open the page for the system you need (section 5). The rules are all in this folder; the full recipe, furniture and level tables are not published yet (D33).

"The original" means version 1.6.6, the last one we have. "Live" values are the ones its server sent to players, recovered from an old device's cache. They replace the values built into the app wherever both exist (D29).

Each rule says how sure we are of it:

| Tag | Meaning |
|---|---|
| `[original]` | how the original behaved |
| `[original, live]` | a value the original's server sent out |
| `[reported <source>]` | from a guide, review, video or post |
| `[inferred]` | worked out from evidence, not seen directly |
| `[unknown]` | an open question |
| `[placeholder]` | a guess filling in for an unknown value; kept as data, so it's easy to replace |
| `[proposed]` | our choice for the remake, with a short reason |
| `(D<n>)` | a decision, listed in `DECISIONS.md` |

## 1. v1 scope

| Item | v1 plan |
|---|---|
| Base game | Behaviour of 1.6.6 `[original]`, driven by data tables (page 01). One restaurant, designed to generalize; neighborhoods come next (D2). |
| Offline-first | Runs fully offline with local saves, syncs to a cloud when one is available (D22); never blocks on a network. |
| Content | 272 recipes, 12 cookbooks and 800 furniture items (D7), drawn with our own art (D28). How the full tables ship is open (D33). |
| Currencies | Coins plus Chef Bucks. Bucks are earned (level-ups by default, mods may add more) and never sold (D3, D10). No bucks-to-coins exchange for now (D11, open). |
| Slots | Original offers: free at their level or bucks to unlock early; waiters hired with coins or bucks (D3). |
| After v1 | Neighborhoods (D2), Academy (D1, D32), prize wheel and mystery box, on by default (D4). Social is revisited later, possibly as mods (D5). |
| Missing values | Never a reason to drop or switch off a system: use a labelled educated guess (D16). |
| Mods | Alternatives and additions, including the prep mini-game (D6); see the core mod pack in `roadmap.md`. |
| Out of scope | Real-money IAP, Tapjoy, ShareKit posting, analytics, push tokens, "More Games", the TinyCo account and Facebook backend. |

## 2. Core loop as the remake plays it

Each rule is `[original]` unless marked.

```
 1. Level / stars unlock recipes, cookbooks, slot offers
 2. Player starts a recipe at a free stove ........ pays cookCost (coins) or cookPremiumCost (bucks, premium dishes)
 3. Stove cooks for cookTime ...................... (instant cook / finish cost bucks)
 4. Dish finishes; spoils after spoilTime if left .. spoilTimeScaleFactor 2.0, minSpoilTimeSeconds 3600 (live)
 5. Player serves it to a serving table ........... +Recipe.xp (live), +1 mastery count, maybe a star
 6. Customers arrive: target = floor(customerCap * popularity / 100), at least minPeople (2)
 7. Customer takes a chair at a table, waits for food
 8. Waiter carries a serving to the customer
 9. Customer eats (16 s), pays servingPrice ....... +coins, +popularity (no XP, no tip)
10. Dirty plate is cleaned (waiter or player tap)
11. Coins / XP spent: furniture (+Furniture.xp), expansions, slots, recipes -> back to 1
    Failure branches: no seat / no table / no food / dirty table -> customer gives up, -popularity
```

Key rules in one place:
- XP comes from serving a dish (`Recipe.xp`) and from buying furniture (`Furniture.xp`), not from customer payment `[original]`. Values come from the live config `[original, live]`; see `02-economy.md` §3.
- Level-up pays 1 Chef Buck for every level crossed `[original]` (D17).
- Stoves, serving tables and waiters are limited by per-restaurant slot tiers, not directly by level `[original]`; offers can be unlocked early for bucks (D3).
- Cooking a recipe repeatedly earns up to 3 mastery stars; total stars unlock cookbooks `[original]`.
- A dish left on a stove spoils; recovery for bucks `[original]` (D12).
- Offline catch-up credits coins from food on serving tables `[original]`; details in `07-saves.md`.
- Customers never tip `[original]`.

## 3. Systems map

| System | What it is | Design page | v1 |
|---|---|---|---|
| Cooking | Stoves, cook timer, instant cook/finish, spoilage, recovery, trashing | 03 | yes |
| Serving | Serving tables, servings, quick sell, tap-to-serve and drag | 03, 04 | yes (D8) |
| Customers and staff | Customer AI, patience, seating, cleaning | 04 | yes |
| Waiters | Per-restaurant `waiterCount`; hiring through slot offers | 04, 05 | yes (D3) |
| Popularity | Clamped meter driving arrival target; `peopleCaps` per restaurant index | 04 | yes (D14) |
| Economy and levels | Coins, Chef Bucks, XP, levels, spend rules | 02 | yes |
| Restaurant and decor | Isometric grid, furniture classes, shop, expansions, sell | 05 | yes (start room D24) |
| Slots | Stove, serving-table, waiter, restaurant offers | 05, 04, 03 | yes (D3) |
| Several restaurants | Map picker, per-restaurant state | 05, 07 | after v1 (D2) |
| Cookbooks and mastery | Books by total stars, 3 stars per recipe | 03 | yes |
| Academy | Daily timed recipes, gate `level >= 3` | 03 | after v1 (D1) |
| Prize wheel, mystery box | Bucks-priced chance features | 02, 05 | after v1, on by default (D4) |
| Social | Tips, friends, visiting | 06 | out, revisit later (D5) |
| Tutorial and UI | HUD, modals, priority queue, tutorial | 08 | yes |
| Config and saves | Packs, overlay merge, local save | 01, 06, 07 | yes (D18) |
| Audio and art | Asset ids, pack manifest, own assets | 09 | yes |

## 4. Glossary

| Term | Meaning |
|---|---|
| Coins | Regular currency. Earned by serving customers and selling; spent on recipes, furniture, expansions, slots. |
| Chef Bucks ("bucks") | Premium currency. One balance each for coins and bucks `[proposed]` (D20). |
| XP, Level | Running XP total; level from the XP curve (D13, D30); gates recipes, furniture, expansions and slot offers; pays 1 buck per level crossed. |
| Popularity | Number from 30 to 100 per restaurant, starting at 69.29 in a new game; raises the customer target. Gain per paid meal, loss per give-up, scaled by `50 / customerCap`. |
| customerCap | Per-restaurant customer cap from the level table (D14). `minPeople` default 2. |
| Slot / offer | A purchasable cap raise: stove slot, serving-table slot, waiter, restaurant. Caps are saved per restaurant. |
| Servings | Portions per finished dish; each customer eats one. |
| Serving table | Furniture that holds servings for waiters. Our term everywhere. |
| Tap to serve | Tapping a finished dish opens a dialog to send it to a serving table; drag also works (D8). |
| Stove states | empty, cooking, done, spoiled. |
| Spoilage / recovery | A dish left on a stove spoils after `spoilTime`; recover for bucks. |
| Mastery stars | 0-3 per recipe from the cook counter against `masteryCounts`; total stars unlock cookbooks. |
| Cookbook | Named recipe group unlocked by total stars. |
| Expansion | Purchasable bigger room, in order, level-gated. |
| Luxury | Furniture field shown in UI only; no gameplay effect. |
| Tile | One isometric cell, 80x40 px diamond; indices 1..mapSize, 0 is the wall line. |
| Data pack / overlay | Ordered JSON folders merged over the base pack (page 01 §4). |
| Asset id | Stable id (`dish.friedchicken.stovebad`) that data and mods use instead of file names (page 09). |
| Live config | The settings the original's server sent to players, recovered from an old device's cache (`filesCache`). |

## 5. Index of design pages

| Page | Contents |
|---|---|
| `00-overview.md` | this page |
| `01-data-formats.md` | data-pack format, tables and fields, overlay mechanism, placeholder tables |
| `02-economy.md` | coins, bucks, XP, levels, slots |
| `03-cooking.md` | stoves, timers, spoilage, mastery, cookbooks, Academy |
| `04-customers-staff.md` | arrivals, popularity, patience, seating, waiters, cleaning |
| `05-restaurant.md` | grid, placement, expansions, decor, slots, neighborhoods |
| `06-social-server.md` | what replaces the server; social features |
| `07-saves.md` | save format, offline catch-up |
| `08-ui-flow.md` | screens, modals, tutorial |
| `09-audio-art.md` | asset ids, pack manifest, own art and audio |
| `quirks.md` | odd things the original does, and whether we copy them |
| `DECISIONS.md` | decisions, settled and open |
| `modules.md` | the parts the game is built from, and what each looks after (draft) |
| `events.md` | how events work, and the list of them (draft) |
| `modding.md` | what mods can do: hooking, cancelling, wrapping, replacing and JSON rules (draft) |
| `architecture.md` | how the code is organised, how modules talk, tools |
| `roadmap.md` | what is done, next and later |
