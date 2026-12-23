// On-track systems as AI-generated sprites: boost pads, ? item crates,
// dropped banana peels, plus the trackside decor layer.
'use strict';

function drawDecor() {
  for (const d of decor) {
    if (Math.abs(d.x - camX) > 980 || Math.abs(d.y - camY) > 680) continue;
    g.fillStyle = 'rgba(0,0,0,0.30)';
    g.beginPath();
    g.ellipse(d.x + 8, d.y + d.size * 0.30, d.size * 0.42, d.size * 0.18, 0, 0, 6.283);
    g.fill();
    drawSprite(d.kind, d.x, d.y, d.size, d.rot - Math.PI / 2);
  }
}

function drawPadsCratesBananas(now) {
  for (const p of pads) {
    if (Math.abs(p.x - camX) > 980 || Math.abs(p.y - camY) > 680) continue;
    const pulse = 0.82 + Math.sin(now * 6 + p.x * 0.01) * 0.18;
    g.save();
    g.translate(p.x, p.y); g.rotate(p.angle);
    g.fillStyle = `rgba(255,140,20,${0.30 * pulse})`;
    g.beginPath(); g.roundRect(-44, -44, 88, 88, 14); g.fill();
    g.restore();
    drawSprite('boost-pad', p.x, p.y, 84, p.angle, 0.96);
  }
  for (const c of crates) {
    if (!c.active) continue;
    if (Math.abs(c.x - camX) > 980 || Math.abs(c.y - camY) > 680) continue;
    const bob = Math.sin(now * 3.2 + c.bob) * 5;
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath(); g.ellipse(c.x, c.y + 30, 27, 9, 0, 0, 6.283); g.fill();
    g.strokeStyle = `rgba(77,232,255,${0.55 + Math.sin(now * 5 + c.bob) * 0.3})`;
    g.lineWidth = 3;
    g.beginPath(); g.ellipse(c.x, c.y + 30, 34, 12, 0, 0, 6.283); g.stroke();
    drawSprite('crate', c.x, c.y + bob, 62, -Math.PI / 2 + Math.sin(now * 1.6 + c.bob) * 0.14);
  }
  for (const b of bananas) {
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath(); g.ellipse(b.x, b.y + 16, 24, 8, 0, 0, 6.283); g.fill();
    drawSprite('banana', b.x, b.y, 54, b.rot - Math.PI / 2);
  }
}
