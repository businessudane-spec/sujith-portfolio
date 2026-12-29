/* Sound for the whole site: one crisp, clean button click, only when something is
   pressed. Scrolling, dragging and new sections are silent. Sound is ON by default, but
   browsers stay silent until the visitor's first click, tap or key press. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out, snap;
  let on = true;
  try { on = localStorage.getItem('sound') !== 'off'; } catch (e) {}

  function boot() {
    if (ctx || !AC) return;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0.6; out.connect(ctx.destination);
    /* the click, drawn once: a tiny snap, a glassy tap and a little body under it */
    const sr = ctx.sampleRate, n = sr * 0.07 | 0; snap = ctx.createBuffer(1, n, sr);
    const d = snap.getChannelData(0), P = Math.PI * 2; let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, w = Math.random() * 2 - 1; a += (w - a) * 0.45; b += (a - b) * 0.12;
      d[i] = Math.min(1, t / 0.0006) * ((a - b) * 0.55 * Math.exp(-t / 0.0022) + Math.sin(P * 1850 * t) * 0.34 * Math.exp(-t / 0.0050) + Math.sin(P * 410 * t) * 0.30 * Math.exp(-t / 0.0095)) * Math.min(1, (n - i) / (sr * 0.01));
    }
  }
  const ready = () => on && ctx && ctx.state === 'running';

  let last = -9;
  function click(rate, vol) {
    if (!ready()) return;
    const t = ctx.currentTime; if (t - last < 0.05) return; last = t;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = snap; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(out); s.start();
  }

  const Sound = {
    get on() { return on; },
    get live() { return !!ready(); },
    /* dragging is silent */
    tick() {},
    /* a new section is silent */
    whoop() {},
    /* a button */
    thock() { click(1, 0.5); },
    /* a choice made or undone */
    flip(up) { click(up ? 1.14 : 0.9, 0.5); },
    /* the way in */
    sweep() { click(0.92, 0.65); },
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
