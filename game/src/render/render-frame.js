// Frame render: tight pack camera, world layers in order, particles, floaters,
// vignette, HUD, countdown and pause overlays.
'use strict';

function drawHUD(now) {
  const p = karts[0];
  drawPositionLap(p);
  drawStandings();
  drawRaceClock(p);
  drawMinimap();
  drawItemBoxAndDrift(p, now);
  drawSpeedometer(p);
}

function render(now) {
  const p = karts[0];
  if (state !== 'title' && !shotMode) {
    const lookX = p.x + p.vx * 0.30, lookY = p.y + p.vy * 0.30;
    camX = lerp(camX, lookX, 0.08); camY = lerp(camY, lookY, 0.08);
    const speedRatio = clamp(Math.hypot(p.vx, p.vy) / (MAX_SPEED * 1.5), 0, 1);
    camZoom = lerp(camZoom, 1.04 - speedRatio * 0.14, 0.04);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#14532d'; g.fillRect(0, 0, W, H);
  const shX = shake ? (Math.random() - 0.5) * shake : 0;
  const shY = shake ? (Math.random() - 0.5) * shake : 0;
  g.translate(W / 2 + shX, H / 2 + shY);
  g.scale(camZoom, camZoom);
  g.translate(-camX, -camY);

  drawTerrain();
  drawRoad();
  drawStartFinish();
  drawDecor();
  drawPadsCratesBananas(now);
  for (const pt of particles) {
    g.globalAlpha = clamp(pt.life / pt.max, 0, 1);
    g.fillStyle = pt.color;
    g.beginPath(); g.arc(pt.x, pt.y, pt.r, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
  const drawOrder = [...karts].sort((a, b) => a.y - b.y);
  for (const k of drawOrder) drawKart(k, now);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '900 31px "Trebuchet MS", sans-serif';
  for (const f of floaters) {
    g.globalAlpha = clamp(f.life / 0.6, 0, 1);
    g.lineWidth = 7; g.strokeStyle = 'rgba(7,5,26,0.92)';
    g.strokeText(f.text, f.x, f.y);
    g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);

  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.46, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(7,5,26,0)'); vg.addColorStop(1, 'rgba(7,5,26,0.38)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);

  if (state !== 'title') drawHUD(now);
  if (state === 'countdown' && !shotMode) {
    const n = Math.ceil(countdownT);
    g.textAlign = 'center';
    g.font = 'italic 900 150px "Trebuchet MS", sans-serif';
    g.lineWidth = 16; g.strokeStyle = '#20103a';
    const txt = countdownT > 0.12 ? String(clamp(n, 1, 3)) : 'GO!';
    g.strokeText(txt, W / 2, H / 2 + 40);
    g.fillStyle = txt === 'GO!' ? '#1fbf75' : '#ffe14d';
    g.fillText(txt, W / 2, H / 2 + 40);
    g.font = '800 26px "Trebuchet MS", sans-serif'; g.fillStyle = '#ffffff';
    g.fillText('Hold ↑ / W to launch — grab a ? crate for an item!', W / 2, H / 2 + 96);
  }
  if (state === 'paused') {
    g.fillStyle = 'rgba(7,5,26,0.55)'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.fillStyle = '#ffffff';
    g.font = 'italic 900 64px "Trebuchet MS", sans-serif';
    g.fillText('PAUSED', W / 2, H / 2);
    g.font = '700 22px "Trebuchet MS", sans-serif';
    g.fillText('Press P to resume · R to restart', W / 2, H / 2 + 44);
  }
}
