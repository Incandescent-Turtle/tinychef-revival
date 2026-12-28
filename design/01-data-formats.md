# 01 Data formats (data packs, tables, placeholders)

How the remake stores and loads game numbers: every rule value lives in a data table inside a pack, so a mod can replace values without touching code.

Baseline: the original game, build 1.6.6; bundled tables are identical in 1.6.2 and 1.6.6. Tags as in `00-overview.md`. Every value records its source build or origin (`1.6.6`, `live`, `invented`).

## 1. Conventions

- Each table is a single-key JSON object whose key is the config key (`Recipes.json` is `{"Recipes":[...]}`) `[original]`.
- Code reads keys only from the merged config, never from a file directly `[original]`.
- Row-list tables are keyed by id (`recipeID`, `furnitureID`, `levelNum`).
- Unknown ids fail loudly (error, not an arbitrary fallback) `[proposed]`: the original silently picked a recipe.
- Pack 0 (base) holds the 1.6.6 bundled data, normalized to JSON.

## 2. Pack and overlay mechanism

### 2.1 Merge rule `[original]`
Config set = tree of dictionaries. Layers merge in order, lowest to highest: dictionaries merge recursively; any other value (arrays included) replaces; after merging, keys whose value is `""` or null are removed. Null/"" is how a layer deletes a key.

### 2.2 Pack layout (D18)
A pack is a folder: `pack.json` (id, name, source build tags, license, `requires`, `order`, optional `adhoc`, optional `updates`) plus `config/` JSON files named after the config key, as in the original. A pack can also hold `strings/` (text, page 08 §8) and `assets/` (page 09 §4). Reason: mirrors the original's three config layers, so cached config converts mechanically.
1. Files in `config/`, applied in the `order` list; later wins.
2. Inline `adhoc: { "<file name>": {...} }` replaces that file's content (small tweaks, events).
3. Updates `updates: [ {...}, ... ]` apply first (lowest priority) and are persisted with the save so an event pack can leave data behind; a `cursor` integer in the save records the last applied update.
- Keyed row merge for row-list tables: `{"$merge":"byId"}` upserts rows by id field; `{"$remove":[ids]}` deletes. Default stays replace semantics. Reason: a mod need not copy 78+ rows.
- Per-row `source` tag allowed (`"1.6.6"`, `"live"`, `"invented"`) so placeholders stay visible.
- Pack manifests state which build or source their numbers came from.
- Checksums and network downloads are not needed (packs are local).

### 2.3 Modules and missing keys `[proposed]`
Features such as Academy, prize wheel, mystery box, neighborhoods and social are modules that read their own keys (section 5) and are turned on or off explicitly by the pack. A missing key never crashes (the original asserted) and never switches a system off: it gets the fallback below or a labelled educated guess (D16).

### 2.4 Loading order
Persisted updates first, then base pack 0, then user packs in order. Later wins, so a pack always overrides a persisted update. A cached copy of the original config can be converted into an overlay pack (page 06 §2.1).

## 3. Gameplay tables

### 3.1 Recipes (272 live rows; 29 bundled) `[original]`
Field ranges below are those of the 29 bundled rows.
| Field | Meaning |
|---|---|
| `recipeID`, `name` | key, display name. In our own files the key is just `id`. |
| `imageName` | base of the dish asset ids (page 09) |
| `unlockedAtLevel` | 1..19 |
| `servingPrice` | coins paid per serving, 1..6 |
| `servings` | per finished dish, 10..9250 |
| `cookCost` | coins to start when `cookPremiumCost` is 0 |
| `cookPremiumCost` | if > 0, start is paid in bucks and `cookCost` is ignored (7 of the 29 bundled dishes, 113 of the 272 live ones) |
| `instantFinishPremiumCost` | full price to skip the timer; pro-rated `max(1, ceil(cost * remaining / cookTime))` |
| `instantCookPremiumCost` | bucks to prepare instantly |
| `cookTime` | seconds, 180..259200 |
| `masteryCounts` | int[3] cumulative cook-counter thresholds for stars 1..3 |

Extra fields the remake reads, absent from the bundle `[placeholder]`:
| Field (original key) | Default | Note |
|---|---|---|
| `xp` | live `Recipes[].xp` (about 1.0-2.0 x gross, median 1.1) `[original, live]` | granted when served; a row with no value defaults to `servingPrice * servings`, `source: invented` |
| `instantCookRegularCost`, `instantFinishRegularCost` | 0 | unused for the 29 bundled rows |
| `spoilTime` | absent (use formula) | per-recipe override |
| `recoveryPremiumCost` | `max(1, floor(instantCookPremiumCost / 3))` | D12 |

Spoil time: `spoilTime` if > 0, else `max(cookTime * spoilTimeScaleFactor, minSpoilTimeSeconds)` `[original]`; 2.0 and 3600 `[original, live]` (D12), same as the 0.1 rule. The mini-game fields (`steps`, `stepData`, `ingredientIDs`) are not loaded; only a mod may add them (D6).

### 3.2 Cookbooks `[original]`
Fields: `name`, `icon`, `lockedIcon`, `perspectiveIcon`, `starsToUnlock`, `recipeIDs` (ordered). A book unlocks when `starsToUnlock <= totalStarsEarned`; the popup fires on exact equality. Bundled: Kitchen Basics (9 recipes), Family Favorites (9), Delicious Dishes (11). Live thresholds: Family Favorites 12, Delicious Dishes 30; the live table has 12 books from 0 to 400 stars `[original, live]` ; all 12 ship (D7); the 400-star book cannot open as is (D31, open). The books hold 127 dishes, so 381 stars. A synthetic Academy book is added at runtime when the module is on.

### 3.3 Levels (live: levels 0..264; bundled: 50 rows and no curve or caps) `[original]`
| Field | Meaning |
|---|---|
| `levelNum` | 1..264 live (1..50 bundled) |
| `XPNeeded` | cumulative XP; L2 250, L3 338, L4 456, L5 615, L10 2758, L20 55456, L30 1115027, L40 22419360, L50 450776115 (about x1.35 per level) |
| `badgeNames` | up to 4 badges for the level-up screen |
| `maxStoves`, `maxServingDishes`, `waiterCount` | source columns for the free slot tiers (section 5); not read directly by rules |
| `bonusPremiumCurrency` | bucks on reaching the level: 0 at L1, 1 at L2..264 (live) |

Level-up pays the bonus for every level crossed `[original]` (D17). Placeholders `[placeholder]` (original keys):
| Field | Default |
|---|---|
| `curvedXPNeeded` | live cumulative curve, levels 0..264 `[original, live]`; two versions exist, both ship and are swappable, default is the faster one, `ae3178e1` `[proposed]` (D30). Fractional level `levelNum + (xp - curved[n]) / (curved[n+1] - curved[n])` |
| `peopleCaps` (array indexed by restaurant slot; index past the end clamps to the last entry) | the original's name for the customer cap, which our code and pages call `customerCap`; live ladder, restaurant 0: 5 at L0-2 rising to 18 at L38+ `[original, live]`; never 0 (popularity steps divide by it); the original's empty-array fallback is 5 |
| `coinsOffers` | not used |

Waiter-count fallback: if a restaurant's saved `waiterCount` is 0 at load, use the level's `waiterCount` `[original]`.

### 3.4 Expansions (18 live tiers to 16x16 with per-restaurant prices and levels `[original, live]`; bundled 13 below) `[original]`
Fields `name`, `size` [x,y], `price` (coins), `premiumPrice` (bucks), `unlockedAtLevel`, plus `unlockEarlyModifier` (early bucks price = `premiumPrice` x modifier; live value 1).
Bundled rows (superseded by the live table): 7x8 1000/10 L3; 8x8 2000/20 L5; 8x9 4000/40 L8; 9x9 8000/50 L11; 9x10 14000/60 L14; 10x10 20000/70 L17; 10x11 36000/80 L20; 11x11 72000/90 L24; 11x12 120000/100 L28; 12x12 180000/110 L32; 12x13 240000/120 L37; 13x13 360000/130 L42; 13x14 520000/140 L48. Rules: new size >= current in both axes and < 64; only the next expansion is purchasable.

### 3.5 GameLogicParameters `[original]`
| Key | Value | Use |
|---|---|---|
| `cleaningTime` | 1.0 (live; bundled 2) | s to wipe a dirty plate or clear a spoiled stove |
| `walkSpeed` | 1.7 (live; bundled 1.4) | tiles/s, all people |
| `doorOpenTime` | 1.5 | door stays open |
| `waitForSeatTime` | 5.0 | customer at door looking for a chair |
| `waitForTableTime` | 10.0 | seated, no table |
| `waitForFoodTime` | 20.0 (live; bundled 10) | waiting for food |
| `waitAtDirtyTable` | 10.0 | table still dirty |
| `eatingTime` | 15.0 | the original ignored this and hardcoded 15 s per serving; the remake reads it `[proposed]` (same value) |
| `popularityMin` | 30.0 (live; bundled 10) | lower clamp |
| `popularityToPatronsPower` | 0.435 | unused by base rules; kept for an optional curved arrival mode `[proposed]` |
| `popularityBonusPerMeal` | 0.9 | gain per paid meal (x 50 / customerCap) |
| `popularityLossForGiveUp` | 1.0 | loss per give-up (x 50 / customerCap) |
| `averageVisitTime` | 30.0 (live; bundled 24) | offline model: s per chair per customer |
| `restaurantAIInterval` | 1.0 | called `thinkInterval` in our pack; wired to the AI tick `[proposed]` (the original hardcoded 1.0 s) |

Config-only keys: `spoilTimeScaleFactor` 2.0, `minSpoilTimeSeconds` 3600 `[original, live]`; `minPeople` 2 (called `minCustomers` in our pack) and `jingleInterval` 5 are absent from the live config too, so the code fallbacks apply; `Server.UtcTimeStamp` (use the device clock offline `[proposed]`).
Hardcoded original constants (popularity cap 100 and start 10, tile 80x40, door geometry, others) become extra keys here with the original numbers as defaults `[proposed]`; list them in the owning pages.

### 3.6 ExchangeRates `[original]`
Rows `{maxLevelNum, rates:[{premiumCurrency, coins}]}`; live: 11 tiers from level 0 to 48+, `coinsPerPremium` 60 to 800, 8 trade sizes `[original, live]` (bundled: 3 tiers at 100/120/121). `coinsPerPremium = rates[0].coins / rates[0].premiumCurrency` of the active tier, 20 if the table is empty. Used for sell-back of bucks-bought items (`coinsPerPremium x bucksPaid / 2`). No bucks-to-coins exchange screen in the base game for now (D11, open); the tier selection rule is in `02-economy.md`.

### 3.7 Furniture (800 live rows; 78 bundled) `[original]`
| Field | Meaning |
|---|---|
| `furnitureID`, `name`, `class` | class one of Stove 9, Chair 6, Table 17, ServingTable 1, Wall 5, Floor 3, Furniture 7, WallDecoration 30 |
| `price` (coins), `premiumPrice` (bucks; if non-zero the purchase costs bucks) | sell refund half of price paid (bucks items: `coinsPerPremium x premiumPaid / 2`) |
| `imageSetID` | asset set (page 09) |
| `unlockedAtLevel` | shop lock; the remake enforces it on buy as well as in the shop UI `[proposed]` (reason: stops locked purchases from non-UI paths; page 05 holds the final rule) |
| `hasFaceUpFrames`, `hasFrontBackSplit`, `footprint` ([1,1] default; [2,2] for 17 wall decorations), `hideFromShop` | rendering and shop flags |
Config-only fields `xp`, `luxury` (display only), `sortOrder`, `theme`, `levelUnlocked` come from the 800-row live table `[original, live]`; rows with no live match default to `xp` = coin price (`source: invented`) and `luxury` 1. All 800 ship (D7, D15); the class counts above are the 78 bundled rows. `MysteryBox` and `PrizeWheelShopItem` classes come with the wheel and box after v1 (D4).

### 3.8 Shop `[original]`
`categoryOrder` and `categories.<name>.sections[]` (`filter`, `limit` 100, optional `sortKeys`), `tabIcon`. The original filters were NSPredicate strings; the remake uses structured filters `{class: "Chair"}` `[proposed]`. Category order: Mystery, Props, Hangings, Chairs, Tables, Stoves, Servers, Wallpaper, Floors (Mystery is hidden until the mystery box exists); default sort `sortOrder, name`.

### 3.9 Tutorial, Person, EmoteMessages `[original]`
- `Tutorial.steps[]`: `tutorialImage` (replaced by string keys and own frames `[proposed]`), `blocksScreen`, `waitForNotification` (event ids, see page 08), `zoomTile`; `finishImage`.
- `Person` rows: `personID` (`patron1..5`, `server1..2`), `isWaiter`, `frameListFile`, `animationPrefixes`; `pickPersonType` picks uniformly in the matching pool.
- `EmoteMessages`: keys `noSeat`, `noTable`, `blocked`, `noFood`, `dirtyTable`, `tooSlow` -> `{title, message}`.

### 3.10 UI tables `[original]`
- `PriorityQueueModal`: `limit` 6; per controller `modalPriority`/`modalOrder`: FeaturedThing 4/30, Academy 3/20, WhileYouWereGone 2/10, FeaturedPromo 2/15, LevelUp 2/110, SpoiledRestaurant 2/120, Generic 1/40, MysteryBox 1/100. Semantics (D26): lower `modalPriority` is more important; keep the `limit` most important, then show in `modalOrder` ascending (page 08 §5).
- `FeaturedThing` (promo dialogs and HUD stickers with predicate `filter`s): optional event-pack feature `[proposed]`.
- `Sound`: event to sound map, see page 09.
- Dropped: `InAppPurchase`, `ShareKit`, analytics, Tapjoy, Facebook keys `[proposed]`.

## 4. New-game state (D24)
The original server created the first save. The live config holds the starting restaurant but not the starting coins or bucks. Defaults:
| Item | Default |
|---|---|
| Coins / bucks | 1,000 / 15 (Gamezebo) `[placeholder]` until the real balances are known |
| Level / XP | 1 / 0 |
| Room | 6x8, as the live `DefaultRestaurant` `[original, live]` |
| Furniture | 2 stoves `stove` (one holding a finished Fried Chicken for tutorial step 2), 2 serving tables `servingTable`, 4 tables and 4 chairs (4 paired seats), 2 plants, `wall1`, floor, door; positions set in the pack |
| Staff | 1 waiter |
| Popularity | 69.29 (live) |
| Tutorial flag | true for a new save |
Caps at start: 2 stoves, 3 serving tables (live offer tables, `02-economy.md` §7).

## 5. Server-only tables
Keys with no bundled data. Only the remake default is given here. Values not in the cache are educated guesses, tagged `source: invented` (D16).

| Key | Remake default |
|---|---|
| `StoveSlots`, `ServingTableSlots` (arrays; per-index `slots`, `price`, `premiumPrice`, `unlockedAtLevel`; price 0 granted automatically) | live offers: free at their level, bucks to unlock early `[original, live]` (D3) |
| `Waiters` (key name inferred) (`name`, `slots`, `unlockedAtLevel`, `price`, `premiumPrice`, `unlockEarlyModifier`) | live offers: coins at the level, bucks early, modifier 1 `[original, live]` (D3) |
| `Expansions` | live 18 tiers, modifier 1 |
| `Neighborhoods`, `NeighborhoodConfig`, `NeighborhoodSlotOffers` | v1: one home entry; one offer "slots 1, price 0". Live tables after v1 (D2) |
| `PrizeWheel*`, `MysteryBoxLoot` | live tables, after v1, on by default (D4) |
| `AcademyRecipes`, `AcademySettings`, `AcademyModalSettings`, `AcademyConfig.*` | after v1; gate `level >= 3` (D1, D32) |
| `SocialLevel`, `SocialTinyChef.*`, `Social.enabled` | not in v1; `Social.enabled` false (D5) |
| `Game.GiveXPForMoneySpent` | false |
| `SplashMessage` | not read; replaced by the news/updates board (D19) |
| `UI.<Class>` | optional theming hook `[proposed]` |
| `Upgrade.*`, `ForceUpgrade`, `Settings.*`, `FileDownloadConfig`, analytics, `MoreGamesConfig` | dropped |

## 6. Table summary
How the full tables ship is open (D33). v1 base pack (cached values, bundled 1.6.6 only where the cache has nothing; D7, D29): Recipes 272 rows; Cookbooks 12; Levels 0..264 with both XP curves; Furniture 800; Expansions 18; GameLogicParameters about 14 keys; ExchangeRates 11; Shop 8 categories; Tutorial 6 steps (live); Person 7; EmoteMessages 6; PriorityQueueModal 8 controllers; Sound about 30 events. Consumers: Recipes, Cookbooks 03; Levels 02, 04; Furniture, Expansions 05; GameLogicParameters 03, 04; Person 04; Tutorial, PriorityQueueModal 08; Sound 09.
