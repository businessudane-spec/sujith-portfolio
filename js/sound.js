/* Sound for the whole site: smooth and soft, no clicks. Everything is synthesised.
   Scrolling is one continuous breath of air that follows your speed; sections and
   buttons answer with rounded glides. Sound is ON by default, but browsers stay
   silent until the visitor's first click, tap or key press. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out, room, air, airLow, airGain, hum, humGain, raf = 0;
  let on = true;
  try { on = localStorage.getItem('sound') !== 'off'; } catch (e) {}

  function boot() {
    if (ctx || !AC) return;
    ctx = new AC();
    const sr = ctx.sampleRate;
    out = ctx.createGain(); out.gain.value = 0.8;
    const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -20; soft.ratio.value = 3;
    out.connect(soft).connect(ctx.destination);

    /* a small, warm room so every sound has a tail */
    const ir = ctx.createBuffer(2, sr * 1.8, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l += ((Math.random() * 2 - 1) - l) * 0.22; d[i] = l * Math.pow(1 - i / d.length, 3.2); } }
    room = ctx.createConvolver(); room.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.55; room.connect(wet).connect(out);

    /* the scroll: soft noise through a moving filter, with a low hum under it */
    const n = ctx.createBuffer(1, sr * 4, sr), d = n.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2) * 1.6; }
    const fade = sr * 0.25 | 0; for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[d.length - fade + i] * (1 - k); }
    const src = ctx.createBufferSource(); src.buffer = n; src.loop = true; src.loopEnd = 4 - 0.25;
    air = ctx.createBiquadFilter(); air.type = 'bandpass'; air.frequency.value = 260; air.Q.value = 0.7;
    airLow = ctx.createBiquadFilter(); airLow.type = 'lowpass'; airLow.frequency.value = 2200;
    airGain = ctx.createGain(); airGain.gain.value = 0;
    src.connect(air).connect(airLow).connect(airGain); airGain.connect(out); airGain.connect(room); src.start();
    hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 98;
    humGain = ctx.createGain(); humGain.gain.value = 0; hum.connect(humGain); humGain.connect(out); humGain.connect(room); hum.start();
  }
  const ready = () => on && ctx && ctx.state === 'running';

  /* one rounded tone gliding from a to b */
  function glide(a, b, len, vol, wait = 0, type = 'sine') {
    const t = ctx.currentTime + 0.01 + wait, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; f.type = 'lowpass'; f.frequency.value = 1400;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.09, len * 0.3)); g.gain.setTargetAtTime(0, t + len * 0.4, len * 0.22);
    o.connect(f).connect(g); g.connect(out); g.connect(room);
    o.start(t); o.stop(t + len * 2.4);
  }

  /* movement energy, 0 to 1: scrolling and dragging feed it, then it settles */
  let energy = 0, level = 0, way = 0, lastWhoop = 0;
  function push(v, dir = 0) { energy = Math.min(1, Math.max(energy, v)); way += (dir - way) * 0.3; if (!raf) raf = requestAnimationFrame(breathe); }
  function breathe() {
    raf = 0;
    energy *= 0.93; level += (energy - level) * 0.12;
    if (ctx) {
      const t = ctx.currentTime, v = ready() ? level : 0;
      airGain.gain.setTargetAtTime(v * v * 0.75 + v * 0.30, t, 0.07);
      air.frequency.setTargetAtTime(360 + v * 1050 + way * 90, t, 0.11);
      humGain.gain.setTargetAtTime(v * 0.045, t, 0.12);
      hum.frequency.setTargetAtTime(92 + v * 46 + way * 8, t, 0.16);
    }
    if (energy > 0.003 || level > 0.003) raf = requestAnimationFrame(breathe);
    else if (ctx) { airGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); humGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); level = energy = 0; }
  }

  const Sound = {
    get on() { return on; },
    get live() { return !!ready(); },
    /* dragging: keeps the air moving */
    tick(strength = 0.5) { push(strength * 0.6); },
    /* a new section arrives */
    whoop() { if (!ready()) return; const t = ctx.currentTime; if (t - lastWhoop < 0.55) return; lastWhoop = t; const up = way >= 0; glide(up ? 174 : 262, up ? 349 : 175, 0.55, 0.15); glide(up ? 262 : 392, up ? 523 : 262, 0.6, 0.04, 0.05); },
    /* a button */
    thock(vol = 1) { if (!ready()) return; glide(330, 440, 0.26, 0.10 * Math.min(1, vol + 0.3)); glide(660, 880, 0.3, 0.018, 0.02); },
    /* on rises, off falls */
    flip(up) { if (!ready()) return; glide(up ? 294 : 440, up ? 440 : 294, 0.34, 0.12); if (up) glide(440, 587, 0.45, 0.06, 0.11); },
    release() {},
    /* the opening */
    sweep() { if (!ready()) return; push(1, 1); [130.8, 196, 261.6, 392].forEach((f, i) => glide(f * 0.75, f, 1.9, 0.075 - i * 0.012, i * 0.09)); },
    set(v) {
      on = v;
      try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch (e) {}
      if (v) wake(); else energy = 0;
      paint();
    }
  };
  window.Sound = Sound;

  function wake() { boot(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
  ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(e => addEventListener(e, wake, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume().catch(() => {}); });

  let last = scrollY, when = performance.now();
  addEventListener('scroll', () => {
    const now = performance.now(), dt = Math.max(8, now - when), dy = scrollY - last; last = scrollY; when = now;
    if (dt > 400) return;
    push(Math.min(1, Math.abs(dy) / dt / 4.2), Math.sign(dy));
  }, { passive: true });

  document.addEventListener('click', e => {
    const b = e.target.closest('a,button,summary');
    if (b && !b.hasAttribute('data-quiet') && !b.hasAttribute('data-sound') && b.id !== 'enter-sound') Sound.thock(0.6);
  });

  function paint() { document.querySelectorAll('[data-sound]').forEach(b => { b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sound on' : 'Sound off'; }); }
  function bind() { paint(); document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { Sound.set(!on); if (on) setTimeout(() => Sound.flip(true), 60); })); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', bind); else bind();
})();
