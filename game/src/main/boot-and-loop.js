// Boot + main loop: fixed-substep simulation, countdown, title orbit, input
// listeners. Everything else lives in the single-purpose files loaded before.
'use strict';

let lastTs = performance.now();
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min((ts - lastTs) / 1000, 0.1);
  lastTs = ts;
  const now = ts / 1000;
  if (shake > 0) shake = Math.max(0, shake - dt * 26);
  stepParticles(dt);
  if (state === 'countdown' && !shotMode) {
    countdownT -= dt;
    const n = Math.ceil(countdownT);
    if (n !== lastBeep && n >= 1 && n <= 3) { lastBeep = n; Sfx.beep(false); }
    if (countdownT <= 0) {
      state = 'racing'; Sfx.beep(true);
      addFloater(karts[0].x, karts[0].y - 92, 'GO!', '#1fbf75');
    }
  } else if (state === 'racing' && !shotMode) {
    let remain = dt;
    while (remain > 0 && state === 'racing') {
      const step = Math.min(remain, 1 / 120);
      stepWorld(step);
      remain -= step;
    }
    const p = karts[0];
    Sfx.engine(clamp(Math.abs(p.speed) / (MAX_SPEED * 1.5), 0, 1), true);
  } else if (state === 'title') {
    // Slow orbit over the grid behind the title panel.
    const t = now * 0.07;
    camX = Math.cos(t) * 130; camY = 960 + Math.sin(t) * 60;
    camZoom = 0.82;
  }
  render(now);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Space' && state === 'racing') useItem(karts[0]);
  if (e.code === 'Enter' && (state === 'title' || state === 'finished')) startRace();
  if (e.code === 'KeyR' && state !== 'title') startRace();
  if (e.code === 'KeyP') {
    if (state === 'racing') { state = 'paused'; Sfx.engine(0, false); }
    else if (state === 'paused') state = 'racing';
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
document.getElementById('startBtn').addEventListener('click', startRace);
document.getElementById('mute').addEventListener('click', (e) => {
  Sfx.unlock();
  e.target.textContent = Sfx.toggleMute() ? '🔇 SOUND OFF' : '🔊 SOUND ON';
});

requestAnimationFrame(frame);
