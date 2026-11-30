/* Skrin paparan: dinding tandatangan + animasi reveal VIP */
(function () {
  const C = window.SC_CONFIG, $ = (s) => document.querySelector(s);
  const cv = $('#cv'), ctx = cv.getContext('2d'), bg = $('#bg');
  const now = () => performance.now() / 1000;
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;
  const c01 = (t) => Math.max(0, Math.min(1, t));
  const E = {
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const a = 1.70158, b = a + 1; return 1 + b * Math.pow(t - 1, 3) + a * Math.pow(t - 1, 2); }
  };
  const PAL = ['#ffc83d', '#3fd6ff', '#ff5fa8', '#9b6bff', '#ff9a3c', '#ffffff', '#7cff9b'];
  const TINTS = [['#ffffff', 'rgba(110,210,255,1)'], ['#ffffff', 'rgba(110,210,255,1)'], ['#c9f4ff', 'rgba(63,214,255,1)'],
                 ['#fff0c2', 'rgba(255,190,60,1)'], ['#ffd3ea', 'rgba(255,95,168,1)'], ['#e3d6ff', 'rgba(155,107,255,1)']];

  /* ---------- teks ---------- */
  $('#topSub').textContent = C.event.subtitle.toUpperCase();
  $('#vipPhoto').src = C.vip.photo;
  $('#startMode').textContent = SC.mode === 'online' ? 'Mod: Online (Firebase)' : 'Mod: UJI — hanya tab dalam browser yang sama';
  $('#pMode').textContent = $('#startMode').textContent;
  const toast = (m) => { const t = $('.toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 6000); };
  SC.onError = (e) => toast('Ralat sambungan: ' + (e.message || e));
  SC.ready.catch(e => toast(e.message));

  /* ---------- kanvas ---------- */
  let W = 0, H = 0, stars = [];
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: Math.round(W * H / 7000) }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(.4, 1.7), p: rand(0, 6.3), s: rand(.6, 2.2) }));
  }
  addEventListener('resize', resize); resize();
  const scaleK = () => W / 1600;

  function drawStars(t, f = 1) {
    ctx.fillStyle = '#fff';
    for (const s of stars) { ctx.globalAlpha = f * (.25 + .6 * (.5 + .5 * Math.sin(t * s.s + s.p))); ctx.fillRect(s.x, s.y, s.r, s.r); }
    ctx.globalAlpha = 1;
  }
  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  function sprite(img, color, glow) {
    const pad = 22, t = document.createElement('canvas'); t.width = img.width; t.height = img.height;
    const tg = t.getContext('2d'); tg.drawImage(img, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = color; tg.fillRect(0, 0, t.width, t.height);
    const c = document.createElement('canvas'); c.width = img.width + pad * 2; c.height = img.height + pad * 2;
    const g = c.getContext('2d'); g.shadowColor = glow;
    g.shadowBlur = 18; g.drawImage(t, pad, pad); g.shadowBlur = 6; g.drawImage(t, pad, pad); g.shadowBlur = 0; g.drawImage(t, pad, pad);
    return c;
  }
  const dotSprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, 'rgba(255,220,120,.9)'); gr.addColorStop(1, 'rgba(255,200,61,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
  function drawSprite(sp, x, y, w, a) {
    if (a <= 0.01 || w < 1) return;
    const h = w * sp.height / sp.width; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(sp, x - w / 2, y - h / 2, w, h);
  }

  /* ---------- tandatangan ---------- */
  const sigs = [], seen = new Set();
  let live = false, phase = 'idle', rv = null;
  setTimeout(() => live = true, 2500);
  const idleW = () => Math.max(75, Math.min(230, 260 - sigs.length * .55)) * scaleK();
  function freeSpot() {
    let best = null, bd = -1;
    for (let i = 0; i < 8; i++) {
      const x = rand(.05, .95) * W, y = rand(.17, .9) * H; let md = 1e9;
      for (const o of sigs) { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < md) md = d; }
      if (md > bd) { bd = md; best = { x, y }; }
    }
    return best;
  }
  async function addSig(s) {
    if (!s || !s.img || seen.has(s.id)) return; seen.add(s.id);
    let img; try { img = await loadImg(s.img); } catch (e) { return; }
    const tint = TINTS[Math.floor(Math.random() * TINTS.length)];
    const p = freeSpot();
    const o = { id: s.id, name: s.name, sp: sprite(img, tint[0], tint[1]), x: p.x, y: p.y, w: idleW(),
      vx: rand(-9, 9) * scaleK(), vy: rand(-5, 5) * scaleK(), ph: rand(0, 6.3), spd: rand(.4, 1) };
    if (live && phase === 'idle') o.arrive = { t0: now(), fx: W / 2, fy: H * .6, fw: W * .36 };
    o.cx = o.x; o.cy = o.y; o.cw = o.w;
    sigs.push(o); $('#n').textContent = sigs.length;
  }
  function clearSigs() { sigs.length = 0; seen.clear(); $('#n').textContent = 0; }

  function drawIdle(dt, t, dim = 1) {
    const tw = idleW();
    for (const o of sigs) {
      o.w += (tw - o.w) * Math.min(1, dt * 2);
      o.x += o.vx * dt; o.y += o.vy * dt;
      const m = o.w * .6;
      if (o.x < -m) o.x = W + m; if (o.x > W + m) o.x = -m;
      if (o.y < H * .15) o.vy = Math.abs(o.vy); if (o.y > H * .92) o.vy = -Math.abs(o.vy);
      let x = o.x + Math.sin(t * o.spd + o.ph) * 9, y = o.y + Math.cos(t * o.spd * .8 + o.ph) * 7, w = o.w, a = .92 * dim;
      if (o.arrive) {
        const k = c01((t - o.arrive.t0) / 2.6), e = E.out(c01((k - .25) / .75));
        x = lerp(o.arrive.fx, x, e); y = lerp(o.arrive.fy, y, e); w = lerp(o.arrive.fw, w, e);
        if (k < .25) w *= E.back(k / .25);
        const la = 1 - c01((k - .3) / .4);
        if (o.name && la > 0) {
          ctx.globalAlpha = la; ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
          ctx.font = `600 ${Math.round(28 * scaleK())}px Poppins, sans-serif`;
          ctx.fillText('— ' + o.name + ' —', x, y + w * .32 + 30 * scaleK());
        }
        if (k >= 1) o.arrive = null;
      }
      drawSprite(o.sp, x, y, w, a);
      o.cx = x; o.cy = y; o.cw = w;
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- bentuk sasaran ---------- */
  function starPath(g, cx, cy, R, r) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.closePath();
  }
  function shapeTargets(N) {
    const s = .5, c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(H * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff';
    const geom = { cx: W / 2, cy: H * .5, R: H * .42, r: H * .42 * .45 };
    if (C.reveal.shape === 'text') {
      let fs = c.height * .62; g.textAlign = 'center'; g.textBaseline = 'middle';
      do { g.font = `700 ${fs}px Fredoka, Poppins, sans-serif`; fs *= .93; } while (g.measureText(C.reveal.text).width > c.width * .88);
      g.fillText(C.reveal.text, c.width / 2, c.height * .48); geom.text = true;
    } else { starPath(g, geom.cx * s, geom.cy * s, geom.R * s, geom.r * s); g.fill(); }
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let area = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) area++;
    const sp = Math.max(3, Math.sqrt(area / N)); const pts = [];
    for (let y = sp / 2, row = 0; y < c.height; y += sp * .87, row++)
      for (let x = (row % 2 ? sp / 2 : 0) + sp / 4; x < c.width; x += sp) {
        const xi = Math.round(x), yi = Math.round(y);
        if (d[(yi * c.width + xi) * 4 + 3] > 128) pts.push({ x: (x + rand(-.15, .15) * sp) / s, y: (y + rand(-.15, .15) * sp) / s });
      }
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return { pts, spacing: sp / s, geom };
  }
  function buildFormation() {
    const N = Math.max(C.reveal.minParticles || 240, sigs.length);
    const { pts, spacing, geom } = shapeTargets(N);
    rv.geom = geom; rv.spacing = spacing;
    const seg = Math.hypot(geom.R - geom.r * Math.cos(Math.PI / 5), geom.r * Math.sin(Math.PI / 5));
    rv.perim = seg * 10;
    const order = sigs.map((_, i) => i).sort(() => Math.random() - .5);
    rv.parts = pts.map((p, i) => {
      const src = i < order.length ? sigs[order[i]] : null;
      const sp = src ? src.sp : (sigs.length ? sigs[Math.floor(Math.random() * sigs.length)].sp : dotSprite);
      const edge = Math.random() < .5;
      const fx = src ? src.cx : (edge ? rand(-.05, 1.05) * W : (Math.random() < .5 ? -80 : W + 80));
      const fy = src ? src.cy : (edge ? (Math.random() < .5 ? -80 : H + 80) : rand(0, H));
      let dx = p.x - geom.cx, dy = p.y - geom.cy; const dl = Math.hypot(dx, dy) || 1; dx = dx / dl + rand(-.3, .3); dy = dy / dl + rand(-.3, .3);
      return { sp, fx, fy, fw: src ? src.cw : spacing * 1.9, fa: src ? .9 : 0, tx: p.x, ty: p.y,
        tw: spacing * (sp === dotSprite ? 1.3 : 2.1), delay: rand(0, .9) + (src ? 0 : .3), curve: rand(-1, 1) * H * .12,
        tp: rand(0, 6.3), dx, dy, v: rand(500, 1400) * scaleK() };
    });
    rv.spark = [];
  }

  /* ---------- reveal ---------- */
  function fillCard(st) {
    $('#vBadge').textContent = `${C.event.title} ${C.event.year}`;
    $('#vPre').textContent = C.vip.prefix;
    $('#vName').textContent = st.vipName || C.vip.name;
    $('#vTitle').textContent = C.vip.title;
    $('.vsigwrap').style.display = st.vipImg ? '' : 'none';
    if (st.vipImg) $('#vSig').src = st.vipImg;
    $('#vMeta').innerHTML = `${C.event.subtitle}<br><b>${C.event.tagline}</b>`;
    $('#vSub').textContent = `${C.event.date} · ${C.event.venue}`;
  }
  function startReveal(st, skip) {
    resetVisual(true);
    phase = 'reveal'; document.body.classList.add('hideui');
    fillCard(st);
    rv = { t0: now(), state: st, offset: st.vipImg ? 2.6 : .5, vipSp: null, parts: null, videoOn: false, cardShown: false, conf: [], acc: 0 };
    if (st.vipImg) loadImg(st.vipImg).then(i => { if (!rv) return; rv.vipSp = sprite(i, '#ffe08a', 'rgba(255,165,40,1)'); $('#vSig').src = rv.vipSp.toDataURL(); }).catch(() => {});
    if (skip) { rv.skip = true; showCard(); }
  }
  function startVideo(T) {
    rv.videoOn = true;
    bg.classList.add('full'); bg.loop = false; bg.currentTime = 0; bg.muted = false;
    bg.play().catch(() => { bg.muted = true; bg.play().catch(() => {}); });
    rv.videoEndT = T + (isFinite(bg.duration) && bg.duration ? bg.duration : 6.7) + .2;
  }
  function showCard() {
    rv.cardShown = true; rv.cardT = now();
    bg.classList.remove('full'); bg.classList.add('soft'); bg.muted = true; bg.loop = true; bg.play().catch(() => {});
    void $('#vip').offsetWidth; $('#vip').classList.add('show');
    for (let i = 0; i < 160; i++) {
      const left = i % 2 === 0;
      rv.conf.push({ x: left ? W * .02 : W * .98, y: H, vx: (left ? 1 : -1) * rand(150, 650) * scaleK(), vy: -rand(500, 1100) * scaleK(), gr: 700 * scaleK(),
        r: rand(0, 6), vr: rand(-6, 6), s: rand(7, 15) * scaleK(), c: PAL[i % PAL.length], st: Math.random() < .5 });
    }
  }
  function resetVisual(keepUi) {
    phase = 'idle'; rv = null;
    $('#vip').classList.remove('show'); $('#flash').style.opacity = 0;
    bg.classList.remove('full', 'soft'); bg.muted = true; bg.loop = true; bg.play().catch(() => {});
    if (!keepUi) document.body.classList.remove('hideui');
  }

  function drawConfetti(dt, t) {
    const age = t - rv.cardT; rv.acc += (age < 6 ? 55 : 14) * dt;
    while (rv.acc > 1) { rv.acc--; rv.conf.push({ x: rand(0, W), y: -20, vx: rand(-30, 30), vy: rand(70, 190) * scaleK(), gr: 0, r: rand(0, 6), vr: rand(-3, 3), s: rand(6, 13) * scaleK(), c: PAL[Math.floor(Math.random() * PAL.length)], st: Math.random() < .45 }); }
    const keep = [];
    for (const p of rv.conf) {
      p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.y > H + 40) continue; keep.push(p);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = .95;
      if (p.st) { starPath(ctx, 0, 0, p.s, p.s * .45); ctx.fill(); } else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    rv.conf = keep;
  }

  function drawReveal(dt, t) {
    const T = t - rv.t0, O = rv.offset, X0 = O + 7.6;
    if (rv.skip) { drawConfetti(dt, t); return; }
    const X = T - X0, U = T - O;

    if (T < O) drawIdle(dt, t, 1 - .55 * c01(T / 1.2));
    else {
      if (!rv.parts) buildFormation();
      const g = rv.geom; let sc = 1;
      if (U > 3.3) sc = 1 + .018 * Math.sin((U - 3.3) * 2.4);
      if (X > 0) sc = 1 + .14 * E.inOut(c01(X / .6));
      const boom = X > .6, d = X - .6;
      if (!boom || d < 1.6) {
        ctx.save(); ctx.translate(g.cx, g.cy); ctx.scale(sc, sc); ctx.translate(-g.cx, -g.cy);
        if (!g.text && U > 2.6 && !boom) {
          const k = c01((U - 2.6) / 1.3);
          ctx.save(); ctx.globalAlpha = .9; ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 4 * scaleK() + 2; ctx.lineJoin = 'round';
          ctx.shadowColor = '#ffb53d'; ctx.shadowBlur = 28; ctx.setLineDash([rv.perim * k, rv.perim * 2]);
          starPath(ctx, g.cx, g.cy, g.R * 1.06, g.r * 1.06); ctx.stroke(); ctx.restore();
        }
        for (const p of rv.parts) {
          let x, y, w, a;
          if (!boom) {
            const k = c01((U - p.delay) / 2.3), e = E.inOut(k);
            x = lerp(p.fx, p.tx, e); y = lerp(p.fy, p.ty, e) + Math.sin(Math.PI * k) * p.curve; w = lerp(p.fw, p.tw, e);
            a = lerp(p.fa, 1, c01(k * 1.6)); if (k >= 1) a = .78 + .22 * Math.sin(t * 3 + p.tp);
          } else { x = p.tx + p.dx * d * p.v; y = p.ty + p.dy * d * p.v; w = p.tw * (1 + d * .6); a = 1 - d / 1.3; }
          drawSprite(p.sp, x, y, w, a);
        }
        ctx.restore(); ctx.globalAlpha = 1;
      }
      // kilauan
      if (U > 3.4 && X < .3) {
        if (Math.random() < dt * 30) { const p = rv.parts[Math.floor(Math.random() * rv.parts.length)]; rv.spark.push({ x: p.tx, y: p.ty, b: t, s: rand(10, 26) * scaleK() }); }
      }
      rv.spark = rv.spark.filter(s => t - s.b < .7);
      ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
      for (const s of rv.spark) {
        const k = (t - s.b) / .7, z = s.s * Math.sin(Math.PI * k);
        ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(s.x - z, s.y); ctx.lineTo(s.x + z, s.y); ctx.moveTo(s.x, s.y - z); ctx.lineTo(s.x, s.y + z); ctx.stroke();
      }
      ctx.shadowBlur = 0;
      // kapsyen
      const ca = c01((U - 3.6) / .8) * (1 - c01(X / .3));
      if (ca > 0) {
        ctx.globalAlpha = ca; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
        ctx.font = `600 ${Math.round(30 * scaleK())}px Fredoka, Poppins, sans-serif`;
        ctx.fillText(`✨ Bersinar bersama ${sigs.length} tandatangan warga ${C.event.title} ✨`, W / 2, H * .955);
        ctx.globalAlpha = 1;
      }
      // gelombang kejutan
      if (U >= 0 && U < 1.3 && rv.state.vipImg) {
        const k = U / 1.3; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 8 * (1 - k) + 1;
        ctx.shadowColor = '#ffb53d'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(W / 2, H / 2, E.out(k) * Math.max(W, H) * .75, 0, 7); ctx.stroke();
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      }
    }
    // tandatangan VIP
    if (rv.vipSp && T < O + .1) {
      const sp = rv.vipSp, full = Math.min(W * .5, H * .4 * sp.width / sp.height);
      let w = full * E.back(c01(T / 1.1)), a = 1;
      if (T > O - .5) { const k = c01((T - (O - .5)) / .6); w = full * (1 - E.inOut(k) * .95); a = 1 - k * .3; }
      ctx.globalAlpha = .5 * a; ctx.drawImage(dotSprite, W / 2 - w * .7, H / 2 - w * .7, w * 1.4, w * 1.4);
      drawSprite(sp, W / 2, H / 2, w, a); ctx.globalAlpha = 1;
    }
    // kilat
    let fl = 0;
    if (X > .3 && X < .6) fl = (X - .3) / .3; else if (X >= .6 && X < 1.7) fl = 1 - (X - .6) / 1.1;
    $('#flash').style.opacity = fl;
    if (X >= .6 && !rv.videoOn) startVideo(T);
    if (rv.videoOn && !rv.cardShown && T >= rv.videoEndT) showCard();
    if (rv.cardShown) drawConfetti(dt, t);
  }

  let lastT = now();
  function frame() {
    const t = now(), dt = Math.min(.05, t - lastT); lastT = t;
    ctx.clearRect(0, 0, W, H);
    const videoFull = rv && rv.videoOn && !rv.cardShown;
    if (!videoFull) drawStars(t, rv && rv.cardShown ? .45 : 1);
    if (phase === 'idle') drawIdle(dt, t); else drawReveal(dt, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- data ---------- */
  let lastState = { phase: 'idle' };
  SC.onSignatures(addSig, () => { clearSigs(); });
  SC.onState(st => {
    const prev = lastState; lastState = st || { phase: 'idle' };
    if (lastState.phase === 'reveal') {
      if (prev.phase === 'reveal' && prev.ts === lastState.ts && rv) return;
      const old = Date.now() - (lastState.ts || 0) > 120000;
      startReveal(lastState, old);
    } else if (phase !== 'idle') resetVisual();
  });

  /* ---------- kawalan ---------- */
  const start = $('#start');
  start.onclick = () => {
    start.style.display = 'none';
    document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
    bg.play().catch(() => {});
  };
  bg.play().catch(() => {});

  const DEMO = ['Aisyah', 'Daniel', 'Cikgu Rina', 'Haziq', 'Mei Ling', 'Arif', 'Nurul', 'Jason', 'Farah', 'Imran', 'Sofia', 'Adam', 'Balqis', 'Ravi', 'Zara', 'Hafiz', 'Aina', 'Lucas', 'Iman', 'Ryan', 'Puan Lina', 'Ah Kau', 'Dayang', 'Nabil'];
  let demoN = 0;
  function demoSig() {
    const name = DEMO[Math.floor(Math.random() * DEMO.length)];
    const font = `italic 600 ${Math.round(rand(46, 62))}px "Brush Script MT","Segoe Script","Lucida Handwriting",cursive`;
    const m = document.createElement('canvas').getContext('2d'); m.font = font;
    const tw = m.measureText(name).width;
    const c = document.createElement('canvas'); c.width = Math.ceil(tw + 50); c.height = 130;
    const g = c.getContext('2d'); g.font = font; g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(name, 12, 58);
    g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, rand(95, 110));
    g.bezierCurveTo(tw * .3, rand(80, 125), tw * .6, rand(85, 125), tw + 30, rand(70, 100)); g.stroke();
    return { id: 'demo' + (demoN++) + '_' + Date.now(), name, img: c.toDataURL() };
  }
  function addDemo(n) { for (let i = 0; i < n; i++) setTimeout(() => addSig(demoSig()), live ? i * 120 : 0); }

  const panel = $('#panel');
  const act = async (a) => {
    try {
      if (a === 'fs') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
      if (a === 'demo') addDemo(30);
      if (a === 'reveal') await SC.setState({ phase: 'reveal', vipName: lastState.vipName || C.vip.name, vipImg: lastState.vipImg || null });
      if (a === 'replay') { if (lastState.phase === 'reveal') startReveal(lastState, false); else toast('Belum ada reveal untuk diulang.'); }
      if (a === 'idle') await SC.setState({ phase: 'idle' });
      if (a === 'clear') { if (confirm('Padam SEMUA tandatangan & set semula? Tindakan ini tidak boleh dibatalkan.')) await SC.clearAll(); }
    } catch (e) { toast('Ralat: ' + (e.message || e)); }
  };
  panel.addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.a); });
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'h') { panel.classList.toggle('show'); document.body.classList.toggle('cur', panel.classList.contains('show')); }
    if (k === 'f') act('fs');
    if (k === 'd') act('demo');
    if (k === 'r') act('reveal');
    if (k === 'p') act('replay');
  });
})();
