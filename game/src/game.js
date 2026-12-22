// Neon Kart Grand Prix — race logic, rendering and HUD.
// Top-down arcade karting on the Aurora Bay circuit: 8 karts, 3 laps,
// item crates (Starfruit Boost / Banana Peel / Bubble Shield), boost pads,
// drifting, AI rivals with mild rubber-banding, live rank + minimap.
'use strict';

const cv = document.getElementById('game');
const g = cv.getContext('2d');
const W = 1280, H = 720;
const LAPS = 3;
const ITEMS = ['boost', 'banana', 'shield'];
const ITEM_LABEL = { boost: '★ STARFRUIT BOOST', banana: '🍌 BANANA PEEL', shield: '🫧 BUBBLE SHIELD' };

// Deterministic RNG so screenshots and replays look the same every load.
let seed = 20261223;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
const fmtTime = (s) => {
  if (!isFinite(s)) return '--:--.-';
  const m = Math.floor(s / 60), sec = s - m * 60;
  return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
};

const RACERS = [
  { name: 'YOU',   body: '#ff4757', trim: '#ffe14d', skill: 1.0 },
  { name: 'VEX',   body: '#7a2bd6', trim: '#4de8ff', skill: 0.993 },
  { name: 'MIRA',  body: '#ff7ac8', trim: '#ffffff', skill: 0.984 },
  { name: 'ORION', body: '#2277ff', trim: '#ffe14d', skill: 0.974 },
  { name: 'JUNIPER', body: '#1fbf75', trim: '#fff3b0', skill: 0.955 },
  { name: 'BLAZE', body: '#ff7a1a', trim: '#2b2b3a', skill: 0.945 },
  { name: 'NOVA',  body: '#e8e4ff', trim: '#ff4757', skill: 0.935 },
  { name: 'PEPPER', body: '#ffd166', trim: '#7a2bd6', skill: 0.925 },
];

let state = 'title';            // title | countdown | racing | paused | finished
let karts = [], crates = [], pads = [], bananas = [], particles = [], floaters = [];
let raceTime = 0, countdownT = 0, lastBeep = 9, camX = 0, camY = 0, camZoom = 0.92;
let playerLapStart = 0, playerBestLap = Infinity, shake = 0;
const keys = {};

function makeKart(i) {
  // Grid: two columns behind the finish line (sample 0), staggered rows.
  const row = Math.floor(i / 2), col = i % 2;
  const idx = Track.N - 14 - row * 11;
  const lane = col === 0 ? -52 : 52;
  const [x, y] = Track.lanePoint(idx, lane);
  return {
    i, name: RACERS[i].name, body: RACERS[i].body, trim: RACERS[i].trim,
    skill: RACERS[i].skill, isPlayer: i === 0,
    x, y, angle: Track.angleAt(idx), vx: 0, vy: 0, speed: 0,
    idx, progress: idx - Track.N, lap: 1, finished: false, finishTime: Infinity,
    item: null, boostT: 0, shieldT: 0, spinT: 0, drift: 0, offroad: false,
    laneBias: (rnd() - 0.5) * 110, laneT: rnd() * 6, itemT: 2 + rnd() * 5,
    rank: i + 1, wheelSpin: 0, lapTimes: [],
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
  for (const s of [150, 330, 470, 620]) {
    const [x, y] = Track.lanePoint(s, s % 2 ? -40 : 40);
    pads.push({ x, y, angle: Track.angleAt(s) });
  }
  bananas = []; particles = []; floaters = [];
  raceTime = 0; playerLapStart = 0; playerBestLap = Infinity; shake = 0;
  const p = karts[0];
  camX = p.x; camY = p.y;
  updateRanks();
}

function updateRanks() {
  const sorted = [...karts].sort((a, b) =>
    (a.finished && b.finished) ? a.finishTime - b.finishTime : b.progress - a.progress);
  sorted.forEach((k, i) => k.rank = i + 1);
  return sorted;
}

// ---- driving -------------------------------------------------------------
const MAX_SPEED = 430;          // world units / second on asphalt
function driveKart(k, input, dt) {
  const near = Track.nearest(k.x, k.y, k.idx);
  const prevIdx = k.idx;
  k.idx = near.idx;
  let delta = k.idx - prevIdx;
  if (delta > Track.N / 2) delta -= Track.N;
  if (delta < -Track.N / 2) delta += Track.N;
  k.progress += delta;
  k.offroad = Math.abs(Track.lateral(k.x, k.y, k.idx)) > Track.ROAD_HALF - 6;

  const newLap = Math.floor(k.progress / Track.N) + 1;
  if (newLap > k.lap && !k.finished) {
    k.lap = newLap;
    if (k.isPlayer) {
      const lapTime = raceTime - playerLapStart;
      playerLapStart = raceTime;
      if (k.lap > 1 && lapTime > 5) playerBestLap = Math.min(playerBestLap, lapTime);
      if (k.lap <= LAPS) { Sfx.lap(); addFloater(k.x, k.y - 60, k.lap === LAPS ? 'FINAL LAP!' : 'LAP ' + k.lap, '#ffe14d'); }
    }
  }
  if (!k.finished && k.progress >= LAPS * Track.N) {
    k.finished = true; k.finishTime = raceTime;
    if (k.isPlayer) finishRace();
  }

  if (k.spinT > 0) {
    k.spinT -= dt;
    k.angle += 11 * dt;
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
  } else {
    const fwd = Math.cos(k.angle), fwdY = Math.sin(k.angle);
    const speedAlong = k.vx * fwd + k.vy * fwdY;
    k.speed = speedAlong;
    const steerAuthority = clamp(Math.abs(speedAlong) / 130, 0, 1) * (speedAlong < 0 ? -1 : 1);
    const drifting = input.drift && Math.abs(input.steer) > 0.1 && speedAlong > 190;
    k.drift = lerp(k.drift, drifting ? input.steer : 0, 1 - Math.pow(0.001, dt));
    k.angle += input.steer * (drifting ? 3.1 : 2.35) * steerAuthority * dt;

    let top = MAX_SPEED * (k.isPlayer ? 1 : k.skill);
    if (k.offroad) top *= 0.46;
    if (k.boostT > 0) { k.boostT -= dt; top *= 1.52; spawnFlame(k); }
    if (input.throttle > 0) {
      const accel = (k.boostT > 0 ? 620 : 400) * (1 - clamp(speedAlong / top, 0, 1) * 0.72);
      k.vx += Math.cos(k.angle) * accel * dt;
      k.vy += Math.sin(k.angle) * accel * dt;
    } else if (input.throttle < 0) {
      const brake = speedAlong > 30 ? 560 : 240;
      k.vx -= Math.cos(k.angle) * brake * dt;
      k.vy -= Math.sin(k.angle) * brake * dt;
    }
    // Grip: kill sideways velocity, less while drifting (that is the fun part).
    const nf = Math.cos(k.angle), nfY = Math.sin(k.angle);
    const along = k.vx * nf + k.vy * nfY;
    const sideX = k.vx - along * nf, sideY = k.vy - along * nfY;
    const grip = Math.pow(drifting ? 0.10 : 0.000001, dt);
    k.vx = along * nf + sideX * grip;
    k.vy = along * nfY + sideY * grip;
    const drag = Math.pow(k.offroad ? 0.30 : 0.62, dt);
    if (input.throttle === 0) { k.vx *= drag; k.vy *= drag; }
    const sp = Math.hypot(k.vx, k.vy), cap = top * 1.06;
    if (sp > cap) { k.vx *= cap / sp; k.vy *= cap / sp; }
    if (drifting && Math.random() < 0.75) spawnSmoke(k);
  }
  k.x += k.vx * dt; k.y += k.vy * dt;
  k.wheelSpin += Math.hypot(k.vx, k.vy) * dt * 0.09;
  if (k.shieldT > 0) k.shieldT -= dt;
}

function aiInput(k, dt) {
  k.laneT -= dt;
  if (k.laneT <= 0) { k.laneT = 2.5 + rnd() * 4; k.laneBias = (rnd() - 0.5) * 120; }
  // Rubber-banding keeps the pack honest but beatable.
  const gap = k.progress - karts[0].progress;
  const pace = clamp(1 - gap / 2600, 0.93, 1.05);
  const look = Math.round(16 + Math.hypot(k.vx, k.vy) * 0.055);
  let lane = k.laneBias;
  for (const b of bananas) {                       // swerve around peels
    const d = Math.hypot(b.x - k.x, b.y - k.y);
    if (d < 150) lane = clamp(Track.lateral(b.x, b.y, k.idx) > 0 ? -78 : 78, -84, 84);
  }
  const [tx, ty] = Track.lanePoint(k.idx + look, lane);
  const want = Math.atan2(ty - k.y, tx - k.x);
  const diff = angDiff(want, k.angle);
  const curve = Math.abs(angDiff(Track.angleAt(k.idx + 34), Track.angleAt(k.idx)));
  const targetSpeed = MAX_SPEED * k.skill * pace * clamp(1.12 - curve * 0.85, 0.52, 1);
  const speed = Math.hypot(k.vx, k.vy);
  k.itemT -= dt;
  if (k.item && k.itemT <= 0) { useItem(k); k.itemT = 3 + rnd() * 6; }
  return {
    steer: clamp(diff * 2.4, -1, 1),
    throttle: speed < targetSpeed ? 1 : (speed > targetSpeed * 1.18 ? -1 : 0),
    drift: Math.abs(diff) > 0.62 && speed > 260,
  };
}

function playerInput() {
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  const up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: (up ? 1 : 0) - (down ? 1 : 0),
    drift: !!(keys.ShiftLeft || keys.ShiftRight),
  };
}

// ---- items ----------------------------------------------------------------
function useItem(k) {
  if (!k.item || k.finished) return;
  const item = k.item; k.item = null;
  if (item === 'boost') {
    k.boostT = 1.7;
    if (k.isPlayer) { Sfx.boost(); addFloater(k.x, k.y - 56, 'BOOST!', '#ffe14d'); }
  } else if (item === 'shield') {
    k.shieldT = 7;
    if (k.isPlayer) { Sfx.shield(); addFloater(k.x, k.y - 56, 'SHIELD UP', '#4de8ff'); }
  } else if (item === 'banana') {
    bananas.push({
      x: k.x - Math.cos(k.angle) * 46, y: k.y - Math.sin(k.angle) * 46,
      owner: k.i, age: 0,
    });
    if (k.isPlayer) addFloater(k.x, k.y - 56, 'PEEL DROPPED', '#ffd166');
  }
}

function stepWorld(dt) {
  raceTime += dt;
  for (const k of karts) {
    if (k.finished) { // victory cruise: keep rolling gently
      driveKart(k, { steer: 0, throttle: 0, drift: false }, dt);
      continue;
    }
    driveKart(k, k.isPlayer ? playerInput() : aiInput(k, dt), dt);
  }
  // Kart-on-kart bumps: soft push apart, a little speed traded.
  for (let a = 0; a < karts.length; a++) for (let b = a + 1; b < karts.length; b++) {
    const A = karts[a], B = karts[b];
    const dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy;
    if (d2 > 0.01 && d2 < 44 * 44) {
      const d = Math.sqrt(d2), push = (44 - d) / 2, nx = dx / d, ny = dy / d;
      A.x -= nx * push; A.y -= ny * push; B.x += nx * push; B.y += ny * push;
      const rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
      if (rel < 0) {
        A.vx += nx * rel * 0.42; A.vy += ny * rel * 0.42;
        B.vx -= nx * rel * 0.42; B.vy -= ny * rel * 0.42;
        if ((A.isPlayer || B.isPlayer) && rel < -90) { Sfx.bump(); shake = Math.min(7, -rel * 0.02); }
      }
    }
  }
  for (const c of crates) {
    if (!c.active) { c.respawn -= dt; if (c.respawn <= 0) c.active = true; continue; }
    for (const k of karts) {
      if (k.item || k.finished) continue;
      if (Math.hypot(k.x - c.x, k.y - c.y) < 42) {
        c.active = false; c.respawn = 6;
        // Trailing racers draw stronger items.
        const roll = rnd();
        k.item = k.rank >= 6 ? (roll < 0.62 ? 'boost' : roll < 0.82 ? 'shield' : 'banana')
          : ITEMS[Math.floor(rnd() * 3)];
        if (k.isPlayer) { Sfx.pickup(); addFloater(k.x, k.y - 60, ITEM_LABEL[k.item], '#ffffff'); }
        burst(c.x, c.y, '#4de8ff', 12);
        break;
      }
    }
  }
  for (const p of pads) for (const k of karts) {
    if (!k.finished && Math.hypot(k.x - p.x, k.y - p.y) < 52 && k.boostT < 0.55) {
      k.boostT = 0.85;
      if (k.isPlayer) Sfx.boost();
    }
  }
  for (let i = bananas.length - 1; i >= 0; i--) {
    const b = bananas[i]; b.age += dt;
    for (const k of karts) {
      if (k.finished || (b.owner === k.i && b.age < 1.2)) continue;
      if (Math.hypot(k.x - b.x, k.y - b.y) < 34) {
        bananas.splice(i, 1);
        if (k.shieldT > 0) {
          k.shieldT = 0; burst(k.x, k.y, '#4de8ff', 16);
          if (k.isPlayer) addFloater(k.x, k.y - 56, 'SHIELD SAVED YOU!', '#4de8ff');
        } else {
          k.spinT = 1.15; burst(k.x, k.y, '#ffd166', 14);
          if (k.isPlayer) { Sfx.slip(); shake = 6; addFloater(k.x, k.y - 56, 'SLIPPED!', '#ffd166'); }
        }
        break;
      }
    }
  }
  updateRanks();
}

// ---- particles & floaters --------------------------------------------------
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = 60 + Math.random() * 220;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55, max: 0.55, color, r: 3 + Math.random() * 4 });
  }
}
function spawnFlame(k) {
  particles.push({
    x: k.x - Math.cos(k.angle) * 30, y: k.y - Math.sin(k.angle) * 30,
    vx: -k.vx * 0.35 + (Math.random() - 0.5) * 60, vy: -k.vy * 0.35 + (Math.random() - 0.5) * 60,
    life: 0.3, max: 0.3, color: Math.random() < 0.5 ? '#ff9a1a' : '#ffe14d', r: 6 + Math.random() * 7,
  });
}
function spawnSmoke(k) {
  particles.push({
    x: k.x - Math.cos(k.angle) * 24, y: k.y - Math.sin(k.angle) * 24,
    vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
    life: 0.7, max: 0.7, color: 'rgba(230,230,245,0.5)', r: 7 + Math.random() * 8,
  });
}
function addFloater(x, y, text, color) { floaters.push({ x, y, text, color, life: 1.6 }); }

// Decorative infield dressing, placed once with the seeded RNG.
const decor = [];
{
  let s = 987654321;
  const r2 = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 260; i++) {
    const x = (r2() - 0.5) * 2900, y = (r2() - 0.5) * 2500;
    const near = Track.nearest(x, y, Math.floor(r2() * Track.N));
    if (near.dist > Track.ROAD_HALF + 55) {
      decor.push({ x, y, kind: r2(), size: 14 + r2() * 30, hue: r2() });
    }
  }
}

function roadPath(halfWidth) {
  g.beginPath();
  for (let i = 0; i <= Track.N; i += 2) {
    const [x, y] = Track.lanePoint(i % Track.N, halfWidth);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}

function drawWorld(now) {
  // Grass with mowing stripes.
  g.fillStyle = '#0e5c3a'; g.fillRect(camX - W, camY - H, W * 2, H * 2);
  g.save();
  g.translate(camX, camY); g.rotate(-0.5);
  g.fillStyle = 'rgba(255,255,255,0.045)';
  for (let x = -1800; x < 1800; x += 240) g.fillRect(x, -1500, 120, 3000);
  g.restore();
  for (const d of decor) {
    if (Math.abs(d.x - camX) > 900 || Math.abs(d.y - camY) > 620) continue;
    if (d.kind < 0.62) {                       // floodlit pine
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.beginPath(); g.ellipse(d.x + 7, d.y + 9, d.size * 0.8, d.size * 0.42, 0, 0, 6.283); g.fill();
      g.fillStyle = d.hue < 0.5 ? '#0a4a2c' : '#0d663c';
      g.beginPath(); g.arc(d.x, d.y, d.size, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(120,255,190,0.20)';
      g.beginPath(); g.arc(d.x - d.size * 0.3, d.y - d.size * 0.3, d.size * 0.55, 0, 6.283); g.fill();
    } else if (d.kind < 0.85) {                // grandstand block / tent
      g.fillStyle = ['#352a7a', '#7a2bd6', '#d63d7a', '#2277ff'][Math.floor(d.hue * 4)];
      g.fillRect(d.x - d.size, d.y - d.size * 0.55, d.size * 2, d.size * 1.1);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 6; i++) g.fillRect(d.x - d.size + 4 + i * d.size / 3, d.y - 3, 5, 5);
    } else {                                   // glowing trackside lamp
      const grad = g.createRadialGradient(d.x, d.y, 2, d.x, d.y, 66);
      grad.addColorStop(0, 'rgba(255,240,180,0.55)'); grad.addColorStop(1, 'rgba(255,240,180,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(d.x, d.y, 66, 0, 6.283); g.fill();
      g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(d.x, d.y, 5, 0, 6.283); g.fill();
    }
  }
  // Kerbs: alternating red/white edge bands.
  for (const side of [1, -1]) {
    for (let i = 0; i < Track.N; i += 4) {
      const [x1, y1] = Track.lanePoint(i, side * (Track.ROAD_HALF + 13));
      const [x2, y2] = Track.lanePoint(i + 4, side * (Track.ROAD_HALF + 13));
      g.strokeStyle = (Math.floor(i / 4) % 2 === 0) ? '#e63950' : '#f4f2ff';
      g.lineWidth = 26; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  }
  // Asphalt + centre dashes + neon edge lines.
  g.beginPath();
  for (let i = 0; i <= Track.N; i += 2) {
    const [x, y] = Track.at(i % Track.N);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.strokeStyle = '#2e2e42'; g.lineWidth = Track.ROAD_HALF * 2; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = Track.ROAD_HALF * 2 - 34; g.stroke();
  g.setLineDash([34, 40]);
  g.strokeStyle = 'rgba(244,242,255,0.55)'; g.lineWidth = 5; g.stroke();
  g.setLineDash([]);
  for (const side of [1, -1]) {
    g.beginPath();
    for (let i = 0; i <= Track.N; i += 3) {
      const [x, y] = Track.lanePoint(i % Track.N, side * (Track.ROAD_HALF - 7));
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.strokeStyle = side > 0 ? 'rgba(77,232,255,0.8)' : 'rgba(255,122,200,0.8)';
    g.lineWidth = 4; g.stroke();
  }
  drawStartFinish();
  drawPadsAndCrates(now);
  for (const b of bananas) drawBanana(b.x, b.y, 1);
}

function drawStartFinish() {
  const a = Track.angleAt(0);
  g.save();
  const [cx, cy] = Track.at(0);
  g.translate(cx, cy); g.rotate(a);
  const sq = 19.7, rows = 2, cols = Math.floor(Track.ROAD_HALF * 2 / sq);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    g.fillStyle = (r + c) % 2 ? '#14141f' : '#ffffff';
    g.fillRect(-sq, -Track.ROAD_HALF + c * sq, sq, sq);
    g.fillRect(0, -Track.ROAD_HALF + c * sq, sq, sq);
  }
  // Gantry banner over the line.
  g.fillStyle = '#20103a';
  g.fillRect(-14, -Track.ROAD_HALF - 58, 28, 34);
  g.fillRect(-14, Track.ROAD_HALF + 24, 28, 34);
  g.restore();
  const [gx, gy] = Track.lanePoint(0, Track.ROAD_HALF + 78);
  g.save(); g.translate(gx, gy); g.rotate(a + Math.PI / 2);
  g.font = '900 30px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
  g.fillStyle = '#ffe14d'; g.strokeStyle = '#20103a'; g.lineWidth = 6;
  g.strokeText('★ AURORA BAY ★', 0, 0); g.fillText('★ AURORA BAY ★', 0, 0);
  g.restore();
  // Painted grid slots behind the line.
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4;
  for (let slot = 0; slot < 8; slot++) {
    const idx = Track.N - 14 - Math.floor(slot / 2) * 11;
    const [x, y] = Track.lanePoint(idx, slot % 2 === 0 ? -52 : 52);
    g.save(); g.translate(x, y); g.rotate(Track.angleAt(idx));
    g.strokeRect(-30, -24, 60, 48);
    g.restore();
  }
}

function drawPadsAndCrates(now) {
  for (const p of pads) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.angle);
    const pulse = 0.75 + Math.sin(now * 6) * 0.25;
    g.fillStyle = `rgba(255,154,26,${0.85 * pulse})`;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-34 + i * 30, -34); g.lineTo(-8 + i * 30, 0); g.lineTo(-34 + i * 30, 34);
      g.lineTo(-20 + i * 30, 0); g.closePath(); g.fill();
    }
    g.restore();
  }
  for (const c of crates) {
    if (!c.active) continue;
    const bob = Math.sin(now * 3.2 + c.bob) * 5;
    g.save(); g.translate(c.x, c.y + bob); g.rotate(Math.sin(now * 1.6 + c.bob) * 0.18);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath(); g.ellipse(0, 26 - bob, 24, 8, 0, 0, 6.283); g.fill();
    const grad = g.createLinearGradient(-24, -24, 24, 24);
    grad.addColorStop(0, '#4de8ff'); grad.addColorStop(0.5, '#7a2bd6'); grad.addColorStop(1, '#ff7ac8');
    g.fillStyle = grad;
    g.beginPath(); g.roundRect(-24, -24, 48, 48, 10); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 32px "Trebuchet MS", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 2);
    g.restore();
  }
}

function drawBanana(x, y, scale) {
  g.save(); g.translate(x, y); g.scale(scale, scale); g.rotate(0.6);
  g.fillStyle = '#ffd166'; g.strokeStyle = '#b8860b'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-14, 8); g.quadraticCurveTo(0, -16, 16, 6);
  g.quadraticCurveTo(2, -4, -8, 12); g.closePath(); g.fill(); g.stroke();
  g.restore();
}

function drawKart(k, now) {
  g.save(); g.translate(k.x, k.y);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(4, 8, 34, 22, k.angle, 0, 6.283); g.fill();
  g.rotate(k.angle + k.drift * 0.38);
  // Wheels
  g.fillStyle = '#14141f';
  for (const [wx, wy] of [[17, -21], [17, 21], [-17, -22], [-17, 22]]) {
    g.save(); g.translate(wx, wy);
    if (wx > 0) g.rotate(clamp(k.drift, -1, 1) * 0.4);
    g.beginPath(); g.roundRect(-10, -6, 20, 12, 4); g.fill();
    g.fillStyle = '#8a8aa3'; g.fillRect(-3, -6, 6, 12); g.fillStyle = '#14141f';
    g.restore();
  }
  // Body: nose, cockpit, spoiler, stripe
  g.fillStyle = k.body;
  g.beginPath();
  g.moveTo(34, 0); g.quadraticCurveTo(30, -17, 8, -18);
  g.lineTo(-20, -19); g.quadraticCurveTo(-32, -14, -32, 0);
  g.quadraticCurveTo(-32, 14, -20, 19); g.lineTo(8, 18);
  g.quadraticCurveTo(30, 17, 34, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = k.trim;
  g.beginPath(); g.moveTo(34, 0); g.lineTo(6, -6); g.lineTo(6, 6); g.closePath(); g.fill();
  g.fillRect(-34, -24, 10, 48);                       // rear wing
  g.fillStyle = 'rgba(20,20,31,0.9)';
  g.beginPath(); g.roundRect(-16, -13, 26, 26, 8); g.fill();   // seat
  // Driver helmet
  g.fillStyle = k.trim; g.beginPath(); g.arc(-3, 0, 11, 0, 6.283); g.fill();
  g.fillStyle = '#20103a'; g.beginPath(); g.arc(2, 0, 7, -1.1, 1.1); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-6, -4, 3.4, 0, 6.283); g.fill();
  g.restore();
  if (k.shieldT > 0) {
    g.save(); g.translate(k.x, k.y);
    g.strokeStyle = `rgba(77,232,255,${0.65 + Math.sin(now * 7) * 0.3})`;
    g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 46, 0, 6.283); g.stroke();
    g.fillStyle = 'rgba(77,232,255,0.13)'; g.fill();
    g.restore();
  }
  // Name plate (player gets a bouncing arrow too)
  g.font = '800 15px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
  g.lineWidth = 4; g.strokeStyle = 'rgba(7,5,26,0.85)';
  const label = k.isPlayer ? '▼ YOU' : k.name;
  g.strokeText(label, k.x, k.y - 44 + (k.isPlayer ? Math.sin(now * 5) * 3 : 0));
  g.fillStyle = k.isPlayer ? '#ffe14d' : '#ffffff';
  g.fillText(label, k.x, k.y - 44 + (k.isPlayer ? Math.sin(now * 5) * 3 : 0));
}

// ---- HUD --------------------------------------------------------------------
function hudBox(x, y, w, h) {
  g.fillStyle = 'rgba(13,10,40,0.78)';
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(111,92,255,0.85)'; g.lineWidth = 2; g.stroke();
}
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

function drawHUD(now) {
  const p = karts[0];
  // Position + lap, top-left
  hudBox(18, 16, 238, 104);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffe14d'; g.font = 'italic 900 54px "Trebuchet MS", sans-serif';
  g.fillText(ORDINAL[p.rank - 1], 36, 72);
  g.fillStyle = '#ffffff'; g.font = '800 25px "Trebuchet MS", sans-serif';
  g.fillText('LAP ' + clamp(p.lap, 1, LAPS) + '/' + LAPS, 36, 106);
  g.fillStyle = '#bdb4ff'; g.font = '700 17px "Trebuchet MS", sans-serif';
  g.fillText('/ 8 racers', 150, 72);
  // Times, top-centre
  hudBox(W / 2 - 150, 16, 300, 66);
  g.textAlign = 'center'; g.fillStyle = '#ffffff';
  g.font = '800 30px "Trebuchet MS", sans-serif';
  g.fillText(fmtTime(raceTime), W / 2, 52);
  g.fillStyle = '#bdb4ff'; g.font = '700 16px "Trebuchet MS", sans-serif';
  g.fillText('BEST LAP ' + fmtTime(playerBestLap), W / 2, 74);
  // Item slot, bottom-left
  hudBox(18, H - 118, 308, 100);
  g.textAlign = 'left'; g.fillStyle = '#bdb4ff'; g.font = '800 15px "Trebuchet MS", sans-serif';
  g.fillText('ITEM  [SPACE]', 36, H - 92);
  if (p.item) {
    const pulse = 1 + Math.sin(now * 6) * 0.05;
    g.save(); g.translate(66, H - 52); g.scale(pulse, pulse);
    if (p.item === 'banana') drawBanana(0, 0, 1.5);
    else {
      g.font = '38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(p.item === 'boost' ? '★' : '🫧', 0, 0);
      if (p.item === 'boost') { g.fillStyle = '#ffe14d'; g.fillText('★', 0, 0); }
    }
    g.restore();
    g.fillStyle = '#ffffff'; g.font = '800 19px "Trebuchet MS", sans-serif'; g.textBaseline = 'alphabetic';
    g.fillText(ITEM_LABEL[p.item].split(' ').slice(1).join(' '), 104, H - 44);
  } else {
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = '700 19px "Trebuchet MS", sans-serif';
    g.fillText('— drive through a ? crate —', 36, H - 46);
  }
  if (p.shieldT > 0) {
    g.fillStyle = '#4de8ff'; g.font = '800 16px "Trebuchet MS", sans-serif';
    g.fillText('🫧 SHIELD ' + p.shieldT.toFixed(0) + 's', 36, H - 128);
  }
  // Speedometer, bottom-right
  const kmh = Math.round(Math.abs(p.speed) * 0.42);
  hudBox(W - 196, H - 118, 178, 100);
  g.textAlign = 'center'; g.fillStyle = p.boostT > 0 ? '#ffe14d' : '#ffffff';
  g.font = 'italic 900 52px "Trebuchet MS", sans-serif';
  g.fillText(String(kmh), W - 107, H - 58);
  g.fillStyle = '#bdb4ff'; g.font = '800 15px "Trebuchet MS", sans-serif';
  g.fillText(p.boostT > 0 ? 'km/h  BOOST!' : 'km/h', W - 107, H - 34);
  drawMinimap();
  drawStandings();
}

function drawMinimap() {
  const mx = W - 252, my = 16, mw = 234, mh = 196;
  hudBox(mx, my, mw, mh);
  const sx = mw / 2700, sy = mh / 2350;
  const px = (x) => mx + mw / 2 + x * sx, py = (y) => my + mh / 2 + y * sy;
  g.beginPath();
  for (let i = 0; i <= Track.N; i += 6) {
    const [x, y] = Track.at(i % Track.N);
    if (i === 0) g.moveTo(px(x), py(y)); else g.lineTo(px(x), py(y));
  }
  g.closePath();
  g.strokeStyle = 'rgba(244,242,255,0.85)'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = '#352a7a'; g.lineWidth = 3; g.stroke();
  const [fx, fy] = Track.at(0);
  g.fillStyle = '#ffffff'; g.fillRect(px(fx) - 5, py(fy) - 5, 10, 10);
  g.fillStyle = '#14141f'; g.fillRect(px(fx), py(fy), 5, 5); g.fillRect(px(fx) - 5, py(fy) - 5, 5, 5);
  for (const k of karts) {
    g.fillStyle = k.body; g.strokeStyle = '#ffffff'; g.lineWidth = k.isPlayer ? 3 : 1.5;
    g.beginPath(); g.arc(px(k.x), py(k.y), k.isPlayer ? 7 : 5, 0, 6.283); g.fill(); g.stroke();
  }
  g.fillStyle = '#bdb4ff'; g.font = '800 13px "Trebuchet MS", sans-serif'; g.textAlign = 'left';
  g.fillText('AURORA BAY', mx + 12, my + 20);
}

function drawStandings() {
  const sorted = updateRanks();
  hudBox(18, 132, 172, 8 * 25 + 14);
  g.textAlign = 'left'; g.font = '800 16px "Trebuchet MS", sans-serif';
  sorted.forEach((k, i) => {
    const y = 132 + 30 + i * 25;
    g.fillStyle = k.body; g.beginPath(); g.arc(40, y - 5, 7, 0, 6.283); g.fill();
    g.fillStyle = k.isPlayer ? '#ffe14d' : '#e8e4ff';
    g.fillText((i + 1) + '. ' + k.name + (k.finished ? ' 🏁' : ''), 56, y);
  });
}

function render(now) {
  const p = karts[0];
  const lookX = p.x + p.vx * 0.34, lookY = p.y + p.vy * 0.34;
  camX = lerp(camX, lookX, 0.08); camY = lerp(camY, lookY, 0.08);
  const speedRatio = clamp(Math.hypot(p.vx, p.vy) / (MAX_SPEED * 1.5), 0, 1);
  camZoom = lerp(camZoom, 0.94 - speedRatio * 0.13, 0.04);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0e5c3a'; g.fillRect(0, 0, W, H);
  const shX = shake ? (Math.random() - 0.5) * shake : 0;
  const shY = shake ? (Math.random() - 0.5) * shake : 0;
  g.translate(W / 2 + shX, H / 2 + shY);
  g.scale(camZoom, camZoom);
  g.translate(-camX, -camY);
  drawWorld(now);
  for (const pt of particles) {
    g.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, pt.r, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
  const drawOrder = [...karts].sort((a, b) => a.y - b.y);
  for (const k of drawOrder) drawKart(k, now);
  g.textAlign = 'center'; g.font = '900 30px "Trebuchet MS", sans-serif';
  for (const f of floaters) {
    g.globalAlpha = clamp(f.life, 0, 1);
    g.lineWidth = 6; g.strokeStyle = 'rgba(7,5,26,0.9)';
    g.strokeText(f.text, f.x, f.y); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Vignette + speed lines at boost
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(7,5,26,0)'); vg.addColorStop(1, 'rgba(7,5,26,0.42)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (state !== 'title') drawHUD(now);
  if (state === 'countdown') {
    const n = Math.ceil(countdownT);
    g.textAlign = 'center';
    g.font = 'italic 900 150px "Trebuchet MS", sans-serif';
    g.lineWidth = 16; g.strokeStyle = '#20103a';
    const txt = countdownT > 0.12 ? String(clamp(n, 1, 3)) : 'GO!';
    g.strokeText(txt, W / 2, H / 2 + 40);
    g.fillStyle = txt === 'GO!' ? '#1fbf75' : '#ffe14d';
    g.fillText(txt, W / 2, H / 2 + 40);
    g.font = '800 26px "Trebuchet MS", sans-serif'; g.fillStyle = '#ffffff';
    g.fillText('Hold ↑ / W to launch — grab a ? crate for an item!', W / 2, H / 2 + 96);
  }
  if (state === 'paused') {
    g.fillStyle = 'rgba(7,5,26,0.55)'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#ffffff';
    g.font = 'italic 900 64px "Trebuchet MS", sans-serif';
    g.fillText('PAUSED', W / 2, H / 2);
    g.font = '700 22px "Trebuchet MS", sans-serif';
    g.fillText('Press P to resume · R to restart', W / 2, H / 2 + 44);
  }
}

// ---- flow -------------------------------------------------------------------
const titleEl = document.getElementById('title');
const resultsEl = document.getElementById('results');

function startRace() {
  Sfx.unlock();
  resetRace();
  titleEl.classList.add('hidden');
  resultsEl.classList.add('hidden');
  state = 'countdown';
  countdownT = 3.6; lastBeep = 9;
}

function finishRace() {
  state = 'finished';
  Sfx.fanfare();
  Sfx.engine(0, false);
  // Project unfinished rivals' times from their remaining distance.
  for (const k of karts) {
    if (!k.finished) {
      const remain = (LAPS * Track.N - k.progress) / Track.N * Track.LENGTH;
      k.finishTime = raceTime + remain / (MAX_SPEED * k.skill * 0.82);
      k.projected = true;
    }
  }
  const sorted = [...karts].sort((a, b) => a.finishTime - b.finishTime);
  const p = karts[0];
  const place = sorted.indexOf(p) + 1;
  const headline = place === 1 ? '🏆 YOU WIN THE GRAND PRIX!'
    : place <= 3 ? '🏁 PODIUM FINISH — ' + ORDINAL[place - 1] + '!'
    : '🏁 FINISHED ' + ORDINAL[place - 1];
  let rows = '';
  sorted.forEach((k, i) => {
    rows += `<tr class="${k.isPlayer ? 'me' : ''}"><td>${ORDINAL[i]}</td>` +
      `<td><span style="color:${k.body}">●</span> ${k.name}</td>` +
      `<td>${fmtTime(k.finishTime)}${k.projected ? ' *' : ''}</td></tr>`;
  });
  resultsEl.innerHTML =
    `<h2>${headline}</h2>` +
    `<p class="tag">Your time ${fmtTime(p.finishTime)} · best lap ${fmtTime(playerBestLap)}` +
    ` · * projected from track position</p>` +
    `<table>${rows}</table>` +
    `<button id="againBtn" class="big">↻ RACE AGAIN</button>`;
  resultsEl.classList.remove('hidden');
  document.getElementById('againBtn').addEventListener('click', startRace);
  for (let i = 0; i < 5; i++) {
    setTimeout(() => burst(p.x + (Math.random() - 0.5) * 300, p.y - 120 - Math.random() * 120,
      ['#ffe14d', '#4de8ff', '#ff7ac8', '#1fbf75'][i % 4], 26), i * 220);
  }
}

let lastTs = performance.now();
function frame(ts) {
  requestAnimationFrame(frame);
  let dt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;
  const now = ts / 1000;
  if (shake > 0) shake = Math.max(0, shake - dt * 26);
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.05, dt); pt.vy *= Math.pow(0.05, dt);
    if (pt.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].life -= dt; floaters[i].y -= 44 * dt;
    if (floaters[i].life <= 0) floaters.splice(i, 1);
  }
  if (state === 'countdown') {
    countdownT -= dt;
    const n = Math.ceil(countdownT);
    if (n !== lastBeep && n >= 1 && n <= 3) { lastBeep = n; Sfx.beep(false); }
    if (countdownT <= 0) { state = 'racing'; Sfx.beep(true); addFloater(karts[0].x, karts[0].y - 80, 'GO!', '#1fbf75'); }
  } else if (state === 'racing') {
    // Fixed substeps keep collisions stable at any refresh rate.
    let remain = dt;
    while (remain > 0 && state === 'racing') {
      const step = Math.min(remain, 1 / 120);
      stepWorld(step);
      remain -= step;
    }
    const p = karts[0];
    Sfx.engine(clamp(Math.abs(p.speed) / (MAX_SPEED * 1.5), 0, 1), true);
  } else if (state === 'title') {
    // Slow orbit over the grid behind the title panel.
    const t = now * 0.07;
    camX = Math.cos(t) * 130; camY = 960 + Math.sin(t) * 60;
    camZoom = 0.8;
  }
  render(now);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Space' && state === 'racing') useItem(karts[0]);
  if (e.code === 'Enter' && (state === 'title' || state === 'finished')) startRace();
  if (e.code === 'KeyR' && state !== 'title') startRace();
  if (e.code === 'KeyP') {
    if (state === 'racing') { state = 'paused'; Sfx.engine(0, false); }
    else if (state === 'paused') state = 'racing';
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
document.getElementById('startBtn').addEventListener('click', startRace);
document.getElementById('mute').addEventListener('click', (e) => {
  Sfx.unlock();
  e.target.textContent = Sfx.toggleMute() ? '🔇 SOUND OFF' : '🔊 SOUND ON';
});

// Screenshot / test hooks: ?shot=grid|race|finish stages a deterministic scene,
// window.__kart exposes state so automated checks can drive a full race.
const shotMode = new URLSearchParams(location.search).get('shot');
resetRace();
if (shotMode === 'grid') {
  titleEl.classList.add('hidden');
  state = 'countdown'; countdownT = 2.4;
  const [gx, gy] = Track.at(Track.N - 26);
  camX = gx - 40; camY = gy - 70;
} else if (shotMode === 'race' || shotMode === 'finish') {
  titleEl.classList.add('hidden');
  state = 'racing';
  // Fast-forward the field with AI driving the player kart too.
  const target = shotMode === 'race' ? 26 : 400;
  let guard = 0;
  while (raceTime < target && state === 'racing' && guard++ < 120000) {
    const p = karts[0];
    const saved = playerInput;
    // Drive the player with the AI brain for the staged scene.
    driveKart(p, aiInput(p, 1 / 60), 1 / 60);
    raceTime += 1 / 60;
    for (const k of karts) if (!k.isPlayer && !k.finished) driveKart(k, aiInput(k, 1 / 60), 1 / 60);
    updateRanks();
    if (shotMode === 'race' && raceTime > 8 && !p.item) p.item = 'boost';
    void saved;
  }
  if (shotMode === 'race') { karts[0].item = 'boost'; karts[0].shieldT = 5; }
  camX = karts[0].x; camY = karts[0].y;
}
window.__kart = {
  get state() { return state; },
  karts: () => karts.map(k => ({
    name: k.name, lap: k.lap, rank: k.rank, progress: Math.round(k.progress),
    finished: k.finished, item: k.item, speed: Math.round(k.speed),
  })),
  raceTime: () => raceTime,
  start: startRace,
  // Advance the simulation headlessly (AI drives everyone) — used by checks.
  simulate(seconds) {
    if (state === 'title' || state === 'finished') startRace();
    state = 'racing';
    const end = raceTime + seconds;
    let guard = 0;
    while (raceTime < end && state === 'racing' && guard++ < 200000) {
      const p = karts[0];
      driveKart(p, aiInput(p, 1 / 60), 1 / 60);
      raceTime += 1 / 60;
      for (const k of karts) if (!k.isPlayer && !k.finished) driveKart(k, aiInput(k, 1 / 60), 1 / 60);
      // Items/crates/bananas through the shared world step pieces:
      for (const c of crates) {
        if (!c.active) continue;
        for (const k of karts) {
          if (!k.item && !k.finished && Math.hypot(k.x - c.x, k.y - c.y) < 42) {
            c.active = false; c.respawn = 6; k.item = ITEMS[Math.floor(rnd() * 3)]; break;
          }
        }
      }
      updateRanks();
    }
    return { state, raceTime, player: this.karts()[0] };
  },
};
requestAnimationFrame(frame);
