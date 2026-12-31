# Events

Draft for review.

An event is an announcement that something happened, such as "a dish was put on a serving table". Whoever announces it doesn't know or care who is listening. That's what lets modules and mods react to each other without being tied together.

Everything runs inside the game itself, so an event is just a function call. No server or outside library is involved.

## Events or services?

| | Event | Service |
|---|---|---|
| Says | "this happened" | "please do this" or "can I do this?" |
| Answer | none | yes: the result, or a refusal with a reason |
| Who responds | anyone, or no one | the one module in charge |
| Example | `dishPutOnServingTable` | `economy.spend({ amount: 50, reason: "recipe" })` |

If you need an answer, call a service. If you're telling others what you did, announce an event.

## Two kinds

- **After events** report a fact: `dishPutOnServingTable`, `levelUp`. They can't be cancelled, because it has already happened.
- **Before events** ask permission: `beforeSpend`. Any listener can cancel, and then nothing happens. Everything that happens in the game gets one, even a timer running out (D52). The one exception is saving, because blocking it could lose the player's progress.

Cancelling only means that the thing doesn't happen. If a mod cancels a dish finishing, the dish stays unfinished, and what happens next is up to the mod. The game doesn't guard against mods that make it play badly.

Add each before event when its action is built or next changed.

```ts
// Listening
const stop = game.events.on("dishPutOnServingTable", (event) => { /* react */ });
stop(); // stop listening

// Cancelling
game.events.on("beforeSpend", (event) => event.cancel("Not today!"));

// Announcing
game.events.emit("dishPutOnServingTable", { recipeId, servingsAdded, servingTableId });

// Announcing a before event
const { cancelled, reason } = game.events.emitBefore("beforeSpend", { amount, currency });
if (cancelled) return { ok: false, reason: "cancelled", message: reason };
// reason is a text key or plain text (see architecture.md, "Text and assets")
```

## Rules

1. **Update first, announce second.** When you hear `dishPutOnServingTable`, the dish is already on the serving table.
2. **Listeners run straight away, in a fixed order**: highest priority first, then load order. The same actions always give the same result.
3. **After events raised by a listener wait their turn**: the current one finishes first. Before events are answered on the spot, because the caller needs to know whether to go ahead. There's a limit on how many can follow from one action, so mods can't loop forever.
4. **One broken listener doesn't stop the others.** It's skipped and logged. A broken listener never cancels anything.
5. **After events are read-only.** To change an outcome, wrap a service (`modding.md`).
6. **Events about time carry exact times.** `cookStarted` includes `finishAt`, which is what reminders and catching up depend on.
7. **Events aren't saved.** The save file holds the state of the game, and that's enough to pick up where you left off.
8. **Events also fire while catching up on time away**, marked `whileAway: true`, so the screen doesn't replay hours of sounds and animations.

## The list

A starting set; each module adds more as it's built. All of them carry `at`, the time it happened.

| Event | From | Carries |
|---|---|---|
| `beforeSpend` *(can cancel)* | `economy` | `currency`, `amount`, `reason` |
| `coinsSpent`, `bucksSpent` | `economy` | `amount`, `reason` |
| `coinsEarned`, `bucksEarned` | `economy` | `amount`, `source` |
| `xpGained` | `progression` | `amount`, `source` |
| `levelUp` | `progression` | `from`, `to` |
| `cookStarted` | `kitchen` | `stoveId`, `recipeId`, `finishAt` |
| `cookFinished` | `kitchen` | `stoveId`, `recipeId`, `spoilsAt` |
| `cookCancelled` | `kitchen` | `stoveId`, `recipeId` |
| `dishSpoiled` | `kitchen` | `stoveId`, `recipeId` |
| `dishPutOnServingTable` | `kitchen` | `recipeId`, `servingsAdded`, `servingTableId` |
| `servingTaken` | `kitchen` | `recipeId`, `servingsLeft`, `servingTableId` |
| `foodPutOnTable`, `plateEmptied` | `plates` | `tableId`, `recipeId` |
| `plateCleaned` | `plates` | `tableId` |
| `starEarned` | `recipes` | `recipeId`, `stars` |
| `cookbookUnlocked` | `recipes` | `cookbookId` |
| `furniturePlaced`, `furnitureMoved`, `furnitureRemoved` | `restaurant` | `furnitureId`, `x`, `y` |
| `furnitureBought`, `furnitureSold` | `shop` | `furnitureId`, `price` |
| `upgradeUnlocked` | `upgrades` | `kind`, `newLimit` |
| `customerArrived`, `customerPaid`, `customerGaveUp` | `customers` | `customerId`, plus `amount` or `reason` |
| `customerLeft` | `customers` | `customerId`. Sent whenever a customer is removed, whatever the reason |
| `waiterArrived`, `waiterLeft` | `waiters` | `waiterId`. `waiterLeft` is sent whenever a waiter is removed, whatever the reason |
| `popularityChanged` | `popularity` | `from`, `to` |
| `dayStarted` | kernel clock | `date` |
| `beforeShowMessage` *(can cancel)* | `messages` | `kind`, `text` |
| `messageShown` | `messages` | `messageId`, `kind`, `text` |
| `messageClosed` | `messages` | `messageId`, plus `buttonId` if a button was pressed |

Mods can announce their own, starting with the mod's id: `bank-cap.reached`.
