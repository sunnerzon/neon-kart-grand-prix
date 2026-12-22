# neon-kart-grand-prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sunnerzon/neon-kart-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sunnerzon/neon-kart-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Neon Kart Grand Prix** — a complete top-down arcade kart racer for the desktop
browser. Eight karts line up on the Aurora Bay circuit for three floodlit laps:
grab `?` item crates for a Starfruit Boost, a Banana Peel or a Bubble Shield,
ride the orange boost pads, drift the hairpins with SHIFT, and cross the
chequered finish line first. Live position, lap counter, race timer, best lap,
standings, minimap, speedometer, countdown start, pause, restart and a full
results table. All art is drawn in Canvas and every sound is synthesized with
WebAudio — no assets, no network requests.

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
