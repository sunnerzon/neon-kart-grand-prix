// Arcade kart physics: grip model with a real drift state. Holding a drift
// fills the DRIFT meter; releasing it at 35%+ fires a mini-boost. Grass slows
// you hard, the dirt shortcut corridor does not.
'use strict';

function driveKart(k, input, dt) {
  const near = Track.nearest(k.x, k.y, k.idx);
  const prevIdx = k.idx;
  k.idx = near.idx;
  let delta = k.idx - prevIdx;
  if (delta > Track.N / 2) delta -= Track.N;
  if (delta < -Track.N / 2) delta += Track.N;
  k.progress += delta;

  const wasInShortcut = k.inShortcut;
  k.inShortcut = Shortcut.inCorridor(k.x, k.y);
  k.onDirt = k.inShortcut;
  k.offroad = !k.inShortcut &&
    Math.abs(Track.lateral(k.x, k.y, k.idx)) > Track.ROAD_HALF - 6;
  if (k.inShortcut && !wasInShortcut && k.isPlayer && state === 'racing') {
    stats.shortcutUses++;
    addFloater(k.x, k.y - 64, 'SHORTCUT!', '#ffd166');
  }

  const newLap = Math.floor(k.progress / Track.N) + 1;
  if (newLap > k.lap && !k.finished) {
    k.lap = newLap;
    if (k.isPlayer) {
      const lapTime = raceTime - playerLapStart;
      playerLapStart = raceTime;
      if (k.lap > 1 && lapTime > 5) playerBestLap = Math.min(playerBestLap, lapTime);
      if (k.lap <= LAPS) {
        Sfx.lap();
        addFloater(k.x, k.y - 72, k.lap === LAPS ? 'FINAL LAP!' : 'LAP ' + k.lap, '#ffe14d');
      }
    }
  }
  if (!k.finished && k.progress >= LAPS * Track.N) {
    k.finished = true; k.finishTime = raceTime;
    if (k.isPlayer) finishRace();
  }

  if (k.spinT > 0) {
    k.spinT -= dt;
    k.angle += 11 * dt;                       // one full spin, then grip returns
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
    k.driftCharge = 0; k.wasDrifting = false;
  } else {
    const fwd = Math.cos(k.angle), fwdY = Math.sin(k.angle);
    const speedAlong = k.vx * fwd + k.vy * fwdY;
    k.speed = speedAlong;
    const steerAuthority = clamp(Math.abs(speedAlong) / 130, 0, 1) * (speedAlong < 0 ? -1 : 1);
    const drifting = input.drift && Math.abs(input.steer) > 0.1 && speedAlong > 190;
    k.drift = lerp(k.drift, drifting ? input.steer : 0, 1 - Math.pow(0.001, dt));
    k.angle += input.steer * (drifting ? 3.1 : 2.35) * steerAuthority * dt;

    // Drift meter: fills while sliding, pays out a mini-boost on release.
    if (drifting) {
      k.driftCharge = clamp(k.driftCharge + dt * (0.42 + speedAlong / MAX_SPEED * 0.35), 0, 1);
      if (Math.random() < 0.8) spawnSmoke(k);
    } else {
      if (k.wasDrifting && k.driftCharge >= 0.35 && !k.finished) {
        k.boostT = Math.max(k.boostT, 0.45 + k.driftCharge * 0.75);
        if (k.isPlayer) {
          stats.driftBoosts++;
          Sfx.boost();
          addFloater(k.x, k.y - 64, 'DRIFT BOOST!', '#4de8ff');
        }
      }
      k.driftCharge = Math.max(0, k.driftCharge - dt * 0.9);
    }
    k.wasDrifting = drifting;

    let top = MAX_SPEED * (k.isPlayer ? 1 : k.skill);
    if (k.offroad) top *= 0.46;
    else if (k.onDirt) top *= 0.9;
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
    // Grip: kill sideways velocity, far less while drifting (that is the fun).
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
    if (k.onDirt && sp > 200 && Math.random() < 0.55) spawnDust(k);
  }
  k.x += k.vx * dt; k.y += k.vy * dt;
  if (k.shieldT > 0) k.shieldT -= dt;
}
