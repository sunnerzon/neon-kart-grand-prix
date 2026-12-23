// One simulation step for the whole field: driving, kart-on-kart bumps,
// crate pickups (into the roulette), boost pads, banana peel hits.
'use strict';

function stepWorld(dt) {
  raceTime += dt;
  for (const k of karts) {
    stepRoulette(k, dt);
    if (k.finished) { // victory cruise: keep rolling gently
      driveKart(k, { steer: 0, throttle: 0, drift: false }, dt);
      continue;
    }
    driveKart(k, (k.isPlayer && !aiDrivesPlayer) ? playerInput() : aiInput(k, dt), dt);
  }
  // Kart-on-kart bumps: soft push apart, a little speed traded.
  for (let a = 0; a < karts.length; a++) for (let b = a + 1; b < karts.length; b++) {
    const A = karts[a], B = karts[b];
    const dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy;
    if (d2 > 0.01 && d2 < 52 * 52) {
      const d = Math.sqrt(d2), push = (52 - d) / 2, nx = dx / d, ny = dy / d;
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
      if (k.item || k.rouletteT > 0 || k.finished) continue;
      if (Math.hypot(k.x - c.x, k.y - c.y) < 46) {
        c.active = false; c.respawn = 6;
        startRoulette(k);
        burst(c.x, c.y, '#4de8ff', 12);
        break;
      }
    }
  }
  for (const p of pads) for (const k of karts) {
    if (!k.finished && Math.hypot(k.x - p.x, k.y - p.y) < 56 && k.boostT < 0.55) {
      k.boostT = 0.85;
      if (k.isPlayer) { Sfx.boost(); addFloater(k.x, k.y - 64, 'BOOST PAD!', '#ff9a1a'); }
    }
  }
  for (let i = bananas.length - 1; i >= 0; i--) {
    const b = bananas[i]; b.age += dt;
    for (const k of karts) {
      if (k.finished || (b.owner === k.i && b.age < 1.2)) continue;
      if (Math.hypot(k.x - b.x, k.y - b.y) < 40) {
        bananas.splice(i, 1);
        if (k.shieldT > 0) {
          k.shieldT = 0; burst(k.x, k.y, '#4de8ff', 16);
          if (k.isPlayer) addFloater(k.x, k.y - 64, 'SHIELD SAVED YOU!', '#4de8ff');
        } else {
          k.spinT = 1.15; burst(k.x, k.y, '#ffd166', 14);
          if (k.isPlayer) { Sfx.slip(); shake = 6; addFloater(k.x, k.y - 64, 'SLIPPED ON A PEEL!', '#ffd166'); }
        }
        break;
      }
    }
  }
  updateRanks();
}
