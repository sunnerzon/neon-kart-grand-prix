// Karts as AI-generated sprites in eight liveries, rotated to heading with a
// drift lean, contact shadow, bubble-shield sprite and a name plate.
'use strict';

function drawKart(k, now) {
  // Contact shadow + player finder ring.
  g.fillStyle = 'rgba(0,0,0,0.38)';
  g.beginPath(); g.ellipse(k.x + 5, k.y + 10, 46, 30, k.angle, 0, 6.283); g.fill();
  if (k.isPlayer) {
    g.strokeStyle = `rgba(77,232,255,${0.75 + Math.sin(now * 6) * 0.25})`;
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(k.x, k.y + 6, 58, 40, k.angle, 0, 6.283); g.stroke();
  }
  const drawn = drawSprite(k.sprite, k.x, k.y, 112, k.angle + k.drift * 0.34);
  if (!drawn) {  // pre-load fallback so the grid is never empty
    g.save(); g.translate(k.x, k.y); g.rotate(k.angle);
    g.fillStyle = k.body; g.beginPath(); g.roundRect(-34, -24, 68, 48, 12); g.fill();
    g.restore();
  }
  if (k.shieldT > 0) {
    drawSprite('shield', k.x, k.y, 128, -Math.PI / 2, 0.72 + Math.sin(now * 7) * 0.14);
  }
  // Name plate (player gets a bouncing marker).
  const label = k.isPlayer ? '▼ YOU' : k.name;
  g.font = '800 17px "Trebuchet MS", sans-serif';
  const w = g.measureText(label).width + 18;
  const ly = k.y - 66 + (k.isPlayer ? Math.sin(now * 5) * 3 : 0);
  g.fillStyle = k.isPlayer ? 'rgba(255,225,77,0.94)' : 'rgba(13,10,40,0.78)';
  g.beginPath(); g.roundRect(k.x - w / 2, ly - 15, w, 24, 8); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = k.isPlayer ? '#20103a' : '#ffffff';
  g.fillText(label, k.x, ly - 2);
}
