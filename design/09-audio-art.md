# 09 Audio and art

Every image and sound is looked up by a stable asset id through a pack manifest. The game ships its own art, starting from free asset sets; other art styles are alternative packs (D28).

Baseline: the original game, build 1.6.6. Tags as in `00-overview.md`.

## 1. Rules `[proposed]`
1. All art and sound is our own or openly licensed. No TinyCo art, sound or logo (D27). While developing, `VITE_REPLACEMENT_ART` in `.env.development.local` can point to the manifest of another art folder, kept out of git. Its images replace ours with the same id. Hosted builds ignore it.
2. Game code, data tables and mods refer to asset ids, never file names.
3. Attribution goes in `ASSETS.md`, generated from pack metadata.

## 2. Packs
The default pack holds art and sound that are our own or openly licensed. Alternative packs use the same manifest format and can replace any asset id.

Free assets to consider (check each license first):
- Kenney's Food Kit and Furniture Kit (CC0, 3D)
- KayKit's Restaurant Bits (KayKit packs are generally CC0)
- jpcu's [Isometric Kitchen Sprites](https://jpcu.itch.io/isometric-kitchen-sprites) (reported as CC BY 4.0, which requires attribution)

3D models can be rendered to isometric sprites with Blender running without its window: an orthographic camera at about 60 degrees on X and 45 on Z, scaled to the 2:1 tile grid (page 05 §1). The same script can write the manifest entries (id, file, anchor, footprint).

## 3. Asset ids
Lowercase, dot-separated, stable, language independent.
| Category | Pattern | Example |
|---|---|---|
| Dish image | `dish.<recipeId>.<variant>`, variant in full, half, serve, stove, stovehalf, stovebad, thumb | `dish.friedchicken.stovebad` |
| Dish with no picture of its own | `dish.default.<variant>` | `dish.default.half` |
| Dirty plate, the same for every dish | `plate.dirty` | |
| Furniture | `furn.<furnitureId>.<view>`, view = main, thumb, or `n/e/s/w` orientation, `back`/`front` layer | `furn.basic-red-stove.thumb` |
| Wall, floor, door | `wall.<id>`, `floor.<id>`, `door.<id>.<state>` | |
| Person atlas | `person.<patron1..5 or server1..2>`; frames `person.<id>.<anim>.<facing>.<n>` | `person.server1.carry.front.2` |
| Person, until they're animated | `person.<look>.<pose>`, pose = standing, sitting (customers), carrying, cleaning (waiters). A look is only used if it has every pose for that kind of person | `person.waiter1.carrying` |
| Backdrop | `backdrop.<neighborhood>.<left/right>` | `backdrop.downtown.left` |
| UI | `ui.<area>.<name>` with state suffix | `ui.hud.coins` |
| Icon | `icon.<name>` | `icon.bucks` |
| Font | `font.<role>` | `font.counter` |
| Tutorial image | `tutorial.<step>` | |
| Sound | `sfx.<event>`, `music.<role>` | `sfx.cook.start`, `music.game` |
| String | not an asset; see page 08 | |

Dish variants map one-to-one to the original files `full` (full portion on a serving table), `half` (half-eaten), `serve` (drag image), `stove` (cooked on stove), `stovehalf` (cooking), `stovebad` (spoiled), `thumbnail` `[original]`. Original builds had 29 dish sets in 0.1 and about 95 in 1.5.1+. v1 ships 272 recipes (D7), so the default pack needs art or a placeholder for each.

## 4. Manifest per pack `[proposed]`
JSON entries `{ id, file or atlas+frame, anchor (x,y as fraction), footprint (tiles, furniture only), frames and fps (animations), volume (sound), loop }`.
- Footprint stays in data (`Furniture`); the manifest anchor must match the iso tile (2:1 diamond, 80x40 px) so packs with different art align.
- Missing id falls back: pack, default pack, placeholder (labelled coloured shape), and is logged.
- Pack metadata carries license and attribution.
- Mods ship packs plus data tables.

## 5. Sprite structure the renderer must support
- People: 5 customer looks and 2 waiter looks `[original]`. Customer animations `idle` 10 frames, `walk` 7, `eat` 6, `sit` 1, per facing `front` and `back`; waiter `idle` 1, `walk` 7, `carry` 7, `clean` 6. Only two facings; mirroring gives the others `[original]`. Frame prefixes follow `Person.animationPrefixes` (page 01); the waiter `work` state maps to `clean` `[proposed]` (the original data pointed `work` at `walk`; see page 04).
- Furniture: orientation frames when `hasFaceUpFrames`; separate back and front layers when `hasFrontBackSplit`; wall decorations of 2x2 tiles `[original]`.
- Walls and floors are tiled images; doors have closed, open and frame parts.
- Backdrops: one left and one right half per neighborhood; v1 has one (D2).
- Fonts: a webfont for text and a bitmap or SDF font for counters and popularity `[proposed]`; the original used two bitmap fonts (`13americantype` for counters and labels, `17americantype` for popularity). The default pack uses open-licensed fonts.
- HUD, shop, modal and tooltip art follow page 08; baked-in text is replaced by string keys and generic frames `[proposed]`.

## 6. Sounds
Defaults for the sound event map. Event ids are `[proposed]`; original names in brackets `[original]`. v1 plays the original-equivalent events; social, box and wheel events come with those features.

| Event id (original name) | Sound id | In v1 |
|---|---|---|
| `ui.modal.open` (`modalAppearing`) | `sfx.ui.slideopen` | yes |
| `ui.modal.close` (`modalDisappearing`) | `sfx.ui.slideclosed` | yes |
| `ui.shop.tap` (`kTapDecorate`) | `sfx.ui.tap` | yes |
| `shop.buy`, `shop.sell`, `furniture.drop` | `sfx.place` | yes |
| `cook.tapClean` (`tapClean`) | `sfx.clean` | yes |
| `stove.info` (`stoveInfoAppeared`) | `sfx.bubbling` | yes |
| `cook.start` (`recipeCooked`) | `sfx.cook.start` | yes |
| `cook.done` (`recipeDone`) | `sfx.cook.done` | yes |
| `food.serve` (`recipeServed`) | `sfx.serve` | yes |
| `share.snapshot` (`snapshotTaken`) | `sfx.shutter` | only if snapshots exist |
| `customer.pay` (`customerPaid`) | `sfx.pay` | yes |
| `customer.eat` (`customerEating`) | random of 4 eating clips | yes |
| `star.earned` | `sfx.star` | yes |
| `level.up`, `cookbook.unlocked` (`levelupfix`) | `sfx.levelup` | yes |
| `social.levelUp`, `tip.send`, `tip.collect`, `tip.jingle` | levelup, pay, collecttips, tipjarjingle | with social |
| `mystery.open` | `sfx.levelup` | after v1 |
| `prize.wheelShown`, `.spinning`, `.tick`, `.revealed`, `.claimed` | five spinner sounds | after v1 |

Music: `music.loading` until the game scene starts, then `music.game` loop. The HUD sound button mutes all sound and music; the mute flag persists as `soundMuted` `[original]`.
Eating clips: random pick, with a minimum gap since the last one of 5 s `[original]`.
The original had no level-up sound in 0.1; 1.6.2+ played `levelupfix` for level-up, so v1 uses it `[original]`.

## 7. Formats `[proposed]`
| Asset | Format |
|---|---|
| Images | PNG or WebP |
| Animations | sprite atlas with a JSON descriptor (frame rect, offset, rotated flag) |
| Sound | Ogg Vorbis or Opus, plus M4A/AAC for Safari; mono effects, loop-safe music, one file per sound id |
| Fonts | webfont, or an atlas with a descriptor for counters |

Packs may ship 1x and 2x images; the game scales at runtime with smoothing.

## 8. Animation defaults `[placeholder]`
Original frame rates and tweens are unknown. Defaults: idle 4 fps, walk 8 fps, eat 6 fps, carry 8 fps, clean 8 fps; modal in/out 0.2 s; folder slide 0.4 s; floating text rise 1 s. Reason: plausible for 6-9 frame loops and matches the observed UI timings. Walk speed is `GameLogicParameters.walkSpeed` (page 01).

## 9. Other art content
Themed furniture sets, seasonal dishes and cookbook covers exist in the original `[original]` and their content ships in v1 (D7), with our own art. Neighborhood map, wheel, mystery-box and academy art come with those features after v1 (D2, D4, D1). Seasonal schedule is unknown, so seasonal art is a manual toggle `[proposed]`.
