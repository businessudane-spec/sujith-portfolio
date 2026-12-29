(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;

  /* ---------- Opening: the first press is also what lets the browser play sound ---------- */
  let inside = false;
  function enter(loud) {
    if (inside) return;
    inside = true;
    document.body.classList.add('in');
    Hero.enter();
    if (loud === true) { if (!Sound.on) Sound.set(true); setTimeout(() => Sound.sweep(), 60); }
    if (loud === false) Sound.set(false);
    try { sessionStorage.setItem('seen', '1'); } catch (e) {}
  }
  $('#enter-sound').addEventListener('click', () => enter(true));
  $('#enter-quiet').addEventListener('click', () => enter(false));
  $('#home').addEventListener('click', e => { if (!inside && !e.target.closest('button,a')) enter(true); });
  ['wheel', 'touchmove', 'scroll'].forEach(t => addEventListener(t, () => enter(), { passive: true, once: true }));
  addEventListener('keydown', e => { if (!inside && e.key !== 'Tab' && !e.target.closest('button,a')) enter(true); });
  let again = false; try { again = sessionStorage.getItem('seen'); } catch (e) {}
  if (calm || again || scrollY > 10) enter();

  /* ---------- Statement: words light up, one tick each ---------- */
  const say = $('#say');
  if (!calm) {
    const words = say.textContent.trim().split(/\s+/);
    say.setAttribute('aria-label', words.join(' '));
    say.innerHTML = words.map(w => `<span aria-hidden="true">${w.replace('&', '&amp;')}</span>`).join(' ');
  }
  const spans = $$('span', say); let lit = -1;
  function speak() {
    const r = say.getBoundingClientRect(), p = clamp((innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.32));
    const n = Math.round(p * spans.length);
    if (n === lit) return;
    spans.forEach((s, i) => s.classList.toggle('lit', i < n));
    lit = n;
  }

  /* ---------- Showreel opens to full width ---------- */
  const reel = $('#reel'), film = $('#film'), rv = $('#film video'), rb = $('#film button');
  function widen() {
    const r = reel.getBoundingClientRect(), p = calm ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight) * 1.35 + 0.1);
    const e = 1 - (1 - p) * (1 - p);
    film.style.transform = `scale(${0.6 + 0.4 * e})`; film.style.borderRadius = `${(1 - e) * 44}px`;
  }
  function hear(on) {
    rv.muted = !on;
    if (on) { rv.currentTime = 0; rv.volume = 1; }
    rv.play().catch(() => {});
    rb.textContent = on ? 'Mute showreel' : 'Play with sound';
  }
  rb.addEventListener('click', () => hear(rv.muted));

  /* videos only run while they are on screen */
  const vids = $$('video');
  const eye = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!calm) v.play().catch(() => {}); }
    else { v.pause(); if (v === rv && !v.muted) hear(false), v.pause(); }
  }), { rootMargin: '10% 0px' });
  vids.forEach(v => eye.observe(v));
  if (calm) vids.forEach(v => { v.controls = true; });

  /* ---------- Pictures drift inside their frames ---------- */
  const frames = $$('.case .shot img');
  function drift() {
    if (calm) return;
    frames.forEach(i => {
      const r = i.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      i.style.transform = `translate3d(0,${((r.top + r.height / 2) / innerHeight - 0.5) * -11}%,0) scale(1.24)`;
    });
  }

  /* ---------- Dubai time ---------- */
  const clock = $('#clock'), fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const now = () => { clock.textContent = fmt.format(new Date()); }; now(); setInterval(now, 1000);

  /* ---------- Hero scenes ---------- */
  const line = $('#line'), says = [line.textContent, 'WooCommerce, Shopify and Magento stores with a fast checkout, clear offers and stock that stays in step.', 'AI chatbots and n8n workflows that take over the work your team repeats every day.'];
  $$('.scenes button').forEach((b, i, all) => b.addEventListener('click', () => {
    all.forEach(x => x.setAttribute('aria-pressed', x === b)); line.textContent = says[i]; Hero.scene(i);
  }));

  /* ---------- Headlines rise word by word ---------- */
  if (!calm) {
    const rise = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    $$('h2, .case h3').forEach(h => {
      const w = h.textContent.trim().split(/\s+/); h.setAttribute('aria-label', w.join(' ')); h.classList.add('up');
      h.innerHTML = w.map((x, i) => `<span aria-hidden="true"><i style="--i:${i}">${x}</i></span>`).join(' '); rise.observe(h);
    });
  }

  /* ---------- Scroll dial ---------- */
  const dial = $('#dial'), face = $('#dial svg'), name = $('#dial b');
  const stops = [['home', 'Home'], ['about', 'About'], ['numbers', 'Numbers'], ['reel', 'Reel'], ['portfolio', 'Work'], ['shorts', 'Skills'], ['services', 'Services'], ['process', 'Process'], ['experience', 'Career'], ['faq', 'FAQ'], ['contact', 'Contact']];
  const NOTCH = 54, DEG = 6;
  face.innerHTML = '<g stroke="currentColor" stroke-width="1.3">' + Array.from({ length: 60 }, (_, i) => `<path d="M0 -${i % 5 ? 45 : 41}V-49" transform="rotate(${i * DEG})"/>`).join('') + '</g><path id="pip" d="M0 -50V-37" stroke="#ff5a1f" stroke-width="3"/>';
  const ring = $('g', face), pip = $('#pip'), max = () => root.scrollHeight - innerHeight;
  let here = '', notch = 0;
  function turn() {
    const p = clamp(scrollY / max());
    document.body.classList.toggle('past', scrollY > innerHeight * 0.75);
    ring.setAttribute('transform', `rotate(${scrollY / NOTCH * DEG})`);
    pip.setAttribute('transform', `rotate(${p * 360})`);
    dial.setAttribute('aria-valuenow', Math.round(p * 100));
    let now = 'home';
    for (const [id] of stops) if ($('#' + id).getBoundingClientRect().top < innerHeight * 0.5) now = id;
    if (p > 0.995) now = 'contact';
    if (now !== here) {
      if (here) Sound.thock(0.7);
      here = now; name.textContent = stops.find(s => s[0] === now)[1];
      dial.setAttribute('aria-valuetext', name.textContent);
      $$('.bar nav a').forEach(a => a.classList.toggle('here', a.hash === '#' + now));
    }
    const n = Math.round(scrollY / NOTCH);
    if (n !== notch) { notch = n; Hero.flare(0.35); }
  }
  let grip = null;
  const angle = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  dial.addEventListener('pointerdown', e => { grip = angle(e); dial.setPointerCapture(e.pointerId); });
  dial.addEventListener('pointermove', e => {
    if (grip === null) return;
    const a = angle(e); let d = a - grip; if (d > 180) d -= 360; if (d < -180) d += 360;
    grip = a; scrollBy({ top: d / DEG * NOTCH, behavior: 'instant' });
  });
  ['pointerup', 'pointercancel'].forEach(t => dial.addEventListener(t, () => { grip = null; }));
  dial.addEventListener('keydown', e => {
    const d = { ArrowDown: 3, ArrowRight: 3, ArrowUp: -3, ArrowLeft: -3, PageDown: 12, PageUp: -12 }[e.key];
    if (d) { e.preventDefault(); scrollBy(0, d * NOTCH); }
    if (e.key === 'Home') { e.preventDefault(); scrollTo(0, 0); }
    if (e.key === 'End') { e.preventDefault(); scrollTo(0, max()); }
  });

  let due = false;
  function all() { due = false; turn(); speak(); widen(); drift(); }
  const ask = () => { if (!due) { due = true; requestAnimationFrame(all); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); all();

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const t = $(a.getAttribute('href')); if (!t) return;
    e.preventDefault(); t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    try { history.replaceState(null, '', a.hash); } catch (x) {}
  });

  /* ---------- Skill films: drag, swipe, arrows ---------- */
  const strip = $('#strip');
  let pull = null, card = 0;
  strip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { pull = [e.clientX, strip.scrollLeft]; } });
  addEventListener('pointermove', e => { if (pull) { strip.classList.add('pull'); strip.scrollLeft = pull[1] - (e.clientX - pull[0]); } });
  addEventListener('pointerup', () => { if (pull) { pull = null; strip.classList.remove('pull'); } });
  strip.addEventListener('scroll', () => { const n = Math.round(strip.scrollLeft / 90); if (n !== card) { card = n; Sound.tick(0.6, 0.9); } }, { passive: true });
  const step = d => strip.scrollBy({ left: d * (strip.firstElementChild.offsetWidth + 20), behavior: calm ? 'auto' : 'smooth' });
  $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1);
  strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } });

  /* ---------- Services: picture follows the pointer, brief writes itself ---------- */
  const rows = $$('#rows details'), peek = $('#peek'), pi = $('#peek img');
  if (!calm && matchMedia('(hover:hover) and (min-width:1000px)').matches) {
    let x = 0, y = 0, cx = 0, cy = 0, on = false, run = false;
    const go = () => {
      cx += (x - cx) * 0.14; cy += (y - cy) * 0.14;
      peek.style.transform = `translate3d(${cx}px,${cy}px,0) translate(-50%,-50%) rotate(${clamp((x - cx) * 0.03, -7, 7)}deg)`;
      if (on || Math.abs(x - cx) > 0.5) requestAnimationFrame(go); else run = false;
    };
    rows.forEach(d => {
      const s = $('summary', d);
      s.addEventListener('pointerenter', e => {
        pi.src = d.dataset.pic; Sound.tick(0.5, 0.9);
        if (!on) { cx = x = e.clientX + 200; cy = y = e.clientY; }
        on = !d.open; peek.classList.toggle('on', on); if (!run) { run = true; go(); }
      });
      s.addEventListener('pointermove', e => { x = Math.min(innerWidth - 190, e.clientX + 200); y = e.clientY; });
      s.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
      d.addEventListener('toggle', () => { if (d.open) { on = false; peek.classList.remove('on'); } });
    });
  }
  const brief = $('#brief'), send = $('#send'), MAIL = 'sujithdeveloper@gmail.com', EMPTY = brief.textContent, picked = new Set();
  let full = '', writing = 0;
  function write(text) {
    clearInterval(writing);
    if (calm) { brief.textContent = text; return; }
    const old = brief.textContent; let i = 0; while (i < text.length && old[i] === text[i]) i++;
    writing = setInterval(() => { i += 2; brief.textContent = text.slice(0, i); if (i % 4 < 2) Sound.tick(0.3, 1.2); if (i >= text.length) clearInterval(writing); }, 16);
  }
  rows.forEach(d => {
    const b = $('.pick', d), n = $('summary span', d).textContent;
    b.setAttribute('data-quiet', '');
    b.addEventListener('click', () => {
      const v = !picked.has(n); picked[v ? 'add' : 'delete'](n);
      b.setAttribute('aria-pressed', v); b.textContent = v ? 'Added to your brief' : 'Add to your brief'; d.classList.toggle('picked', v); Sound.flip(v);
      const on = rows.map(r => $('summary span', r).textContent).filter(s => picked.has(s));
      full = on.length ? `Hi Sujith,\n\nI have a project that needs:\n${on.map(s => '• ' + s).join('\n')}\n\nCan we talk about timeline and budget?` : '';
      write(full || EMPTY);
      send.href = 'mailto:' + MAIL + (full ? `?subject=${encodeURIComponent('New project')}&body=${encodeURIComponent(full)}` : '');
    });
  });
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} t.remove(); return ok;
    }
  }
  $('#copy-brief').addEventListener('click', async e => {
    const b = e.currentTarget; b.textContent = !full ? 'Add a service first' : await copy(full) ? 'Copied' : 'Select the text to copy';
    setTimeout(() => { b.textContent = 'Copy'; }, 1800);
  });
  $('#copy-mail').addEventListener('click', async () => {
    const ok = await copy(MAIL); $('#mail-note').textContent = ok ? 'Copied' : 'Select the address to copy';
    setTimeout(() => { $('#mail-note').textContent = 'Click to copy'; }, 2000);
  });

  /* ---------- Career ---------- */
  const jobs = $$('#jobs article'), scrub = $('#scrub'), tracks = $('#tracks'), out = $('#month');
  const d = new Date(), idx = s => { const [y, m] = s.split('-'); return (y - 2022) * 12 + (m - 1); };
  const NOW = Math.max(59, (d.getFullYear() - 2022) * 12 + d.getMonth());
  const span = jobs.map(j => [idx(j.dataset.from), j.dataset.to ? idx(j.dataset.to) : NOW]);
  const order = jobs.map((_, i) => i).sort((a, b) => span[a][0] - span[b][0] || span[a][1] - span[b][1]);
  const pc = m => m / (NOW + 1) * 100;
  tracks.innerHTML = '<i id="needle"></i>' + order.map(i => `<div data-i="${i}"><span style="left:${pc(span[i][0])}%;width:${pc(span[i][1] - span[i][0] + 1)}%">${$('h3', jobs[i]).textContent}</span></div>`).join('');
  $('#years').innerHTML = Array.from({ length: Math.floor(NOW / 12) + 1 }, (_, y) => `<span style="left:${pc(y * 12)}%">${2022 + y}</span>`).join('');
  const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  scrub.max = NOW; scrub.min = 0; scrub.value = NOW; $('#jobs').classList.add('live');
  let was = '';
  function show() {
    const m = +scrub.value, text = M[m % 12] + ' ' + (2022 + Math.floor(m / 12));
    out.textContent = m === NOW ? 'Today' : text; scrub.setAttribute('aria-valuetext', text);
    $('#needle').style.left = m / NOW * 100 + '%';
    const live = span.map(s => m >= s[0] && m <= s[1]);
    jobs.forEach((j, i) => j.classList.toggle('live', live[i]));
    $$('[data-i]', tracks).forEach(t => t.classList.toggle('live', live[t.dataset.i]));
    const key = live.join(); if (was && key !== was) Sound.thock(0.9); was = key;
  }
  scrub.addEventListener('input', () => { show(); Sound.tick(0.7, 0.75 + scrub.value / NOW * 0.5); });
  show();
})();
