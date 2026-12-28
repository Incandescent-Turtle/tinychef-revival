# Tiny Chef Revival

**An unofficial fan remake of Tiny Chef (TinyChef), the 2010 iPhone restaurant game by TinyCo that shut down in 2015.**

![The original Tiny Chef logo](docs/original-logo.png)

*The original game's logo, which belongs to its owners.*

Tiny Chef by TinyCo was a mobile game I spent a lot of time playing. Queuing up dishes, setting a timer on my phone, serving them at my restaurants, unlocking new restaurants and dishes, purchasing new cookbooks, decorating my restaurant, etc. It was a fun game to pass the time, and I loved the little restaurants I made.

In 2015, Tiny Chef servers were shut down. Even if you had the game downloaded, it was impossible to play. Most content was sent to your device from their servers, and without their servers, the apps don't even start. So I set out to remake the game -- not just make a similar game -- but to remake the exact game I used to play. I obtained old game files and server-sent cached files, and extracted hundreds of recipes and textures and game mechanics.

So, here is Tiny Chef Revival: an unofficial fan remake of **Tiny Chef**, TinyCo's 2010 restaurant game for iOS, whose servers shut down in 2015. The goal is a faithful version that runs in the browser, works offline and can be modded.

**There's no playable game yet.** The design is written, and a small playable slice comes next. See the [roadmap](design/roadmap.md).

## Progress so far

![A small isometric restaurant in the original game's art, with customers at their tables, a waiter by the serving tables and a dish on each stove. Same starting layout as the real game](docs/progress/10-starting-room.png)

*The remake running with some of the original game's art, which belongs to its owners. That art isn't included here: the game comes with [its own](docs/progress/07-customers.png).*

You can click a stove, pay for a dish, cook it and put it on a serving table. Customers come in and sit down, and a waiter stands by the serving tables, but nobody gets served yet. The [progress book](docs/progress/README.md) shows how the game has looked along the way.

I intend to host a free-to-play, offline-friendly version of the game once it is finished. A website for this project will be set up, as well as an email list.

Tiny Chef Revival is still in development. If you'd like to see it finished, a star helps other people find it.

## What's here

The [`design/`](design/00-overview.md) folder explains how the game should work, system by system:

- [Overview](design/00-overview.md): what the first version includes, and how a round of play works
- [Cooking](design/03-cooking.md), [customers and staff](design/04-customers-staff.md), [economy](design/02-economy.md) and [the restaurant](design/05-restaurant.md): the core systems
- [Decisions](design/DECISIONS.md): what has been settled, and what's still open

The rest of the pages are listed in the [overview](design/00-overview.md#5-index-of-design-pages). The game code is in `src/`.

The design documents were created after decompiling an IPA file from an old IOS device, as well as reading the bundled assets as well as cached assets (ones the server sent down to devices). So decisions come from the actual game! The architecture and code do not come from the game files, they were designed and written from the ground up. That allows more features to be supported, namely, the ability to add mods and texture packs to the game!

AI tooling was used in the decompilation and reverse engineering process.

## Running it

You'll need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

`npm test` runs the tests, and `npm run build` makes the version that gets hosted.

## Contributing

This project isn't accepting contributions right now. I would recommend starring the repo and looking out for our website launch. You are welcome to fork the project, as it is open source, but I think it would be more productive to wait till I have a little more architecture and design fleshed out!

## License

[MIT](LICENSE). Use it however you want, including commercially, just credit me (keep the copyright notice). This covers our own code and docs only; Tiny Chef and its original assets belong to their owners.

Not affiliated with TinyCo or Jam City.
