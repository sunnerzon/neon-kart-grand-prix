// Tiny WebAudio synth: engine hum, item jingles, countdown beeps, finish fanfare.
// No audio files, no network — every sound is an oscillator or filtered noise.
'use strict';

const Sfx = (() => {
  let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(lp).connect(engineGain).connect(master);
    engineOsc.start();
    return true;
  }

  function tone(freq, dur, type = 'square', vol = 0.16, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.12, freq = 900) {
    if (!ensure()) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(bp).connect(g).connect(master);
    src.start();
  }

  return {
    unlock: ensure,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    engine(speedRatio, on) {
      if (!ctx || !engineOsc) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(52 + speedRatio * 165, t, 0.06);
      engineGain.gain.setTargetAtTime(on ? 0.035 + speedRatio * 0.03 : 0, t, 0.09);
    },
    beep(final) { tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.18); },
    pickup() { tone(660, 0.09, 'square', 0.14); tone(990, 0.14, 'square', 0.14, null, 0.08); },
    roulette() { tone(880, 0.05, 'square', 0.07); },
    boost() { noise(0.45, 0.16, 1400); tone(300, 0.4, 'sawtooth', 0.08, 900); },
    slip() { tone(900, 0.45, 'sine', 0.18, 180); },
    shield() { tone(520, 0.25, 'sine', 0.15, 780); },
    bump() { noise(0.12, 0.14, 300); },
    lap() { tone(784, 0.12, 'square', 0.14); tone(1046, 0.2, 'square', 0.14, null, 0.11); },
    fanfare() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
        tone(f, 0.28, 'square', 0.15, null, i * 0.16));
    },
  };
})();
