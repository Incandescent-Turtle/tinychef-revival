# Modding

Draft for review.

Tiny Chef Revival is built to be modded. The base game stays faithful to the original, and anything that changes how it plays is a mod. The base game is itself a set of modules (`modules.md`), so mods use the same system the game does.

## Two kinds of mod

| | JSON mods | Code mods |
|---|---|---|
| Made of | JSON, images and sound | compiled JavaScript, plus anything a JSON mod can have |
| Good for | recipes, furniture, prices, restaurants, new art, simple rules | new systems, new screens, changing how something works |
| Where they run | everywhere | self-hosted and desktop versions |
| Safety | can't run code | can run code, so the player is shown what it wraps, replaces and asks permission for, and has to agree |

As a rule of thumb: new content or a small tweak is a JSON mod, and a new system is a code mod.

| Written as JSON | Written as code |
|---|---|
| restaurants, neighborhoods, recipes, items, prices, timings | money rules, cooking, customer behaviour, saving, scheduling |

## What a mod looks like

A mod is a folder with a `pack.json` that says what it is and what it touches:

```json
{
  "id": "bank-cap",
  "version": "1.0.0",
  "requires": { "economy": "^1" },
  "wraps": ["economy.canBuy"],
  "listens": ["coinsSpent", "dayStarted"],
  "stateNamespace": "mods.bank-cap",
  "config": { "dailyCap": { "type": "number", "default": 500 } }
}
```

| Field | Meaning |
|---|---|
| `requires` | the modules it needs, and which versions |
| `wraps` | the module functions it steps in on |
| `replaces` | the functions or whole modules it takes over |
| `listens` | the events it reacts to |
| `stateNamespace` | where its own saved data lives; it can't write anywhere else |
| `config` | settings the player can change |
| `permissions` | anything beyond the game itself, such as `network` (code mods only) |

The game checks this file when the mod loads. A mod that wraps, replaces or listens to something it didn't list is refused.

## Hooking into the game

There are four ways in, from lightest to heaviest. Use the lightest one that works.

### 1. Listen to an event

React after something has happened. You can't change it.

```ts
game.events.on("dishPutOnServingTable", (event) => {
  game.log(`${event.recipeId} is on a serving table`);
});
```

### 2. Cancel an event

Some events are announced *before* something happens, and their names start with `before`. Those can be cancelled, with a reason to show the player.

```ts
game.events.on("beforeSpend", (event) => {
  if (event.amount > 500) event.cancel("That's too expensive!");
});
```

### 3. Wrap a function

Step in around a module's function without replacing the module. `next` carries on to the original, or to the next mod in line.

```ts
const unwrap = game.registry.wrap("economy.canBuy", (args, next, ctx) => {
  // Stop it: return your own answer and never call next.
  if (ctx.state.spentToday + args.cost > ctx.config.dailyCap) {
    return { ok: false, reason: "daily-cap", message: "Daily cap reached" };
  }
  // Let it through.
  return next(args);
}, 10);
```

The same shape does all three jobs:

| To... | Do this |
|---|---|
| stop it | return your own answer without calling `next` |
| change what was asked | `return next({ ...args, cost: args.cost * 2 })` |
| change the answer | `const answer = next(args);` then return a changed copy |

- `ctx` holds the mod's own saved data (`state`), its settings (`config`) and a logger.
- The last argument is the priority: higher runs first. Ties are settled by load order, so the result is always the same.
- `wrap` returns a function that removes the wrapper again.
- If your wrapper crashes after calling `next`, that result is kept, so the original never runs twice.

Messages can be plain text, as here, or a text key that can be translated: `{ key: "bank-cap.reached" }`, with the words in the mod's `strings/en.json`.

### 4. Replace a function or a module

Take over completely. The original never runs, but other mods' wrappers still do.

```ts
// One function
game.registry.replace("customers.pickSeat", (args) => closestFreeSeat(args));

// A whole module: it must offer everything economy@1 offers
game.registry.replaceModule("economy@1", {
  coins, canBuy, spend, earn,
});
```

Only one mod can replace a given thing. If two try, the game names both and asks the player to choose.

### 5. Add your own kind of customer or waiter

Customers and waiters are each created in one function, so a mod can step in there and return its own:

```ts
game.registry.replace("waiters.createWaiter", (args) => new RobotWaiter(args));
```

There are two ways to make one:

- **Extend ours** for a small change. It's less work, but an update to our class could break it.
- **Write your own** for something very different. It only has to offer what the waiter interface lists, and can work however it likes inside.

The game only checks for the interface, so it accepts both.

Most mods don't need this. Use the simplest one that does the job:

| To... | Do this |
|---|---|
| make waiters faster or customers more patient | change the value in a data pack |
| change one decision, such as which seat to pick | wrap or replace that function |
| add a special kind of customer or waiter | return your own, as above |
| change how all of it works | replace the `customers` or `waiters` module |

## JSON rules

Common logic doesn't need code. A rule names what it hooks, when it applies and what to do:

```json
{
  "target": "economy.canBuy",
  "when": { "field": "mods.bank-cap.spentToday", "op": "gte", "value": "@config.dailyCap" },
  "then": [{ "action": "deny", "message": "Daily cap reached" }]
}
```

**What it hooks**: `target` wraps a module function, and `on` listens to an event. A rule has one or the other.

**When**: a `field`, an `op` and a `value`.
- `op` is one of `eq`, `neq`, `lt`, `lte`, `gt`, `gte` or `in`.
- Combine conditions with `and`, `or` and `not`.
- A field can be something in the call (`args.cost`), the event (`event.amount`), the game (`economy.coins`) or the mod's own data (`mods.bank-cap.spentToday`).
- A value starting with `@` is looked up, such as `@config.dailyCap` or `@economy.coins`. That's how you compare a cost with the player's coins.
- `{ "sum": [...] }` adds several fields together.

**Then**: a fixed list of actions.

| Action | Does | Example |
|---|---|---|
| `deny` | stops it and tells the player why | `{ "action": "deny", "message": "Too expensive!" }` |
| `modify` | changes what was asked, or the answer | `{ "action": "modify", "field": "args.amount", "multiply": 2 }` |
| `set` | sets the mod's own data | `{ "action": "set", "field": "spentToday", "value": 0 }` |
| `add` | adds to the mod's own data | `{ "action": "add", "field": "spentToday", "value": "@event.amount" }` |
| `emit` | announces an event | `{ "action": "emit", "event": "bank-cap.reached" }` |
| `log` | writes a note for debugging | `{ "action": "log", "message": "Cap reached" }` |

`deny` works on a `target` or on a `before` event, where it cancels the event:

```json
{
  "on": "beforeSpend",
  "when": { "field": "event.amount", "op": "gt", "value": 500 },
  "then": [{ "action": "deny", "message": "That's too expensive!" }]
}
```

`modify` works only on a `target`. Neither works on an event about something that has already happened. The game checks every rule when the mod loads, and says which rule is wrong and why.

Anything beyond this is a code mod.

## Adding to the UI

Mods add UI by describing it, so simple mods don't need drawing code. The game has named places (*slots*) where mods can put things, such as the bottom bar, the settings screen or the news board. What's shown updates by itself when the data behind it changes.

```ts
game.ui.add("bottomBar", {
  type: "button",
  label: "Homework",
  onPress: () => game.ui.open("homework"),
});
```

A code mod can also replace a whole screen.

## When something goes wrong

- A wrapper or listener that fails is skipped and logged, and the game carries on.
- Events can set each other off, but only a limited number of times in a row, so mods can't loop forever.
- Developer mode shows every mod that touched a call, in order.
- Turning a mod on or off saves the game and reloads it. A mod that's off adds nothing, and its saved data is kept in case it comes back.

## Examples

### Bank cap (JSON)

Limits how much you can spend each day. With the `pack.json` above, it's three rules:

```json
[
  {
    "target": "economy.canBuy",
    "when": {
      "field": { "sum": ["mods.bank-cap.spentToday", "args.cost"] },
      "op": "gt",
      "value": "@config.dailyCap"
    },
    "then": [{ "action": "deny", "message": "Daily cap reached" }]
  },
  {
    "on": "coinsSpent",
    "then": [{ "action": "add", "field": "spentToday", "value": "@event.amount" }]
  },
  {
    "on": "dayStarted",
    "then": [{ "action": "set", "field": "spentToday", "value": 0 }]
  }
]
```

### Homework earns coins (code)

Shows a maths question and pays coins for a right answer.

```ts
function checkAnswer(question: Question, answer: number) {
  if (answer !== question.solution) return;
  game.services.economy.earn({ amount: game.config.reward, source: "homework" });
  game.state.solved += 1;
}
```

The `"homework"` label says where the coins came from, so another mod could, say, double only homework money.

### Investments (code)

Adds a screen where you put coins aside and get more back later. Each investment saves the time it finishes, so it keeps growing while the game is closed.

### A new recipe (JSON)

One row in `config/Recipes.json`, plus the dish's images. How rows are added to a table is in `01-data-formats.md`.

```json
{
  "id": "garlicbread", "name": "Garlic Bread", "unlockedAtLevel": 3,
  "cookTime": 600, "cookCost": 20, "servings": 40, "servingPrice": 1
}
```

## Tools for modders

Built once the game is playable and hosted: a starter template, the example mods above, and a command-line tool.

`tcmod init`, `validate`, `test`, `dev`, `build`, `pack`

- Modders write TypeScript or JavaScript and compile it themselves. The game only loads JavaScript.
- The toolkit provides types and documentation for everything a mod can use.
- Mods can be tested without opening the game, which also lets AI coding agents write and check them. The starter template includes `CLAUDE.md` and `AGENTS.md` instructions for them.
- While developing, saving a file reloads the game with the new version of the mod. Reloading a mod without restarting the game may come later.
- Desktop players can install a mod by dropping its folder into the mods folder.

## Core mod pack

The project will ship its own set of optional mods; candidates are in `roadmap.md`.
