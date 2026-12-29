/* Live 3D scenes made of boxes. One WebGL context draws them all; each <canvas data-model> shows a copy. */
(function () {
  const views = [...document.querySelectorAll('canvas[data-model]')]; if (!views.length) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: false, stencil: true });
  const ex = gl && gl.getExtension('ANGLE_instanced_arrays'); if (!ex) return;
  const VS = `attribute vec3 p,n;attribute vec3 c,s,k;attribute float w;uniform vec4 cam;uniform vec3 fit;uniform float sh;varying vec3 K,N,L,S;varying float Wn,Y;
  void main(){vec3 q=c+p*s;K=k;N=n;L=p;S=s;Wn=w;Y=q.y;
    if(sh>.5){q.x+=q.y*.55;q.z-=q.y*.32;q.y=0.;}
    q.y-=fit.z;float a=cam.x,b=cam.y;q=vec3(q.x*cos(a)-q.z*sin(a),q.y,q.x*sin(a)+q.z*cos(a));
    q=vec3(q.x,q.y*cos(b)-q.z*sin(b),q.y*sin(b)+q.z*cos(b));
    gl_Position=vec4(q.x*fit.x,q.y*fit.y,-q.z*.03,1.);}`;
  const FS = `precision highp float;varying vec3 K,N,L,S;varying float Wn,Y;uniform float sh;
  void main(){if(sh>.5){gl_FragColor=vec4(.35,.12,.03,.13);return;}
    float l=N.y>.5?1.:abs(N.x)>.5?(N.x>0.?.70:.84):(N.z>0.?.90:.62);
    vec3 a=(.5-abs(L))*S;float e=min(N.x!=0.?1.:a.x,min(N.y!=0.?1.:a.y,N.z!=0.?1.:a.z));
    vec3 c=mix(K*vec3(.74,.58,.54),K,(l-.55)/.45);
    if(Wn>0.&&N.y<.5){float h=abs(N.x)>.5?L.z*S.z:L.x*S.x;float f=step(.42,fract(Y*Wn))*step(.3,fract(h*Wn*1.1+.15));c*=mix(1.,.80,f);}
    c+=smoothstep(.022,.006,e)*.10;gl_FragColor=vec4(c,1.);}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return; } gl.useProgram(pr);
  const cube = []; [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].forEach(([ax, sg]) => {
    const n = [0, 0, 0]; n[ax] = sg; const u = (ax + 1) % 3, v = (ax + 2) % 3;
    [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const p = [0, 0, 0]; p[ax] = sg / 2; p[u] = a / 2; p[v] = b / 2; cube.push(...p, ...n); });
  });
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
  const A = n => { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); return a; };
  gl.vertexAttribPointer(A('p'), 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(A('n'), 3, gl.FLOAT, false, 24, 12);
  const MAX = 900, data = new Float32Array(MAX * 10), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  [['c', 3, 0], ['s', 3, 12], ['k', 3, 24], ['w', 1, 36]].forEach(([n, z, o]) => { const a = A(n); gl.vertexAttribPointer(a, z, gl.FLOAT, false, 40, o); ex.vertexAttribDivisorANGLE(a, 1); });
  const U = {}; ['cam', 'fit', 'sh'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });

  let count = 0;
  const C = { w: [1, 1, 1], o: [1, 0.36, 0.12], p: [1, 0.80, 0.70], k: [0.10, 0.09, 0.09], g: [0.93, 0.90, 0.88], d: [0.30, 0.27, 0.26] };
  /* x and z are centres, y is the bottom */
  function box(x, y, z, w, h, d, c, win = 0) { if (count >= MAX || h <= 0.001) return; const i = count++ * 10; data[i] = x; data[i + 1] = y + h / 2; data[i + 2] = z; data[i + 3] = w; data[i + 4] = h; data[i + 5] = d; data.set(C[c], i + 6); data[i + 9] = win; }
  const ease = x => { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 4); }, io = x => x * x * (3 - 2 * x);
  const rand = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

  /* each scene: half width, half height and middle of what should fit in the frame, then what to draw */
  const M = {
    /* a web page with its results climbing in front of it */
    growth: { fit: [2.65, 2.2, 1.2], draw(t, g) {
      box(0, 0, 0, 4.2, 0.12, 2.6, 'g');
      box(0, 0.12, -0.8, 3.6, 2.5 * ease(g), 0.12, 'w');
      if (g > 0.5) { box(0, 2.38, -0.73, 3.6, 0.24, 0.04, 'k'); [0, 1, 2].forEach(i => box(-1.62 + i * 0.16, 2.46, -0.70, 0.08, 0.08, 0.04, i ? 'g' : 'o')); box(-0.85, 1.92, -0.73, 1.5, 0.2, 0.04, 'k'); box(-1.0, 1.68, -0.73, 1.2, 0.09, 0.04, 'g'); box(-1.1, 1.5, -0.73, 1.0, 0.09, 0.04, 'g'); box(0.95, 1.2, -0.73, 1.3, 0.92, 0.04, 'p'); }
      for (let i = 0; i < 7; i++) { const h = (0.3 + i * 0.21 + Math.sin(t * 1.3 + i * 0.9) * 0.10) * ease(g * 1.6 - i * 0.09); box(-1.5 + i * 0.5, 0.12, 0.45, 0.33, h, 0.33, i === 6 ? 'o' : i % 2 ? 'k' : 'p'); }
    } },
    /* a cube of modules; one at a time slides out and back in */
    plugin: { fit: [2.4, 2.35, 1.3], draw(t, g) {
      box(0, 0, 0, 3.5, 0.12, 3.5, 'g');
      const list = [[2, 2, 2], [0, 2, 2], [2, 1, 2], [2, 2, 0], [1, 2, 2]], T = t / 2.6, n = Math.floor(T) % list.length, f = T % 1, q = io(Math.min(1, Math.min(f, 1 - f) * 2.6));
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) {
        const m = list[n], on = m[0] === x && m[1] === y && m[2] === z, e = ease(g * 1.7 - (x + y * 2 + z) * 0.09), k = 0.70, u = 0.74;
        box((x - 1) * u + (on && m[0] === 2 && m[1] !== 2 ? q * 1.0 : 0), 0.12 + y * u + (1 - e) * 2.2 + (on && m[1] === 2 ? q * 0.85 : 0), (z - 1) * u, k * e, k * e, k * e, on ? 'o' : (x + y + z) % 3 === 0 ? 'k' : (x + y + z) % 3 === 1 ? 'w' : 'p');
      }
    } },
    /* a shop sending parcels out */
    store: { fit: [2.95, 1.95, 1.0], draw(t, g) {
      const e = ease(g * 1.4); box(0.1, 0, 0.2, 4.6, 0.12, 3.0, 'g');
      box(-0.35, 0.12, -0.35, 2.9, 1.75 * e, 1.5, 'w'); box(-0.35, 0.12 + 1.75 * e, -0.35, 3.05, 0.14, 1.65, 'k');
      if (e > 0.6) {
        box(-1.0, 0.12, 0.41, 0.62, 1.05, 0.05, 'k'); box(-0.80, 0.62, 0.45, 0.05, 0.1, 0.04, 'o'); box(0.28, 0.42, 0.41, 1.28, 0.75, 0.05, 'p');
        [0, 1, 2].forEach(i => box(-0.12 + i * 0.4, 0.45, 0.45, 0.22, 0.24 + (i % 2) * 0.16, 0.05, i === 1 ? 'o' : 'k'));
        for (let i = 0; i < 9; i++) { const c = i % 2 ? 'w' : 'o'; box(-1.65 + i * 0.325, 1.33, 0.62, 0.325, 0.16, 0.5, c); box(-1.65 + i * 0.325, 1.2, 0.84, 0.325, 0.14, 0.07, c); }
        box(-0.35, 2.02, 0.3, 1.3, 0.34, 0.1, 'o');
      }
      box(0.3, 0.12, 1.32, 4.0, 0.12, 0.62, 'd');
      for (let i = 0; i < 4; i++) { const f = ((t * 0.16 + i / 4) % 1), x = -1.6 + f * 3.8, s = 0.42 * Math.min(1, f * 9, (1 - f) * 9) * e; box(x, 0.24, 1.32, s, s * 0.86, s, 'p'); box(x, 0.24 + s * 0.86, 1.32, s * 0.2, 0.012, s, 'o'); box(x, 0.24, 1.32 + s / 2 + 0.005, s * 0.2, s * 0.86, 0.012, 'o'); }
    } },
    /* racks with working lights */
    rack: { fit: [2.45, 2.15, 1.25], draw(t, g) {
      box(0, 0, 0, 3.7, 0.12, 2.3, 'g');
      [-1.08, 0, 1.08].forEach((X, r) => {
        const e = ease(g * 1.6 - r * 0.2), H = 2.5 * e; box(X, 0.12, -0.05, 0.94, H, 1.1, r === 1 ? 'w' : 'k');
        for (let i = 0; i < 8; i++) { const y = 0.26 + i * 0.29; if (y + 0.2 > H) break; const pull = r === 1 && Math.floor(t / 2.4) % 8 === i ? io(Math.min(1, Math.min(t / 2.4 % 1, 1 - t / 2.4 % 1) * 3)) * 0.5 : 0;
          box(X, y, 0.53 + pull, 0.80, 0.20, 0.10 + pull * 0.3, pull > 0.02 ? 'o' : r === 1 ? 'g' : 'd');
          for (let k = 0; k < 4; k++) { const on = Math.sin(t * (2 + rand(i * 7 + k + r * 31) * 5) + k * 2 + i) > 0.1; box(X + 0.06 + k * 0.085, y + 0.075, 0.60 + pull * 1.15, 0.045, 0.05, 0.03, on ? 'o' : r === 1 ? 'k' : 'g'); } }
      });
    } },
    /* a crane stacking containers */
    dock: { fit: [2.75, 2.35, 1.3], draw(t, g) {
      box(0, 0, 0, 5.0, 0.12, 2.9, 'g');
      const e = ease(g * 1.4), crate = (x, y, z, c, s = 1) => { box(x, y, z, 1.25 * s, 0.5 * s, 0.62 * s, c); for (let i = 0; i < 7; i++) box(x + (i - 3) * 0.17 * s, y + 0.05 * s, z + 0.315 * s, 0.05 * s, 0.4 * s, 0.03, c === 'w' ? 'g' : c === 'k' ? 'd' : 'p'); box(x + 0.63 * s, y + 0.06 * s, z, 0.02, 0.38 * s, 0.03, 'k'); };
      [[-0.95, 0, 'k'], [0.35, 0, 'w'], [-0.95, 1, 'o'], [0.35, 1, 'k']].forEach(([x, r, c], i) => { if (g * 1.6 > i * 0.18) crate(x, 0.12 + r * 0.52, -0.1, c, ease(g * 1.6 - i * 0.18)); });
      /* gantry */
      [-1.95, 1.95].forEach(x => { box(x, 0.12, -0.75, 0.14, 2.75 * e, 0.14, 'o'); box(x, 0.12, 0.65, 0.14, 2.75 * e, 0.14, 'o'); box(x, 0.12 + 2.61 * e, -0.05, 0.14, 0.14, 1.54, 'o'); });
      box(0, 0.12 + 2.75 * e, -0.1, 4.3, 0.18, 0.26, 'k');
      if (e > 0.9) {
        const c = t * 0.13 % 1, s = (a, b) => io(Math.min(1, Math.max(0, (c - a) / (b - a)))), right = c < 0.5;
        const x = right ? -0.95 + 1.3 * s(0.12, 0.38) : 0.35 - 1.3 * s(0.62, 0.88), low = right ? 1 - s(0, 0.12) + s(0.38, 0.5) : 1 - s(0.5, 0.62) + s(0.88, 1), y = 2.02 - low * 0.86;
        crate(x, y, -0.1, 'w'); box(x, 2.72, -0.1, 0.5, 0.17, 0.5, 'o'); [-0.4, 0.4].forEach(d => box(x + d * 0.5, y + 0.5, -0.1, 0.03, 2.72 - y - 0.5, 0.03, 'k'));
      }
      for (let i = 0; i < 3; i++) { const f = (t * 0.1 + i / 3) % 1, q = Math.min(1, f * 9, (1 - f) * 9) * e; box(-2.2 + f * 4.4, 0.12, 1.15, 0.5 * q, 0.2 * q, 0.26 * q, i ? 'p' : 'o'); }
    } },
    /* a workflow: work travels from step to step */
    flow: { fit: [3.25, 1.7, 0.3], draw(t, g) {
      const P = [[-2.1, 0], [-0.7, -1.0], [-0.7, 1.0], [0.8, -1.0], [0.8, 1.0], [2.1, 0]], E = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]];
      box(0, 0, 0, 5.4, 0.1, 3.5, 'g');
      const legs = ([a, b]) => { const [x, z] = P[a], [u, v] = P[b], m = (x + u) / 2; return [[x, z], [m, z], [m, v], [u, v]]; };
      E.forEach((e, i) => { const l = legs(e); for (let k = 0; k < 3; k++) { const [a, b] = l[k], [c, d] = l[k + 1]; box((a + c) / 2, 0.1, (b + d) / 2, Math.abs(c - a) + 0.06, 0.04, Math.abs(d - b) + 0.06, 'k'); }
        const f = (t * 0.32 + i * 0.37) % 1, len = l.slice(1).map((q, k) => Math.abs(q[0] - l[k][0]) + Math.abs(q[1] - l[k][1])), tot = len.reduce((a, b) => a + b); let s = f * tot, k = 0; while (k < 2 && s > len[k]) s -= len[k++]; const u = len[k] ? s / len[k] : 0; box(l[k][0] + (l[k + 1][0] - l[k][0]) * u, 0.14, l[k][1] + (l[k + 1][1] - l[k][1]) * u, 0.16, 0.16, 0.16, 'o'); });
      P.forEach(([x, z], i) => { const e = ease(g * 1.6 - i * 0.1), b = Math.pow(Math.max(0, Math.sin(t * 2 - i * 1.1)), 6) * 0.12; box(x, 0.1, z, 0.78 * e, 0.42 * e + b, 0.78 * e, i === 0 ? 'k' : i === 5 ? 'o' : 'w'); box(x, 0.1 + 0.42 * e + b, z, 0.34 * e, 0.05, 0.34 * e, i === 0 || i === 5 ? 'w' : 'k'); });
    } },
    /* Dubai */
    city: { fit: [6.6, 3.75, 2.8], draw(t, g) {
      box(0, 0, 0, 13.5, 0.1, 6.4, 'g'); box(0, 0.1, 2.05, 13.5, 0.02, 1.1, 'd');
      for (let i = 0; i < 13; i++) box(-6.2 + i * 1.03, 0.12, 2.05, 0.45, 0.01, 0.04, 'w');
      for (let i = 0; i < 14; i++) { const d = i % 2 ? 1 : -1, x = ((rand(i + 3) * 13 + t * d * (0.55 + rand(i) * 0.5)) % 13 + 13) % 13 - 6.5; box(x, 0.12, 2.05 + d * 0.27, 0.32, 0.12, 0.17, i % 3 === 0 ? 'o' : i % 3 === 1 ? 'w' : 'p'); }
      const up = (x, k) => ease(g * 1.9 - Math.abs(x) * 0.09 - k * 0.1);
      /* the tall one, in tiers */
      const b = up(0, 0); [[1.5, 0.9], [1.3, 0.8], [1.12, 0.72], [0.95, 0.66], [0.78, 0.6], [0.62, 0.55], [0.46, 0.5], [0.32, 0.45], [0.2, 0.4]].reduce((y, [w, h], i) => { h *= b; box(0, y, -0.4, w, h, w * 0.42, i % 3 === 2 ? 'p' : 'w', 6); box(0, y, -0.4, w * 0.42, h * 0.94, w, 'w', 6); return y + h; }, 0.1); box(0, 5.55 * b, -0.4, 0.07, 0.95 * b, 0.07, 'o');
      /* two leaning towers, a sail and a frame */
      [[-1.75, 2.9], [-2.45, 2.45]].forEach(([x, h], k) => { const e = up(x, 1); for (let i = 0; i < 7; i++) box(x + i * 0.035, 0.1 + i * h / 7 * e, 0.45, 0.52 - i * 0.03, h / 7 * e, 0.52, k ? 'o' : 'k', 5); });
      const s = up(4.6, 1); for (let i = 0; i < 10; i++) box(4.5 + Math.sqrt(i / 10) * 0.55, 0.1 + i * 0.27 * s, 0.35, 1.15 * (1 - i / 11), 0.27 * s, 0.5, i % 2 ? 'w' : 'p', 0); box(5.18, 0.1, 0.35, 0.08, 3.1 * s, 0.08, 'o');
      const q = up(-4.7, 1); box(-5.15, 0.1, 0.6, 0.24, 2.3 * q, 0.34, 'o'); box(-4.05, 0.1, 0.6, 0.24, 2.3 * q, 0.34, 'o'); box(-4.6, 0.1 + 2.06 * q, 0.6, 1.34, 0.24 * q, 0.34, 'o');
      for (let i = 0; i < 46; i++) { const x = -6.1 + rand(i + 11) * 12.2, z = i < 32 ? -2.7 + rand(i + 77) * 1.5 : 0.55 + rand(i + 5) * 0.6; if (z > 0 && (Math.abs(x) < 3.0 && x < 0.9 || Math.abs(x + 4.6) < 1.1 || Math.abs(x - 4.8) < 1.0)) continue; if (Math.abs(x) < 1.0 && z > -2) continue;
        const h = (z > 0 ? 0.35 + rand(i) * 0.6 : 0.6 + Math.pow(rand(i), 1.6) * 2.3) * up(x, 2), w = 0.38 + rand(i + 40) * 0.34; box(x, 0.1, z, w, h, w * (0.8 + rand(i + 9) * 0.4), ['w', 'p', 'w', 'g', 'k', 'w', 'p'][i % 7], 5); if (rand(i + 60) > 0.6) box(x, 0.1 + h, z, w * 0.4, 0.14, w * 0.4, 'o'); }
      for (let i = 0; i < 16; i++) { const x = -6.2 + i * 0.83; box(x, 0.1, 2.85, 0.06, 0.26, 0.06, 'd'); box(x, 0.34, 2.85, 0.26, 0.2, 0.26, i % 4 ? 'p' : 'o'); }
    } }
  };

  const S = views.map(el => {
    const v = { el, x: el.getContext('2d'), m: M[el.dataset.model], seen: false, g: calm ? 9 : 0, mx: 0, tx: 0, my: 0, ty: 0, W: 0, H: 0, bg: el.dataset.bg || '#fff3ec' };
    const size = () => { const r = Math.min(devicePixelRatio || 1, 2); v.W = Math.round(el.clientWidth * r); v.H = Math.round(el.clientHeight * r); el.width = v.W; el.height = v.H; if (calm) paint(v, 2); };
    v.size = size; new ResizeObserver(size).observe(el);
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); v.tx = (e.clientX - r.left) / r.width - 0.5; v.ty = (e.clientY - r.top) / r.height - 0.5; });
    el.addEventListener('pointerleave', () => { v.tx = v.ty = 0; });
    new IntersectionObserver(e => { v.seen = e[0].isIntersecting; if (v.seen) wake(); }, { threshold: 0.05 }).observe(el);
    return v;
  });
  function paint(v, t) {
    if (!v.W || !v.H) return;
    if (cv.width < v.W || cv.height < v.H) { cv.width = Math.max(cv.width, v.W); cv.height = Math.max(cv.height, v.H); }
    count = 0; v.m.draw(t, v.g);
    const n = parseInt(v.bg.slice(1), 16), asp = v.W / v.H, [hw, hh, mid] = v.m.fit, z = Math.min(0.93 * asp / hw, 0.93 / hh);
    gl.viewport(0, cv.height - v.H, v.W, v.H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - v.H, v.W, v.H);
    gl.clearColor((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, count * 10));
    const wide = v.m === M.city;
    gl.uniform4f(U.cam, (wide ? -0.16 : -0.62) + Math.sin(t * 0.25) * (wide ? 0.07 : 0.16) + v.mx * (wide ? 0.5 : 1.1), (wide ? 0.24 : 0.46) + v.my * 0.35, 0, 0); gl.uniform3f(U.fit, z / asp, z, mid);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
    /* one flat shadow first, then the scene on top */
    gl.uniform1f(U.sh, 1); ex.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 36, count);
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.uniform1f(U.sh, 0); ex.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 36, count);
    v.x.drawImage(cv, 0, 0, v.W, v.H, 0, 0, v.W, v.H);
  }
  let run = false, prev = 0;
  function wake() { if (!run && !calm) { run = true; prev = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; let any = false;
    for (const v of S) if (v.seen) { any = true; v.g = Math.min(9, v.g + dt * 0.75); v.mx += (v.tx - v.mx) * Math.min(1, dt * 5); v.my += (v.ty - v.my) * Math.min(1, dt * 5); paint(v, now / 1000); }
    if (any) requestAnimationFrame(loop); else run = false;
  }
  S.forEach(v => v.size());
})();
