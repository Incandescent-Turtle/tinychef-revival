# 03 Cooking: stoves, timers, serving tables, mastery, cookbooks, Academy

Stoves, timers, serving tables, mastery stars, cookbooks, slot caps, Academy. Money and XP rules: `02-economy.md`; customers and waiters: `04-customers-staff.md`; save shape: `07-saves.md`.

Baseline: the original game, build 1.6.6. Rules are the original's unless marked; tags as in `00-overview.md`.

## 1. Loop [original]

1. Tap an empty stove, pick a cookbook then a recipe, pay. The stove starts the cook timer.
2. Timer ends: dish done, spoil timer runs. Too long: spoiled (recoverable for bucks, section 4.1).
3. Tap a done stove, "serve", tap a highlighted serving table. Table gains `servings` portions, player gains `Recipe.xp`, recipe mastery +1, stove becomes dirty.
4. Tap the dirty stove: `cleaningTime` (1 s) clean, then empty.
5. Waiters carry one portion at a time to seated customers. Each portion eaten pays `servingPrice` coins. Coins only, no XP.

## 2. Data tables

### 2.1 `Recipes` [original]
Fields: `recipeID, name, unlockedAtLevel, imageName, servingPrice, servings, cookCost, cookPremiumCost, instantFinishPremiumCost, instantCookPremiumCost, cookTime (integer seconds), masteryCounts`. Config-only extra columns: `xp`, `spoilTime`, `recoveryPremiumCost`, `instantCookRegularCost`, `instantFinishRegularCost` (all `[placeholder]`, section 3). Dishes with `cookPremiumCost > 0` are started with bucks: 7 of the 29 bundled rows, 113 of the 272 live ones. In every other row `instantCookPremiumCost` equals `instantFinishPremiumCost`. `cookTime` may also be a string `S`, `M:S`, `H:M:S` (fold `acc*60+part`) [original].

The base pack ships all 272 recipes of the live table with its prices, times, levels and `xp` `[original, live]` (D7, D29); e.g. Spaghetti cooks in 12 s live, not 180 s. For orientation, the 29 launch recipes with their bundled 1.6.6 values (superseded by the live rows) [original]; the field facts above and notes below describe these 29. cost = `cookCost` coins, time = `cookTime` s, sv = `servings`, price = `servingPrice`, inst = `instantFinishPremiumCost` bucks:

| recipeID | L | cost | time | sv | price | inst | mastery |
|---|---|---|---|---|---|---|---|
| spaghetti | 1 | 0 | 180 | 10 | 1 | 1 | 1,4,10 |
| hotdogs | 2 | 5 | 600 | 25 | 1 | 1 | 1,4,10 |
| hamburger | 1 | 25 | 3600 | 130 | 1 | 2 | 1,4,10 |
| macandcheese | 3 | 75 | 14400 | 400 | 1 | 6 | 1,4,10 |
| fishandchips | 4 | 100 | 28800 | 700 | 1 | 10 | 1,4,10 |
| meatloaf | 5 | 250 | 64800 | 1400 | 1 | 21 | 1,4,10 |
| roastchicken | 6 | 450 | 86400 | 1800 | 1 | 28 | 1,4,10 |
| chocolatecake | 1 | 0 | 3600 | 1600 | 2 | 8 | 1,4,10 |
| friedchicken | 1 | 0 | 300 | 175 | 2 | 2 | 2,4,10 |
| beeftacos | 1 | 90 | 7200 | 160 | 2 | 3 | 2,6,14 |
| chickenparm | 12 | 50 | 2700 | 70 | 2 | 2 | 2,6,14 |
| cheeseravioli | 10 | 200 | 21600 | 400 | 2 | 8 | 2,6,14 |
| eggsbenedict | 9 | 25 | 300 | 25 | 2 | 1 | 2,6,14 |
| potroast | 8 | 375 | 43200 | 700 | 2 | 15 | 2,6,14 |
| lasagna | 11 | 700 | 86400 | 1200 | 2 | 28 | 2,6,14 |
| roastedturkeyveggies | 7 | 1050 | 172800 | 1950 | 2 | 55 | 2,6,14 |
| crabcake | 1 | 0 | 1800 | 600 | 4 | 6 | 2,6,14 |
| angelfoodcake | 1 | 0 | 14400 | 3500 | 4 | 33 | 2,6,14 |
| pulledporksandwich | 13 | 1775 | 259200 | 2050 | 3 | 82 | 3,9,21 |
| chickenfettuccini | 18 | 900 | 129600 | 1175 | 3 | 42 | 3,9,21 |
| bbqribs | 16 | 350 | 10800 | 275 | 3 | 5 | 3,9,21 |
| shrimpscampi | 15 | 725 | 86400 | 975 | 3 | 29 | 3,9,21 |
| classicsteak | 19 | 450 | 28800 | 525 | 3 | 11 | 3,9,21 |
| caesarsalad | 1 | 165 | 1800 | 95 | 3 | 2 | 3,9,21 |
| veggieburrito | 14 | 225 | 5400 | 170 | 3 | 3 | 3,9,21 |
| falafelpita | 17 | 345 | 21600 | 425 | 3 | 9 | 3,9,21 |
| pigsinblankets | 1 | 0 | 7200 | 2000 | 6 | 27 | 3,9,21 |
| turducken | 1 | 0 | 21600 | 4325 | 6 | 59 | 3,9,21 |
| chocolatesouffle | 1 | 0 | 86400 | 9250 | 6 | 136 | 3,9,21 |

- Cookbook order of display is the cookbook's `recipeIDs`, not the recipe table [original].
- Eight recipes have `cookCost` 0. Seven of them are started with bucks (chocolatecake 6, friedchicken 3, crabcake 5, angelfoodcake 17, pigsinblankets 15, turducken 29, chocolatesouffle 59); spaghetti is free. All eight unlock at level 1, so the stars their cookbook needs are the only other gate.
- Unknown `recipeID` in a save: skip or flag the item with a log entry, never guess a default recipe. `[proposed]` Reason: the original's default-recipe fallback was a latent bug [original].
- Dishes added by packs are rows with the same schema.

### 2.2 `GameLogicParameters` (cooking keys) [original]
| key | default | note |
|---|---|---|
| `cleaningTime` | 1.0 s (live; bundled 2) | stove and plate clean |
| `eatingTime` | 15.0 s | `[proposed]` wired as the eating duration (the original hardcoded 15 and ignored the key; same result) |
| `averageVisitTime` | 30.0 s (live; bundled 24) | offline sales rate |
| `spoilTimeScaleFactor` | 2.0 | `[original, live]`; same as the 0.1 rule (D12) |
| `minSpoilTimeSeconds` | 3600 | `[original, live]` (D12) |

### 2.3 `Cookbooks` [original]
Fields `name, icon, lockedIcon, perspectiveIcon, starsToUnlock, recipeIDs`. All 12 live books ship (D7): 127 dishes, thresholds 0 to 400 stars, starting Kitchen Basics (0), Family Favorites (12), Delicious Dishes (30) `[original, live]`. Only 381 stars are obtainable, so the last book does not open as is (D31, open). Book gating is by stars only; the book's `unlockedAtLevel` is not read. Seasonal books are optional content-pack rows with an optional date window `[proposed]`.

## 3. Derived values [original]

- `spoilTime = Recipes.spoilTime` if > 0, else `max(cookTime * spoilTimeScaleFactor, minSpoilTimeSeconds)`. Per-recipe `spoilTime` column is empty (no live recipe has one).
- Instant-finish price: `max(1, ceil(base * timeRemaining / cookTime))`, `base = instantFinishPremiumCost` bucks if > 0, else `instantFinishRegularCost` coins (default 0, unused while every recipe has a bucks price) `[placeholder]`.
- Time display: short form below 60 s "Ns", below 60 min "Nm", else "Nh"; long form "N second(s)", "N minute(s)", "N.d hour(s)" (decimal = remaining minutes / 6) [original, 0.1].

## 4. Stove state machine [original]

Per stove: `recipeID`, `status`, `timerRemaining` (float seconds). No prep status in the core.

| status | name | timer | overlay | on tap |
|---|---|---|---|---|
| 0 | empty | none | none | open cookbook chooser |
| 2 | cooking | counts down from `cookTime` | `-stovehalf` | stove info (instant finish, trash) |
| 3 | done | counts down from `spoilTime` | `-stove` | tap-to-serve dialog |
| 4 | spoiled | none | `-stovebad` | spoiled-dish dialog: recover for bucks, or trash |
| 5 | dirty | none | none | clean (to 6) |
| 6 | cleaning | counts down from `cleaningTime` | none | none |

Status 1 is reserved (original 0.1 prep step, never entered in 1.6.6); keep the number free.

| from | event | to | effects |
|---|---|---|---|
| 0 | recipe chosen and paid | 2 | timer = `cookTime`; sound "recipeCooked" |
| 0 | instant cook paid | 2, then 3 next tick | timer = 0 |
| 2 | timer < 0 | 3 | timer += `spoilTime`; event "recipeDone" |
| 2 | instant finish paid | 3 next tick | timer = 0 |
| 3 | timer < 0 | 4 | spoiled |
| 3 | served to a table | 5 | recipe cleared; portions, XP, mastery +1 |
| 4 | recovery paid | 3 | spoil timer reset to a full `spoilTime` |
| 4, 5 | tap / trash | 6 | timer = `cleaningTime`; recipe cleared; event "tapClean" |
| 2 | trash in stove info | 6 | no refund |
| 3 | trash in the serve dialog | 5 | no refund; the stove still needs cleaning |
| 6 | timer < 0 | 0 | free |

- Only statuses 2, 3, 6 run timers. Save per stove: `recipeID, status, timerRemaining`.
- Time step: `tick(dt)` loops transitions until `dt` is consumed, carrying overshoot into the next timer (cooking, done, spoiled in one call). `[proposed]` Reason: the original did one transition per call and the next frame finished the job; looping makes a single offline catch-up correct.
- Serving-table piles never spoil; only stoves do [original].

### 4.1 Spoiled-dish recovery [original]
- Price: `Recipes.recoveryPremiumCost` bucks if non-zero, else `max(1, floor(instantCookPremiumCost / 3))` (the code fallback, no config needed). Spent with `earnsXP = 0`. Kept (D12).
- Single recovery: dialog "Your <dish> went bad", restore (pay, status 3, timer reset to a full spoil time) or trash.
- Batch recovery: when loading a restaurant with at least one spoiled stove, once per session per restaurant, show "N dish(es) spoiled!" listing them; recovering sums the prices into one bucks charge and resets each to status 3. `[proposed]` The remake also uses this as the spoilage notice after offline catch-up.
- Not-yet-learned Academy dishes use `academyRecoveryPremiumCost` (section 10).

### 4.2 Tap to serve [original]
Tapping a done stove opens a dialog: dish name, thumbnail, "spoils in" time, trash button, "serve" button. Serve highlights the valid tables (empty, or same recipe and not a dirty plate) and the player taps one; none valid opens the "Full serving tables" dialog. The 0.1 drag-to-table flow is also supported; tap is the default (D8).

## 5. Choosing a recipe and paying [original]

- Flow: empty stove, cookbook chooser (Academy book first when enabled and gated), recipe chooser in `recipeIDs` order.
- Cookbook unlocked iff `starsToUnlock <= totalStarsEarned`; locked shows locked icon and a disabled button; header shows `totalStarsEarned`.
- Recipe cell: if `player.level < unlockedAtLevel` show "Unlocks at Level N". Otherwise name, thumbnail, cook time, cost, servings, stars progress "N/M STARS EARNED", "Cook Nx to Earn <ordinal> Star", and two buttons: prepare (coins) and prepare instantly (bucks). Both level and cookbook gates apply.
- Prepare: if `cookPremiumCost >= 1` charge that many bucks, else `cookCost` coins. Not affordable: no state change, show the "not enough" prompt with the shortfall. On success status 2, timer = `cookTime`. No XP for the spend.
- Instant cook: charge `instantCookPremiumCost` bucks if > 0, else `instantCookRegularCost` coins (default 0, unused). `cookCost` is not added: the instant price is the whole price. Timer = 0, done next tick. `[original]`
- Instant finish: only status 2; charge the pro-rated price (section 3); timer = 0.

## 6. Serving and serving-table food [original]

- Serve: candidate tables are empty, or hold the same recipe and are not a dirty plate. On success: table adds `servings` portions (new pile, or add to the same recipe's pile); player XP += `Recipes.xp`; `addMasteryCount`; stove to 5; event "recipeServed". If none fits the dish waits on the stove with its spoil timer running.
- `Recipes.xp` comes from the live table `[original, live]`; a row with no value defaults to the gross (`servings * servingPrice`), tagged `source: invented` (D13).
- One recipe per table, no cap on portions. Pile fields: `recipe`, `servings` (float), `status` (1 dirty plate, 2 cleaning, 3 food). A waiter takes one portion (needs `servings >= 1`); the pile looks the same until it runs out (only a customer's plate has a half-eaten image); at 0 it becomes a dirty plate. Waiters don't clean serving tables. Dirty plate: tap, `cleaningTime` clean, table empty. Tapping a pile shows name, servings left, price per serving, and a trash button (discard after the clean, no refund).
- Eating: portion loses `dt / eatingTime` per tick; when empty the customer pays `servingPrice` coins (coins only, no XP) and popularity rises (see `04-customers-staff.md`).
- Quick sell (bucks): whole pile for coins `servings * servingPrice`; bucks cost 1 if value < 100, else `floor(value / 50)`; grants the item's XP, clears the pile. Detail in `02-economy.md`.
- The "servings combined" dialog is never shown in the original; merging is silent.

## 7. Cookbooks and mastery [original]

- Counter `serveCountsByRecipe[recipeID]` and integer `totalStarsEarned` on the player. Counter +1 per dish served to a table (not per portion, not on cook start or spoil).
- `masteryCounts` are cumulative thresholds; `stars(recipe) = count of thresholds <= counter` (derived, not stored). Progress bar `(count - prev) / (next - prev)`; at 3 stars show "full mastery".
- Star award: star k when `previousCount < masteryCounts[k] <= newCount`, one `totalStarsEarned` per threshold crossed `[proposed]`. Reason: original tested `==`; same result in normal play, safe for mods that change counters by more than 1.
- Cookbook unlock popup: when `previousTotal < starsToUnlock <= newTotal` `[proposed]` (original: `==`). Popup order: unlock first, then earned-stars popup (3 star icons, name, thumbnail, "Cook Nx to Earn <ordinal> Star" below 3 stars, "full mastery" at 3).
- Stars give no coins, XP or bucks. Maximum 381 stars with the 127 dishes in books.
- Serves of an unlearned Academy dish do not count for mastery (section 10).

## 8. Offline catch-up for cooking [original]

- World advances by `tick(dt)` per frame (all people, furniture, door); nothing runs while paused.
- No server: save a wall-clock timestamp at save/suspend; on load `dt = max(0, now - saved)` `[proposed]` (replaces server `time_slept`; clock-rollback handling in `07-saves.md`). A save with no timestamp uses 1800 s as the original local load did.
- Run `catchUp(dt)` first when `dt > 60 s` or on the first tick after launch. Then run `tick(dt)` once with the whole `dt` and the loop rule of section 4.
- `catchUp` sells serving tables down: `rate = min(chairsAtTable, customerCap) / averageVisitTime`; `runsOut = totalServings / rate` (0 if rate 0); `f = dt / runsOut`; if `runsOut == 0` or `f >= 1` cash out every pile, else each pile sells `servings * f`, rounded down to whole portions. Cash out = `servingPrice * portions` coins, no XP, no popularity change. Emptied piles become dirty plates; customers and their plates are removed. Nothing is cleaned offline.
- "While you were gone" modal: show coins gained when `dt > 60 s` (original: coins only; no richer summary, D9). Spoiled-dish batch modal covers spoilage (4.1).

## 9. Stove and serving-table caps [original]

- Original: per-restaurant caps raised by offers in config lists `StoveSlots` / `ServingTableSlots`; offers are free at their level and can be unlocked early for bucks `premiumPrice`. [original, live]
- v1: the live offers as free grants at their level, and bucks early unlock before it (D3); the shop shows "Reach level N" at the cap. Restaurant 0:
  - Stoves: 2 at start, then 3..10 at L3, 5, 7, 9, 12, 16, 21, 27.
  - Serving tables: 3 at start, then 4..10 at L6, 13, 23, 32, 44, 68, 88.
- One generic "unlock offer" data table and dialog for all offers; bucks prices from the live offers (`02-economy.md` §7).

## 10. Academy (after v1; D1)

Original [original]: a tab in the cookbook screen of special dishes the player learns by serving them N times; entirely server config, no bundled data. The live table has 630 dated dish rows, about one expiring per day, 2 to 180 serves to learn (median 30), revive price 100 bucks on every row `[original, live]`. How an offline game handles the dates is open (D32). When built:

- Data: `AcademyRecipes` table, same recipeID namespace as `Recipes`, with normal Recipe fields plus `academyCookCost`, `academyCookCostPremium`, `academyCookTimeInSeconds`, `academyInstantCookPremiumCost`, `academyRecoveryPremiumCost` (fallback as 4.1), `academyExpiration` (epoch seconds), `academySort`, `costUnlockSession`, `costUnlockSessionPremium`. `numberOfCooksToLearn` per row. Revive: `costUnlockSessionPremium` 100 bucks, `costUnlockSession` 0 coins in every live row.
- Gate `level >= 3`, configurable (`AcademyConfig.playerPredicate`). The Academy book is first in the cookbook list (`starsToUnlock` 0), with a "Dishes Learned" count and a "personal" switch for learned dishes only.
- Listing `[proposed]`: a dish is listed when `now < academyExpiration` (or revived) and the gate passes; rotation by pack dates, no server predicate; expiry uses the device wall clock. Reason: no server.
- Dish states: learned ("Unlocked"); else not expired: "New" (count 0) or "In progress" (bar = count / N); else "Expired" with revive price.
- Until learned, cook time, costs, instant and recovery price come from the `academy*` fields; after learning the normal Recipe values apply. Learned dishes ignore `unlockedAtLevel`.
- Learning counts at serve time: each serve of an unlearned dish adds 1 to `academyCountsByRecipe[id]`; at N the dish joins `unlockedAcademyRecipes`, its counter is deleted, and a "Recipe Learned" modal shows. These serves give no stars or mastery. Mastery of a learned dish starts at 0.
- Expired dishes cannot be cooked unless revived: pay `costUnlockSessionPremium` bucks if >= 1, else `costUnlockSession` coins; id added to `unlockedSessionAcademyRecipes`.
- Launch modal (priority 3, order 20): featured dish, "Session ends in <time>", "Learn" button opening the Academy tab if a stove is free.
- Save: `totalStarsEarned, serveCountsByRecipe, academyCountsByRecipe, unlockedAcademyRecipes, unlockedSessionAcademyRecipes`.

## 11. Prep mini-game (chop / stir) [original]

Removed in 1.6.6. The remake has no status 1 and no mini-game in the core. A mod may add one; the stove status slot is the documented extension point (D6; planned for the core mod pack).

## 12. Data and mod notes

- Rules reference table fields by name so values can be replaced without rewriting rules. Tables: `Recipes`, `AcademyRecipes`, `Cookbooks`, `StoveSlots`/`ServingTableSlots`, `GameLogicParameters` (section 2.2, plus `minPeople`).
- Recipe images: `imageName` + `-full, -half, -stove, -stovehalf, -stovebad, -thumbnail` (optional `serve`). The remake uses its own art.
