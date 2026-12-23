// Trackside dressing placed once with a seeded RNG: AI-generated trees, pines,
// tire stacks and pennant bursts, kept off the asphalt and out of the shortcut.
'use strict';

const decor = [];
{
  let s = 987654321;
  const r2 = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 420 && decor.length < 240; i++) {
    const x = (r2() - 0.5) * 3000, y = (r2() - 0.5) * 2600;
    const near = Track.nearest(x, y, Math.floor(r2() * Track.N));
    if (near.dist < Track.ROAD_HALF + 58) continue;
    if (Shortcut.project(x, y).dist < Shortcut.HALF_WIDTH + 80) continue;
    const roll = r2();
    const kind = roll < 0.42 ? 'tree' : roll < 0.72 ? 'pine' : roll < 0.88 ? 'tires' : 'pennants';
    const size = kind === 'tires' ? 52 + r2() * 22
      : kind === 'pennants' ? 76 + r2() * 30 : 92 + r2() * 62;
    decor.push({ x, y, kind, size, rot: r2() * 6.283 });
  }
  // Deliberate dressing: tire stacks guarding hairpin exits, pennants at the
  // start line and flanking the shortcut entry so the eye finds both.
  for (const idx of [96, 196, 300, 404, 560, 636]) {
    for (const side of [1, -1]) {
      const [x, y] = Track.lanePoint(idx, side * (Track.ROAD_HALF + 42));
      decor.push({ x, y, kind: 'tires', size: 62, rot: idx });
    }
  }
  for (const [idx, lane] of [[6, 168], [6, -168], [Shortcut.ENTRY_IDX - 4, 92],
                             [Shortcut.ENTRY_IDX - 4, -92], [Shortcut.EXIT_IDX + 4, 96]]) {
    const [x, y] = Track.lanePoint(idx, lane);
    decor.push({ x, y, kind: 'pennants', size: 104, rot: idx * 0.7 });
  }
}
