/* Sound for the whole site: one short, soft pop, and nothing else. No held notes, no
   chords, no echo; scrolling is silent. Sound is ON by default, but browsers stay
   silent until the visitor's first click, tap or key press. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, out;
  let on = true;
  try { on = localStorage.getItem('sound') !== 'off'; } catch (e) {}

  function boot() {
    if (ctx || !AC) return;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0.6; out.connect(ctx.destination);
  }
  const ready = () => on && ctx && ctx.state === 'running';

  /* the pop: a round drop in pitch, over in about a fifth of a second */
  let last = -9;
  function pop(f, vol, gap = 0.08) {
    if (!ready()) return;
    const t = ctx.currentTime + 0.01; if (t - last < gap) return; last = t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.09);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setTargetAtTime(0, t + 0.014, 0.035);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.35);
  }

  const Sound = {
    get on() { return on; },
    get live() { return !!ready(); },
    /* dragging is silent */
    tick() {},
    /* a new section: the same pop, fainter */
    whoop() { pop(300, 0.09, 0.9); },
    /* a button */
    thock() { pop(380, 0.16); },
    /* a choice made or undone */
    flip(up) { pop(up ? 440 : 320, 0.16); },
    /* the way in */
    sweep() { pop(330, 0.22); },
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
