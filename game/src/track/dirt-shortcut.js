// The dirt SHORTCUT: a chord cutting the floodlit right-hand kink (samples
// 466 -> 522). Inside the corridor the offroad slowdown is waived (dirt still
// caps top speed a little), so a brave line steals roughly two seconds.
'use strict';

const Shortcut = (() => {
  const ENTRY_IDX = 466, EXIT_IDX = 522, HALF_WIDTH = 54;
  const A = Track.at(ENTRY_IDX), B = Track.at(EXIT_IDX);
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const len2 = dx * dx + dy * dy;

  // Projection of (x,y) onto the chord: t along it, dist sideways from it.
  function project(x, y) {
    const t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / len2, 0, 1);
    const px = A[0] + dx * t, py = A[1] + dy * t;
    return { t, dist: Math.hypot(x - px, y - py) };
  }
  const inCorridor = (x, y) => {
    const p = project(x, y);
    return p.dist < HALF_WIDTH && p.t > 0.02 && p.t < 0.98;
  };
  const pointAt = (t) => [A[0] + dx * t, A[1] + dy * t];
  const angle = Math.atan2(dy, dx);
  return { ENTRY_IDX, EXIT_IDX, HALF_WIDTH, A, B, project, inCorridor, pointAt, angle };
})();
