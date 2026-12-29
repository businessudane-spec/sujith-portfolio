/* 24,000 particles that morph between seven live shapes:
   1 shopping bag, 2 brain, 3 server rack, 4 globe of domains, 5 cloud, 6 magnifier, 7 containers. */
window.Sculpture = function (gl) {
  const N = 24000, R = Math.random, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* w is the heat of a point; 1 to 1.5 marks a part that moves by itself, 2 marks a travelling spark */
  const VS = `attribute vec4 pa,pb,rnd;attribute vec3 na,nb;
  uniform float t,vis,morph,asp,siz,scale,big,flare,cy,ka,kb,spin;uniform vec2 m,ptr;
  varying vec4 c;
  mat2 rot(float a){float s=sin(a),k=cos(a);return mat2(k,-s,s,k);}
  void shape(float k,vec4 P,vec3 n,out vec3 p,out float heat,out float al){
    p=P.xyz;heat=min(P.w,1.);al=1.;
    bool live=P.w>=1.05&&P.w<1.5,fly=P.w>1.5;
    if(k>1.5&&k<2.5){ /* brain: sways, breathes, and fires in waves */
      float a2=sin(t*.31)*.55+m.x*1.3+spin;
      vec3 q=p*(1.+.018*sin(t*1.7+length(p.xy)*4.));
      q.xz=rot(a2)*q.xz;q.yz=rot(sin(t*.23)*.12+m.y*.5)*q.yz;
      float w1=pow(max(0.,sin(p.x*3.4+p.y*2.1-t*2.3)),14.),w2=pow(max(0.,sin(length(p.xy-vec2(.35,-.2))*5.-t*1.9)),20.);
      float tw=pow(max(0.,sin(t*(1.+rnd.y*2.)+rnd.x*40.)),26.);
      al=(.30+.70*P.w)*(.62+.38*smoothstep(-.6,.5,q.z));heat=.22+.35*P.w+w1*.75+w2*.7+tw*.9;p=q;return;}
    float ang=t*.42,tilt=.20,turn=1.6,f=fract(rnd.x+t*(.10+.10*rnd.y)),hot=.6;
    if(k<1.5){ /* bag: orders spiral down into it */
      if(fly){float a=rnd.z*6.283+f*5.+t*.3,r=mix(1.35*(.35+rnd.w),.10,smoothstep(.0,.72,f));p=vec3(cos(a)*r,mix(1.75,-.45,f*f),sin(a)*r*.7);
        al=smoothstep(0.,.12,f)*(1.-smoothstep(.82,1.,f));}
    }else if(k<3.5){ /* rack: lights blink, traffic runs in from both sides */
      ang=-.35+sin(t*.36)*.5;tilt=-.30;turn=.8;
      if(live){float b=step(.45,fract(sin(floor(t*5.)+P.y*37.+floor(P.x*14.)*3.1)*43.7));heat=.25+b*.95;al=.5+.5*b;}
      if(fly){float g=fract(rnd.x+t*(.22+.16*rnd.y));p.x*=mix(1.75,.80,g);p.y+=sin(g*6.+P.z*9.)*.10*(1.-g);p.z*=1.-g*.5;al=smoothstep(0.,.2,g)*(1.-smoothstep(.9,1.,g));}
    }else if(k<4.5){ /* globe: the domain endings circle it, signals orbit */
      ang=t*.30;tilt=-.26;
      if(live){p.xz=rot(-t*.62)*p.xz;n.xz=rot(-t*.62)*n.xz;}
      if(fly){float a=rnd.x*.9+t*(.7+floor(P.x*3.)*.22)+floor(P.x*3.)*2.1;p=vec3(cos(a),0.,sin(a))*(1.02+rnd.y*.02);p.xy=rot(.6+floor(P.x*3.)*1.05)*p.xy;al=smoothstep(0.,.9,rnd.x);}
    }else if(k<5.5){ /* cloud: files go up, pages come down */
      ang=sin(t*.33)*.45;tilt=-.16;turn=.8;
      if(!fly)p*=1.+.012*sin(t*1.3+p.x*3.);
      if(fly){float up=step(.5,rnd.y),g=mix(1.-f,f,up);p.y=mix(-1.02,-.30,g);hot=mix(.95,.35,up);al=smoothstep(0.,.15,f)*(1.-smoothstep(.85,1.,f));}
    }else if(k>6.5){ /* containers: the last one is lowered into place */
      ang=.30+sin(t*.33)*.30;tilt=-.34;turn=.8;
      if(live){float g=smoothstep(-.5,.7,sin(t*.8));p.y+=.62*g;heat=.62+.3*g;}
      if(fly){p.y+=f*1.5;al=smoothstep(0.,.15,f)*(1.-smoothstep(.6,1.,f))*.8;}
    }else{ /* magnifier: bars climb inside the lens */
      ang=sin(t*.45)*.45;tilt=-.08;turn=.8;
      if(live){float g=.55+.45*smoothstep(-.6,.8,sin(t*.9-P.x*2.2));p.y=-.30+(p.y+.30)*g;heat=.45+(p.y+.30)*.75;}
      if(fly){p.y+=f*1.1;p.x+=f*.25;al=smoothstep(0.,.15,f)*(1.-smoothstep(.5,1.,f))*.9;}
    }
    if(fly){heat=hot+.4*rnd.y;n=vec3(0.);}
    p*=k>6.5?.98:k<2.5||k>5.5?1.:k<3.5?.80:k<4.5?.95:.86;
    ang+=m.x*turn+spin;p.xz=rot(ang)*p.xz;n.xz=rot(ang)*n.xz;
    tilt+=m.y*.55;p.yz=rot(tilt)*p.yz;n.yz=rot(tilt)*n.yz;
    float face=length(n)>.1?smoothstep(-.35,.75,n.z):1.;
    al*=.16+.84*face;heat=heat*(.55+.45*face)+exp(-pow((p.x+p.y*.4-mod(t*.75,5.)+2.)*3.2,2.))*.6;
    p.y+=sin(t*.8)*.04;}
  void main(){
    vec3 p,q;float h1,h2,b1,b2;
    shape(ka,pa,na,p,h1,b1);shape(kb,pb,nb,q,h2,b2);
    float M=smoothstep(rnd.x*.45,.55+rnd.x*.45,morph);
    vec3 o=mix(p,q,M);
    o+=(rnd.xyz-.5)*sin(M*3.1416)*1.7;
    /* arrive from, and leave to, a wide cloud */
    float V=smoothstep(rnd.y*.5,.5+rnd.y*.5,vis);
    vec3 far=normalize(rnd.xyz-.5)*(2.2+rnd.w*2.);far.xy=rot((1.-V)*1.6)*far.xy;
    o=mix(far,o,V);
    /* a click sends a ring outwards */
    o*=1.+flare*.10*sin(length(o)*7.-flare*9.);
    float z=1./(1.-o.z*.22);
    vec2 s=o.xy*z*scale;s.x/=asp;s.y+=cy;
    vec2 d=(s-ptr)*vec2(asp,1.);float L=length(d);
    float push=smoothstep(.34,.0,L);s+=normalize(d+1e-4)/vec2(asp,1.)*push*.12*(.4+rnd.w);
    gl_Position=vec4(s,0.,1.);
    float H=clamp(mix(h1,h2,M)+push*.55+flare*.25,0.,1.6),A=mix(b1,b2,M)*V;
    gl_PointSize=siz*z*(.75+rnd.w*.95+H*.7)*big;
    vec3 col=mix(vec3(1.,.60,.38),vec3(.98,.30,.05),smoothstep(.0,.5,H));
    col=mix(col,vec3(.30,.04,.0),smoothstep(.62,1.2,H));
    c=vec4(col,A*(big>1.5?.045:.88));
  }`;
  const FS = `precision mediump float;varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,d)*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*a,a);}`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return () => {};
  const bag = new Float32Array(N * 4), brain = new Float32Array(N * 4), rnd = new Float32Array(N * 4), nor = new Float32Array(N * 3);
  for (let i = 0; i < N * 4; i++) rnd[i] = R();

  /* the letter on the bag, read from the site's own typeface */
  const t = document.createElement('canvas'); t.width = t.height = 96;
  const x = t.getContext('2d', { willReadFrequently: true }); x.font = '600 104px Host'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('S', 48, 84);
  const L = x.getImageData(0, 0, 96, 96).data, ink = (u, v) => u > 0 && u < 1 && v > 0 && v < 1 && L[((v * 96 | 0) * 96 + (u * 96 | 0)) * 4 + 3] > 90;
  const w = 0.62, h = 0.74, d = 0.27;
  for (let i = 0; i < N; i++) {
    let X, Y, Z, n = [0, 0, 0], g = 0.3; const k = R(), s = R() < 0.5 ? 1 : -1;
    if (k < 0.12) { bag[i * 4 + 3] = 2; continue; }                                  /* orders */
    if (k < 0.24) {                                                                   /* handles */
      const a = R() * Math.PI, e = R() * 6.283, q = 0.024; X = Math.cos(a) * (0.26 + Math.cos(e) * q); Y = h + Math.sin(a) * (0.42 + Math.cos(e) * q); Z = s * d * 0.8 + Math.sin(e) * q; n = [0, 0, s * 0.6]; g = 0.75;
    } else if (k < 0.42) {                                                            /* edges */
      const c = R(), a = R() < 0.5 ? 1 : -1, b = R() < 0.5 ? 1 : -1, j = () => (R() - 0.5) * 0.014;
      if (c < 0.42) { X = a * w; Y = (R() * 2 - 1) * h; Z = b * d; } else if (c < 0.8) { X = (R() * 2 - 1) * w; Y = a * h; Z = b * d; } else { X = a * w; Y = b * h; Z = (R() * 2 - 1) * d; }
      X += j(); Y += j(); Z += j(); n = [X > 0 ? 0.5 : -0.5, 0, b * 0.8]; g = 0.8;
    } else if (k < 0.84) {                                                            /* front and back, brighter inside the letter */
      const letter = R() < 0.62; let u, v, c = 0;
      do { X = (R() * 2 - 1) * w; Y = (R() * 2 - 1) * h; u = (X * s) / 0.78 + 0.5; v = 0.5 - (Y + 0.02) / 0.78; } while (letter && !ink(u, v) && ++c < 60);
      Z = s * d; n = [0, 0, s]; g = ink(u, v) ? 1.0 : 0.2;
    } else { X = s * w; Y = (R() * 2 - 1) * h; Z = (R() * 2 - 1) * d; n = [s, 0, 0]; g = 0.26; }
    const taper = 1 - (Y / h) * 0.035; X *= taper;
    bag.set([X, Y - 0.16, Z, g], i * 4); nor.set(n, i * 3);
  }

  /* ---------- the other shapes, each built the first time it is asked for ---------- */
  const S1 = () => R() * 2 - 1, pick = a => a[R() * a.length | 0];
  /* a random point on a box: on its edges, or on its faces */
  function box(cx, cy, cz, a, b, c, edge) {
    const h = [a, b, c], p = [S1() * a, S1() * b, S1() * c], n = [0, 0, 0];
    if (edge) { const w = a + b + c, r = R() * w, k = r < a ? 0 : r < a + b ? 1 : 2; for (let i = 0; i < 3; i++) if (i !== k) { const s = pick([-1, 1]); p[i] = s * h[i] + S1() * 0.006; n[i] = s * (i === 2 ? 0.9 : 0.45); } }
    else { const A = [b * c, a * c, a * b], r = R() * (A[0] + A[1] + A[2]), k = r < A[0] ? 0 : r < A[0] + A[1] ? 1 : 2, s = pick([-1, 1]); p[k] = s * h[k]; n[k] = s; }
    return [p[0] + cx, p[1] + cy, p[2] + cz, n];
  }
  const ball = () => { const z = S1(), a = R() * 6.283, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, z, Math.sin(a) * r]; };
  const MAKE = {
    /* server rack */
    3() {
      const k = R(), y = pick([-0.69, -0.23, 0.23, 0.69]), W = 0.86, Hh = 0.185, D = 0.5;
      if (k < 0.10) return [pick([-1, 1]), y + S1() * 0.05, S1() * 0.4, 2];
      if (k < 0.22) { const a = R() * 6.283, r = Math.sqrt(R()) * 0.034; return [-0.70 + (R() * 3 | 0) * 0.13 + Math.cos(a) * r, y + 0.0 + Math.sin(a) * r, D + 0.01, 1.2, [0, 0, 1]]; }
      if (k < 0.50) { const e = box(0, y, 0, W, Hh, D, true); return [e[0], e[1], e[2], 0.85, e[3]]; }
      if (k < 0.72) return [-0.22 + R() * 0.98, y + (R() * 5 | 0) * 0.055 - 0.11 + S1() * 0.006, D, 0.62, [0, 0, 1]];
      const e = box(0, y, 0, W, Hh, D); return [e[0], e[1], e[2], 0.2, e[3]];
    },
    /* globe with a belt of domain endings */
    4() {
      const k = R(), r = 0.84;
      if (k < 0.07) return [R(), 0, 0, 2];
      if (k < 0.50) { let i, j, c = 0; do { i = R() * belt.width | 0; j = R() * belt.height | 0; } while (!beltInk[(j * belt.width + i) * 4 + 3] && ++c < 90); const a = (i + R()) / belt.width * 6.2832, q = 1.16; return [Math.sin(a) * q, (0.5 - (j + R()) / belt.height) * 0.46, Math.cos(a) * q, 1.2, [Math.sin(a), 0, Math.cos(a)]]; }
      if (k < 0.80) { const line = R() < 0.55, a = line ? (R() * 12 | 0) / 12 * 6.283 : R() * 6.283, b = line ? Math.asin(S1()) : ((R() * 7 | 0) - 3) * 0.392, p = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; return [p[0] * r, p[1] * r, p[2] * r, 0.5, p]; }
      const p = ball(); return [p[0] * r, p[1] * r, p[2] * r, 0.14, p];
    },
    /* cloud over three machines */
    5() {
      const k = R(), X = pick([-0.62, 0, 0.62]);
      if (k < 0.10) return [X + S1() * 0.07, 0, S1() * 0.07, 2];
      if (k < 0.27) { const e = box(X, -1.2, 0, 0.19, 0.15, 0.19, R() < 0.6); return [e[0], e[1], e[2], 0.8, e[3]]; }
      const B = [[-0.72, 0.02, 0, 0.40], [-0.22, 0.34, -0.02, 0.58], [0.42, 0.22, 0.02, 0.48], [0.86, -0.02, 0, 0.36], [0.05, 0.02, 0.22, 0.44]], base = -0.30;
      for (let c = 0; c < 60; c++) {
        const b = pick(B), p = ball(), q = [b[0] + p[0] * b[3], b[1] + p[1] * b[3], b[2] + p[2] * b[3]];
        if (B.some(o => o !== b && Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]) < o[3] * 0.985)) continue;
        if (q[1] < base) { q[1] = base; return [q[0], q[1], q[2], 0.6, [p[0], -0.5, p[2]]]; }
        const rim = Math.max(0, 1 - Math.abs(p[2]) * 1.5); return [q[0], q[1], q[2], 0.22 + rim * 0.62, p];
      }
      return [0, base, 0, 0.3, [0, -1, 0]];
    },
    /* magnifier over rising results */
    6() {
      const k = R(), cx = -0.14, cy = 0.20, rr = 0.80;
      if (k < 0.06) return [cx + S1() * 0.5, -0.1 + R() * 0.3, S1() * 0.08, 2];
      if (k < 0.40) { const a = R() * 6.283, e = R() * 6.283, q = 0.062, w = rr + Math.cos(e) * q; return [cx + Math.cos(a) * w, cy + Math.sin(a) * w, Math.sin(e) * q * 1.5, 0.75, [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)]]; }
      if (k < 0.56) { const l = 0.87 + R() * 0.72, e = R() * 6.283, q = l > 0.98 ? 0.095 : 0.05, c = Math.cos(e) * q; return [cx + (l + c) * 0.7071, cy - (l - c) * 0.7071, Math.sin(e) * q, 0.95, [Math.cos(e) * 0.7, Math.cos(e) * 0.7, Math.sin(e)]]; }
      const i = R() * 4 | 0, h = [0.15, 0.25, 0.36, 0.48][i], e = box(cx - 0.42 + i * 0.28, -0.30 + h, 0, 0.095, h, 0.095, R() < 0.5); return [e[0], e[1], e[2], 1.2, e[3]];
    },
    /* stacked containers */
    7() {
      const k = R(), a = 0.44, b = 0.205, c = 0.24, C = [[-0.46, -0.62], [0.46, -0.62], [-0.46, -0.20], [0.46, -0.20], [-0.46, 0.22], [0.46, 0.22]], i = R() * 6 | 0, q = C[i], top = i === 5;
      if (k < 0.05) return [S1() * 0.85, -0.5 + R() * 0.3, S1() * 0.22, 2];
      if (k < 0.45) { const e = box(q[0], q[1], 0, a, b, c, true); return [e[0], e[1], e[2], top ? 1.2 : 0.9, e[3]]; }
      if (k < 0.82) { const s = R() < 0.72 ? 1 : -1; return [q[0] - a + (0.5 + (R() * 11 | 0)) / 11 * 2 * a + S1() * 0.007, q[1] + S1() * b * 0.86, s * c, top ? 1.2 : 0.55, [0, 0, s]]; }
      const e = box(q[0], q[1], 0, a, b, c); return [e[0], e[1], e[2], top ? 1.2 : 0.2, e[3]];
    }
  };
  let belt, beltInk;
  function make(k) {
    if (k === 4) {
      belt = document.createElement('canvas'); belt.width = 1536; belt.height = 97;
      const q = belt.getContext('2d', { willReadFrequently: true }); q.font = '700 92px Host'; q.fillStyle = '#fff'; q.textAlign = 'center';
      ['.com', '.in', '.ae', '.net', '.om', '.org'].forEach((w, i) => q.fillText(w, (i + 0.5) * 256, 74, 236));
      beltInk = q.getImageData(0, 0, belt.width, belt.height).data;
    }
    const P = new Float32Array(N * 4), Q = new Float32Array(N * 3), dy = k === 5 ? 0.30 : k === 6 ? 0.06 : 0;
    for (let i = 0; i < N; i++) { const v = MAKE[k](); P.set([v[0], v[1], v[2], v[3]], i * 4); if (v[4]) Q.set(v[4], i * 3); }
    lift[k] = dy; load('p' + k, P); load('n' + k, Q);
  }
  const lift = {};
  const bufs = {};
  const load = (n, data) => { bufs[n] = bufs[n] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[n]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
  load('p1', bag); load('n1', nor); load('p2', bag); load('n2', nor); load('rnd', rnd);

  /* the brain is read out of the artwork: every glowing pixel can become a particle */
  const src = new Image();
  src.onload = () => {
    const W = 520, H = Math.round(W * src.height / src.width), c = document.createElement('canvas'); c.width = W; c.height = H;
    const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(src, 0, 0, W, H);
    const D = q.getImageData(0, 0, W, H).data, list = []; let sum = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 4, g = Math.max(0, D[k] - D[k + 2] - 26) / 150; if (g <= 0) continue;
      sum += Math.min(1, g) ** 1.4; list.push([i, j, Math.min(1, g), sum]);
    }
    if (!list.length) return;
    for (let i = 0; i < N; i++) {
      const v = R() * sum; let a = 0, b = list.length - 1; while (a < b) { const m = a + b >> 1; list[m][3] < v ? a = m + 1 : b = m; }
      const p = list[a], X = ((p[0] + R()) / W - 0.5) * 3.35, Y = -((p[1] + R()) / H - 0.49) * 3.35 * H / W;
      const e = (X / 0.92) ** 2 + ((Y - 0.02) / 0.78) ** 2, side = R() < 0.62 ? 1 : -1;
      const Z = e < 1 ? side * Math.sqrt(1 - e) * 0.62 + (R() - 0.5) * 0.07 : Math.sin(X * 2.3 + Y * 3.1) * 0.3 * Math.min(1, e - 1) + (R() - 0.5) * 0.05;
      brain.set([X, Y, Z, p[2] * (e < 1 ? 1 : 0.6)], i * 4);
    }
    load('p2', brain);
  };
  src.src = 'images/web/service_6.jpg';

  const U = {}; ['t', 'vis', 'morph', 'asp', 'siz', 'scale', 'big', 'flare', 'cy', 'm', 'ptr', 'ka', 'kb', 'spin'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
  const A = { pa: 4, na: 3, pb: 4, nb: 3, rnd: 4 }, at = {}; for (const n in A) at[n] = gl.getAttribLocation(pr, n);
  let vis = 0, morph = 1, a = 1, b = 1, px = 9, py = 9;
  return function draw(dt, time, scene, cut, W, H, dpr, mx, my, ptr, flare, spin) {
    const on = scene > 0 ? 1 : 0;
    if (on && !bufs['p' + scene]) make(scene);
    if (on && vis < 0.02) { a = b = scene; morph = 1; }
    /* a new shape waits for the current change to finish, which then hurries */
    if (on && scene !== b && morph >= 1) { a = b; b = scene; morph = 0; }
    const go = (v, to, sp) => calm ? to : v < to ? Math.min(to, v + dt * sp) : Math.max(to, v - dt * sp);
    vis = go(vis, on && cut > 0.12 ? 1 : on ? vis : 0, on ? 0.62 : 1.3); morph = go(morph, 1, scene !== b ? 3 : 0.62);
    if (vis <= 0.001) return;
    const asp = W / H, wide = asp > 1.1, X = ptr ? ptr[0] * 2 - 1 : 9, Y = ptr ? 1 - ptr[1] * 2 : 9;
    px += (X - px) * Math.min(1, dt * 7); py += (Y - py) * Math.min(1, dt * 7);
    gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const from = { pa: 'p' + a, na: 'n' + a, pb: 'p' + b, nb: 'n' + b, rnd: 'rnd' };
    for (const n in A) { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[from[n]]); gl.enableVertexAttribArray(at[n]); gl.vertexAttribPointer(at[n], A[n], gl.FLOAT, false, 0, 0); }
    gl.uniform1f(U.ka, a); gl.uniform1f(U.kb, b); gl.uniform1f(U.spin, spin);
    gl.uniform1f(U.t, calm ? 2 : time); gl.uniform1f(U.vis, vis); gl.uniform1f(U.morph, morph); gl.uniform1f(U.asp, asp);
    gl.uniform1f(U.scale, wide ? 0.6 : Math.min(0.66, asp * 0.8)); const e = morph * morph * (3 - 2 * morph); gl.uniform1f(U.cy, (wide ? 0.12 : -0.02) + 0.6 * ((lift[a] || 0) * (1 - e) + (lift[b] || 0) * e));
    gl.uniform1f(U.siz, dpr * (wide ? H / 860 : 0.85) * 2.0); gl.uniform1f(U.flare, Math.min(1.6, flare));
    gl.uniform2f(U.m, mx, my); gl.uniform2f(U.ptr, px, py);
    const n = wide ? N : N * 0.62 | 0;
    gl.uniform1f(U.big, 7); gl.drawArrays(gl.POINTS, 0, n / 3 | 0);
    gl.uniform1f(U.big, 1); gl.drawArrays(gl.POINTS, 0, n);
    gl.disable(gl.BLEND); for (const k in A) gl.disableVertexAttribArray(at[k]);
  };
};
