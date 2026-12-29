/* Sound for the whole site. Everything is synthesised, there are no audio files.
   Sound is ON by default. Browsers refuse to play audio until the visitor has
   clicked, tapped or pressed a key once, so the first such action switches it on. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out, noise, lastTick = 0;
  let on = true;
  try { on = localStorage.getItem('sound') !== 'off'; } catch (e) {}

  function boot() {
    if (ctx || !AC) return;
    ctx = new AC();
    const squash = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(squash).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const ready = () => on && ctx && ctx.state === 'running';

  function burst(freq, q, vol, len, at) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(out);
    s.start(at, Math.random() * 0.1, len + 0.02);
  }
  function tone(type, from, to, vol, len, at) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + len + 0.02);
  }

  const Sound = {
    get on() { return on; },
    get live() { return !!ready(); },
    /* one notch of a ratchet */
    tick(strength = 0.5, pitch = 1) {
      if (!ready()) return;
      const t = ctx.currentTime;
      if (t - lastTick < 0.024) return;
      lastTick = t;
      burst(3400 * pitch, 3, 0.5 * strength, 0.018, t);
      tone('triangle', 1900 * pitch, 900 * pitch, 0.1 * strength, 0.014, t);
    },
    /* a soft, dry click for buttons and section changes */
    thock(vol = 1) {
      if (!ready()) return;
      const t = ctx.currentTime;
      burst(1900, 1.4, 0.34 * vol, 0.02, t);
      tone('sine', 170, 70, 0.42 * vol, 0.07, t);
    },
    flip(up) {
      if (!ready()) return;
      const t = ctx.currentTime;
      burst(up ? 2600 : 1700, 2.5, 0.35, 0.018, t);
      burst(up ? 3400 : 2100, 2.5, 0.3, 0.02, t + 0.05);
    },
    /* air moving past, for the opening */
    sweep() {
      if (!ready()) return;
      const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9;
      f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1900, t + 0.7); f.frequency.exponentialRampToValueAtTime(160, t + 1.7);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 1.8);
      tone('sine', 62, 38, 0.6, 1.4, t + 0.25);
    },
    set(v) {
      on = v;
      try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch (e) {}
      if (v) wake();
      paint();
      dispatchEvent(new CustomEvent('soundchange'));
    }
  };
  window.Sound = Sound;

  function wake() {
    boot();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(e =>
    addEventListener(e, wake, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on) ctx.resume().catch(() => {});
  });

  /* Scroll ratchet: one tick for every notch of page travelled */
  const NOTCH = 54;
  let notch = Math.round(scrollY / NOTCH), last = scrollY, when = performance.now();
  addEventListener('scroll', () => {
    const n = Math.round(scrollY / NOTCH);
    if (n !== notch) {
      const now = performance.now();
      const speed = Math.abs(scrollY - last) / Math.max(1, now - when);
      Sound.tick(Math.min(0.75, 0.3 + speed * 0.12), (scrollY > last ? 1 : 0.86) + Math.min(0.25, speed * 0.04));
      notch = n; last = scrollY; when = now;
    }
  }, { passive: true });

  /* Every button and link sounds like a key */
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('a,button,summary');
    if (b && !b.hasAttribute('data-quiet')) setTimeout(() => Sound.thock(0.55), 0);
  });

  function paint() {
    document.querySelectorAll('[data-sound]').forEach(b => {
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? 'Sound on' : 'Sound off';
    });
  }
  function bind() {
    paint();
    document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => {
      Sound.set(!on);
      if (on) setTimeout(() => Sound.flip(true), 60);
    }));
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', bind); else bind();
})();
