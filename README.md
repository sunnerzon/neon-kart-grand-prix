# neon-kart-grand-prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sunnerzon/neon-kart-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sunnerzon/neon-kart-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# AURORAVELOCITY — drift the floodlit hairpin, steal first with a starfruit · 8 racers · 3 laps · 3 items · 12 boost pads · 1 dirt shortcut

A complete top-down arcade kart racer for the desktop browser. Eight karts in
eight liveries line up on the Aurora Bay circuit for three floodlit laps:

- **Dirt shortcut** — a signed dirt chord cuts the right-hand kink; the
  offroad slowdown is waived inside it, and some AI rivals take it each lap.
- **Drift boost meter** — hold SHIFT through a hairpin to charge the meter,
  release past the tick for a mini-boost.
- **Item roulette + comeback items** — 21 `?` crates spin a roulette;
  leaders draw banana peels and bubble shields, racers in 6th–8th mostly
  draw the Starfruit Boost (longer, tagged COMEBACK ITEM).
- **12 boost pads**, banana peels that spin you once, bubble shields that eat
  exactly one peel, kart-on-kart bumps and mild rubber-banding.
- Live position, lap counter, sector, race clock, best lap, standings tower
  with gap-to-leader seconds, minimap with the shortcut chord, speedometer,
  countdown start, pause, restart, podium + full results table with your
  drift-boost / item / shortcut stats.

All visible art is AI-generated sprite imagery (`game/assets/`: terrain, kart
liveries, item icons, trees, tire stacks, pennants); every sound is synthesized
with WebAudio. No network requests — plain files under `game/`, split into
single-purpose modules (track, karts, ai, items, render, hud, flow).

Controls: ↑/W accelerate · ↓/S brake/reverse · ←→/A D steer · SPACE use item ·
SHIFT drift · R restart · P pause. Mouse clicks START RACE / RACE AGAIN.

## Run it

```sh
# any static server works; the game is plain files under game/
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

To build the make.fun dossier (Node 22+):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
