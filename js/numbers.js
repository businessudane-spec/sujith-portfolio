/* A ring of sparks, a number that counts, and a ruler you can spin. */
(function () {
  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = $('#aura'), cv = $('#aura canvas'), ru = $('#ruler'), c = cv.getContext('2d'), r = ru.getContext('2d');
  const out = $('#count'), what = $('#what'), cards = [...document.querySelectorAll('#cards button')];
  let W = 0, H = 0, RW = 0, dpr = 1, at = 0, val = +cards[0].dataset.n, from = val, goal = val, start = 0;
  let off = 0, spin = 0, notch = 0, heat = 0, drag = null, moved = 0, seen = false;

  const N = 1500, sparks = Array.from({ length: N }, () => ({ a: Math.random() * 6.283, d: (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, s: 0.02 + Math.random() * 0.07, z: Math.random(), k: Math.random() * 6.283 }));
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; RW = ru.clientWidth;
    cv.width = W * dpr; cv.height = H * dpr; ru.width = RW * dpr; ru.height = 104 * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); r.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (calm || !seen) paint(0);
  }
  const wave = (a, t) => Math.sin(a * 3 + t * 0.5) * 0.035 + Math.sin(a * 7 - t * 0.8) * 0.022 + Math.sin(a * 13 + t * 1.3) * 0.012;
  function paint(t) {
    c.clearRect(0, 0, W, H);
    const x = W / 2, y = H / 2 - 32, R = Math.min(W * 0.4, (H - 110) * 0.44);
    c.globalCompositeOperation = 'lighter';
    for (const [w, al] of [[26, 0.05], [11, 0.1], [3, 0.34], [1.2, 0.9]]) {
      c.beginPath();
      for (let i = 0; i <= 200; i++) {
        const a = i / 200 * 6.2832, q = R * (1 + wave(a, t) * (1 + heat * 2.2)), b = a + t * 0.2;
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q);
      }
      c.lineWidth = w; c.strokeStyle = `rgba(255,${110 + heat * 60 | 0},40,${al * (0.7 + heat * 0.5)})`; c.stroke();
    }
    for (const p of sparks) {
      const a = p.a + t * p.s * (1 + heat), q = R * (1 + wave(p.a, t) * (1 + heat * 2.2) + p.d * p.d * p.d * (0.34 + heat * 0.3) + p.d * 0.03), b = a + t * 0.2;
      const l = (0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + p.k))) * (1 - Math.abs(p.d) * 0.6), z = 0.6 + p.z * 1.7;
      c.fillStyle = p.z > 0.86 ? `rgba(255,236,214,${l})` : `rgba(255,${105 + p.z * 90 | 0},${36 + p.z * 40 | 0},${l * 0.85})`;
      c.fillRect(x + Math.cos(b) * q, y + Math.sin(b) * q, z, z);
    }
    c.globalCompositeOperation = 'source-over';
    /* ruler */
    const G = 13, n = Math.ceil(RW / G) + 2, first = Math.floor((off - RW / 2) / G);
    r.clearRect(0, 0, RW, 104);
    for (let i = 0; i < n; i++) {
      const k = first + i, px = k * G - off + RW / 2, big = k % 10 === 0, mid = k % 5 === 0;
      const h = big ? 34 : mid ? 26 : 16, near = Math.max(0, 1 - Math.abs(px - RW / 2) / 90);
      r.fillStyle = `rgba(255,${190 - near * 100 | 0},${160 - near * 120 | 0},${0.42 + near * 0.5})`;
      r.fillRect(px, 78 - h - near * 10, 1.3, h + near * 10);
    }
    r.fillStyle = '#ff5a1f'; r.fillRect(RW / 2 - 1, 20, 2.5, 58);
  }
  const say = v => { out.textContent = Math.round(v).toLocaleString('en-US') + '+'; };
  function pick(i, loud = true) {
    i = (i + cards.length) % cards.length;
    if (i === at && loud) return;
    at = i;
    cards.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    what.textContent = cards[i].querySelector('b').textContent;
    from = val; goal = +cards[i].dataset.n; start = performance.now(); heat = 1; spin += 520;
    if (calm) { val = goal; say(val); paint(0); }
  }
  cards.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); });
  });
  ru.addEventListener('pointerdown', e => { drag = e.clientX; moved = 0; ru.setPointerCapture(e.pointerId); });
  ru.addEventListener('pointermove', e => {
    if (drag === null) return;
    const dx = e.clientX - drag; drag = e.clientX; off -= dx; spin = -dx * 60; moved -= dx; heat = Math.min(1, heat + Math.abs(dx) / 160);
    if (Math.abs(moved) > 150) { pick(at + Math.sign(moved)); moved = 0; }
    if (calm) paint(0);
  });
  ['pointerup', 'pointercancel'].forEach(t => ru.addEventListener(t, () => { drag = null; }));

  let prev = 0;
  function frame(now) {
    if (!seen) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (drag === null) { off += (26 + spin) * dt; spin *= Math.exp(-dt * 2.2); }
    heat *= Math.exp(-dt * 1.5);
    const k = Math.round(off / 13);
    if (k !== notch) { notch = k; if (Math.abs(spin) > 40 || drag !== null) Sound.tick(0.4, 1.1); }
    if (val !== goal) {
      const p = Math.min(1, (now - start) / 1300), e = 1 - Math.pow(1 - p, 4);
      val = p === 1 ? goal : from + (goal - from) * e; say(val);
    }
    paint(now / 1000);
    requestAnimationFrame(frame);
  }
  new ResizeObserver(size).observe(box); size();
  if (!calm) {
    let first = true;
    new IntersectionObserver(e => {
      const was = seen; seen = e[0].isIntersecting;
      if (seen && !was) {
        prev = performance.now();
        if (first) { first = false; val = 0; from = 0; goal = +cards[at].dataset.n; start = prev; heat = 1; spin = 700; }
        requestAnimationFrame(frame);
      }
    }, { threshold: 0.2 }).observe(box);
  }
})();
