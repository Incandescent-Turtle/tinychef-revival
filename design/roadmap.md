# Roadmap

## Done
- **Research** into the original game.
- **Spec**: how each system works (the pages in this folder).
- **Project setup**: the tools, and a page that runs.
- **Drawing the room**: the floor, furniture as coloured blocks, panning and zooming. The room comes from a JSON file, the first small piece of a pack.
- **Images by id**: furniture uses its image, or a coloured block when there isn't one.

## Next
1. **Let a second pack override the first**: the start of modding.
2. **Decorate**: drag furniture around, snapped to the grid, and show whether it fits.
3. **The core** (`architecture.md`): events, services with wrapping, the module loader, the clock and repeatable random numbers. Tested with the `economy` module and the bank cap mod.
4. **Vertical slice**: one stove, one recipe, one customer and one waiter, then the full loop of cooking, serving and earning.
5. **The rest of the base game**, for one restaurant: recipes, cookbooks, furniture, shop, expansions, popularity, tutorial, saves and news board.
6. **A first full mod**, homework earns coins, to prove that mods and mod screens work.
7. **Installable web app**, hosting and cloud saves.
8. **Art and sound** of our own.
9. **Modding tools**: a developer kit and command line.
10. **Public site.**

## Left for later
Small things skipped while building, so they aren't forgotten. Remove each one when it's done.
- **Double-click to zoom** (`08-ui-flow.md`).
- **Trying it on a real phone**: dragging and pinching have only been tested with simulated touch.
- **Walls and the door** (`05-restaurant.md`): the room is only a floor so far.
- **Text by key** (`architecture.md`): add it with the first menu.
- **Checking pack files for mistakes**: a misspelled furniture kind leaves the page blank. Needed before other people make mods.
- **Loading dish images only when needed** (`architecture.md`): everything loads at the start for now.
- **A browser tab icon.**

## Later
- **More of the original**: neighborhoods (D2), the Academy (D1, D32), the prize wheel and the mystery box (D4).
- **Core mod pack**: official mods with alternative mechanics and extra content that don't belong in the faithful base game. Candidates are the prep mini-game (D6), bigger Chef Bucks payouts (D10) and perhaps the bucks-to-coins exchange (D11).
- **More dishes**: perhaps recipes that were removed before 1.6.6, and new ones of our own, with our own art.
- **The ultimate guide**: a full walkthrough of the game with screenshots, covering XP and levels (with a graph of both XP curves), every cookbook with its dishes, star requirement and how it unlocks, every neighborhood, recipes, furniture, staff, expansions and the Academy.
