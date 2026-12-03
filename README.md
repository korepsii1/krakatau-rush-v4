# Krakatau Rush v4 — Volcano Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/korepsii1/krakatau-rush-v4/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/korepsii1/krakatau-rush-v4/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Entry for the [best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).

A complete top-down racing game on a volcanic island circuit. You are the red
car, starting last (P6) against five rivals — Maya, Bimo, Sari, Dewa and Agus —
over 3 laps. Cyan boost pads give a speed kick, the field rubber-bands so the
race stays close, and the finish line decides the places.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network needed; everything is local.

- **↑ / W** accelerate, **↓ / S** brake, **← → / A D** steer
- **Enter** or click to start, **R** restart, **P** pause
- First across the line after 3 laps wins. Watch the lap counter, the
  position readout (P1/6), the speedometer and the field tower on the right.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the loop
- `game/src/track.js` — the island circuit (closed Catmull-Rom loop, boost pads)
- `game/src/cars.js` — the six-car field and their pace
- `game/src/physics.js` — acceleration, braking, steering, boost, off-track drag
- `game/src/ai.js` — rival racing lines, corner braking, rubber-banding
- `game/src/race.js` — grid, countdown, laps, positions, results (pure logic)
- `game/src/render.js` — island, track, cars and the huge HUD (canvas 2D)
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover|start|battle|finish`)
- `tools/probe.mjs` — headless probe: autopilot runs a full race, checks it
  finishes and is deterministic
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see `LICENSE`.
