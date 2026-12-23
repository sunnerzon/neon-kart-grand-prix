// Ground + road: AI-generated grass terrain tiled world-anchored, the dirt
// shortcut strip, red/white kerbs, asphalt with tire-mark bands, a lighter
// racing line and neon edge glow.
'use strict';

let terrainPattern = null;
function drawTerrain() {
  const vw = W / camZoom + 90, vh = H / camZoom + 90;
  const img = SPRITES.terrain;
  if (img && img.complete && img.naturalWidth) {
    if (!terrainPattern) {
      terrainPattern = g.createPattern(img, 'repeat');
      // 768px mirrored source -> 512 world-unit tile, anchored to world origin.
      terrainPattern.setTransform(new DOMMatrix().scale(512 / img.naturalWidth));
    }
    g.fillStyle = terrainPattern;
  } else {
    g.fillStyle = '#14532d';
  }
  g.fillRect(camX - vw / 2, camY - vh / 2, vw, vh);
  // Dusk tint so the floodlit road and karts pop off the grass.
  g.fillStyle = 'rgba(16,12,54,0.20)';
  g.fillRect(camX - vw / 2, camY - vh / 2, vw, vh);
}

function strokeCentreline(lane, width, style, dash) {
  g.beginPath();
  for (let i = 0; i <= Track.N; i += 2) {
    const [x, y] = Track.lanePoint(i % Track.N, lane);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.strokeStyle = style;
  g.lineWidth = width;
  g.lineJoin = 'round';
  if (dash) g.setLineDash(dash);
  g.stroke();
  if (dash) g.setLineDash([]);
}

function drawShortcutDirt() {
  const [ax, ay] = Shortcut.A, [bx, by] = Shortcut.B;
  g.lineCap = 'round';
  g.strokeStyle = '#8a6238';
  g.lineWidth = Shortcut.HALF_WIDTH * 2;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  g.strokeStyle = '#a97a46';
  g.lineWidth = Shortcut.HALF_WIDTH * 2 - 26;
  g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  // Twin tire tracks down the dirt.
  const nx = -Math.sin(Shortcut.angle), ny = Math.cos(Shortcut.angle);
  g.strokeStyle = 'rgba(70,45,20,0.55)';
  g.lineWidth = 13;
  for (const off of [-24, 24]) {
    g.beginPath();
    g.moveTo(ax + nx * off, ay + ny * off);
    g.lineTo(bx + nx * off, by + ny * off);
    g.stroke();
  }
  g.lineCap = 'butt';
}

function drawRoad() {
  drawShortcutDirt();
  // Kerbs: alternating red/white edge bands.
  for (const side of [1, -1]) {
    for (let i = 0; i < Track.N; i += 4) {
      const [mx, my] = Track.at(i);
      if (Math.abs(mx - camX) > 900 || Math.abs(my - camY) > 640) continue;
      const [x1, y1] = Track.lanePoint(i, side * (Track.ROAD_HALF + 12));
      const [x2, y2] = Track.lanePoint(i + 4, side * (Track.ROAD_HALF + 12));
      g.strokeStyle = (Math.floor(i / 4) % 2 === 0) ? '#e63950' : '#f4f2ff';
      g.lineWidth = 24; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  }
  strokeCentreline(0, Track.ROAD_HALF * 2, '#2b2b40');
  strokeCentreline(0, Track.ROAD_HALF * 2 - 30, 'rgba(255,255,255,0.07)');
  // Tire-mark bands where the pack actually runs.
  strokeCentreline(-40, 30, 'rgba(10,10,18,0.30)');
  strokeCentreline(40, 30, 'rgba(10,10,18,0.30)');
  // Racing line sheen + centre dashes.
  strokeCentreline(0, 54, 'rgba(180,200,255,0.10)');
  strokeCentreline(0, 5, 'rgba(244,242,255,0.5)', [34, 40]);
  // Neon edge glow, cyan one side, magenta the other.
  for (const side of [1, -1]) {
    const col = side > 0 ? '77,232,255' : '255,122,200';
    strokeCentreline(side * (Track.ROAD_HALF - 6), 11, `rgba(${col},0.20)`);
    strokeCentreline(side * (Track.ROAD_HALF - 6), 4, `rgba(${col},0.9)`);
  }
}
