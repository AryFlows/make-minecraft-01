# Sproutcraft

[![Make Minecraft](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01)
[![Rank](https://make.fun/badge/make-minecraft-01/AryFlows/make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01)
[![Reward](https://make.fun/badge/make-minecraft-01/AryFlows/make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01)

A 2D canvas voxel sandbox built from scratch for make.fun's **Make Minecraft (with a twist!)** bounty:
you farm the world instead of mining it. All art is drawn with canvas shapes and every sound is
synthesised with the Web Audio API. No images, samples, fonts or network requests.

## The twist: the world is grown, not mined

In an ordinary voxel game you dig blocks out of the ground. In Sproutcraft the ground gives you
**seeds**, and the blocks you build with are **plants** you raise:

- **Barkwood seeds** grow into a small mossy tree that harvests as a barkwood block.
- **Slate seeds** grow into a stone shrub that harvests as a slateblock.
- **Glimmer seeds** grow into a glowing gem-blossom that harvests as a glimmerblock.

A seed only advances while its soil is **damp** and **daylight** is reaching it, through four visible
stages: seed mound, sprout, bud, ripe. Watered soil dries out after about 18 seconds; ponds keep their
banks damp for free and refill your watering can. At dusk growth slows, at night it stops, and the
run ends when the **frost night** arrives. So a good build is no longer a deep mine: it is a
well-watered, sun-facing farm, and the map's pond and buried seed pods become the places worth
exploring.

## Goal and how to play

Harvest **6 gem-blossoms** before the frost-night timer (2:00) runs out. If the clock reaches zero
first, the run fails. Harvesting a ripe plant also leaves seeds behind (gem-blossoms leave two), so
the farm keeps going if you keep it watered.

| Input | Action |
| --- | --- |
| `A` / `D` or arrows | Walk |
| `W`, `↑` or `Space` | Jump |
| `1` – `7` | Pick a hotbar slot: three seed types, the watering can, then the three harvested blocks |
| Left click | Use the selected slot; a ripe plant is always harvested |
| Right click | Pour water on soil (also waters the soil under a plant) |
| `R` | Restart, also the on-screen restart button |
| `M` | Mute / unmute the generated sound |

Plant a seed in an empty cell directly above soil, water that soil, wait for the sun, then click the
ripe block-plant to harvest it. Harvested blocks can be placed again (they need a neighbouring block)
to build with. Rock can be dug through with a click, and seed pods buried in the rock crack open into
extra seeds.

## Run it

The game is static files with no build step. Serve `game/` with the bundled server:

```sh
node serve.ts          # http://localhost:8080
```

Then open <http://localhost:8080>. A plain static file server pointed at `game/` works too.

### Screenshot staging

`game/index.html` accepts `?shot=start|play|end&seed=N` to stage a deterministic scene and sets
`window.__shotReady = true` once two frames of that scene have been painted. `play` also takes
`&moment=harvest` for a later farm. `shots.json` lists the four screenshots and the URLs they came
from.

## Hand-in layout

- `game/` — the whole game: `index.html` plus ES modules under `game/src/`
  (`config`, `random`, `world` + soil and plants, `player`, `render`, `hud`, `input`, `audio`,
  `shots`, `game` rules and `main` loop).
- `screenshots/` — four real renders of the game in Chromium, the first by name is the cover.
- `main.ts` — copies `game/` and `screenshots/` into the output directory and writes
  `dossier.json` with `vendor/makefun-game.ts`.
- `serve.ts` — the local static server above.
- `vendor/makefun-game.ts` — make.fun's dossier helper, unchanged from the kit.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built with Freebuff for [make.fun](https://make.fun). Licensed under the MIT license in `LICENSE`.
