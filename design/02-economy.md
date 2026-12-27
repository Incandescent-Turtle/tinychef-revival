# 02 Economy

Currencies, XP, levels, prices, slots and rewards.

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Currencies

- Two integer balances: `coins` and `bucks` (original name: Chef Bucks). Never negative. [original]
- `[proposed]` One stored balance per currency; no bought/earned split (D20). Reason: the split was analytics only.
- Spend is atomic: if short, nothing changes and a "not enough" modal opens. `[proposed]` its button shows an info line, not a store (see section 5). [original]
- Order of play of one transaction: check balance, deduct, apply effect, grant XP where the table in section 3 says so.

## 2. Sources and sinks

Coin sources [original]:
- Customer pays: `servingPrice` per portion. Coins only, no XP, no tips.
- Offline catch-up / cash-out: `servings x servingPrice`. No XP, no popularity change.
- Sell furniture: see section 7 (`05-restaurant.md` §4 for the formula). Coins only, no XP.
- Quick sell of a serving-table pile: `servings x servingPrice` coins, costs bucks, grants XP (below).
- Level-up: no coins.

Coin sinks: cook cost (`Recipes.cookCost` when `cookPremiumCost` is 0), furniture `price`, expansion `price`, slot/waiter offers at/after unlock level. Trashing food or a stove refunds nothing. [original]

Bucks sources: level-up bonus only in the base game (section 3, D10). Mods may add faucets (e.g. `dailyBucks`, one-off grant, per-level `bonusPremiumCurrency` override). [original for the original sources]

Bucks sinks [original]:
- Furniture `premiumPrice` (when non-zero, `price` is 0).
- Expansion `premiumPrice`; early price `premiumPrice x unlockEarlyModifier`.
- Recipe with `cookPremiumCost > 0`: that many bucks instead of coins.
- Instant cook: flat `instantCookPremiumCost`, no coin cost.
- Instant finish (only while cooking): `price = max(1, ceil(instantFinishPremiumCost * secondsRemaining / cookTime))`.
- Recover a spoiled dish: `recoveryPremiumCost`; if 0, `max(1, instantCookPremiumCost / 3)` integer. Batch recovery sums into one spend (D12).
- Quick sell: 1 buck if `servings x servingPrice < 100`, else `floor(coinValue / 50)`; pays the coin value and the recipe `xp`.
- Wheel spin/retry, mystery box, slot/waiter early unlocks: section 6 and 7.

Spending never grants XP. Cancelling or trashing never refunds.

## 3. XP and levels

XP sources (the only ones) [original]:

| Event | XP |
|---|---|
| Place a finished dish on a serving table | `Recipe.xp` |
| Successful furniture buy (either currency) | `Furniture.xp` |
| Quick sell of a pile | the recipe `xp` (single, not per serving) `[proposed]` reason: basis unknown in the original |
| Wheel spin / retry (if the pack exists) | `spinXp` / `retryXp` |

Customer payment, offline cash-out, selling furniture, any spend, cleaning: no XP.

`Recipes[].xp`: live value per row (about 1.0-2.0 x `servings x servingPrice`, median 1.1) `[original, live]`. A row with no value defaults to the gross, tagged `source: invented` (D13).
`Furniture[].xp`: live value per row (100 x bucks price on bucks items; a falling fraction of price on coin items) `[original, live]`. Rows with no live match default to `price` coins or `100 x premiumPrice`, tagged `source: invented` (D13).

Levels:
- `Levels` table, levels 0..264: `curvedXPNeeded` (cumulative), `bonusPremiumCurrency`, `waiterCount`, `peopleCaps`, `badgeNames`. [original, live]
- The curve is data. Two live versions exist and which was last is unknown: L10 is 38,500 or 8,350, L50 6.1M or 4.3M, L264 290M or 211M. Both ship and are swappable; default `ae3178e1`, the later-looking one `[proposed]` (D30). The bundled `XPNeeded` column is not used by 1.6.6. [original, live]
- A missing curve is a load error: the original's fallback 0 would make everyone max level. `[proposed]`
- Level number = last row with `curvedXPNeeded <= xp`. `level` is stored as fractional: `n + (xp - curved[n]) / (curved[n+1] - curved[n])` (just `n` if equal). The fraction drives the level bar. Level never decreases. [original]
- Level-up bonus: if the new level number is above the old one and the old one was not 0, pay `bonusPremiumCurrency` of every level from old+1 to new (L9 to L12 pays 3). Then emit `levelUp`. Offline gains can level up; queue the level-up screen after load. (D17) [original]
- Bonus data: 0 at L1, 1 at every level 2..264 (263 bucks total). [original, live]
- `waiterCount` by level (bundled: 1 at L1 to 8 at L48-50) is used only as the load-time fallback when a restaurant's saved count is 0; nothing raises it on level-up. [original]
- `maxStoves` and `maxServingDishes` are not read by the original or the remake; caps come from the offer tables (section 7).
- `peopleCaps`: per-restaurant-index array, empty = 5, index clamps to the last. Values: `04-customers-staff.md` §3.1. [original, live]
- `[proposed]` Past the last row (264) XP accumulates without level-ups; a mod can append rows.

## 4. Bucks to coins (`ExchangeRates`)

- Original 1.6.6 has no trade screen; the table is read for `coinsPerPremium` (sell-back of bucks-bought items). [original]
- Live table: 11 tiers, starting at levels 0 / 3 / 8 / 10 / 14 / 17 / 20 / 28 / 32 / 37 / 48 with `coinsPerPremium` 60 / 90 / 120 / 160 / 200 / 360 / 420 / 480 / 640 / 720 / 800; 8 trade sizes (5 to 2,000 bucks), larger trades get a better rate. [original, live]
- `coinsPerPremium = rates[0].coins / rates[0].premiumCurrency` of the tier for the player's level. The original fallback 20 for an empty table is a code safety value; ship the live table.
- The base game has no exchange screen for now (D11, open; possibly a mod). The table still drives sell-back.

## 5. Real money (not built)

The original sold bucks packs and coin packs (live: 8 and 5, coin amounts scaling with level) via StoreKit with server receipts, plus Tapjoy "Earn free" and cross-promo offers [original]. `[proposed]` None of this is built: no purchases, packs, Tapjoy, receipts or promo (D3). The "get more" buttons show an info line on earning bucks.

## 6. Prize wheel and mystery box (after v1, on by default; D4)

Original rules [original]: wheel has `spinCost` / `retryCost` bucks, flat `spinXp` / `retryXp`; one weighted pick `chance / sum` made before the animation; the prize goes to the player's prize list at once; retry deletes the unclaimed prize and spins again; claiming a prize sets progress, and when every distinct prize has been won a `grandPrizeID` is added and progress resets (`grandPrizeXp` never paid). Mystery box: furniture row with `premiumPrice` in bucks; `MysteryBoxLoot` rows (`lootID`, `contentsID`, `chance`, `chanceImage`) roll one row by weight, replace the box with the contents, `pricePaid` = the contents' list price; duplicates allowed. Prizes and contents are furniture with `xp`, `luxury`; they sell for half list price. Luxury is display only.

A module with the same table shapes (`PrizeWheel`, `PrizeWheelItem`, `MysteryBoxLoot`). Live numbers: 10 wheels of 5-11 prizes, spin 10-30 bucks, retry 3-5, 1,000 or 1,500 XP per spin; 7 bucks boxes at 5-99 bucks plus one 100-coin box, weights 1-6, four rarity badges; odds are in the live tables. The grand prize is outside the roll. [original, live]

## 7. Expansions, slots and unlocks

Expansion table: 18 live tiers with per-restaurant-index prices and levels, shipped as data. Restaurant 0 runs from free tiers 7x8..8x9 at level 0, through 9x11 (2,500 coins / 5 bucks early, L8) and 11x13 (35,000 / 60, L20), to 16x16 (180,000 / 320, L50). The bundled 13-tier table is superseded. [original, live]

- Rule [original]: the next larger offer (selection in `05-restaurant.md` section 7). At/after its level: chooser coins `price` or bucks `premiumPrice`. Before it: early unlock, bucks only, `premiumPrice x unlockEarlyModifier`. No XP from the purchase. Offers may carry per-restaurant-index overrides.
- `unlockEarlyModifier` = 1 [original, live]. Slot dialogs charge the offer's `premiumPrice` directly [original].
- Start room size: `05-restaurant.md` section 8.

Unlockable offers (slots, waiters, restaurant slots) share one shape: `price` (coins), `premiumPrice` (bucks), `unlockedAtLevel`, `slots` (the new cap/count), per-index arrays [original]. Original keys: `NeighborhoodSlotOffers`, `StoveSlots`, `ServingTableSlots`, `Waiters`. Rules:
- Free grant: while the first unbought offer has `price == 0` and its level is reached, raise the cap to its `slots`. Run at load, on level-up and when the shop evaluates.
- Paid: before the unlock level, bucks `premiumPrice`; at/after, coins `price` (waiters: coins-or-bucks chooser). Spends give no XP.
- `[proposed]` Early bucks only when `level < unlockedAtLevel` (the original has a `<` vs `<=` inconsistency). Reason: one clear rule.
- Offer tables, restaurant 0 [original, live]: stoves 2 at start, 3..10 free at L3, 5, 7, 9, 12, 16, 21, 27; serving tables 3 at start, 4..10 free at L6, 13, 23, 32, 44, 68, 88; restaurant slots 2..9 free at L10, 20 .. 80; waiters 2..10 are paid at their level (L0..45), 10 to 80,000 coins or 1 to 175 bucks. Stove and table levels shift +10 per later restaurant. Before the level, each offer can be bought early for bucks (prices in the data). v1 has all of it: free grants, coin hires and bucks early unlock, through one generic "unlock offer" dialog (D3).
- Restaurant slot and neighborhood purchase: `05-restaurant.md` section 9 (after v1, D2).

## 8. Starting state

Starting coins and bucks are still unknown (not in the live config). `[placeholder]` 1,000 coins, 15 bucks [reported Gamezebo], level 1, XP 0, recipes `spaghetti` and `hamburger` (D24). Starting restaurant (room, furniture, 1 waiter, stove/serving-table caps 2/3) is known: `05-restaurant.md` section 8.

## 9. Recipe economics

Profit per dish = `servings x servingPrice - cookCost`; bucks-priced recipes have no coin cost [original]. Spoil time: `Recipe.spoilTime` if set, else `max(cookTime x spoilTimeScaleFactor, minSpoilTimeSeconds)`; 2.0 and 3600 [original, live]. Recipe data lives in `03-cooking.md`. Sales link: each sale adds popularity; arrivals and offline sales rules are in `04-customers-staff.md`.

## 10. Data tables owned by this module

`Levels` (+ `curvedXPNeeded`), `ExchangeRates`, `Expansions` (+ per-restaurant overrides, `unlockEarlyModifier`), offer tables (`StoveSlots`, `ServingTableSlots`, `Waiters`, `NeighborhoodSlotOffers`), `Recipes.xp`, `Furniture.xp`, after v1 `PrizeWheel`, `PrizeWheelItem`, `MysteryBoxLoot`. A missing value is filled with a labelled educated guess (D16).

## 11. Unknown, for a data pack to fill

Starting coins and bucks, which live XP curve was served last, and quick-sell XP basis.
