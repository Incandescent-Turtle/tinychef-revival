# 04 Customers and staff: arrivals, popularity, patience, seating, waiters, cleaning

Spawning, popularity, customer and waiter state machines, pathfinding, emotes, staffing, offline sales. Faithful to the original, quirks included, unless marked `[proposed]` or listed under "Not copied" in `quirks.md`.

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Overview [original]

Customers spawn at the door, find a chair, wait for a waiter to bring one portion from a serving table, eat, pay `servingPrice` coins, and leave. A dirty plate stays until a waiter or the player cleans it. Customers never tip; paying gives no XP. One table seats exactly one customer (1:1 chair/table pairing). Popularity is one number driving how many customers the restaurant tries to hold. Waiter count is per restaurant (section 7.4).

## 2. Tick model [original]

| Clock | Rule |
|---|---|
| Frame | `tick(dt)` runs on restaurant, every person, furniture, door. A person with a walk path walks; otherwise its AI runs. |
| AI think | accumulator += `min(dt, 1.0)`; while positive, subtract 1.0 and run one `think` (dt = 1.0). First call thinks at once. |
| Arrival | `spawnTimer += dt`; above 1.0 reset to 0 and run `updateHeadcount`. |
| Path end | AI runs once immediately when a walk path ends. |

- AI timers do not advance while walking. Nothing runs in decorate mode or while a modal pauses the game; the time that passed is applied when the pause ends. Entering decorate mode also sends everyone home and clears the customers' tables, cashing out any food left on them.
- The think length is a data value `restaurantAIInterval`, default 1.0 `[proposed]` (the original hardcoded it and the key was dead). Reason: mods can retune without touching the quirks.

## 3. Arrival rule [original]

Each `updateHeadcount` call (at most once per game second):

```
customers = people with a customer AI (includes ones leaving, states 7-9)
waiters   = people with a waiter AI
wantW     = restaurant.waiterCount
if waiters < wantW: add ONE random waiter at the door
elif waiters > wantW: remove ONE waiter
cap    = customerCap(level, restaurantIndex)
target = floor(cap * popularity / 100)   // 0 if not positive
if customers < target or customers < minPeople: add ONE random patron at the door
```

- `minPeople` 2: key absent from the live config too, so the default applies (0.1 used 1) (D14).
- No check for free chairs, tables or food. This is the feedback loop: shortages cause give-ups, which lower popularity.
- Spawn: person placed at the outside door point (0, 1.5), door opens `doorOpenTime` 1.5 s, person walks to the inside point (1, 2).
- Patron type uniform over `Person` rows with `isWaiter` false; waiter type uniform over server1, server2; duplicates allowed.
- Removing a waiter: pick an idle one (state 0 or 5) and release its table assignment; if none idle, defer to the next call `[proposed]`. Reason: the original could leave a table stuck on a vanished waiter (only reachable by lowering `waiterCount`).

### 3.1 `customerCap` (`Levels.peopleCaps`, per restaurant index) [original]

Original: `peopleCaps[]` per level from live config; empty array returns 5; index clamped to `[0, count-1]`; index = the restaurant's position in the player's list. Live ladder for restaurant 0, shipped as data: 5 (L0-2), 6 (L3), 8 (L6), 10 (L9), 11 (L12), 12 (L17), 13 (L21), 14 (L23), 15 (L26), 16 (L30), 17 (L34), 18 (L38+). Restaurants 1..5 use the same ladder at `level - 10*i`; 6..8 reach 18 at L106/116/125. [original, live]

## 4. Popularity [original]

| Item | Rule |
|---|---|
| Start | 69.29 for a new game (live starting restaurant, `05-restaurant.md` §8); clamped to at least `popularityMin` |
| Range | clamp `[popularityMin = 30, 100]` (live; bundled 10); the 100 is `popularityMax` in our pack |
| Paid meal | `popularity += popularityBonusPerMeal * 50 / customerCap` (bonus 0.9) |
| Give-up | `popularity -= popularityLossForGiveUp * 50 / customerCap` (loss 1.0); the 50 is `referenceCustomerCap` in our pack |
| Offline | unchanged by time away |

- Popularity is a float; no truncation. `popularityToPatronsPower` (0.435) stays in data but is ignored in v1; a mod may enable `cap * (popularity/100)^power`.
- HUD: `M = (customerCap - 5) * 10 + 20`; text `"%d/%d" % (int(popularity / 100 * M), int(M))`; the label animates on change.

## 5. Customer state machine [original]

Countdowns drop 1.0 per think and expire when `countdown < 0` after decrement (strict), so a wait of X lasts X+1 thinks (kept).

| State | Name | Entered when | Think behavior | Exit |
|---|---|---|---|---|
| 0 | Arrived | spawn | try `pickSeat`; found: 4 | none: state 1, `countdown = waitForSeatTime`, idle |
| 1 | Waiting for seat | from 0 | retry `pickSeat`; else countdown -1 | chair: 4; timeout: give up |
| 4 | Walking to chair | `goToSeat` ok | on path end: `takeSeat` | 2, 3 or 5 |
| 2 | Seated, no table | chair has no paired table | if table now exists: wait for food (even if dirty); else countdown -1 | 5, or timeout: give up |
| 3 | Seated, dirty table | table dirty, no waiter assigned | if no longer dirty: wait for food; else countdown -1 | 5, or timeout: give up |
| 5 | Waiting for food | `awaitFood()` | fresh (non-dirty) plate on table: 6; else countdown -1 | 6, or timeout: give up (`tooSlow` emote if none showing) |
| 6 | Eating | fresh plate seen | `eat(1.0)` each think | plate empty: pay, state 7, `happy` emote |
| 7 | Finished | after paying | `leave()` | 8 |
| 8 | Walking to door | path to inside door point | on path end: state 9, walk out, clear emote | 9 |
| 9 | Walking out | outside door | on path end: `dead = true` | removed |

Countdown data (`GameLogicParameters`): `waitForSeatTime` 5 (state 1), `waitForTableTime` 10 (state 2), `waitAtDirtyTable` 10 (state 3), `waitForFoodTime` 20 (state 5; live, bundled 10).

- `takeSeat`: no table: state 2 + `noTable` emote. Table dirty with no assigned waiter (`needsCleaning`): state 3 + `dirtyTable` emote. Otherwise state 5, emote cleared (a dirty table with an assigned waiter counts as not dirty).
- Eating: plate loses `dt / eatingTime` (data 15) per think; the original hardcoded the 15, and rounding leaves a crumb after 15 thinks, so a meal takes 16 `[inferred]`. We count `eatingTime` + 1 whole thinks `[proposed]`. Reason: the same length without depending on rounding. The first bite is on the think after the food is noticed.
- The plate looks half-eaten once half or less is left, on the 8th think.
- The last bite and the payment are on the same think. The customer stays seated for one more, and the chair is free once they set off for the door.
- Removing a customer's chair resets the customer to state 0.

### 5.1 Seat choice [original]
1. Collect chairs with no person; none: `noSeat` emote, fail.
2. Score: +1 if it faces a table, +1 more if that table is clean. Sort by score descending, random among ties, no distance term.
3. For each in order run A* (end point included). First with a path wins: chair reserved, emote cleared, state 4.
4. All fail: `blocked` emote, retry next think.
The customer does not choose a dish or waiter; it eats whatever plate is placed.

### 5.2 Give-up [original]
Popularity step down, release chair, path to the door inside point, state 8. Path failure: `blocked`, and retry on the next think. The original lowers popularity again on every retry; we lower it once (`quirks.md`). No coins, no XP. The emote persists until state 8 clears it.

### 5.3 Payment [original]
```
coins += recipe.servingPrice          // plate's recipe
popularity += popularityBonusPerMeal * 50 / customerCap   (clamped)
coin float-up UI, "customerPaid" sound
```
No XP, no tip. The dirty plate stays (status 1) until cleaned.

Tips: the original's "tips" are social (neighbor tip jar, daily limit, social XP, `coinsPerTip`), server-only [original]. Out of v1 (D5); see `06-social-server.md`.

## 6. Emotes [original]

Each emote is an icon over the head plus a HUD banner that hides after 5 s; a higher priority replaces a lower one; setting the same name does nothing; nil clears.

| Emote | Trigger | Priority | Title / message (data table `EmoteMessages`) |
|---|---|---|---|
| `noSeat` | no empty chair | 200 | "Need more seats!" / "Buy more chairs to seat waiting customers." |
| `noTable` | seated at chair without table | 200 | "Need more tables!" / "Make sure there is one chair per table so all customers can eat." |
| `dirtyTable` | seated at dirty table, no waiter assigned | 100 | "A table is dirty!" / "Tap tables with dirty dishes to clean them faster!" |
| `noFood` | waiter finds no serving table with food | 300 | "More food, please!" / "Your customers are hungry. Serve meals to get tips and XP!" |
| `blocked` | any failed A* | 300 | "Make way, please!" / "Clear blocked paths to chairs and serving plates." |
| `tooSlow` | food wait timed out, no other emote | 100 | "Service is slow!" / "Hire waiters & arrange serving plates to serve customers faster." |
| `happy` | customer just paid | none | icon only |

- Banners render as text from `EmoteMessages` keyed by emote name (localizable, moddable) `[proposed]`. Reason: the original used images with the text baked in. The `noFood` message mentions tips, so reword it while there are no tips (v1).

## 7. Waiter state machine [original]

States: 0 idle / find work; 1 going to dirty table; 2 cleaning; 3 going to serving table; 4 delivering; 5 walking to idle spot.

| State | Think behavior | Next |
|---|---|---|
| 0 | `pickJob` | 1, 3, 4 or 5 |
| 1 (beside dirty table) | `beginClean` on plate; true: `countdown = cleaningTime`, state 2; false (already cleaning): reset, `pickJob` | 2 or 0 |
| 2 (cleaning) | `countdown -= 1`; stay while `countdown > 0` and plate remains; else `beginClean` again, reset, `pickJob` | 0 |
| 3 (beside serving table) | if target table still has a hungry patron and `assignedWaiter` is nil or me: `takePortion`, carry (animation `carry`), `goServe`; otherwise: reset, `pickJob`. No portion left: `pickFoodSource` for another serving table; none: reset, `pickJob` `[proposed]` (the original keeps trying, `quirks.md`) | 4, 3 or 0 |
| 4 (beside customer's table) | if chair still has a person and table has no food: put plate down (animation back to `walk`); reset, `pickJob`. If not, the waiter keeps the portion for the next hungry customer | 0 |
| 5 (idle spot) | face angle 0 or 90 at random, reset, `pickJob` | 0 |

`clearJob`: state 0, clear food source and table, release `table.assignedWaiter` if me, idle, clear emote.

### 7.1 Job choice [original]
```
cands = tables with needsServing + tables with needsCleaning
sort cands by distance from the waiter (nearest first)
for t in cands:
    if t has a dirty plate:   if goTidy(t): done
    elif waiter carries food: if goServe(t): done
    else:                     if pickFoodSource(): remember t; done
none worked: clear emote; pickIdleSpot()
```
- `needsServing`: chair's person physically at the chair, table has no fresh plate, `assignedWaiter` nil. `needsCleaning`: dirty plate (status 1 or 2), no assigned waiter. Dirty and hungry tables are ranked together by distance only.
- `goTidy(t)`: fails if the plate is already being cleaned. Path to the table or its chair, end excluded (stop beside it): whichever is nearer the waiter is tried first, then the other. Success: state 1, `t.assignedWaiter = me`. Failure: `blocked`, next candidate. `goServe(t)`: same paths; success: state 4, `assignedWaiter = me`.
- `pickFoodSource`: serving tables with portions sorted by distance; none: `noFood` emote, fail. Pick random index `r`; if `dist(source[r]) < 2 * dist(source[0])` move it to the front (factor 2.0 is a data constant). Try in order; first with a path wins (state 3); all fail: `blocked`.
- A waiter carries one portion. Waiters fetch only from serving tables, never stoves.
- `pickIdleSpot`: if the nearest serving table is within a threshold and no other idle waiter is within 0.5 tiles, stay; else go through the serving tables nearest first, trying the empty squares around each one (all 8, diagonals included, but not the tile just inside the door) in random order and skipping any with another stationary waiter within 0.5 tiles; first reachable becomes the destination (state 5). None at all: head for a random tile in the room, end excluded, staying in state 0. With no serving tables in the room, stay put. While staying put, each think has a 1 in 4 chance of turning to angle 0 or 90. The threshold is √2 tiles `[inferred]`, so diagonally next to a table counts. Our pack uses 1.5 `[proposed]`. Reason: waiters stop on whole tiles, so it gives the same result and rounding can't rule out the diagonal.

### 7.2 Cleaning [original]
- A plate cleans over `cleaningTime` 1 s (live; bundled 2) on its own timer, started by whoever calls `beginClean`. Player tap on a dirty plate (status 1) starts the same clean and resets any waiter assigned to it. At the end the plate is removed and `plateCleaned` posts.
- The waiter's state-2 countdown only bounds how long it stays in state 2. Waiters never clean stoves.

### 7.3 Assignment [original]
`table.assignedWaiter` stops two waiters doing one job. It isn't set while a waiter is still fetching the food, so several can set off for the same customer, and those who find the table claimed when they reach the food give up. Set by `goTidy`/`goServe`, and kept until the waiter drops the job (`clearJob`), so also while they clean.

### 7.4 Waiter count [original]
- Original: `waiterCount` saved per restaurant; `updateHeadcount` adds/removes one waiter per call to match. Hires came from a config list `Waiters` (offers: `name`, `slots`, `unlockedAtLevel`, `price` coins, `premiumPrice` bucks, `unlockEarlyModifier`; key name inferred, not bundled). No auto-increase on level-up; `Level.waiterCount` is only a fallback when a loaded restaurant has `waiterCount == 0`.
- v1: the live `Waiters` offers [original, live]: waiters 2..10, hired with coins (10, 25, 250, 3,500, 7,500, 15,000, 35,000, 60,000, 80,000) once the offer's level is reached (L0, 2, 6, 10, 15, 22, 26, 34, 45 for restaurant 0; later restaurants cost more). There are no free waiter offers. Save `waiterCount` per restaurant. They can be hired before that level for bucks, 1 to 175 (D3).
- Start state (D24): 1,000 coins, 15 bucks, level 1, popularity 69.29, 2 stoves, 2 serving tables, 6x8 room, 1 waiter.

## 8. Movement and pathfinding [original]

| Item | Rule |
|---|---|
| Grid | up to 64x64, coordinates from 1 (default map 63x63) |
| Passable | x, y in [1, mapSize], cell empty or the door |
| Blockers | furniture footprints only; people never block |
| Neighbors | 4 orthogonal at cost 1, and 4 diagonal at cost 99, so diagonals are a last resort. Only the tile stepped onto has to be passable |
| Algorithm | A*, Manhattan heuristic, open list sorted by estimated total |
| Goal test | node within 1.0 of goal |
| Include end | customers: true (chair, door); waiters: true for idle spots, otherwise false, so they stop on the tile above, below or to either side of the target that they reach first |
| Failure | open list empty or open count above 1023: "No Path Found" |
| Path shape | straight runs collapsed to turning points; start/goal truncated to int tiles |
| Speed | `walkSpeed` 1.7 tiles/s, all people (live; bundled 1.4) |
| Moving | step `walkSpeed * dt`; snap on arrival; angle from movement vector; sprite suffix `-front` if angle <= 135 else `-back` |
| Door | tile (0,2), inside (1,2), outside (0,1.5), opens 1.5 s on entry and exit |
| Stray fix | idle person with a coordinate under 1.0 snaps to (1,2) |
| No path | `blocked` emote, stay in state, retry next think |

Keep the 1023 open-list cap.

### Chair/table pairing [original]
After every furniture change: `chairsAtTable = 0`, clear chair links; for each chair in furniture-array order look at the faced cell `(round(x + cos(angle)), round(y + sin(angle)))` inside the grid; if it holds exactly a `Table` (not a serving table) with no chair yet, link and add 1. Linked chairs rotate to face the table. First chair in array order wins a contested table. No neighbor search.

## 9. Person types [original]

`Person` data table: `personID`, `isWaiter`, `animationPrefixes`.

| personID | isWaiter | Animation keys |
|---|---|---|
| patron1 to patron5 | false | stand, walk, sit, eat, idle |
| server1, server2 | true | stand, walk, carry, work, idle |

Prefix mapping: patrons `stand` and `walk` = `patronN-walk`, `sit` = `patronN-sit`, `eat` = `patronN-eat`, `idle` = `patronN-idle`; waiters `stand` = `serverN-walk`, `walk` = `serverN-walk`, `carry` = `serverN-carry`, `idle` = `serverN-idle`. Waiter `work` maps to the `serverN-clean` frames `[proposed]` (original mapped it to walk frames; the clean art exists and fits wiping). Cosmetic only, no stat differences. `Person` stays a data table so mods add types; art is the remake's own.

## 10. Offline catch-up for people and sales [original]

Same model as `03-cooking.md` section 8 (`catchUp` when `dt > 60 s` or the first tick after launch):
```
rate    = min(chairsAtTable, customerCap) / averageVisitTime   // portions/s, averageVisitTime = 30 (live)
runsOut = totalPortionsOnServingTables / rate                   // 0 if rate is 0
ratio = dt / runsOut
runsOut == 0 or ratio >= 1: cash out all; else each pile cashes out portions * ratio, rounded down
clear every person and plate; popularity restored to its pre-absence value
```
Coins only (`servingPrice * portions`), no XP, no popularity change. People are rebuilt by normal spawning on resume. `dt = now - savedTimestamp` replaces the server value; no timestamp uses 1800 s `[proposed]`. Modal shows coins gained when `dt > 60 s` (D9).

## 11. Quirks

Odd behaviour, and whether we copy it, is listed in `quirks.md`.
