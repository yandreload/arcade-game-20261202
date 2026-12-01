# Guppy Dash

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/yandreload/arcade-game-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/yandreload/arcade-game-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Guppy Dash is an original arcade game that runs offline in a desktop browser from its own files. You are a little orange guppy in a coral reef: snack on golden pellets for points, dodge the spiky puffers and the drifting jellies, and ride the waves as the reef gets faster and busier. Three hearts, endless waves, and a best score to beat.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome and click to begin. No build step, no network request, no dependencies: `game/` is plain static files.

## How to play

- **WASD / arrow keys** — swim
- **Mouse** — steer toward the pointer while it moves; **click / Space** — start and restart
- **P** — pause · **M** — mute · **R** — restart
- **Pellets** — +10 points each (double during a star)
- **Puffers and jellies** — one sting costs a heart; slipping past one is +5
- **Bubble** — a shield that pops instead of you, once
- **Star** — double points for 10 seconds

Waves last 20 seconds each. Every new wave makes the puffers and jellies faster and more frequent, and the guppy's snacks worth the same — the risk is the game. Tip: grab a star first, then eat — every pellet is worth double while it lasts.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. Screenshots are real renders of this game's own code, staged deterministically from `shots.json` (`?shot=start|play|frenzy|end&seed=7`):

- `1-start.jpg` — the title screen over a living reef
- `2-play.jpg` — mid-game: pellets, a puffer and a jelly, score climbing
- `3-frenzy.jpg` — a later wave, dense and fast
- `4-end.jpg` — game over with the final score

---

<sub>Entered on [make.fun](https://make.fun/?ref=yandreload&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
