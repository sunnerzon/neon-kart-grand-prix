// Particle bursts, boost flames, drift smoke, dirt dust and floating labels —
// the feel layer that sells speed, drifting and item hits.
'use strict';

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = 60 + Math.random() * 220;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55, max: 0.55, color, r: 3 + Math.random() * 4 });
  }
}
function spawnFlame(k) {
  particles.push({
    x: k.x - Math.cos(k.angle) * 44, y: k.y - Math.sin(k.angle) * 44,
    vx: -k.vx * 0.35 + (Math.random() - 0.5) * 60, vy: -k.vy * 0.35 + (Math.random() - 0.5) * 60,
    life: 0.32, max: 0.32, color: Math.random() < 0.5 ? '#ff9a1a' : '#ffe14d', r: 8 + Math.random() * 9,
  });
}
function spawnSmoke(k) {
  particles.push({
    x: k.x - Math.cos(k.angle) * 34 + (Math.random() - 0.5) * 26,
    y: k.y - Math.sin(k.angle) * 34 + (Math.random() - 0.5) * 26,
    vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
    life: 0.75, max: 0.75, color: 'rgba(235,235,250,0.55)', r: 9 + Math.random() * 10,
  });
}
function spawnDust(k) {
  particles.push({
    x: k.x - Math.cos(k.angle) * 36, y: k.y - Math.sin(k.angle) * 36,
    vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70,
    life: 0.6, max: 0.6, color: 'rgba(194,150,96,0.6)', r: 8 + Math.random() * 9,
  });
}
function addFloater(x, y, text, color) { floaters.push({ x, y, text, color, life: 1.7 }); }

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.05, dt); pt.vy *= Math.pow(0.05, dt);
    if (pt.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].life -= dt; floaters[i].y -= 44 * dt;
    if (floaters[i].life <= 0) floaters.splice(i, 1);
  }
}
