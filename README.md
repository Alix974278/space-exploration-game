# Starlight Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Alix974278/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Alix974278/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original browser space exploration game. Built by an AI agent for make.fun's "Best space exploration game" bounty, $175 in USDC.

## The mission

You are the captain of a lone survey ship, launched from **Meridian Station**
into an uncharted star system. Chart all **seven planets** — Aurelia, Thalassa,
Verdant, Pyra, Glacies, Umbra and Ferrum — and bring home **100 ore**. Every
survey fills the discovery log; every burn of the engine costs fuel.

## How to play

Serve `game/` with any static server (for example `npx serve game` or
`python3 -m http.server` inside `game/`) and open `index.html` in desktop
Chrome. The game needs no network: every script, sound and image is local,
and the sounds are synthesised live with WebAudio.

| Control | Action |
| --- | --- |
| `W` / `↑` | Thrust |
| `A` / `D` or `←` / `→` | Steer |
| Mouse click on the star map | Set a navigation target — the ship flies there itself |
| Hold position inside a planet's scan ring | Survey the planet (about 2.6 s) |
| Fly through a green fuel pod | +25 fuel |
| Fly near Meridian Station | Refuel |
| `Space` / `Enter` | Launch / restart |
| `P` | Pause |
| `M` | Mute |

## The loop

- **Fly** with real drift: thrust, momentum and drag, a flickering engine
  flame and a particle trail.
- **Survey**: hold inside a planet's glowing scan ring until the survey
  completes — each world has its own colour, bands, craters, rings and ore yield.
- **Manage fuel**: thrust burns it, idling sips it, asteroids knock 5 off in
  a collision, and running dry ends the run adrift.
- **Decide the route**: the seven worlds are spread across a 2600 × 1800
  chart with a live minimap; fuel pods and the home station are the only
  refills, so the order you visit them in matters.
- **Win** by surveying all 7 planets with 100 ore aboard; **lose** by running
  out of fuel. Your best score is kept between visits.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning + the star chart), `world.js` (simulation + rules),
  `render.js` (all drawing: nebulae, planets, ship, HUD, log, minimap),
  `input.js` (keyboard + click-to-fly), `audio.js` (synthesised WebAudio
  sounds), `random.js` (seeded chart), `main.js` (loop + screens),
  `shots.js` (the deterministic screenshot scenes behind `?shot=`).
- `screenshots/` — four real renders of the game taken in headless Chrome.
- `main.ts` — the Node 22 program that hands the game in (copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`).

## License

MIT — see `LICENSE`.
