# 05 Restaurant

Room grid, furniture, placement, shop, walls and floors, expansions, slot caps, starting layout, and (after v1) several restaurants. Money and XP: `02-economy.md`; stoves and serving tables: `03-cooking.md`; pathing: `04-customers-staff.md`.

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Grid and coordinates [original]

- Isometric room of diamond tiles 80 x 40 px (half 40 / 20); tile (tx, ty) to pixel: `x = 40*tx - 40*ty`, `y = -(20*tx + 20*ty)`.
- Floor tiles are 1..W by 1..H (`mapSize`). Index 0 is the wall line: x = 0 is one back wall, y = 0 the other.
- Occupancy grid `floorGrid` (max 64 x 64; rooms stay below 64), rebuilt from all furniture footprints after any add, move or remove. People are never occupants.
- Door: tile (0,2) on the x = 0 wall; inside point (1,2), outside point (0,1.5). Passable for pathing.
- Scenery outside the room is a separate backdrop layer drawn behind the room (original: a 38 x 40 tile map). `[proposed]` any backdrop art from the pack; the room is generated from W x H.
- Camera, zoom and drag: `08-ui-flow.md`.

## 2. Furniture data [original]

Table `Furniture` (800 live rows ship, D7; the class table below describes the 78 bundled 1.6.6 rows), fields: `furnitureID, class, name, price, premiumPrice, imageSetID, unlockedAtLevel, footprint, hasFaceUpFrames, hasFrontBackSplit, hideFromShop`, plus `[placeholder]` config-only fields `xp` (fallback 0; default in `02-economy.md` §3), `luxury` (fallback 1, display only), `sortOrder` (default file order), `extraShopInfo.theme`. Missing `premiumPrice` / `footprint` / flags read as 0 / [1,1] / false. `premiumPrice > 0` implies `price 0`.

| Class | Rows | Price | Footprint | Rotation |
|---|---|---|---|---|
| `Stove` | 9 | coins 1000/1250/2000/2500; bucks 2/4/10/12; legacy 200 | 1x1 | 4 orientations (90 deg) |
| `Table` | 17 | coins 100 (125 cloth); bucks 2-3 on 4 rows | 1x1 | none |
| `Chair` | 6 | coins 50 (legacy 100) | 1x1 | 4 orientations |
| `ServingTable` | 1 | 500 coins | 1x1 | none |
| `Wall` | 5 | 10 coins | n/a | none |
| `Floor` | 3 | 10 coins | n/a | none |
| `Furniture` (props) | 7 | 10 coins | 1x1 | jukeboxes/coke machine 4 orientations; plants flip 180 if `canRotate` |
| `WallDecoration` | 30 | 10 coins | 17 rows 2x2, 13 rows 1x1 | none; angle by wall |

Items with `hasFaceUpFrames` rotate in 90 deg steps; others with `canRotate` flip 180; angle kept in [0,360). `unlockedAtLevel > 0` on only 9 legacy rows. All rows are pack data.

Drawing by angle [original]. Every item turned in 90 deg steps has two images, a front and a back, and mirroring them covers all four directions:

| Angle | Faces | Image |
|---|---|---|
| 0 | next column | front, mirrored |
| 90 | next row | front |
| 180 | previous column | back |
| 270 | previous row | back, mirrored |

Items with one image use it at every angle, and it is also mirrored at 0 and 270. A chair's back rest is a separate image, drawn over the person sitting there at 180 and 270.

Class behaviour [original]:
- `Stove`: holds a cook activity, faces up. `Table`: holds the plate and assigned waiter, links to at most one `Chair`, can be dirty. `Chair`: holds the seated person and its table. `ServingTable`: holds one food activity; only the same recipe merges into it. Props are visual only.
- No furniture class affects popularity, customer count or income. Luxury is a display number only.
- Buying grants `Furniture.xp`; selling grants none.

## 3. Placement [original]

Normal items (stove, table, chair, serving table, prop):
1. Position rounds to whole tiles, x >= 1, y >= 1.
2. `x + w - 1 <= W` and `y + h - 1 <= H`.
3. Every covered cell is empty or holds the item being moved. The door tile (1,2 inside) counts as occupied for placement.
4. Drag cursor green if valid, red if not; drop on red does nothing.

Wall items: exactly one coordinate is 0 (both 0 or both >= 1 rejected); the footprint extends along the wall and must fit; no overlap with other decorations on the same span; they do not touch the floor grid. Angle 0 on y = 0, 90 on x = 0.
- `[proposed]` reject any wall item covering wall cell (0,2) (the original does not check). Reason: keeps the door visible.

Chair-table pairing, run after every move, add or remove [original]:
- For each chair in `furniture[]` order: take the single tile it faces; if that tile holds a `Table` with no chair yet, link them 1:1. Otherwise unpaired. No neighbour search. Two chairs facing one table: the earlier in the array wins. A paired chair turns to face its table. `chairsAtTable` = number of links.
- Seats offered to customers = chairs; offline sales are capped by paired chairs.
- `[proposed]` `furniture[]` order is the save order and must stay stable. Reason: deterministic pairing.

Blocking [original]:
- Pathing is A* over 1..W x 1..H, with diagonal steps only as a last resort (`04-customers-staff.md` §8); furniture blocks, people never do, the door is passable. The game does not veto layouts that wall off the door or a stove; blocked people show the `blocked` emote and retry; customers eventually give up (popularity loss).
- `[proposed]` Keep no placement veto; show the same blocked message; optionally warn when a drop would seal inside point (1,2). Reason: a UI nicety, original behaviour kept.

## 4. Buying, moving, selling [original]

Buy:
1. Charge `premiumPrice` bucks if non-zero, else `price` coins. Failure: not-enough modal, nothing placed. Grant `Furniture.xp` on success.
2. Store `pricePaid` / `premiumPricePaid` on the item. Furniture is added at the drop position; wall/floor items change the room texture.
3. Flow: shop tab, drag an item from the strip to the map, green/red marker, drop commits. Unaffordable items show a red price box.
4. Buying a `Wall` or `Floor` identical to the current one is refused, no charge.
5. Level lock: the original enforced `unlockedAtLevel` only in the shop UI ("LEVEL n", not draggable). `[proposed]` also enforce it in the buy rule ("Reach level N"). Reason: avoids exploits from non-UI paths.
6. Stove / serving-table counts: section 7.

Move: decorate mode, tap an item, drag, drop on a valid tile (rules of section 3), then rebuild grid and re-pair chairs. Free. The cursor menu has Sell and Rotate.

Sell:
- Refund = `pricePaid / 2` (integer) coins; for bucks-bought: `coinsPerPremium x premiumPricePaid / 2` coins (`coinsPerPremium` from `02-economy.md` §4; 20 if the table is empty). Always coins, no XP, no bucks back. Example at 100 coins per buck: a 3-buck table sells for 150, a 2-buck stove for 100.
- Selling removes the item and detaches any person or cook activity (dish lost, no refund; a seated customer re-seeks a seat). A confirm dialog is shown.
- `[proposed]` Starting items get `pricePaid` = catalogue price. Reason: no original value known; avoids selling for 0.

## 5. Shop [original]

- Tabs, in order: Mystery, Props, Hangings, Chairs, Tables, Stoves, Servers, Wallpaper, Floors. Each filters by class (`className ==`), sorts by `sortOrder` then `name`; limit 100. Item cell: image, name, price box (coins or bucks), "LEVEL n" if locked; empty tab: "Level up to add more of these...".
- A Stoves/Servers tab with no free slot is disabled with "Add more Stoves/Serving Dishes at Level N or" plus a buy-early button; with no later offer: "Maximum number of stoves/serving tables reached".
- v1 has the tabs above minus Mystery, which arrives with the mystery box (section 11); `sortOrder` is a data column defaulting to file order.

## 6. Walls and floors [original]

- Wall and floor items carry an `imageSetID` only. Buying sets the room's single active `wallImage` / `floorImage`; the old style is lost (no resale). Defaults for a bare state: `blond-wood-floor`, `cream-wallpaper` (images `wall1.png`, `floor.png`).
- `[proposed]` The whole room, including expanded cells, always uses the one selected style. Reason: simplest, matches the data model (the original is contradictory here: Gamezebo says new areas need new wallpaper).

## 7. Expansions and slot caps [original]

Expansions (18 live tiers, summary in `02-economy.md` §7) [original, live]:
- Offer = among sizes with `x > W` or `y > H`, the smallest by area `x*y`; none left shows "More Expansions Coming Soon!". Buy rules and prices: `02-economy.md` §7. `resizeRoom` sets `mapSize` if both dims < 64 and neither shrinks; the room only grows.
- New tiles appear on the high-x / high-y edge; furniture, walls and the door keep their coordinates.
- Start room **6 x 8**, as the live `DefaultRestaurant` [original, live] (D24).

Slot caps (per restaurant):
- `maxNumberOfStoves` and `maxNumberOfServingTables` saved in the restaurant; free = cap minus placed count. `Levels.maxStoves/maxServingDishes` are not read by the original.
- Enforcement: the Stoves/Servers shop tabs are disabled when free == 0. `[proposed]` the editor also refuses a drop over cap. Reason: what the original did here is [unknown], and a hard cap is the safe reading.
- Caps rise through offer tables (free at their level, bucks to unlock early; rules and live ladders in `02-economy.md` §7; D3).
- Load compat: a saved cap of 0 becomes the `slots` of the last unlocked offer for the player's level; a saved `waiterCount` of 0 becomes `Levels.waiterCount`.

## 8. Starting layout [original, live] (D24)

The live config holds the original starting restaurant: 6x8, 4 tables, 4 chairs, 2 stoves (one with finished Fried Chicken, for the tutorial), 2 serving tables, 2 plants, 1 waiter, popularity 69.29. Other neighborhoods start 8x9 (Winter Wonderland 6x8).

New game: that restaurant, level 1, 1,000 coins and 15 bucks (both still `[placeholder]`, `02-economy.md` §8).
- Tiles (column, row), all at angle 0:
  - stoves (1,6) and (1,8), with the finished Fried Chicken on (1,8)
  - serving tables (3,8) and (3,7)
  - chairs (2,3), (2,2), (5,2) and (5,3), each facing a table in the next column: (3,3), (3,2), (6,2) and (6,3)
  - plants (6,4) and (3,4)
- The table at (6,3) has no free tile beside it, so waiters can only serve it from beside its chair (`04-customers-staff.md` §7.1).
- Caps `maxNumberOfStoves` 2, `maxNumberOfServingTables` 3 (live offer tables, `02-economy.md` §7), `waiterCount` 1.
- `[proposed]` Load-time check: the layout must leave a walkable path from the door to every chair.

## 9. Multiple restaurants and neighborhoods (after v1; D2, D23)

Original [original]: a player owns `restaurants[]` up to `restaurantSlotsUnlocked`; each restaurant belongs to a neighborhood (map location with backdrop and `DefaultRestaurant` layout). Player-wide: coins, bucks, XP, level, recipe mastery, `restaurantSlotsUnlocked`. Per-restaurant: popularity, furniture, wall/floor, map size, people, `waiterCount`, stove/serving caps, name, `neighborhoodId`. Neighborhood config keys: `Neighborhoods` (`neighborhoodId`, `prices[]`, `currency_type`, `location`, art names, `DefaultRestaurant`, `lockedUnlessOwned`), `NeighborhoodConfig` (`defaultNeighborhood`, `startsOn`), `NeighborhoodSlotOffers`. Opening one: needs a free unit and not `lockedUnlessOwned`; price `prices[restaurants.count]` (clamped; empty = 0 coins or 100 bucks); name 1-15 chars (letters, digits, spaces). Customer cap uses `Level.peopleCaps[restaurantIndex]`. Count, ids and prices are config only.

Live values [original, live]: 9 neighborhoods, all priced in coins (first price 3,250 to 15,000, largest 2,500,000); restaurant slots unlock free every 10 levels from L10 to L80.

v1 has one restaurant, designed to generalize: the save keeps `restaurants[]` with `neighborhoodId` and the per-restaurant state above, and no rule assumes a single restaurant. Neighborhoods come next, using the live slot and price tables, with all restaurants settled fully offline (D2, D23).

## 10. Furniture content and themes (D7, D15)

The base pack ships all 800 rows of the live `Furniture` table with its prices, `xp`, `luxury`, level gates and themes (basic, nautical, cat, cupcake, diner, fancy, iron, Japanese, Mexican, Middle-East, mosaic, wedding, winter, Christmas, Thanksgiving, seasonal sets) [original, live]. The remake draws them with its own art.

- Added sets are **content packs**: rows in the `Furniture` shape plus `theme`, `sortOrder`, `xp`, `luxury`, optional `rarity`.
- `[placeholder]` Only rows with no live price use an invented ladder: chair 50; table 100-125; wall decoration, prop, wall/floor 10; stove 1000-2500; serving table 500; themed or fancy variants 2-12 bucks.
- `[proposed]` Seasonal content always on, mod-controlled (the original timed it on a server). Seasonal announcements go on the news/updates board (D19).

## 11. Mystery box (after v1, on by default; D4)

Original [original]: a `MysteryBox` furniture subclass in the Mystery tab; buying rolls one `MysteryBoxLoot` row by weight, replaces the box with the contents (pricePaid = contents' list price), shows a reveal modal with rarity badge (common, uncommon, rare, exceptional); repeatable, duplicates possible, no inventory. Economy detail: `02-economy.md` §6.

Same row shape in the remake; box price is a column; luxury stays display-only. Live odds and prices exist for 7 boxes (`02-economy.md` §6).

## 12. Data tables owned by this module

`Furniture` (+ `xp`, `luxury`, `sortOrder`, `theme`, `rarity`), `Expansions`, offer tables (`StoveSlots`, `ServingTableSlots`, `Waiters`, `NeighborhoodSlotOffers`), `Neighborhoods`, `Shop`, `MysteryBoxLoot` (after v1). Values not in the cache are labelled guesses (D16).
