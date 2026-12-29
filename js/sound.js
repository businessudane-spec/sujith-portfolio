/* Sound for the whole site: quiet, warm notes that all belong to one chord, so any of
   them sound right together. Scrolling itself is silent; a new section answers with one
   soft note. Everything is synthesised. Sound is ON by default, but browsers stay
   silent until the visitor's first click, tap or key press. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out, room;
  let on = true;
  try { on = localStorage.getItem('sound') !== 'off'; } catch (e) {}

  function boot() {
    if (ctx || !AC) return;
    ctx = new AC();
    const sr = ctx.sampleRate;
    out = ctx.createGain(); out.gain.value = 0.6;
    const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -20; soft.ratio.value = 3;
    out.connect(soft).connect(ctx.destination);

    /* a small, warm room so every sound has a tail */
    const ir = ctx.createBuffer(2, sr * 2.6, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l += ((Math.random() * 2 - 1) - l) * 0.12; d[i] = l * Math.pow(1 - i / d.length, 3.2); } }
    room = ctx.createConvolver(); room.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.55; room.connect(wet).connect(out);

  }
  const ready = () => on && ctx && ctx.state === 'running';

  /* one held note: a slow start, no pitch slide, a long fade into the room */
  function note(f, vol, wait = 0, rise = 0.07, tail = 0.55) {
    const t = ctx.currentTime + 0.02 + wait, g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.3;
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(vol, t, rise / 2); g.gain.setTargetAtTime(0, t + rise * 2.2, tail);
    [[1, 1], [2.001, 0.10]].forEach(([m, v]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f * m; a.gain.value = v; o.connect(a).connect(lp); o.start(t); o.stop(t + rise * 2.2 + tail * 8); });
    lp.connect(g); g.connect(out); g.connect(room);
  }
  const SCALE = [196, 220, 261.6, 293.7, 329.6, 392];
  let step = 0, way = 1, lastNote = -9;

  const Sound = {
    get on() { return on; },
    get live() { return !!ready(); },
    /* dragging is silent */
    tick() {},
    /* a new section: the next note up or down the scale, never two in a hurry */
    whoop() { if (!ready()) return; const t = ctx.currentTime; if (t - lastNote < 1.1) return; lastNote = t; step = Math.max(0, Math.min(SCALE.length - 1, step + way)); if (step === 0 || step === SCALE.length - 1) way = -way; const f = SCALE[step]; note(f, 0.075, 0, 0.12, 0.6); note(f / 2, 0.05, 0, 0.16, 0.7); },
    /* a button */
    thock() { if (!ready()) return; note(293.7, 0.05, 0, 0.03, 0.16); },
    /* sound switched on, or a choice made */
    flip(up) { if (!ready()) return; note(up ? 261.6 : 220, 0.06, 0, 0.05, 0.3); if (up) note(392, 0.035, 0.12, 0.06, 0.4); },
    /* the opening: one slow, open chord */
    sweep() { if (!ready()) return; lastNote = ctx.currentTime + 1.5; [[98, 0.07], [196, 0.07], [293.7, 0.045], [392, 0.03]].forEach(([f, v], i) => note(f, v, i * 0.16, 0.45, 1.0)); },
    set(v) {
      on = v;
      try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch (e) {}
      if (v) wake(); else if (ctx) ctx.suspend();
      paint();
    }
  };
  window.Sound = Sound;

  function wake() { boot(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
  ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(e => addEventListener(e, wake, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume().catch(() => {}); });

  document.addEventListener('click', e => {
    const b = e.target.closest('a,button,summary');
    if (b && !b.hasAttribute('data-quiet') && !b.hasAttribute('data-sound') && b.id !== 'enter-sound') Sound.thock(0.6);
  });

  function paint() { document.querySelectorAll('[data-sound]').forEach(b => { b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sound on' : 'Sound off'; }); }
  function bind() { paint(); document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { Sound.set(!on); if (on) setTimeout(() => Sound.flip(true), 60); })); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', bind); else bind();
})();
