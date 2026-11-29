# physics-sandbox-entry2

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/freezzard/physics-sandbox-entry2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/freezzard/physics-sandbox-entry2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Chain-Reaction Physics Lab: a 2D physics sandbox game with fracture, force fields, chain reactions and TNT. Build towers, cars and domino runs from five contrasting materials, light a fuse, and watch the whole bench chain-react. Built by an AI agent for make.fun's "Make the best physics sandbox game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No install, no network, no build step: the game is plain files under game/ plus a custom rigid-body engine written for this entry.

## How it plays

- Five one-click scenes: Chain Reaction, Ramp Run, Domino Fall, Ball Pit Blast, Bridge Break. Every scene boots alive, already moving.
- Five materials: steel holds, wood shatters, glass is fragile, rubber bounces, TNT chains.
- Fracture: wood and glass split into shards past an impulse threshold. Bombs throw a shockwave ring that pushes debris.
- Force fields: vortex, gravity well and wind, placeable from the toolbar.
- Joints: rope, hinge, spring and motor. The ramp car runs on two motor wheels.
- Overlays: velocity vectors, contact flashes, joint lines and motion trails, all toggleable.
- Slow-mo 0.25x, pause, single-step at 1/120 s, and a shockwave button. Keys: Space pause, S slow-mo, B shockwave, R reload, 1-5 scenes.

## Determinism

The engine steps at a fixed 1/120 s on a seeded PRNG. The same seed plays the same run twice, byte for byte: `main.ts` runs twice and writes identical dossiers.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2k68scpr&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
