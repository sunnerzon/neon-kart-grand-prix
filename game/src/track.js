// Neon Kart Grand Prix — the Aurora Bay circuit.
// A closed Catmull-Rom loop sampled into evenly spaced points. Everything the
// race needs (road edge, progress, AI steering, minimap) reads from these samples.
'use strict';

const Track = (() => {
  // Control points of the circuit centreline, world units (y down, like canvas).
  // Start/finish sits on the long bottom straight; the loop runs counter-clockwise.
  const CTRL = [
    [0, 980], [-520, 980], [-900, 900], [-1080, 640], [-1020, 360],
    [-760, 250], [-620, 40], [-700, -260], [-980, -430], [-1010, -720],
    [-760, -920], [-420, -840], [-250, -600], [-60, -640], [60, -900],
    [330, -1010], [640, -930], [760, -680], [620, -430], [820, -210],
    [1080, -260], [1140, 40], [950, 250], [980, 560], [760, 830], [420, 980],
  ];
  const ROAD_HALF = 118;          // half the asphalt width
  const SAMPLES_PER_SEG = 26;

  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    ];
  }

  const pts = [];
  for (let i = 0; i < CTRL.length; i++) {
    const p0 = CTRL[(i - 1 + CTRL.length) % CTRL.length];
    const p1 = CTRL[i];
    const p2 = CTRL[(i + 1) % CTRL.length];
    const p3 = CTRL[(i + 2) % CTRL.length];
    for (let j = 0; j < SAMPLES_PER_SEG; j++) {
      pts.push(catmull(p0, p1, p2, p3, j / SAMPLES_PER_SEG));
    }
  }
  const N = pts.length;

  // Tangent angle + left normal per sample, and cumulative length.
  const ang = new Float64Array(N), cum = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    ang[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const c = pts[i], d = pts[(i + 1) % N];
    cum[i + 1] = cum[i] + Math.hypot(d[0] - c[0], d[1] - c[1]);
  }
  const LENGTH = cum[N];

  const at = (i) => pts[((i % N) + N) % N];
  const angleAt = (i) => ang[((i % N) + N) % N];

  // Point at sample i shifted sideways by `lane` (positive = left of travel).
  function lanePoint(i, lane) {
    const p = at(i), a = angleAt(i);
    return [p[0] - Math.sin(a) * lane, p[1] + Math.cos(a) * lane];
  }

  // Nearest sample to (x,y), searching a window around `hint` first.
  function nearest(x, y, hint) {
    let best = hint, bestD = Infinity;
    for (let k = -40; k <= 60; k++) {
      const i = (((hint + k) % N) + N) % N;
      const dx = pts[i][0] - x, dy = pts[i][1] - y, d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    if (bestD > 420 * 420) {           // lost (respawn/teleport): full scan
      for (let i = 0; i < N; i++) {
        const dx = pts[i][0] - x, dy = pts[i][1] - y, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    return { idx: best, dist: Math.sqrt(bestD) };
  }

  // Signed sideways offset of (x,y) from sample i (positive = left).
  function lateral(x, y, i) {
    const p = at(i), a = angleAt(i);
    return -(x - p[0]) * Math.sin(a) + (y - p[1]) * Math.cos(a);
  }

  return { pts, N, LENGTH, ROAD_HALF, at, angleAt, lanePoint, nearest, lateral };
})();
