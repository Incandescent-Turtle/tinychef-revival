# 08 UI flow

Screens, launch flow, HUD, modal queue, tutorial and input model. Rules behind each screen live in the owning page. No pixel parity with the original is needed.

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Screen model [proposed]
- Logical canvas 16:9 (base 480x320 scaled up, letterboxed); world viewport behind a HUD overlay and a modal host. Corner-relative anchors so phones, tablets and desktop work. The restaurant is drawn on a canvas and the HUD and popups are web UI (D35).
- Touch targets at least 44 px. Everything reachable by tap/click; keyboard shortcuts optional.

## 2. Launch flow [proposed]
1. Boot from the local store (page 07); no network step, no upgrade or force-upgrade screens, no config checksum pass.
2. Loading screen shows asset-pack progress only (download or cache warm-up).
3. No save: create new game from `NewGame`, run tutorial (section 6). Otherwise open the last save played. If it can't be loaded, open the saves menu and say why (page 07 section 8, D50).
4. After load: run offline catch-up (page 07 section 2), then raise launch modals through the queue (section 5).
5. No splash or promo modals; announcements go on the news/updates board (D19).

## 3. HUD [proposed]
Elements, with original behaviour where kept [original]:
| Element | Remake behaviour | Owner |
|---|---|---|
| Coins counter | hop animation on change; display only, unless an exchange is added (D25; D11 open) | 02 |
| Chef Bucks counter | display only, unless an exchange is added (D25); no IAP shop, no Tapjoy/free-bucks button | 02 |
| Level badge, XP bar + "N XP" | fill = (xp - XP at level) / (XP next - XP at level); level change queues Level Up | 02 |
| Popularity | label/bar, text `"%d/%d"`; hops on change | 04 |
| Restaurant name | shows active restaurant; tap opens rename dialog | 05 |
| Folder/bottom bar | Decorate (Shop), Expand, Waiters, Settings, News, Share/snapshot, sound toggle; later Map, Social, Menu. Folder hidden during tutorial | this page |
| World tooltips | speech bubble per stove/table state (cook, timer, ready, spoiled, clean, cleaning bar) | 03 |
| Floating "+N" coin popup and floating text | on payment / short messages | 04 |
| Info banner | customer complaint image at top, 5 s; higher priority replaces lower: `dirtyTable`,`tooSlow` 100; `noTable`,`noSeat` 200; `noFood`,`blocked` 300; texts from `EmoteMessages` [original] | 04 |
Buttons for unbuilt features (Map, Social, Prize Wheel, Academy sticker, tip jar) are hidden, not disabled, until the features land. Cross-promo and More Games are not built.

## 4. Screen catalogue
Remake build set by tier (section 9).

### 4.1 Core loop (owner 03)
- Choose Cookbook: opened by tapping an empty stove; cookbook cells, total Recipe Stars, coin/bucks labels. Academy book at index 0 only when Academy is enabled. [original]
- Choose Recipe: paged recipe cards; locked card "Unlocks at Level N". [original]
- Recipe card: thumbnail, name, servings, serving price, ready time, cook cost, 3 mastery stars + bar ("Cook N times to earn a star"), normal and instant buttons, expert banner when mastered. [original]
- Stove Info (cooking stove tapped): thumbnail, time left, Instant Finish (bucks), Cancel. Food Info (table food tapped): servings left, coins per serving, Trash, quick-sell for bucks. [original]
- Tap To Serve (finished dish tapped): Serve and Trash; Serve highlights valid tables (empty or same recipe), player taps one. Full Serving Tables / No Stove Available alerts. Drag-to-serve also supported; tap is the default (D8). [original; proposed both]
- Spoiled Food: "Your <dish> went bad!", restore (bucks, resets spoil timer) or trash. Spoiled Restaurant: once per session when stoves are spoiled, recover all or decline (D12). [original]
- Queued modals: Level Up ("You Reached Level N"), Earned Star, Cookbook Unlocked, Not Enough (coins/bucks shortage). [original]
- Chop/Stir mini-game: not built; a mod (D6). Food Merged: not built (unreachable in original).

### 4.2 Restaurant building (owner 05)
- Shop strip along the bottom in decorate mode: tabs Props, Hangings, Chairs, Tables, Stoves, Servers, Wallpaper, Floors (Mystery first, once the mystery box exists); price boxes (coin vs bucks), level lock "LEVEL n", Done. Stove/Server tabs disabled when no free slot, with overlay text. [original]
- Expand: grid of expansion slots, Confirm Expand "Expand to: WxH". Confirm Sell: "Sell for N" coins (half price paid). Restaurant name edit: required, 1-15 characters, letters/digits/spaces. [original]
- Waiters (hire tiers) and Buy Stove/Serving Table Slot ("Unlock early") dialogs: one generic unlock-offer dialog, including bucks early unlock (D3). [original]
- Map / My Restaurants / Buy Restaurant: after v1, with neighborhoods (D2).

### 4.3 Academy, rewards, social, news
- Academy launch modal, Academy tab (cell states New / In progress / Learned / Expired), dish info, Recipe Learned: after v1 (D1). [original]
- Prize Wheel, My Prizes, Mystery Box reveal: after v1, on by default (D4). [original]
- Tip Jar collect, Visitor HUD, TinySocial tabs, Social Level Up: not in v1 (D5); see page 06 section 5. [original]
- News/updates board: a list of posts from the maintainers (game updates) and from mods, opened from the bottom bar (D19).

### 4.4 System [proposed]
Settings: sound/music volume, language, Export/Import save, Reset (typed confirmation, warning that the save is erased), Credits, Snapshot (download image), Help. Welcome-back modal (While You Were Gone). Not built: Purchase Currency and pending spinner, Tapjoy, More Games, Upgrade/Force Upgrade, Disconnected, Blocking server call, cross-promo, ads, share-to-Twitter.

## 5. Modal queue
- One modal at a time. A modal with `modalPriority` <= 0 is never queued. With nothing open, a modal shows at once. When the screen frees: sort the queue ascending by `modalPriority` (lower number = more important), keep the first `limit` (6), then show the lowest `modalOrder` of those. [original; compare direction medium confidence] (D26)
- Priority table is data (`ModalPriority`), so mods can add modals. Bundled values [original]; the live table swaps Academy to order 30 and Featured thing to 20, and adds social level-up (priority 2, order 60):
| Modal | modalPriority | modalOrder |
|---|---|---|
| Generic/server message | 1 | 40 |
| Mystery box | 1 | 100 |
| While You Were Gone | 2 | 10 |
| Featured promo | 2 | 15 |
| Level up | 2 | 110 |
| Spoiled restaurant | 2 | 120 |
| Academy | 3 | 20 |
| Featured thing | 4 | 30 |
- Event modals (level up, star, cookbook unlock) queue behind whatever is open. Direct player actions (Shop, tapping a stove) go in front only if no queued modal is live; otherwise the tap is ignored while the world is dimmed. [proposed]
- The world stands still while a modal pauses it, and the time that passed is applied when it closes (page 04 §2). No time is lost, so a dish can finish or spoil behind a modal. [original]
- Close by close button, Esc, or backdrop for non-critical modals. Modal in 0.2 s slide with transition sound. [proposed]

### 5.1 Messages [proposed]
One system for telling the player something, used by the game and by mods (D51). It's called "messages" because "notifications" are the alerts outside the game (`architecture.md`).

| Kind | What it does | Example |
|---|---|---|
| Toast | shows briefly, then fades by itself | "You can't afford that" |
| Popup | waits for the player to press a button, and joins the queue above | "While you were gone" |

- Everything goes through one service, such as `messages.show({ kind, text, buttons })`. A message is plain data, and each button has an id, so nothing needs to know who sent it.
- `messageShown` and `messageClosed` announce what happened (`events.md`). `messageClosed` says which button was pressed, if any.
- New kinds can be added without changing the code that sends the others.
- Mods can show messages, listen to the events, and stop a message by cancelling `beforeShowMessage`. A cancelled popup counts as closed with no button pressed. Changing a message comes with modding, by wrapping the service (`modding.md`).
- The first version shows popups one at a time, in the order they were sent. Priorities come later.
- The saves menu is a screen, not a message. Mods may not be able to change it, if each save has its own mods and they load after it's chosen.

## 6. Tutorial [proposed]
Seven beats from the 1.6.2 images [original]: 1 Welcome (OK); 2 tap the finished Fried Chicken; 3 tap Serve; 4 tap a serving plate; 5 "Now your Waiters are serving..." (OK); 6 tap the Stove and cook something new; 7 Great Job, buy tables and chairs in the Shop.
- Steps are data (`Tutorial` table): `id`, `text` (string key), `blocks` (dim world, swallow touches, advance on OK), `advanceOn` (event name, e.g. `foodToServingDish`, `foodToStove`), `highlight` (target id, pulsing ring and arrow), `zoomTile`. Overlay hides while a modal is open. [original mechanics; proposed table]
- Skip button from step 2; completion in `flags.tutorialDone`; Replay in Settings. Folder hidden during tutorial.
- Starts from the normal new-game restaurant (page 05 §8), which has a finished Fried Chicken on one stove. One customer arrives 10 s after step 1.
- No Academy, slot or map tutorial steps; those introduce themselves via their own modals. [original]

## 7. Input model [proposed]
| Action | Input |
|---|---|
| Open recipe chooser | tap/click empty stove |
| Check cooking stove | tap -> Stove Info |
| Done dish | tap -> Tap To Serve; spoiled -> Spoiled Food |
| Serve | tap dish -> Serve -> tap highlighted table; or drag dish onto a valid table (empty or same recipe) (D8) |
| Dispose food | tap food on table -> Food Info -> Trash; or stove Cancel |
| Clean | tap dirty plate or stove (`cleaningTime` progress bar, 1 s) |
| Decorate | HUD Decorate dims world, shows shop strip; tap furniture to select (Sell, Rotate, confirm); drag to move (green valid, red invalid); drag from strip to buy and place; invalid drop cancels |
| Rotate | 4 orientations for chairs/stoves; 180 flip for other rotatable items; none for tables, serving tables, walls, floors, wall decor [original] |
| Sell | half the price paid in coins, with Confirm Sell |
| Pan/zoom | left-drag on empty ground pans, wheel/pinch zooms (clamped 0.5x-2x), double-click toggles zoom; pan clamped to restaurant bounds |

## 8. Text
All text in string tables, one file per language in each pack (`strings/<locale>.json`, keys like `ui.levelup.title`; rules in `architecture.md`); engine renders text over generic frames (no baked text); numbers locale-formatted; plurals and time formats in one place. The original has no game string table (only 70 ShareKit strings). [proposed; original]

## 9. Scope tiers [proposed]
| Tier | Screens |
|---|---|
| Core | Loading, HUD, Choose Cookbook/Recipe, recipe card, Stove Info, Food Info, Tap To Serve (plus drag/click alternative), Spoiled Food, Level Up, Earned Star, Cookbook Unlocked, Not Enough, News board, Shop strip, Expand, Settings, Tutorial |
| v1, after the core loop | While You Were Gone, Spoiled Restaurant, Full Serving Tables / No Stove Available, Buy Waiters and slot dialogs, Confirm Sell, restaurant name edit |
| After v1 | Academy, Map / My Restaurants / Buy Restaurant, Mystery Box, Prize Wheel and My Prizes; social screens to be revisited |
| Dropped | Purchase Currency and pending spinner, Tapjoy, Featured Promo install offer, More Games, Upgrade/Force Upgrade, Disconnected, Blocking server call, Food Merged |
