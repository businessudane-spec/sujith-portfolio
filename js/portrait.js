/* The portrait drawn in moving dots. The real photo shows through wherever you point or touch. */
(function () {
  const box = document.getElementById('me'), cv = box.querySelector('canvas'), x = cv.getContext('2d');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cv.remove(); return; }
  const src = new Image();
  src.onload = () => {
    const GW = src.width, GH = src.height, t = document.createElement('canvas'); t.width = GW; t.height = GH;
    const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(src, 0, 0);
    const d = q.getImageData(0, 0, GW, GH).data, dots = [];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = (j * GW + i) * 4, l = (1 - d[k] / 255) * d[k + 1] / 255; if (l > 0.07) dots.push([i + (j % 2) * 0.5, j, Math.min(1, Math.pow(l, 0.75))]); }
    let W = 1, H = 1, seen = false, mx = -9, my = -9, tx = -9, ty = -9, open = 0, want = 0, born = 0;
    const size = () => { const r = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; cv.width = W * r; cv.height = H * r; x.setTransform(r, 0, 0, r, 0, 0); };
    new ResizeObserver(size).observe(box); size();
    const at = e => { const r = box.getBoundingClientRect(); tx = (e.clientX - r.left) / W; ty = (e.clientY - r.top) / H; if (mx < -1 || open < 0.02) { mx = tx; my = ty; } want = 1; };
    box.addEventListener('pointermove', at); box.addEventListener('pointerdown', at);
    box.addEventListener('pointerenter', () => Sound.thock(0.5));
    box.addEventListener('pointerleave', () => { want = 0; });
    let prev = 0;
    function draw(now) {
      if (!seen) return;
      const dt = Math.min(0.05, (now - prev) / 1000), s = now / 1000; prev = now;
      born = Math.min(1.6, born + dt); mx += (tx - mx) * Math.min(1, dt * 8); my += (ty - my) * Math.min(1, dt * 8); open += (want - open) * Math.min(1, dt * 5);
      const cw = W / GW, R = 0.3 * open * W, px = mx * W, py = my * H;
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff1ea'; x.fillRect(0, 0, W, H);
      const lay = [[], [], []];
      for (const p of dots) {
        const X = (p[0] + 0.5) * cw, Y = (p[1] + 0.5) * H / GH;
        const wave = 1 + 0.1 * Math.sin(p[0] * 0.16 + p[1] * 0.1 - s * 2.1), g = Math.max(0, Math.min(1, born * 1.5 - p[1] / GH));
        const r = p[2] * cw * 0.56 * wave * g; if (r < 0.25) continue;
        const dx = X - px, dy = Y - py, D = Math.hypot(dx, dy) || 1, k = R > 1 && D < R * 1.5 ? (1 - D / (R * 1.5)) * 16 * open : 0;
        lay[p[2] > 0.80 ? 2 : p[2] > 0.5 ? 1 : 0].push(X + dx / D * k, Y + dy / D * k, r);
      }
      ['#ff5a1f', '#ff5a1f', '#1a0a04'].forEach((c, i) => {
        x.fillStyle = c; x.beginPath(); const a = lay[i];
        for (let n = 0; n < a.length; n += 3) { x.moveTo(a[n] + a[n + 2], a[n + 1]); x.arc(a[n], a[n + 1], a[n + 2], 0, 6.2832); }
        x.fill();
      });
      if (R > 1) {
        x.globalCompositeOperation = 'destination-out';
        const G = x.createRadialGradient(px, py, R * 0.7, px, py, R); G.addColorStop(0, '#000'); G.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = G; x.beginPath(); x.arc(px, py, R, 0, 6.2832); x.fill();
      }
      requestAnimationFrame(draw);
    }
    new IntersectionObserver(e => { const w = seen; seen = e[0].isIntersecting; if (seen && !w) { prev = performance.now(); requestAnimationFrame(draw); } }, { threshold: 0.1 }).observe(box);
  };
  src.onerror = () => cv.remove();
  src.src = 'images/web/dots.png';
})();
