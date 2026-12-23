// Start/finish: chequered line, painted grid slots, circuit name board and
// the SHORTCUT sign at the dirt chord entry.
'use strict';

function drawStartFinish() {
  const a = Track.angleAt(0);
  const [cx, cy] = Track.at(0);
  g.save();
  g.translate(cx, cy); g.rotate(a);
  const sq = 19.7, cols = Math.floor(Track.ROAD_HALF * 2 / sq);
  for (let c = 0; c < cols; c++) {
    g.fillStyle = c % 2 ? '#14141f' : '#ffffff';
    g.fillRect(-sq, -Track.ROAD_HALF + c * sq, sq, sq);
    g.fillStyle = c % 2 ? '#ffffff' : '#14141f';
    g.fillRect(0, -Track.ROAD_HALF + c * sq, sq, sq);
  }
  g.restore();
  // Painted grid slots behind the line.
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4;
  for (let slot = 0; slot < 8; slot++) {
    const idx = Track.N - 14 - Math.floor(slot / 2) * 11;
    const [x, y] = Track.lanePoint(idx, slot % 2 === 0 ? -52 : 52);
    g.save(); g.translate(x, y); g.rotate(Track.angleAt(idx));
    g.strokeRect(-38, -30, 76, 60);
    g.restore();
  }
  drawSignBoard(0, Track.ROAD_HALF + 86, '★ AURORA BAY ★', '#ffe14d');
  drawSignBoard(Shortcut.ENTRY_IDX - 10, -(Track.ROAD_HALF + 64), 'SHORTCUT →', '#ffd166');
}

// Trackside board aligned with the road, readable from the racing camera.
function drawSignBoard(idx, lane, text, color) {
  const [x, y] = Track.lanePoint(idx, lane);
  g.save();
  g.translate(x, y);
  let rot = Track.angleAt(idx) + Math.PI / 2;
  if (Math.cos(rot) < 0) rot += Math.PI;   // never show the board upside down
  g.rotate(rot);
  g.fillStyle = 'rgba(13,10,40,0.92)';
  g.beginPath(); g.roundRect(-118, -26, 236, 52, 10); g.fill();
  g.strokeStyle = color; g.lineWidth = 3; g.stroke();
  g.font = '900 30px "Trebuchet MS", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, 0, 2);
  g.restore();
}
