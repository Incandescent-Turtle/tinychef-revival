# Roadmap

## Done
- **Research** into the original game.
- **Spec**: how each system works (the pages in this folder).
- **Project setup**: the tools, and a page that runs.
- **Drawing the room**: the floor, furniture as coloured blocks, panning and zooming. The room comes from a JSON file, the first small piece of a pack.
- **Images by id**: furniture uses its image, or a coloured block when there isn't one.
- **Cooking a dish**: click a stove, choose from a few recipes, and watch the timer.
- **Serving it**: click the finished dish to move it to a serving table.
- **Coins**: a counter, and dishes cost coins to cook.
- **Restaurant module**: owns the room and its furniture, and pairs each chair with the table it faces.
- **Pathfinding**: the shortest way between two tiles, around the furniture.
- **People**: what customers and waiters share: walking along a path, and thinking once a second.
- **Customers arrive**: they come in at the door, choose a seat and sit down. However unpopular the restaurant is, they come until there are two, the original's minimum.
- **Smooth walking**, and a clock that keeps the game running for 2 minutes after you hide its tab, then stops. The restaurant starts empty when you come back (D44).
- **Customers give up**: they leave when they've waited too long, which lowers popularity. Popularity decides how many come.
- **Waiters arrive**: one comes in at the door, and stands beside a serving table.
- **Customers eat and pay**, which raises popularity, then leave a dirty plate.
- **Waiters work**: they take the nearest job, carrying food to a hungry customer or cleaning a dirty table.
- **Drawing plates** on customers' tables: full, half-eaten or dirty. Every dish looks the same for now.
- **Drawing waiters at work**: carrying a covered dish, and cleaning a table (D47).
- **Cleaning by hand**: click a table to clean its dirty plate.
- **Test starts**: `?start=full-kitchen` starts a game in a chosen state, in development only (`07-saves.md` §8).
- **Saving**: the game saves in the browser and carries on after a refresh. Coming back to a hidden game that stopped reloads it from the save. The device can hold several saves, and the game opens the last one played.

## Next: first playable
A small working game before anything else: click a stove, pick a dish, let it cook, put it on a serving table, and a waiter carries it to a customer, who eats it and pays.

1. **Finish saving**: a menu to switch between saves (D50), toasts and popups (D51), keeping food that's being carried or eaten, and the coins earned while you were away. Carry on from the saves menu, the second part of step 5 in `07-saves.md` §8.

Each part is a module that owns its data (`modules.md`). Modules call each other's functions and announce events, so modding can be added later without a rewrite.

Not in it: levels, XP, stars, spoiling, Chef Bucks, the shop, moving furniture, mods.

## After that
1. **The rest of the core loop**: levels and XP, cookbooks and stars, spoiling, and the icons over people's heads.
2. **Shop and decorating**: buy furniture, move it around, and expand the room.
3. **Modding** (`modding.md`): packs that override each other, wrapping functions, and loading mods. Tested with the bank cap mod and homework earns coins.
4. **The rest of the base game**, for one restaurant: Chef Bucks, tutorial and news board.
5. **Installable web app**, hosting and cloud saves.
6. **Art and sound** of our own.
7. **Modding tools**: a developer kit and command line.
8. **Public site.**

## Left for later
Small things skipped while building, so they aren't forgotten. Remove each one when it's done.
- **Double-click to zoom** (`08-ui-flow.md`).
- **Trying it on a real phone**: dragging and pinching have only been tested with simulated touch.
- **Walls and the door** (`05-restaurant.md`): the room is only a floor so far.
- **Text by key** (`architecture.md`): the first menus use plain English. Switch before adding a second language or text mods.
- **Checking pack files for mistakes**: a misspelled furniture kind leaves the page blank, and a recipe with no `cookCost` breaks the coin count. Needed before other people make mods.
- **Loading dish images only when needed** (`architecture.md`): everything loads at the start for now.
- **Choosing the serving table** (`03-cooking.md`): food goes to a table that already has that dish, or else the first empty one.
- **Throwing a dish away, and cleaning the stove** (`03-cooking.md`).
- **Letting mods step in when coins are spent** (`architecture.md`): `canBuy` and `beforeSpend`. Needed for modding.
- **An interface for each module** (`modding.md`), listing what a replacement must offer, and one each for customers and waiters. Wait for the modding step, because the lists will keep changing until then.
- **Faster pathfinding for big rooms**: fast enough up to about 30x30. If bigger rooms turn out slow, first remember which tiles have furniture, then switch the search to A*, and then remember whole routes until the furniture moves.
- **A finished Fried Chicken on one stove in a new game** (`05-restaurant.md` §8): it's there for the tutorial. Needs that recipe and the tutorial.
- **Diagonal steps** (`04-customers-staff.md` §8): people should squeeze between furniture diagonally when there's no other way. It never comes up in the starting room.
- **A picture for each dish** (`09-audio-art.md` §3): plates always use `dish.default`. They should use the recipe's own picture when there is one.
- **Drawing furniture from behind** (`05-restaurant.md`): furniture facing the previous row or column needs a back image, and a chair's back rest should be drawn over the person sitting there.
- **Random numbers from a seed** (`architecture.md`): choosing a seat uses plain `Math.random` for now.
- **A setting for how long the game runs in a hidden tab** (D44): 2 minutes by default, up to about 30. Say that popularity can drop in that time. Needs a settings screen.
- **Finding a path from between two tiles**: it fails, because the search only moves in whole tiles. Needed when furniture can move, since a customer's chair can be moved while they walk to it.
- **Selling the food left on customers' tables** (`04-customers-staff.md`) after time away. For now it's thrown away. Step 7 in `07-saves.md` §8 puts it back on the serving tables (D49), and step 8 sells it with the rest.
- **Two tabs open at once** (`07-saves.md` §8): an old tab with the same save open can overwrite newer progress. Needed before the game is hosted.
- **Playing in two tabs at once** (`07-saves.md` §8), each with a different save. How it should work isn't decided.
- **Before events for the actions already built** (D52, `events.md`), such as cooking, a dish finishing and customers arriving.
- **Dirty serving tables** (`03-cooking.md`): a serving table should need cleaning once its food runs out. For now it's empty straight away.
- **A progress bar while cleaning** (`08-ui-flow.md`): a plate looks dirty until it's gone.
- **Noticing a new table** (`04-customers-staff.md`): a customer whose seat has no table should start waiting for food if one is put in front of them. Needed when furniture can move.
- **The customer cap rising with level** (`04-customers-staff.md`): it stays at 5, the cap for the first levels. Needs levels.
- **Idle waiters turning, and keeping off the tile inside the door** (`04-customers-staff.md` §7.1): an idle waiter should sometimes turn to face another way. They also shouldn't choose the tile just inside the door to wait on, which only matters if a serving table is next to it. Turning needs people drawn facing different ways.
- **Hiring waiters, and removing one when there are too many** (`04-customers-staff.md`): there's always 1 for now. Needs the upgrades module.
- **Tests**: removed for now. Write them once more systems are built and work together.
- **A browser tab icon.**

## Later
- **A modding guide**, for people and AI agents who want to make mods. It should explain how to do common things and include dos and don'ts. For example, to change how many servings a dish gives, change that value; don't cancel the event before it's served and redo the serving yourself. Write it once modding works.
- **One UI system for every screen**: the menus use plain HTML and CSS until then.
- **More of the original**: neighborhoods (D2), the Academy (D1, D32), the prize wheel and the mystery box (D4).
- **Core mod pack**: official mods with alternative mechanics and extra content that don't belong in the faithful base game. Candidates are the prep mini-game (D6), bigger Chef Bucks payouts (D10) and perhaps the bucks-to-coins exchange (D11).
- **More dishes**: perhaps recipes that were removed before 1.6.6, and new ones of our own, with our own art.
- **Several doors**: custom restaurants can have more than one, each with a weight for how often customers use it. The original only ever had 1.
- **Couches and booths**: furniture with several seats, and tables that serve more than one customer. In the original, each table serves only one. Needs furniture that covers several tiles.
- **The ultimate guide**: a full walkthrough of the game with screenshots, covering XP and levels (with a graph of both XP curves), every cookbook with its dishes, star requirement and how it unlocks, every neighborhood, recipes, furniture, staff, expansions and the Academy.
