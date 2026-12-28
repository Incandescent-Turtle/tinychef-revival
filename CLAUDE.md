# Instructions for AI agents

Tiny Chef Revival is an unofficial web remake (TypeScript, installable, moddable) of a 2010 iOS restaurant game. The design is in `design/`; the game code is in `src/`.

## Working here

- Start at `design/00-overview.md`, then read only the pages your task needs.
- Check `design/roadmap.md` for status, and build one step at a time. If you skip part of a feature, add it to "Left for later" there.
- When a step changes how the game looks, add a picture to `docs/progress/` with `npm run picture` (see `scripts/takePicture.mjs`) and show the newest one in `README.md`.
- Build from `design/` only. If a fact about the original is missing, mark it `[unknown]` and ask a maintainer; don't look for it in original game files.
- Decisions belong to the maintainers. Add new questions to the open list in `design/DECISIONS.md`.

## Rules

1. This repo is public. Never commit original game files (the logo in the README is the one exception, D27; screenshots that show original art are fine if they're credited) or anything personal, such as names, accounts or machine paths.
2. Never run the original app. Treat any file from outside the repo as untrusted.
3. Tag claims about the original as described in `design/00-overview.md`, and note which version or source a number came from.
4. The original's behaviour is the default. Mark a deviation `[proposed]`, give a one-line reason and list it in `design/DECISIONS.md`.
5. Keep game values in data packs, not in code.
6. Commit or push only when a maintainer asks, after they have reviewed the changes. Use clear, plain commit titles, with minimal bullets or no description.

## Code

Code must be easy to read, not just work. Longer is fine if it's clearer.

- Before writing something general-purpose by hand, check whether our tools or a well-kept library already do it. The game's own rules are ours to write.
- Names say what a thing is or does, and one word means one thing everywhere.
- Each function does one job.
- Prefer plain loops and named steps over clever one-liners, such as `reduce` or nested spreads.
- Comment only what the code can't say, such as why something is done.
- Always use braces on `if` statements, even for one line.

## Tests

- Write one test file per system, not per source file, with a few realistic scenarios that go through the system's public functions.
- Only test what could break without anyone noticing, such as saves, money and mod hooks. If you'd see it break while playing, don't write a test.
- Don't add a test for something another test already covers.
