// AI rivals: racing-line steering with lane wander, banana avoidance, mild
// rubber-banding, drift-boosts on hairpins, and some of them take the dirt
// shortcut each lap (decided fresh per lap, so the pack splits at the sign).
'use strict';

function aiInput(k, dt) {
  k.laneT -= dt;
  if (k.laneT <= 0) { k.laneT = 2.5 + rnd() * 4; k.laneBias = (rnd() - 0.5) * 120; }

  // Shortcut decision, once per lap as the entry approaches.
  if (k.idx > Shortcut.ENTRY_IDX - 46 && k.idx < Shortcut.ENTRY_IDX &&
      k.shortcutDecisionLap !== k.lap) {
    k.shortcutDecisionLap = k.lap;
    k.useShortcut = rnd() < 0.38;
  }

  // Rubber-banding keeps the pack honest but beatable.
  const gap = k.progress - karts[0].progress;
  const pace = clamp(1 - gap / 2600, 0.93, 1.05);
  const look = Math.round(16 + Math.hypot(k.vx, k.vy) * 0.055);
  let lane = k.laneBias;
  for (const b of bananas) {                       // swerve around peels
    const d = Math.hypot(b.x - k.x, b.y - k.y);
    if (d < 150) lane = clamp(Track.lateral(b.x, b.y, k.idx) > 0 ? -78 : 78, -84, 84);
  }

  let tx, ty, onChord = false;
  if (k.useShortcut && k.idx > Shortcut.ENTRY_IDX - 30 && k.idx < Shortcut.EXIT_IDX) {
    const p = Shortcut.project(k.x, k.y);
    if (p.t < 0.9) { [tx, ty] = Shortcut.pointAt(Math.min(1, p.t + 0.16)); onChord = true; }
  }
  if (!onChord) [tx, ty] = Track.lanePoint(k.idx + look, lane);

  const want = Math.atan2(ty - k.y, tx - k.x);
  const diff = angDiff(want, k.angle);
  const curve = Math.abs(angDiff(Track.angleAt(k.idx + 34), Track.angleAt(k.idx)));
  let targetSpeed = MAX_SPEED * k.skill * pace * clamp(1.12 - curve * 0.85, 0.52, 1);
  if (onChord) targetSpeed = Math.min(targetSpeed, MAX_SPEED * 0.88);
  const speed = Math.hypot(k.vx, k.vy);
  k.itemT -= dt;
  if (k.item && k.itemT <= 0) { useItem(k); k.itemT = 3 + rnd() * 6; }
  return {
    steer: clamp(diff * 2.4, -1, 1),
    throttle: speed < targetSpeed ? 1 : (speed > targetSpeed * 1.18 ? -1 : 0),
    drift: Math.abs(diff) > 0.62 && speed > 260,
  };
}
