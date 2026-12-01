/* Live night city for the hero: 17 companies, users on the streets, partner arcs,
   background-job roof pulses, recorded exits, and AI coding agents dropping in. */
(function () {
  const cv = document.getElementById('city');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // gx, gy, height, label
  const B = [
    [0, 0, 110, 'Clinic records'], [1, 0, 60, 'University classes'], [2, 0, 80, 'Online store'],
    [3, 0, 50, 'Company login'], [4, 0, 95, 'Shared files'], [0, 1, 70, 'Team chat'],
    [1, 1, 120, 'Sales & invoices'], [2, 1, 55, 'Factory orders'], [3, 1, 85, 'Support desk'],
    [4, 1, 60, 'Paid newsletter'], [0, 2, 50, 'Community forum'], [1, 2, 75, 'Network map'],
    [2, 2, 100, 'On-call alerts'], [3, 2, 65, 'Warehouse stock'], [4, 2, 80, 'Document archive'],
    [1.5, 3, 55, 'Payments'], [3, 3, 90, 'Company website']
  ];
  const S = 185, W = 58, C30 = Math.cos(Math.PI / 6), S30 = 0.5;
  const P = (x, y, z) => [(x - y) * C30, (x + y) * S30 - z];
  const ARCS = [[0, 11], [6, 2], [5, 8], [12, 0], [14, 4], [7, 13], [15, 6], [9, 10], [16, 3], [1, 12]];
  const EXITS = [[5.4 * S, -0.2 * S, 'mail'], [5.4 * S, 1.8 * S, 'sms'], [-0.6 * S, 4.2 * S, 'webhooks'], [2.6 * S, 4.3 * S, 'partner APIs']];
  const ORDER = [...B.keys()].sort((a, b) => (B[a][0] + B[a][1]) - (B[b][0] + B[b][1]));
  const CEN = P(2.2 * S, 1.75 * S, 30);
  const cl = x => Math.max(0, Math.min(1, x));
  const out = x => 1 - Math.pow(1 - cl(x), 3);
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  let w = 0, h = 0, dpr = 1, k = 1, ox = 0, oy = 0, mobile = false;
  function resize() {
    const r = cv.getBoundingClientRect();
    w = r.width; h = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    mobile = w < 760;
    if (mobile) { k = Math.max(0.36, Math.min(w / 860, h / 1500)); ox = w * 0.5; oy = h * 0.42; }
    else { k = Math.min(w / 1500, h / 880) * 1.08; ox = w * 0.56; oy = h * 0.52; }
    if (reduce) draw(14);
  }

  function poly(pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = lw / k; ctx.stroke();
  }
  function box(x, y, hh, busy) {
    const a = P(x, y, hh), b = P(x + W, y, hh), c = P(x + W, y + W, hh), d = P(x, y + W, hh),
      b0 = P(x + W, y, 0), c0 = P(x + W, y + W, 0), d0 = P(x, y + W, 0);
    const st = busy ? 'rgba(52,211,153,.55)' : '#3a4150';
    poly([d, c, c0, d0], '#14171d', st, 0.8);
    poly([b, c, c0, b0], '#0f1115', st, 0.8);
    poly([a, b, c, d], busy ? '#14251f' : '#1b1f27', busy ? '#34d399' : '#4b5466', 0.9);
  }
  function wins(x, y, hh, t, seed) {
    ctx.strokeStyle = 'rgba(245,210,138,.55)'; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let r = 1; r < hh / 14; r++) for (let m = 1; m < 4; m++) {
      if (Math.sin(seed * 7 + r * 3.1 + m * 1.7 + Math.floor(t * 0.7 + seed) * 0.6) <= -0.2) continue;
      const p = P(x + m * W / 4, y + W, r * 14), q = P(x + m * W / 4 + 5, y + W, r * 14);
      ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1] + 2.5);
    }
    ctx.stroke();
  }
  function ring(x, y, rx, col, a, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = col; ctx.globalAlpha = a; ctx.lineWidth = lw / k; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function label(txt, x, y, busy) {
    const fs = (mobile ? 10.5 : 12) / k;
    ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
    const tw = ctx.measureText(txt).width, pw = tw + 14 / k, ph = 19 / k;
    ctx.fillStyle = 'rgba(11,13,17,.85)'; ctx.strokeStyle = busy ? 'rgba(52,211,153,.7)' : '#2a2f39'; ctx.lineWidth = 0.8 / k;
    ctx.beginPath(); ctx.roundRect(x - pw / 2, y - ph, pw, ph, 5 / k); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e3e7ee'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, y - ph / 2 + 0.5 / k);
  }

  // which buildings currently host an agent (6 slots, each cycles every 7 s)
  const SLOTS = 6, PER = 7;
  function agents(t) {
    const list = [];
    for (let j = 0; j < SLOTS; j++) {
      const tt = t + j * PER / SLOTS, cyc = Math.floor(tt / PER), u = (tt % PER) / PER;
      const bi = Math.floor(hash(cyc * 13 + j * 7) * B.length);
      if (list.some(a => a.bi === bi)) continue;
      list.push({ bi, u, j });
    }
    return list;
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox - CEN[0] * k), dpr * (oy - CEN[1] * k));

    // street grid
    ctx.strokeStyle = '#1a1e26'; ctx.lineWidth = 1 / k; ctx.beginPath();
    for (let i = -1; i <= 6; i++) {
      let a = P(i * S - 20, -S * 0.7, 0), b = P(i * S - 20, S * 4.3, 0);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      a = P(-S * 0.7, i * S - 20, 0); b = P(S * 5.3, i * S - 20, 0);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();

    // users flowing along the streets
    ctx.fillStyle = '#e9d9a8';
    for (let n = 0; n < 90; n++) {
      const lane = n % 6, dir = n % 2, u = ((t * 0.05 + n * 0.137) % 1);
      let x, y;
      if (dir) { x = lane * S - 20; y = -S * 0.7 + u * S * 5; } else { y = lane * S - 20; x = -S * 0.7 + u * S * 6; }
      const p = P(x, y, 0);
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(n + t);
      ctx.beginPath(); ctx.arc(p[0], p[1], 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // recorded exits at the edge
    EXITS.forEach((e, i) => {
      const p = P(e[0], e[1], 0), r = (t * 0.55 + i * 0.25) % 1;
      ring(p[0], p[1], 14 + r * 30, '#8b93a3', (1 - r) * 0.9, 1.4);
      ctx.fillStyle = '#8b93a3'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = `500 ${11 / k}px "JetBrains Mono", ui-monospace, monospace`; ctx.fillStyle = '#8d94a3';
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(e[2] + ' · recorded', p[0] + 16, p[1] + 20);
    });

    // outbound messages: building -> exit, caught and recorded
    for (let m = 0; m < 6; m++) {
      const per = 4.5, tt = t + m * per / 6, cyc = Math.floor(tt / per), u = (tt % per) / per;
      const bi = Math.floor(hash(cyc * 3 + m * 11) * B.length), ei = Math.floor(hash(cyc * 5 + m) * EXITS.length);
      const A = B[bi], E = EXITS[ei];
      const a = P(A[0] * S + 29, A[1] * S + 29, 0), b = P(E[0], E[1], 0);
      const f = out(u / 0.8), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      if (u < 0.8) {
        ctx.fillStyle = '#c3c8d2'; ctx.shadowColor = '#8b93a3'; ctx.shadowBlur = 6;
        ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      } else {
        const v = (u - 0.8) / 0.2; ring(b[0], b[1], 10 + v * 22, '#c3c8d2', 1 - v, 2);
      }
    }

    // partner services: arcs between companies
    ARCS.forEach((pq, n) => {
      const A = B[pq[0]], Z = B[pq[1]];
      const a = P(A[0] * S + 29, A[1] * S + 29, A[2] * 0.8), b = P(Z[0] * S + 29, Z[1] * S + 29, Z[2] * 0.8);
      const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 70;
      ctx.strokeStyle = 'rgba(200,206,216,.12)'; ctx.lineWidth = 1 / k;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx, my, b[0], b[1]); ctx.stroke();
      const u = (t * 0.18 + n * 0.31) % 1;
      const qx = (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mx + u * u * b[0];
      const qy = (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * my + u * u * b[1];
      ctx.fillStyle = '#c3c8d2'; ctx.shadowColor = '#8b93a3'; ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.arc(qx, qy, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    });

    const ag = agents(t), busy = new Set(ag.filter(a => a.u > 0.16 && a.u < 0.9).map(a => a.bi));
    const tops = [];
    ORDER.forEach(i => {
      const [gx, gy, h0, lab] = B[i], x = gx * S, y = gy * S, hh = h0 * 0.8, on = busy.has(i);
      box(x, y, hh, on); wins(x, y, hh, t, i);
      const tp = P(x + W / 2, y + W / 2, hh), pr = (t * 0.33 + i * 0.37) % 1;
      ring(tp[0], tp[1], 10 + pr * 34, '#34d399', (1 - pr) * 0.5, 1.2); // background jobs
      tops.push([tp, lab, on]);
    });

    // agents dropping in
    ag.forEach(a => {
      const [gx, gy, h0] = B[a.bi], hh = h0 * 0.8, u = a.u;
      const f = out(u / 0.16), fade = u > 0.9 ? 1 - (u - 0.9) / 0.1 : 1;
      const tp = P(gx * S + W / 2, gy * S + W / 2, hh + 30 + (1 - f) * 420);
      ctx.globalAlpha = fade * (f < 1 ? 1 : 0.65 + 0.35 * Math.sin(t * 5 + a.j));
      if (f < 1) {
        const g = ctx.createLinearGradient(tp[0], tp[1] - 80, tp[0], tp[1] - 12);
        g.addColorStop(0, 'rgba(52,211,153,0)'); g.addColorStop(1, 'rgba(52,211,153,.8)');
        ctx.strokeStyle = g; ctx.lineWidth = 2 / k; ctx.beginPath();
        ctx.moveTo(tp[0], tp[1] - 80); ctx.lineTo(tp[0], tp[1] - 12); ctx.stroke();
      }
      ctx.font = `700 ${15 / k}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#34d399'; ctx.shadowColor = '#34d399'; ctx.shadowBlur = 10;
      ctx.fillText('>_', tp[0], tp[1]); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    });

    tops.forEach(([tp, lab, on]) => label(lab, tp[0], tp[1] - 12 / k, on));
  }

  let raf = 0, visible = true, t0 = performance.now();
  function loop(now) { draw((now - t0) / 1000 + 6); raf = requestAnimationFrame(loop); }
  function start() { if (!raf && visible && !document.hidden && !reduce) raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(cv);
  resize();
  if (reduce) draw(14); else start();
  if (document.fonts) document.fonts.ready.then(() => { if (reduce) draw(14); });
})();
