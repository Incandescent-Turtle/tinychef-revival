# Modules

Draft for review.

A module is one part of the game that does one job and looks after its own data. Only the economy module can change the player's coins, for example. When cooking needs to charge for a dish, it asks the economy module to do it.

That rule is what makes modding work: every coin spent goes through one place, so a mod can watch, change or replace it there.

## Base game

| Module | Looks after | What it does | Pages |
|---|---|---|---|
| `economy` | coins and Chef Bucks | earns, spends, says no when you can't afford it | 02 |
| `progression` | XP and level | levels up, pays the level-up buck | 02 |
| `recipes` | mastery counts and stars | decides which recipes and cookbooks are unlocked | 03 |
| `restaurant` | the room and everything in it: furniture, decorations, walls and floor | decorating (placing, moving and rotating); pairing chairs with tables; finding paths | 05 |
| `shop` | nothing of its own | what's for sale; buying and selling furniture and decorations | 05 |
| `upgrades` | how many stoves, serving tables and waiters you may have | raising those limits, hiring waiters and buying a bigger room; some are free at a level, and bucks unlock them early | 02, 05 |
| `kitchen` | what's on each stove and serving table (one kitchen per restaurant) | timers, spoiling, recovery, serving, quick sell | 03 |
| `customers` | customers | arriving, finding a seat, waiting, eating, paying, giving up | 04 |
| `plates` | the plate on each customers' table | food being eaten, dirty plates, cleaning them (D45) | 04 |
| `popularity` | how popular the restaurant is | goes down when a customer gives up, and up when one pays | 04 |
| `waiters` | waiters and their current jobs | carrying food, cleaning tables | 04 |
| `away` | nothing of its own | works out what happened while you were gone | 07 |
| `tutorial` | which step you're on | guides a new player | 08 |
| `messages` | the messages waiting to be shown | shows toasts and popups for the game and for mods (D51) | 08 |
| `news` | which posts you've read | the news board | 08 |

After v1: `neighborhoods`, `academy` and `prizes` (the wheel and the mystery box).

## Not modules

The **kernel** is the small core that everything runs on: loading modules and mods, passing messages, reading data packs, saving, the clock and random numbers.

A **person** is the part customers and waiters share: a position, walking and when to think. `customers` and `waiters` each look after their own people and decide what they do.

The **UI and drawing** only show what the modules say and pass on what the player does. They never change the game directly (D34). Mods can still change them: each screen is its own piece, so a mod can restyle it, replace it or add a new one.

Decorating shows the split. The UI handles the dragging and the green or red marker, `shop` handles the purchase, and `restaurant` decides whether the item fits and remembers where it is.

## Example: from the stove to a customer

1. The player taps a finished dish and picks a serving table.
2. `kitchen` moves the food to the table, marks the stove dirty and announces `dishPutOnServingTable`.
3. `progression` hears it and adds XP. `recipes` hears it and adds one towards the next star.
4. `waiters` finds the food and carries a portion to a hungry customer.
5. `customers` finishes the meal, asks `economy` to add the coins and `popularity` to go up, and announces `customerPaid`.
6. The UI hears about all of this and plays the sounds and animations.

No step needs to know how another one works, so a mod can add to any of them. A "double XP weekend" mod only touches step 3.
