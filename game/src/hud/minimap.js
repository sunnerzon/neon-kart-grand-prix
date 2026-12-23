// Minimap: circuit outline, the dirt shortcut chord dashed in, live kart dots.
'use strict';

function drawMinimap() {
  const mx = W - 252, my = 16, mw = 234, mh = 210;
  hudBox(mx, my, mw, mh);
  const sx = mw / 2700, sy = mh / 2500;
  const px = (x) => mx + mw / 2 + x * sx, py = (y) => my + mh / 2 + 8 + y * sy;
  g.beginPath();
  for (let i = 0; i <= Track.N; i += 6) {
    const [x, y] = Track.at(i % Track.N);
    if (i === 0) g.moveTo(px(x), py(y)); else g.lineTo(px(x), py(y));
  }
  g.closePath();
  g.strokeStyle = 'rgba(244,242,255,0.9)'; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = '#352a7a'; g.lineWidth = 3.5; g.stroke();
  // Shortcut chord.
  g.setLineDash([5, 4]);
  g.strokeStyle = '#ffd166'; g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(px(Shortcut.A[0]), py(Shortcut.A[1]));
  g.lineTo(px(Shortcut.B[0]), py(Shortcut.B[1]));
  g.stroke();
  g.setLineDash([]);
  const [fx, fy] = Track.at(0);
  g.fillStyle = '#ffffff'; g.fillRect(px(fx) - 5, py(fy) - 5, 10, 10);
  g.fillStyle = '#14141f'; g.fillRect(px(fx), py(fy), 5, 5); g.fillRect(px(fx) - 5, py(fy) - 5, 5, 5);
  for (const k of karts) {
    g.fillStyle = k.body; g.strokeStyle = '#ffffff'; g.lineWidth = k.isPlayer ? 3 : 1.5;
    g.beginPath(); g.arc(px(k.x), py(k.y), k.isPlayer ? 7 : 5, 0, 6.283); g.fill(); g.stroke();
  }
  g.fillStyle = '#bdb4ff'; g.font = '800 13px "Trebuchet MS", sans-serif'; g.textAlign = 'left';
  g.fillText('AURORA BAY · - - SHORTCUT', mx + 12, my + 20);
}
