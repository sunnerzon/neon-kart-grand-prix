// Screenshot staging (?shot=cover|grid|items|finish) + the window.__kart test
// hook. Scenes are real renders of the live game, arranged deterministically:
// cover = lap-2 pack at the shortcut sign, grid = 8 karts on the slots,
// items = roulette + shield + peel moment, finish = full simulated race.
'use strict';

const shotMode = new URLSearchParams(location.search).get('shot');

function placeKart(k, idxRaw, lane, lap, speed) {
  const idx = ((idxRaw % Track.N) + Track.N) % Track.N;
  const [x, y] = Track.lanePoint(idx, lane);
  k.x = x; k.y = y; k.idx = idx;
  k.angle = Track.angleAt(idx);
  k.vx = Math.cos(k.angle) * speed;
  k.vy = Math.sin(k.angle) * speed;
  k.speed = speed;
  k.progress = (lap - 1) * Track.N + idxRaw;
  k.lap = lap;
}

function stageCover() {
  state = 'racing';
  raceTime = 41.2; playerBestLap = 23.8;
  // Player 6th in a tight lap-2 pack rolling toward the shortcut sign,
  // drift meter charged, comeback Starfruit in the item box.
  placeKart(karts[0], 442, -30, 2, 520);
  const ahead = [[478, 34], [470, -44], [462, 40], [455, -8], [448, 52]];
  const behind = [[434, 30], [426, -46]];
  ahead.concat(behind).forEach(([idx, lane], n) =>
    placeKart(karts[n + 1], idx, lane, 2, 470 - n * 12));
  const p = karts[0];
  p.item = 'boost'; p.comeback = true;
  p.driftCharge = 0.82; p.drift = 0.65; p.boostT = 0.9;
  karts[3].shieldT = 5;
  const [bx, by] = Track.lanePoint(492, -18);
  bananas.push({ x: bx, y: by, owner: 2, age: 3, rot: 1.2 });
  for (let i = 0; i < 30; i++) { spawnFlame(p); spawnSmoke(p); }
  for (let i = 0; i < 14; i++) spawnSmoke(karts[4]);
  addFloater(p.x - 156, p.y + 74, 'DRIFT BOOST!', '#4de8ff');
  const [cx, cy] = Track.lanePoint(454, 0);
  camX = cx - 24; camY = cy - 52; camZoom = 0.98;
  updateRanks();
}

function stageGrid() {
  state = 'countdown'; countdownT = 2.4;
  const [gx, gy] = Track.at(Track.N - 26);
  camX = gx - 30; camY = gy - 46; camZoom = 0.88;
  addFloater(gx - 30, gy - 190, 'ON THE GRID — 8 KARTS · 3 LAPS', '#ffe14d');
}

function stageItems() {
  state = 'racing';
  raceTime = 68.5; playerBestLap = 22.9;
  // Final-lap pack on the bottom straight, heading for the finish line:
  // roulette spinning for the player in 7th, a shielded rival, a peel on the
  // racing line, and the leader burning a starfruit boost.
  placeKart(karts[0], 650, 38, 3, 455);
  const ahead = [[686, -30], [680, 42], [674, -52], [668, 18], [662, -38], [656, 56]];
  ahead.forEach(([idx, lane], n) => placeKart(karts[n + 1], idx, lane, 3, 480 - n * 8));
  placeKart(karts[7], 642, -44, 3, 440);
  const p = karts[0];
  p.rouletteT = 0.55; p.pendingItem = 'boost'; p.comeback = true;
  p.driftCharge = 1.0; p.drift = 0.5;
  karts[3].shieldT = 6;                    // ORION, third in the queue
  karts[1].boostT = 1.2;                   // VEX leads, starfruit burning
  const [bx, by] = Track.lanePoint(659, -6);
  bananas.push({ x: bx, y: by, owner: 4, age: 3, rot: 2.4 });
  for (let i = 0; i < 26; i++) spawnFlame(karts[1]);
  for (let i = 0; i < 16; i++) spawnSmoke(p);
  addFloater(karts[1].x + 30, karts[1].y - 104, 'STARFRUIT BOOST', '#ffe14d');
  addFloater(karts[3].x + 86, karts[3].y - 118, 'BUBBLE SHIELD', '#4de8ff');
  addFloater(bx + 46, by + 104, 'BANANA PEEL', '#ffd166');
  addFloater(p.x - 96, p.y - 104, 'COMEBACK ITEM!', '#ff7ac8');
  camX = 96; camY = 952; camZoom = 0.96;
  updateRanks();
}

function simulateSeconds(seconds) {
  if (state === 'title' || state === 'finished') startRace();
  state = 'racing';
  aiDrivesPlayer = true;
  const end = raceTime + seconds;
  let guard = 0;
  while (raceTime < end && state === 'racing' && guard++ < 200000) stepWorld(1 / 60);
  aiDrivesPlayer = false;
  const p = karts[0];
  return { state, raceTime, player: { name: p.name, lap: p.lap, rank: p.rank, finished: p.finished } };
}

function stageFinish() {
  simulateSeconds(400);
  camX = karts[0].x; camY = karts[0].y - 30; camZoom = 0.95;
}

resetRace();
if (shotMode) {
  titleEl.classList.add('hidden');
  if (shotMode === 'cover' || shotMode === 'race') stageCover();
  else if (shotMode === 'grid') stageGrid();
  else if (shotMode === 'items') stageItems();
  else if (shotMode === 'finish') stageFinish();
}

window.__kart = {
  get state() { return state; },
  get assetsReady() { return spritesReady(); },
  karts: () => karts.map(k => ({
    name: k.name, lap: k.lap, rank: k.rank, progress: Math.round(k.progress),
    finished: k.finished, item: k.item, speed: Math.round(k.speed),
  })),
  raceTime: () => raceTime,
  start: startRace,
  simulate: simulateSeconds,
};
