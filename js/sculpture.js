/* 24,000 particles that form a shopping bag or a brain, and morph between them. */
window.Sculpture = function (gl) {
  const N = 24000, R = Math.random, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VS = `attribute vec4 bag,brain,rnd;attribute vec3 nor;
  uniform float t,vis,morph,asp,siz,scale,big,flare,cy;uniform vec2 m,ptr;
  varying vec4 c;
  mat2 rot(float a){float s=sin(a),k=cos(a);return mat2(k,-s,s,k);}
  void main(){
    /* bag: turns all the way round; orders spiral down into it */
    vec3 p=bag.xyz,n=nor;float heat=bag.w,al=1.;
    if(bag.w>1.5){float k=fract(rnd.x+t*(.10+.10*rnd.y)),a=rnd.z*6.283+k*5.+t*.3;
      float r=mix(1.35*(.35+rnd.w),.10,smoothstep(.0,.72,k));p=vec3(cos(a)*r,mix(1.75,-.45,k*k),sin(a)*r*.7);
      heat=.55+.45*rnd.y;al=smoothstep(0.,.12,k)*(1.-smoothstep(.82,1.,k));n=vec3(0.);}
    float ang=t*.42+m.x*1.6;p.xz=rot(ang)*p.xz;n.xz=rot(ang)*n.xz;
    float tilt=.20+m.y*.55;p.yz=rot(tilt)*p.yz;n.yz=rot(tilt)*n.yz;
    float face=length(n)>.1?smoothstep(-.35,.75,n.z):1.;
    float sweep=exp(-pow((p.x+p.y*.4-mod(t*.75,5.)+2.)*3.2,2.));
    float b1=al*(.16+.84*face),h1=heat*(.55+.45*face)+sweep*.6;
    p.y+=sin(t*.8)*.04;
    /* brain: sways, breathes, and fires in waves */
    vec3 q=brain.xyz;float a2=sin(t*.31)*.55+m.x*1.3;
    q*=1.+.018*sin(t*1.7+length(q.xy)*4.);
    q.xz=rot(a2)*q.xz;q.yz=rot(sin(t*.23)*.12+m.y*.5)*q.yz;
    float w1=pow(max(0.,sin(brain.x*3.4+brain.y*2.1-t*2.3)),14.),w2=pow(max(0.,sin(length(brain.xy-vec2(.35,-.2))*5.-t*1.9)),20.);
    float tw=pow(max(0.,sin(t*(1.+rnd.y*2.)+rnd.x*40.)),26.);
    float b2=(.30+.70*brain.w)*(.62+.38*smoothstep(-.6,.5,q.z)),h2=.22+.35*brain.w+w1*.75+w2*.7+tw*.9;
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
    vec3 col=mix(vec3(.55,.09,.01),vec3(1.,.33,.08),smoothstep(.0,.5,H));
    col=mix(col,vec3(1.,.86,.72),smoothstep(.62,1.25,H));
    c=vec4(col,A*(big>1.5?.045:.88));
  }`;
  const FS = `precision mediump float;varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.15,d)*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*a,a*.72);}`;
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

  const bufs = {};
  const load = (n, data) => { bufs[n] = bufs[n] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[n]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
  load('bag', bag); load('rnd', rnd); load('nor', nor); load('brain', bag);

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
    load('brain', brain);
  };
  src.src = 'images/web/service_6.jpg';

  const U = {}; ['t', 'vis', 'morph', 'asp', 'siz', 'scale', 'big', 'flare', 'cy', 'm', 'ptr'].forEach(n => { U[n] = gl.getUniformLocation(pr, n); });
  const A = { bag: 4, brain: 4, rnd: 4, nor: 3 }, at = {}; for (const n in A) at[n] = gl.getAttribLocation(pr, n);
  let vis = 0, morph = 0, px = 9, py = 9;
  return function draw(dt, time, scene, cut, W, H, dpr, mx, my, ptr, flare) {
    const on = scene > 0 ? 1 : 0;
    if (on && vis < 0.02) morph = scene - 1;
    const go = (v, to, sp) => calm ? to : v < to ? Math.min(to, v + dt * sp) : Math.max(to, v - dt * sp);
    vis = go(vis, on && cut > 0.12 ? 1 : on ? vis : 0, on ? 0.62 : 1.3); if (on) morph = go(morph, scene - 1, 0.55);
    if (vis <= 0.001) return;
    const asp = W / H, wide = asp > 1.1, X = ptr ? ptr[0] * 2 - 1 : 9, Y = ptr ? 1 - ptr[1] * 2 : 9;
    px += (X - px) * Math.min(1, dt * 7); py += (Y - py) * Math.min(1, dt * 7);
    gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const n in A) { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[n]); gl.enableVertexAttribArray(at[n]); gl.vertexAttribPointer(at[n], A[n], gl.FLOAT, false, 0, 0); }
    gl.uniform1f(U.t, calm ? 2 : time); gl.uniform1f(U.vis, vis); gl.uniform1f(U.morph, morph); gl.uniform1f(U.asp, asp);
    gl.uniform1f(U.scale, wide ? 0.6 : Math.min(0.46, asp * 0.78)); gl.uniform1f(U.cy, wide ? 0.12 : 0.36);
    gl.uniform1f(U.siz, dpr * (wide ? H / 860 : 0.8) * 2.0); gl.uniform1f(U.flare, Math.min(1.6, flare));
    gl.uniform2f(U.m, mx, my); gl.uniform2f(U.ptr, px, py);
    const n = wide ? N : N * 0.62 | 0;
    gl.uniform1f(U.big, 7); gl.drawArrays(gl.POINTS, 0, n / 3 | 0);
    gl.uniform1f(U.big, 1); gl.drawArrays(gl.POINTS, 0, n);
    gl.disable(gl.BLEND); for (const k in A) gl.disableVertexAttribArray(at[k]);
  };
};
