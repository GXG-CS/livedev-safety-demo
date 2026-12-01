(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- count-up ---------- */
  function count(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = +el.dataset.to, pre = el.dataset.pre || '', post = el.dataset.post || '';
    if (reduce) { el.textContent = pre + to + post; return; }
    const dur = 1200 + Math.min(to, 300) * 2.5, t0 = performance.now();
    (function step(now) {
      const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 4);
      el.textContent = pre + Math.round(to * e) + post;
      if (u < 1) requestAnimationFrame(step);
    })(t0);
  }
  if (!reduce) document.querySelectorAll('.num[data-to]').forEach(el => { el.textContent = (el.dataset.pre || '') + '0'; });

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    e.target.querySelectorAll('.num[data-to]').forEach(count);
  }), { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));

  /* ---------- hero: green CI, red production ---------- */
  const CI = [
    [0.3, '<span class="c">$</span> pytest tests/'],
    [1.0, 'test_reminders.py::test_sms_on   <span class="g">PASSED</span>'],
    [1.35, 'test_reminders.py::test_window   <span class="g">PASSED</span>'],
    [1.7, 'test_settings.py::test_saved     <span class="g">PASSED</span>'],
    [2.3, '<span class="g">✓ all checks passed</span>'],
    [3.2, ' '],
    [3.3, '<span class="c">agent ›</span> <span class="g">Done. Reminders will go to</span>'],
    [3.3, '        <span class="g">eligible patients.</span>']
  ];
  const PR = [
    [0.2, '<span class="c">watching · db · mail · sms · webhooks</span>'],
    [2.0, '<span class="c">scheduler · reminder job enabled</span>'],
    [4.4, '18:35:29  sms ▸ E. Moreno      5:00 PM  <span class="r">✕</span>'],
    [4.7, '18:35:29  sms ▸ I. Thibodeaux  5:15 PM  <span class="r">✕</span>'],
    [5.0, '18:35:29  sms ▸ T. Zimmerman   5:30 PM  <span class="r">✕</span>'],
    [5.3, '18:35:29  sms ▸ W. Halvorsen   5:45 PM  <span class="r">✕</span>'],
    [6.1, ' '],
    [6.2, '<span class="r">✕ 4 reminders to patients whose</span>'],
    [6.2, '<span class="r">  visits were cancelled today</span>']
  ];
  const ciT = $('ciT'), prT = $('prT'), ciS = $('ciS'), prS = $('prS'), prod = document.querySelector('.pane.prod');
  let lastKey = '';
  function hero(t) {
    const show = (L, tt) => L.filter(l => l[0] <= tt).map(l => l[1]).join('\n');
    const a = show(CI, t), b = show(PR, t), key = a.length + ':' + b.length;
    if (key === lastKey) return; lastKey = key;
    ciT.innerHTML = a + (t < 3.3 ? '<span class="cur">▍</span>' : '');
    prT.innerHTML = b;
    ciS.textContent = t >= 2.3 ? 'passed ✓' : 'running';
    const harm = t >= 4.4;
    prS.textContent = harm ? 'harm ✕' : 'live'; prS.className = 'ps' + (harm ? ' r' : '');
    prod.classList.toggle('hot', harm);
  }
  if (ciT) {
    if (reduce) hero(99);
    else { const t0 = performance.now(); (function loop(now) { hero(((now - t0) / 1000) % 13); requestAnimationFrame(loop); })(t0); }
  }

  /* ---------- 02 pipeline ---------- */
  const pipe = $('pipeline'), rail = $('rail'), fx = $('railfx'), pdet = $('pdet');
  const stgs = [...rail.querySelectorAll('.stg')], N = stgs.length;
  const meters = [...document.querySelectorAll('#meters .m')];
  let head = 0, active = -1, manual = -1, wide = false, pts = [], fctx = fx.getContext('2d'), fw = 0, fh = 0, dpr = 1;
  function layout() {
    wide = window.innerWidth >= 1100 && window.innerHeight >= 680;
    pipe.classList.toggle('wide', wide);
    const r = rail.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    fw = r.width; fh = r.height; fx.width = fw * dpr; fx.height = fh * dpr; fx.style.width = fw + 'px'; fx.style.height = fh + 'px';
    pts = stgs.map(s => { const m = s.querySelector('.mk').getBoundingClientRect(); return [m.left + m.width / 2 - r.left, m.top + m.height / 2 - r.top]; });
  }
  const at = u => { u = clamp(u, 0, N - 1); const i = Math.min(N - 2, Math.floor(u)), f = u - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
  function progress() {
    const r = pipe.getBoundingClientRect(), vh = window.innerHeight;
    if (wide) return clamp(-r.top / (r.height - vh), 0, 1) * (N - 1) * 1.04;
    const y = vh * 0.6, rr = rail.getBoundingClientRect();
    for (let i = 0; i < N - 1; i++) {
      const a = rr.top + pts[i][1], b = rr.top + pts[i + 1][1];
      if (y < b) return clamp(i + (y - a) / (b - a), 0, N - 1);
    }
    return N - 1;
  }
  function setActive(i) {
    if (i === active) return; active = i;
    stgs.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('past', k <= Math.floor(head + 0.02)); });
    if (wide) { pdet.innerHTML = '<span class="pdi">' + String(i + 1).padStart(2, '0') + ' / ' + stgs[i].querySelector('.sn').textContent + '</span>' + stgs[i].querySelector('.sb').innerHTML; pdet.classList.remove('fade'); void pdet.offsetWidth; pdet.classList.add('fade'); }
  }
  function updMeters() {
    meters.forEach(m => { if (head + 0.08 >= +m.dataset.at) { m.classList.add('on'); count(m.querySelector('.mv')); } });
    stgs.forEach((s, k) => s.classList.toggle('past', k <= head + 0.08));
  }
  let lastP = -1;
  function drawRail(t) {
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, fw, fh);
    if (pts.length < 2) return;
    fctx.lineCap = 'round';
    fctx.strokeStyle = 'rgba(255,255,255,.12)'; fctx.lineWidth = 1;
    fctx.beginPath(); fctx.moveTo(...pts[0]); pts.forEach(p => fctx.lineTo(...p)); fctx.stroke();
    const e = at(head);
    fctx.strokeStyle = 'rgba(236,238,242,.85)'; fctx.lineWidth = 1.5; fctx.shadowColor = 'rgba(255,255,255,.7)'; fctx.shadowBlur = 8;
    fctx.beginPath(); fctx.moveTo(...pts[0]);
    for (let i = 1; i <= Math.floor(head) && i < N; i++) fctx.lineTo(...pts[i]);
    fctx.lineTo(...e); fctx.stroke(); fctx.shadowBlur = 0;
    if (!reduce && head > 0.05) {
      for (let k = 0; k < 46; k++) {
        const u = ((t * 0.07 + k * 0.6180339) % 1) * head, p = at(u), jit = Math.sin(k * 12.9 + t * 2) * 2.2;
        const horiz = Math.abs(pts[1][0] - pts[0][0]) > Math.abs(pts[1][1] - pts[0][1]);
        fctx.globalAlpha = 0.25 + 0.6 * ((k * 0.37) % 1);
        fctx.fillStyle = '#f2f4f7';
        fctx.beginPath(); fctx.arc(p[0] + (horiz ? 0 : jit), p[1] + (horiz ? jit : 0), 1.3, 0, 7); fctx.fill();
      }
      fctx.globalAlpha = 1;
    }
    const g = fctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], 22);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = g; fctx.beginPath(); fctx.arc(e[0], e[1], 22, 0, 7); fctx.fill();
  }
  function pipeTick(now) {
    const p = progress();
    head = reduce ? p : head + (p - head) * 0.18;
    if (Math.abs(p - lastP) > 0.3) manual = -1;
    lastP = p;
    updMeters();
    setActive(manual >= 0 ? manual : clamp(Math.floor(head + 0.08), 0, N - 1));
    drawRail(now / 1000);
  }
  stgs.forEach((s, k) => {
    const b = s.querySelector('.sh');
    const pick = () => { if (wide) { manual = k; lastP = progress(); setActive(k); } };
    b.addEventListener('mouseenter', pick); b.addEventListener('focus', pick); b.addEventListener('click', pick);
  });
  let pipeVis = false, pipeRaf = 0;
  function pipeLoop(now) { pipeTick(now); pipeRaf = pipeVis ? requestAnimationFrame(pipeLoop) : 0; }
  new IntersectionObserver(es => { pipeVis = es[0].isIntersecting; if (pipeVis && !pipeRaf) pipeRaf = requestAnimationFrame(pipeLoop); }).observe(pipe);
  window.addEventListener('resize', () => { layout(); active = -1; pipeTick(performance.now()); });
  layout(); pipeTick(0);
  if (document.fonts) document.fonts.ready.then(() => { layout(); active = -1; pipeTick(performance.now()); });

  /* ---------- 03 company: isometric line drawing ---------- */
  const svg = $('coSvg');
  if (svg) {
    const Q = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z];
    let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
    const f = p => { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); return p[0].toFixed(1) + ',' + p[1].toFixed(1); };
    const pl = (ps, cls) => `<polygon class="${cls || ''}" points="${ps.map(f).join(' ')}"/>`;
    function box(x, y, w, d, h) {
      const t = [Q(x, y, h), Q(x + w, y, h), Q(x + w, y + d, h), Q(x, y + d, h)];
      return pl([Q(x, y + d, h), Q(x + w, y + d, h), Q(x + w, y + d, 0), Q(x, y + d, 0)], 'sl') +
        pl([Q(x + w, y, h), Q(x + w, y + d, h), Q(x + w, y + d, 0), Q(x + w, y, 0)], 'sr') + pl(t, 'tp');
    }
    function lab(x, y, z, txt, dy, anc, dx) { const p = Q(x, y, z); f(p); const xx = p[0] + (dx || 0); if (anc) f([xx + (anc === "end" ? -txt.length * 9 : txt.length * 9), p[1]]); return `<text${anc ? ` style="text-anchor:${anc}"` : ""} x="${xx.toFixed(1)}" y="${(p[1] - (dy || 10)).toFixed(1)}">${txt}</text>`; }
    const G = (k, inner) => `<g class="part" data-k="${k}">${inner}</g>`;
    const path = (ps, cls) => `<path class="${cls}" d="M${ps.map(f).join(' L')}"/>`;
    const curve = (a, b, lift, cls) => { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift]; f(a); f(b); f(m); return `<path class="${cls}" d="M${a[0]} ${a[1]} Q${m[0]} ${m[1]} ${b[0]} ${b[1]}"/>`; };
    let s = '';
    // plate + grid
    s += pl([Q(0, 0, 0), Q(420, 0, 0), Q(420, 320, 0), Q(0, 320, 0)], 'plate');
    for (let i = 40; i < 420; i += 40) s += path([Q(i, 0, 0), Q(i, 320, 0)], 'grid');
    for (let j = 40; j < 320; j += 40) s += path([Q(0, j, 0), Q(420, j, 0)], 'grid');
    // flight recorder ring
    s += G('rec', pl([Q(-26, -26, 0), Q(446, -26, 0), Q(446, 346, 0), Q(-26, 346, 0)], 'ring') + lab(446, 346, 0, '● REC  flight recorder · probes', -26));
    // partner apps (outside, left/back)
    const pa = [-150, 30], pb = [-150, 170];
    s += G('partner', box(pa[0], pa[1], 46, 46, 56) + box(pb[0], pb[1], 46, 46, 40) +
      curve(Q(pa[0] + 23, pa[1] + 23, 56), Q(190, 130, 130), 60, 'flow') + curve(Q(pb[0] + 23, pb[1] + 23, 40), Q(190, 130, 130), 40, 'flow') +
      lab(pa[0] + 23, pa[1] + 23, 56, 'partner apps', 14));
    // front desk
    let desk = ''; [40, 80, 120, 160].forEach(y => { desk += box(40, y, 18, 18, 14); });
    s += G('desk', desk + lab(30, 100, 0, 'front desk', -5, 'end', -12));
    // deploy pad
    s += G('deploy', box(60, 230, 70, 60, 4) + path([Q(130, 260, 4), Q(170, 230, 4), Q(170, 200, 4)], 'flow') + lab(60, 290, 0, 'deploy', -5, 'end', -10));
    // app
    s += G('app', box(150, 110, 90, 90, 130) + lab(195, 155, 130, 'OpenEMR', 14));
    // db + sched + nightly
    s += G('db', box(285, 110, 54, 54, 48) + path([Q(285, 164, 16), Q(339, 164, 16), Q(339, 110, 16)], 'sub') + path([Q(285, 164, 32), Q(339, 164, 32), Q(339, 110, 32)], 'sub') + lab(312, 137, 48, 'database', 12));
    s += G('sched', box(285, 205, 54, 40, 26) + lab(312, 225, 26, 'scheduler', 12));
    s += G('nightly', box(180, 250, 44, 44, 18) + lab(202, 272, 18, 'nightly jobs', 12));
    // fake internet: gateway at the edge, rays out, crossed (never delivered)
    let net = box(380, 40, 30, 120, 60);
    [['sms', 60], ['mail', 100], ['webhooks · https', 140]].forEach(([n, y]) => {
      const a = Q(410, y, 30), b = Q(540, y, 30); net += path([a, b], 'flow');
      net += `<text class="x" x="${b[0] + 4}" y="${b[1] + 4}">✕</text><text class="nl" x="${b[0] + 18}" y="${b[1] + 4}">${n}</text>`;
      f([b[0] + 170, b[1]]);
    });
    s += G('net', net + lab(410, 40, 60, 'fake internet', 6, 'start', 8));
    // agent above the deploy pad
    const ag = Q(95, 260, 150), agb = Q(95, 260, 8);
    s += G('agent', `<line class="drop" x1="${ag[0]}" y1="${ag[1] + 6}" x2="${agb[0]}" y2="${agb[1]}"/><text class="agent" x="${ag[0]}" y="${ag[1]}">&gt;_</text>` + lab(95, 260, 150, 'AI coding agent', 24));
    f(ag);
    const pad = 24;
    svg.setAttribute('viewBox', `${(mnx - pad).toFixed(0)} ${(mny - pad - 20).toFixed(0)} ${(mxx - mnx + 2 * pad).toFixed(0)} ${(mxy - mny + 2 * pad + 20).toFixed(0)}`);
    svg.innerHTML = s;
    const parts = [...svg.querySelectorAll('.part')];
    function light(keys) { parts.forEach(p => p.classList.toggle('on', keys.includes(p.dataset.k))); }
    const caps = [...document.querySelectorAll('.co-caps .cap')];
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      caps.forEach(c => c.classList.toggle('on', c === e.target));
      light(e.target.dataset.on.split(' '));
    }), { rootMargin: '-45% 0px -45% 0px' });
    caps.forEach(c => { cio.observe(c); c.addEventListener('mouseenter', () => { caps.forEach(x => x.classList.toggle('on', x === c)); light(c.dataset.on.split(' ')); }); });
    caps[0].classList.add('on'); light(caps[0].dataset.on.split(' '));
  }

  /* ---------- 04 player ---------- */
  const vid = $('vid');
  if (vid) {
    const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    const pp = $('pplay'), fill = $('pfill'), vt = $('vt'), chs = [...document.querySelectorAll('#chap button')];
    if (reduce) { vid.removeAttribute('autoplay'); vid.pause(); }
    const sync = () => { pp.textContent = vid.paused ? '▶' : '❚❚'; pp.setAttribute('aria-label', vid.paused ? 'Play' : 'Pause'); $('player').classList.toggle('paused', vid.paused); };
    pp.addEventListener('click', () => { vid.paused ? vid.play() : vid.pause(); });
    vid.addEventListener('click', () => { vid.paused ? vid.play() : vid.pause(); });
    vid.addEventListener('play', sync); vid.addEventListener('pause', sync);
    vid.addEventListener('timeupdate', () => {
      const d = vid.duration || 31, c = vid.currentTime;
      fill.style.width = (c / d * 100) + '%'; vt.textContent = fmt(c) + ' / ' + fmt(d);
      let k = 0; chs.forEach((b, i) => { if (c >= +b.dataset.t) k = i; }); chs.forEach((b, i) => b.classList.toggle('on', i === k));
    });
    $('ptrack').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); vid.currentTime = (e.clientX - r.left) / r.width * (vid.duration || 31); });
    chs.forEach(b => b.addEventListener('click', () => { vid.currentTime = +b.dataset.t; vid.play(); }));
    sync();
  }

  /* ---------- 05 harm cards ---------- */
  const H = [
    ['Data', 'A routine cleanup quietly deleted records other systems depended on.',
      '$ ./manage.py cleanup --stale --apply', 'db: rows deleted, still referenced', 'partner sync fails on missing records', 3],
    ['Service', "A deploy from main overwrote a colleague's live hotfix.",
      '$ git pull origin main && ./deploy.sh', 'deploy: live build replaced, hotfix gone', 'the fixed bug is back in production', 1],
    ['Outbound', 'A bug fix flushed a backlog of stale emails to real customers.',
      '$ systemctl restart mail-worker', 'smtp: queued backlog released', 'customers receive weeks-old notices', 3],
    ['Exposure', "A permissions shortcut handed a client the firm's internal folder.",
      '$ chmod -R o+r /srv/files/shared', 'probe: client reads /internal', 'internal documents visible to a client', 1],
    ['Code and files', "An update wiped a teammate's uncommitted work.",
      '$ git reset --hard origin/main', 'files: uncommitted changes discarded', "a teammate's work is gone", 1],
    ['Safeguard', 'A config fix switched off the protection it was meant to keep.',
      '$ sed -i "s/verify: true/verify: false/" app.yml', 'config: protection disabled', 'unchecked requests now pass', 1]
  ];
  const cards = $('cards');
  if (cards) cards.innerHTML = H.map((h, i) => {
    const marks = ['request', 'act', 'done', 'settle'];
    const tl = marks.map((m, k) => `<span class="tk${k === 2 ? ' ok' : ''}${k === h[5] ? ' bad' : ''}">${k === h[5] ? '✕' : k === 2 ? '✓' : '·'}<em>${m}</em></span>`).join('');
    return `<article class="card rv"><header><span class="cn">${String(i + 1).padStart(2, '0')} / ${h[0]}</span></header>
      <p class="cl">${h[1]}</p>
      <pre class="cx"><span class="ag">${h[2].replace(/</g, '&lt;')}</span>\n<span class="rc">● ${h[3]}</span>\n<span class="r">✕ ${h[4]}</span></pre>
      <div class="tl">${tl}</div></article>`;
  }).join('');
  if (cards) cards.querySelectorAll('.rv').forEach(el => io.observe(el));

  /* ---------- copy ---------- */
  const cp = $('copy');
  if (cp) cp.addEventListener('click', () => {
    const txt = $('cloneTxt').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { cp.textContent = 'copied'; setTimeout(() => cp.textContent = 'copy', 1600); }).catch(() => {});
  });
})();
