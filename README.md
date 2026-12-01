# VOIDCORE — Hold the Line

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/rosyidaibnu-ai/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/rosyidaibnu-ai/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for make.fun's **"Make the best arcade game"** bounty
($100 in USDC, top 50 paid). You fly a lone interceptor around the Void Core,
a living crystal at the centre of a neon arena, and burn the void creatures
that spiral in to devour it.

## How to play

- **WASD / arrow keys** — fly
- **Mouse** — aim, **click / hold / Space** — fire
- **E / right-click** — overdrive (once charged)
- **P** — pause, **M** — mute, **R** — instant restart

## The rules, in ten seconds

Shoot the creatures before they reach the core. Every creature that touches
the core — or rams your ship — costs one of your three core lives.

## Depth

- **Combo:** kills without taking a hit raise your score multiplier, up to x5.
- **Close call:** a kill near the core pays +50% — the risk is the reward.
- **Overdrive:** 12 kills without a hit charges it; press E for 6 seconds of
  double fire and double points.
- **Pickups:** rapid fire, shield, and the nova bomb that clears the field.
- **Waves:** five original creature kinds — mites, shards, weavers, splitters
  (which burst into two mites) and armoured brutes — arrive in escalating
  patterns: rings, streams, and mixed assaults.

## Play it

Serve `game/` with any static server and open `index.html` — it plays with no
network request. For local playtesting: `node serve.ts`, then
http://localhost:8080.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — all tuning numbers
- `game/src/random.js` — seeded generator (fixed seeds replay)
- `game/src/audio.js` — synthesised WebAudio sound, no audio files
- `game/src/input.js` — keyboard and mouse
- `game/src/enemies.js` — creature kinds, movement, wave patterns
- `game/src/world.js` — state, waves, collisions, scoring, pickups
- `game/src/render.js` — canvas drawing, HUD, title / pause / game-over screens
- `game/src/shots.js` — deterministic screenshot scenes (autopilot plays the
  real rules from a fixed seed)
- `game/src/main.js` — boot and the one loop
- `main.ts` — the hand-in program (copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
