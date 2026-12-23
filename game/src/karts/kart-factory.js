// Kart construction + race reset: grid slots, 21 item crates (7 rows of 3),
// 12 boost pads. Player starts 5th so the pack fight starts immediately.
'use strict';

function makeKart(i) {
  const row = Math.floor(i / 2), col = i % 2;
  const idx = Track.N - 14 - row * 11;
  const lane = col === 0 ? -52 : 52;
  const [x, y] = Track.lanePoint(idx, lane);
  return {
    i, name: RACERS[i].name, sprite: RACERS[i].sprite, body: RACERS[i].body,
    skill: RACERS[i].skill, isPlayer: i === 0,
    x, y, angle: Track.angleAt(idx), vx: 0, vy: 0, speed: 0,
    idx, progress: idx - Track.N, lap: 1, finished: false, finishTime: Infinity,
    item: null, pendingItem: null, rouletteT: 0, comeback: false,
    boostT: 0, shieldT: 0, spinT: 0, drift: 0, driftCharge: 0, wasDrifting: false,
    offroad: false, onDirt: false, inShortcut: false,
    useShortcut: false, shortcutDecisionLap: 0,
    laneBias: (rnd() - 0.5) * 110, laneT: rnd() * 6, itemT: 2 + rnd() * 5,
    rank: i + 1, lapTimes: [],
  };
}

function resetRace() {
  seed = 20261223;
  karts = RACERS.map((_, i) => makeKart(i));
  // Player starts 5th on the grid: swap visual slots, keep identities.
  const order = [1, 2, 3, 4, 0, 5, 6, 7];
  const slots = karts.map(k => ({ x: k.x, y: k.y, angle: k.angle, idx: k.idx, progress: k.progress }));
  order.forEach((kartIdx, slot) => Object.assign(karts[kartIdx], slots[slot]));

  crates = [];
  for (let s = 60; s < Track.N; s += 92) {
    for (const lane of [-58, 0, 58]) {
      const [x, y] = Track.lanePoint(s, lane);
      crates.push({ x, y, idx: s, active: true, respawn: 0, bob: rnd() * 6.28 });
    }
  }
  pads = [];
  const PAD_SAMPLES = [20, 105, 140, 175, 215, 290, 320, 380, 455, 490, 565, 640];
  PAD_SAMPLES.forEach((s, n) => {
    const lane = [0, -42, 42][n % 3];
    const [x, y] = Track.lanePoint(s, lane);
    pads.push({ x, y, angle: Track.angleAt(s) });
  });
  bananas = []; particles = []; floaters = [];
  raceTime = 0; playerLapStart = 0; playerBestLap = Infinity; shake = 0;
  stats = { driftBoosts: 0, itemsUsed: 0, shortcutUses: 0 };
  camX = karts[0].x; camY = karts[0].y;
  updateRanks();
}
