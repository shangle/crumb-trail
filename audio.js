// Crumb Trail — Procedural Tactile WebAudio Foley & Marimba Toy Soundscape
// Zero external MP3s; pure WebAudio API synthesized chalk friction, honey bloop, wood clack & pentatonic crumb chimes.
(function (root, factory) {
  root.CrumbAudio = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let actx = null;
  let muted = false;
  let noiseBuf = null;
  let crumbScaleIdx = 0;
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5..C6

  function ensure() {
    if (muted) return null;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      const len = actx.sampleRate * 0.25;
      noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }

  function playChalkScritch(speed = 1) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900 + Math.min(1400, speed * 90);
    bp.Q.value = 2.4;
    const g = c.createGain();
    const now = c.currentTime;
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(bp); bp.connect(g); g.connect(c.destination);
    src.start(now); src.stop(now + 0.06);
  }

  function playHoneyBloop() {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    const now = c.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(690, now + 0.11);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + 0.14);
  }

  function playMintRustle() {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const g = c.createGain();
    const now = c.currentTime;
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(hp); hp.connect(g); g.connect(c.destination);
    src.start(now); src.stop(now + 0.12);
  }

  function playWoodClack() {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    const now = c.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.07);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + 0.085);
  }

  function playCrumbPluck() {
    const c = ensure();
    if (!c) return;
    const freq = PENTATONIC[crumbScaleIdx % PENTATONIC.length];
    crumbScaleIdx++;
    const osc = c.createOscillator();
    const g = c.createGain();
    const now = c.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + 0.2);
  }

  function playWinFanfare() {
    const c = ensure();
    if (!c) return;
    crumbScaleIdx = 0;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      const t = c.currentTime + idx * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g); g.connect(c.destination);
      osc.start(t); osc.stop(t + 0.38);
    });
  }

  function playWaterSplash() {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    const now = c.currentTime;
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.09);
    bp.Q.value = 3.0;
    const g = c.createGain();
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    src.connect(bp); bp.connect(g); g.connect(c.destination);
    src.start(now); src.stop(now + 0.11);
  }

  return {
    playChalkScritch, playHoneyBloop, playMintRustle, playWoodClack, playCrumbPluck, playWaterSplash, playWinFanfare,
    toggleMute: () => { muted = !muted; return muted; },
    isMuted: () => muted
  };
});
