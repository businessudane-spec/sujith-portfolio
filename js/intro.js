/* Opening: cubes fall and build the name; the button blows them apart and lets you in with sound. */
(function () {
  const root = document.documentElement, box = document.getElementById('intro');
  window.Intro = { active: false };
  if (!root.classList.contains('intro')) { box.remove(); return; }
  Intro.active = true;
  const cv = box.querySelector('canvas'), go = document.getElementById('enter-sound'), quiet = document.getElementById('enter-quiet');
  const gl = cv.getContext('webgl', { antialias: true, alpha: false }), ex = gl && gl.getExtension('ANGLE_instanced_arrays');
  let leave = 0, done = false;

  const VS = `attribute vec3 p,n,t,k;attribute vec4 r;uniform float T,X,H,D,flat_;uniform vec2 f,m,q;uniform vec3 mid;varying vec3 C,N;varying float F;
  mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0,-s,0,1,0,s,0,c);}mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0,-s,c,0,0,0,1);}
  void main(){
    const float G=95.;vec3 o=t;vec3 sp=vec3(0.);float sc=.93;
    if(r.w<1.){                                   /* a cube that belongs to the name */
      float a=max(0.,T-r.x),l=sqrt(2.*H/G),b=max(0.,a-l);
      o.y+=a<l?H-.5*G*a*a:abs(sin(b*9.5))*exp(-b*6.5)*2.4;
      sp=(vec3(r.y,r.z,r.w)-.5)*9.*max(0.,1.-a/l);
      float s=smoothstep(l,l+.7,a);
      o.z+=sin(t.x*.22+t.y*.12-T*1.7)*.38*s;
      float d=length(t.xy+mid.xy-q);float u=smoothstep(6.5,0.,d)*s;o.z+=u*3.4;sp+=vec3(-(t.y+mid.y-q.y),(t.x+mid.x-q.x),0.)*u*.16;
      o+=mid;
    }else{                                        /* the rain behind it */
      float v=5.+r.y*9.;o.y=mod(t.y-T*v-X*X*30.,H*1.7)-H*.85;sp=vec3(T*(r.y+.3),T*(r.z+.2),0.);sc=.5+r.z*1.5;
    }
    if(X>0.){vec3 v=normalize(vec3(o.xy*.09,1.1)+(r.yzx-.5)*1.7);float e=1.-exp(-X*2.3);
      o+=v*e*D*(.50+r.y*.75);o.y-=X*X*D*.55;sp+=(r.zyx-.5)*X*11.;}
    mat3 R=rz(sp.z)*ry(sp.y)*rx(sp.x),V=rx(.10-m.y*.30)*ry(m.x*.45);
    vec3 w=V*(R*(p*sc)+o);N=normalize(V*(R*n));C=k;F=smoothstep(-D*.1,-D*1.1,w.z);
    float z=D-w.z;gl_Position=vec4(w.xy*f,(z-1.)*.0,z);gl_Position.z=(z/(D*3.)*2.-1.)*z;}`;
  const FS = `precision highp float;varying vec3 C,N;varying float F;void main(){float l=.60+.40*max(0.,dot(normalize(N),normalize(vec3(-.35,.75,.62))));l+=.10*max(0.,N.z);
    vec3 c=mix(C*vec3(.70,.52,.48),C*1.04,smoothstep(.55,1.05,l));gl_FragColor=vec4(mix(c,vec3(1.,.955,.93),F*.86),1.);}`;

  let draw = null;
  if (ex) {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      const cube = []; [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].forEach(([a, s]) => { const n = [0, 0, 0]; n[a] = s; const u = (a + 1) % 3, v = (a + 2) % 3; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { const p = [0, 0, 0]; p[a] = s / 2; p[u] = i / 2; p[v] = j / 2; cube.push(...p, ...n); }); });
      const bind = (data, st, list, div) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); list.forEach(([n, z, o]) => { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, z, gl.FLOAT, false, st * 4, o * 4); ex.vertexAttribDivisorANGLE(a, div); }); };
      bind(cube, 6, [['p', 3, 0], ['n', 3, 3]], 0);
      const U = {}; ['T', 'X', 'H', 'D', 'f', 'm', 'q', 'mid'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
      const K = { k: [0.09, 0.08, 0.08], o: [1, 0.36, 0.12], p: [1, 0.80, 0.70], w: [1, 1, 1] };
      let count = 0, cols = 0, rows = 0, D = 1, H = 1, tall = null; const tan = Math.tan(0.36);
      /* read the letters off the site's own typeface, one cube per dot */
      const build = portrait => {
        const lines = portrait ? [['Sujith', 'k'], ['Balan', 'o']] : [['Sujith', 'k', 0], ['Balan', 'o', 1]], c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), S = 19, out = [];
        x.font = `700 ${S}px Host`; const w = lines.map(l => Math.ceil(x.measureText(l[0]).width)); const W = portrait ? Math.max(...w) : w[0] + w[1] + 6, LH = 19, Ht = portrait ? LH * 2 + 3 : LH + 5;
        c.width = W + 4; c.height = Ht + 4; x.font = `700 ${S}px Host`; x.fillStyle = '#fff';
        lines.forEach((l, i) => { x.clearRect(0, 0, c.width, c.height); x.fillText(l[0], portrait ? 1 : i ? w[0] + 7 : 1, portrait ? 15 + i * LH : 15);
          const d = x.getImageData(0, 0, c.width, c.height).data; for (let b = 0; b < c.height; b++) for (let a = 0; a < c.width; a++) if (d[(b * c.width + a) * 4 + 3] > 112) out.push([a, b, l[1]]); });
        const xs = out.map(o => o[0]), ys = out.map(o => o[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); cols = x1 - x0 + 1; rows = y1 - y0 + 1;
        const data = []; out.forEach(([a, b, k]) => { const c = Math.random() < 0.02 ? K.p : K[k]; data.push(a - (x0 + x1) / 2, (y0 + y1) / 2 - b, 0, ...c, 0.15 + (a - x0) / cols * 0.75 + (y1 - b) * 0.016 + Math.random() * 0.22, Math.random(), Math.random(), Math.random() * 0.99); });
        const span = cols * 1.9; for (let i = 0; i < 130; i++) { const c = [K.p, K.w, K.o, K.p, K.w, K.k][i % 6]; data.push((Math.random() - 0.5) * span * 1.6, Math.random() * 400, -cols * (0.35 + Math.random() * 1.0), ...c, 0, Math.random(), Math.random(), 1.5); }
        count = data.length / 10; bind(data, 10, [['t', 3, 0], ['k', 3, 3], ['r', 4, 6]], 1);
      };
      let mx = 0, my = 0, sx = 0, sy = 0, px = 99, py = 99, W = 1, Ht = 1, born = 0;
      const size = () => { const r = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; Ht = box.clientHeight; cv.width = W * r; cv.height = Ht * r; gl.viewport(0, 0, cv.width, cv.height); const p = W / Ht < 0.95; if (p !== tall) { tall = p; build(p); } const asp = W / Ht; D = Math.max(cols / 2 / (p ? 0.84 : 0.80) / (tan * asp), rows / 2 / 0.42 / tan); H = D * tan * 2.3; };
      addEventListener('resize', () => { if (!done) size(); });
      box.addEventListener('pointermove', e => { mx = e.clientX / W - 0.5; my = e.clientY / Ht - 0.5; px = mx * 2 * D * tan * W / Ht; py = -my * 2 * D * tan; });
      draw = now => {
        if (!born) { born = now; size(); }
        sx += (mx - sx) * 0.07; sy += (my - sy) * 0.07;
        gl.clearColor(1, 0.965, 0.945, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
        gl.uniform1f(U.T, (now - born) / 1000); gl.uniform1f(U.X, leave ? (now - leave) / 1000 : 0); gl.uniform1f(U.H, H); gl.uniform1f(U.D, D);
        gl.uniform2f(U.f, Ht / W / tan, 1 / tan); gl.uniform2f(U.m, sx, sy); gl.uniform2f(U.q, px, py); gl.uniform3f(U.mid, 0, D * tan * 0.17, 0);
        ex.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 36, count);
      };
    }
  }
  /* no WebGL here: let the letters themselves fall */
  if (!draw) {
    const n = document.createElement('div'); n.className = 'letters'; n.setAttribute('aria-hidden', 'true');
    ['Sujith', 'Balan'].forEach((w, i) => { const b = document.createElement('b'); [...w].forEach((ch, j) => { const s = document.createElement('span'); s.textContent = ch; s.style.cssText = `--d:${(0.1 + (i * 6 + j) * 0.08).toFixed(2)}s;--r:${(j * 47 + i * 31) % 70 - 35}deg`; b.append(s); }); n.append(b); });
    cv.replaceWith(n);
  }
  const loop = now => { if (done) return; if (draw) draw(now); requestAnimationFrame(loop); };
  Promise.race([document.fonts.load('700 40px Host', 'Sujith'), new Promise(r => setTimeout(r, 1500))]).then(() => { box.classList.add('go'); requestAnimationFrame(loop); });

  /* the button leans towards the pointer */
  box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = go.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, k = Math.max(0, 1 - Math.hypot(dx, dy) / 230); go.style.setProperty('--x', dx * 0.28 * k + 'px'); go.style.setProperty('--y', dy * 0.28 * k + 'px'); });

  function open(loud) {
    if (leave) return; leave = performance.now(); Intro.active = false;
    box.classList.add('out'); root.classList.remove('intro'); root.classList.add('intro-out');
    dispatchEvent(new CustomEvent('introdone', { detail: loud }));
    setTimeout(() => { done = true; root.classList.remove('intro-out'); box.remove(); if (gl) { const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } document.getElementById('home').scrollIntoView(); }, 1750);
  }
  go.addEventListener('click', () => open(true)); quiet.addEventListener('click', () => open(false));
  go.focus({ preventScroll: true });
})();
