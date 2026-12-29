/* Hero, scene 1: three layers (background, name, figure) in one WebGL picture.
   The other scenes are live particle sculptures (js/sculpture.js) that you can push, click and spin.
   The name sits behind the portrait. Moving the pointer pushes the picture like liquid. */
(function () {
  const hero = document.getElementById('home'), cv = document.getElementById('scene');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  window.Hero = { enter() {}, flare() {}, scene() {} };
  if (!gl) return;

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;
  uniform sampler2D img,mask,txt,flow,back;uniform vec2 res,m;uniform float t,open,scr,wide,flare,from,to,cut;
  vec2 fit(vec2 u,float z){float A=res.x/res.y,I=4./3.;vec2 s=A>I?vec2(1.,I/A):vec2(A/I,1.);s/=z;
    vec2 c=vec2(.5,A>I?s.y*.5:.5);return (u-.5)*s+c;}
  float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  /* slow smoke lit from the middle */
  vec3 smoke(vec2 u,vec2 f,vec3 deep,vec3 lit,vec3 rim){
    vec2 p=(u-vec2(.5,.45))*vec2(res.x/res.y,1.)-f*.25;
    float a=fbm(p*1.7+vec2(t*.05,-t*.035)),b=fbm(p*2.6+a*2.2+vec2(-t*.04,t*.06));
    float d=length(p-m*vec2(.35,-.0));
    float core=smoothstep(.95,.0,d);
    vec3 c=mix(vec3(1.),lit,pow(core,1.5)*(.10+b*.85));
    return mix(c,rim,smoothstep(.42,.9,b)*smoothstep(.2,1.1,d)*.7);}
  void main(){
    vec2 f=(texture2D(flow,v).rg-.5)*2.;f*=dot(f,f)>.0004?1.:0.;
    float z=1.03+.1*(1.-open)+.12*scr;
    vec2 a=fit(v,z);
    vec2 bu=a-f*.05+m*.008, tu=a-f*.075+m*.016, fu=a-f*.006-m*.010;
    vec3 bg=mix(texture2D(back,bu).rgb,vec3(1.,.38,.12),.5);
    bg+=vec3(1.,.42,.12)*smoothstep(.55,.0,length((bu-vec2(.5+m.x*.5,.36+m.y*.3))*vec2(1.33,1.)))*(.16+.05*sin(t*.9)+flare*.22);
    float rise=(1.-open)*.2;
    vec2 q=tu-vec2(0.,rise);
    float line=step(tu.y,.462);
    float T=texture2D(txt,q).r*line*wide;
    vec3 col=mix(bg,vec3(1.),T);
    float M=smoothstep(.08,.95,texture2D(mask,fu).r);
    vec3 fg=texture2D(img,fu).rgb;
    fg*=1.12;
    col=mix(col,fg,M);
    col*=1.-smoothstep(.62,1.05,v.y)*.3*wide;
    if(from+to>.5){
      vec3 A1=smoke(v,f,vec3(0.),vec3(1.,.74,.58),vec3(1.,.88,.80));
      vec3 A2=smoke(v,f,vec3(0.),vec3(1.,.80,.68),vec3(.84,.90,1.));
      A1=mix(A1,vec3(0.),T);A2=mix(A2,vec3(0.),T);
      vec3 P=from<.5?col:from<1.5?A1:A2, Q=to<.5?col:to<1.5?A1:A2;
      float n=h(floor(v*vec2(90.,56.)))*.22+v.x*.9;
      float k=smoothstep(n-.03,n+.03,cut*1.2);
      float edge=k*(1.-k)*4.;
      col=mix(mix(P,Q,k),vec3(1.,.35,.08),edge*.7);
    }
    float g=h(v*res+fract(t)*91.)-.5;col+=g*.045;
    col=mix(vec3(1.),col,smoothstep(0.,.3,open));
    gl_FragColor=vec4(col,1.);}`;
  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  }
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const quad = gl.createBuffer(), loc = gl.getAttribLocation(pr, 'p');
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const U = n => gl.getUniformLocation(pr, n), u = {};
  ['res', 'm', 't', 'open', 'scr', 'wide', 'flare', 'from', 'to', 'cut'].forEach(n => { u[n] = U(n); });

  function tex(unit, src) {
    const x = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
    ['S', 'T'].forEach(a => gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + a], gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return x;
  }
  ['img', 'mask', 'txt', 'flow', 'back'].forEach((n, i) => gl.uniform1i(U(n), i));
  const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  /* the name, laid out in the picture's own space so it always lines up with the figure */
  function word() {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1536;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1536); x.fillStyle = '#fff';
    const put = (s, from, to) => {
      x.font = '500 300px Host'; if ('letterSpacing' in x) x.letterSpacing = '-14px';
      const size = 300 * (to - from) / x.measureText(s).width;
      return [s, from, size];
    };
    const l = put('Sujith', 70, 830), r = put('Balan', 1260, 1978), size = Math.min(l[2], r[2]);
    if ('letterSpacing' in x) x.letterSpacing = -size * 0.047 + 'px';
    x.font = `500 ${size}px Host`;
    x.fillText('Sujith', 70, 640);
    x.textAlign = 'right'; x.fillText('Balan', 1978, 640);
    return c;
  }

  const GW = 48, GH = 30, vel = new Float32Array(GW * GH * 2), px = new Uint8Array(GW * GH * 4).fill(127);
  let mx = 0, my = 0, sx = 0, sy = 0, ptr = null, open = calm ? 1 : 0, going = calm, flare = 0, W = 1, H = 1, from = 0, to = 0, cut = 1, more = false;
  addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth, y = e.clientY / innerHeight;
    mx = x - 0.5; my = y - 0.5;
    if (ptr && !calm && scrollY < innerHeight) {
      const dx = (x - ptr[0]) * GW, dy = (y - ptr[1]) * GH;
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
        const d = Math.exp(-(((i + 0.5) / GW - x) ** 2 * (W / H) ** 2 + ((j + 0.5) / GH - y) ** 2) / 0.012), k = (j * GW + i) * 2;
        vel[k] += dx * d * 0.32; vel[k + 1] += dy * d * 0.32;
      }
    }
    ptr = [x, y];
  }, { passive: true });
  /* drag to spin the sculpture; let go and it coasts */
  const tint = i => i ? 2 - i % 2 : 0;
  let spin = 0, coast = 0, grab = null, moved = 0;
  hero.addEventListener('pointerdown', e => { if (to && e.button === 0 && !e.target.closest('button,a')) { grab = e.clientX; moved = 0; } });
  addEventListener('pointermove', e => { if (grab === null) return; const d = e.clientX - grab; grab = e.clientX; moved += Math.abs(d); spin += d * 0.009; coast = d * 0.5; }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { grab = null; }));
  hero.addEventListener('click', e => { if (to && moved < 6 && !e.target.closest('button,a')) { flare = 1.6; Sound.thock(0.8); } });
  function size() {
    W = cv.clientWidth; H = cv.clientHeight;
    const r = Math.min(devicePixelRatio || 1, 1.75);
    cv.width = W * r; cv.height = H * r; gl.viewport(0, 0, cv.width, cv.height);
  }
  new ResizeObserver(size).observe(cv);

  Promise.all([pic('images/web/hero.jpg'), pic('images/web/hero-mask.png'), pic('images/web/hero-bg.jpg'), document.fonts.load('500 100px Host', 'Sujith')]).then(([a, b, z]) => {
    tex(4, z);
    tex(0, a); tex(1, b); tex(2, word()); tex(3, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    more = true;
    size(); hero.classList.add('gl');
    const sculpt = Sculpture(gl);
    let seen = true, prev = performance.now();
    new IntersectionObserver(e => { const s = seen; seen = e[0].isIntersecting; if (seen && !s) { prev = performance.now(); requestAnimationFrame(draw); } }).observe(hero);
    function draw(now) {
      if (!seen) return;
      if (document.documentElement.classList.contains('intro')) { prev = now; requestAnimationFrame(draw); return; }
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      sx += (mx - sx) * Math.min(1, dt * 4); sy += (my - sy) * Math.min(1, dt * 4);
      open += ((going ? 1 : 0.32) - open) * Math.min(1, dt * (going ? 2.6 : 1.5));
      flare *= Math.exp(-dt * 4); cut = calm ? 1 : Math.min(1, cut + dt / 1.1);
      if (grab === null) { spin += coast * dt; coast *= Math.exp(-dt * 1.8); }
      const f = Math.exp(-dt * 3.4);
      for (let i = 0; i < GW * GH; i++) {
        const x = (vel[i * 2] = Math.max(-1, Math.min(1, vel[i * 2] * f))), y = (vel[i * 2 + 1] = Math.max(-1, Math.min(1, vel[i * 2 + 1] * f)));
        px[i * 4] = 127.5 + x * 127; px[i * 4 + 1] = 127.5 + y * 127;
      }
      gl.activeTexture(gl.TEXTURE3);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(u.res, W, H); gl.uniform2f(u.m, sx, sy);
      gl.uniform1f(u.t, calm ? 0 : now / 1000 % 1000); gl.uniform1f(u.open, open);
      gl.uniform1f(u.scr, Math.min(1, scrollY / H)); gl.uniform1f(u.wide, W / H > 1.1 ? 1 : 0); gl.uniform1f(u.flare, flare);
      gl.uniform1f(u.from, tint(from)); gl.uniform1f(u.to, tint(to)); gl.uniform1f(u.cut, cut);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      sculpt(dt, now / 1000 % 1000, to, cut, W, H, cv.height / H, sx, sy, ptr, flare, spin);
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }).catch(() => {});
  window.Hero = { enter() { going = true; flare = 1.4; }, flare(v) { flare = Math.max(flare, v); },
    scene(i) { if (!more || i === to) return; from = to; to = i; cut = 0; flare = 1; hero.classList.toggle('lite', i > 0); } };
})();
