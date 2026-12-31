/* New Year fireworks that write your words. By Yorben Vander Sleyen, yorben.me/new-year */
(function () {
  'use strict';
  var T = { lang: 'bn' }, doc = document, root = doc.documentElement;
  var fxC = doc.getElementById('fx'), ctx = fxC.getContext('2d');
  var manual = false;
  var calm = !manual && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- helpers ----------
  var seed = 20270101;
  function srand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  var rnd = manual ? srand : Math.random;
  function r(a, b) { return a + (b - a) * rnd(); }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function clean(v, n) { return Array.from((v || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, n).join(''); }

  var COLORS = [[255, 179, 152], [226, 238, 255], [255, 104, 92], [120, 200, 255], [255, 158, 196], [124, 232, 196], [190, 160, 255], [244, 148, 130]];
  var GOLD = 0, WHITE = 1, RED = 2, BLUE = 3, PINK = 4, MINT = 5, VIOLET = 6, AMBER = 7;

  // ---------- size ----------
  var thrift = 1, slow = 0, W = 0, H = 0, D = 1, ground = 0, lakeTop = 0, lakeBottom = 0;
  var unit = 1;
  // The glow: the sky made smaller step by step, and added up again on the way back.
  var chain = [2, 4, 8, 16, 32].map(function (q) { var k = doc.createElement('canvas'); return { q: q, c: k, x: k.getContext('2d') }; });
  var bloomA = chain[1].c, BA = 4;

  function resize() {
    var box = fxC.parentNode.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    W = w; H = h; D = manual ? (window.devicePixelRatio || 1) : Math.min(window.devicePixelRatio || 1, 2) * thrift;
    fxC.width = W * D;
    fxC.height = H * D;
    chain.forEach(function (k) { k.c.width = Math.ceil(W / k.q); k.c.height = Math.ceil(H / k.q); k.x.imageSmoothingQuality = 'high'; });
    unit = clamp(W / 1000, 0.52, 1.25);
    ground = lakeTop = H * 0.84;
    lakeBottom = H * 0.96;
  }
  var sparks = [], shells = [], flashes = [], letters = [], smoke = [], time = 0;
  function spark(x, y, vx, vy, life, c, o) {
    if (sparks.length > 2600) return;
    o = o || {};
    sparks.push({ x: x, y: y, lx: x, ly: y, vx: vx, vy: vy, age: 0, life: life, c: c, c2: o.c2, drag: o.drag === undefined ? 1.7 : o.drag, g: o.g === undefined ? 46 : o.g, w: o.w || 1.5, tw: o.tw || 0, lag: o.lag || 6, crackle: o.crackle || 0 });
  }
  function flash(x, y, c, p) { flashes.push({ x: x, y: y, c: COLORS[c], p: p, age: 0 }); if (flashes.length > 9) flashes.shift(); }
  function puff(x, y, n, s) { if (calm) return; for (var i = 0; i < n; i++) smoke.push({ x: x + r(-s, s) * 0.4, y: y + r(-s, s) * 0.4, s: s * r(0.6, 1.1), vx: r(-3, 9), age: 0, life: r(3.5, 6) }); if (smoke.length > 34) smoke.splice(0, smoke.length - 34); }

  var size = function () { return clamp(Math.min(W * 1.5, (ground - 40) * 1.7) / 720, 0.62, 1.9); };
  var KINDS = {
    palm: function (x, y, scale, color) {
      const rotation = r(0, Math.PI);
      for (let branch = 0; branch < 10; branch++) {
        const angle = rotation + branch * Math.PI / 5;
        for (let j = 0; j < 11; j++) {
          const speed = scale * (120 + j * 12);
          const direction = angle + r(-0.035, 0.035);
          spark(x, y, Math.cos(direction) * speed, Math.sin(direction) * speed,
            r(1.6, 2.6), color, { drag: 1.25, g: 78, lag: 3, tw: 0.75, c2: GOLD });
        }
      }
      ball(x, y, 30, 64 * scale, 0.9, WHITE, {});
    },
    peony: function (x, y, s, c) { var c2 = rnd() < 0.3 ? (c === GOLD ? RED : GOLD) : undefined; ball(x, y, 130, 225 * s, 1.9, c, { c2: c2, w: 1.9 }); ball(x, y, 36, 90 * s, 1.2, WHITE, {}); },
    twin: function (x, y, s, c) { ball(x, y, 110, 235 * s, 1.9, c, { w: 1.9 }); ball(x, y, 56, 120 * s, 1.7, c === WHITE ? RED : WHITE, { tw: 1 }); },
    willow: function (x, y, s) { ball(x, y, 120, 185 * s, 3.3, GOLD, { drag: 1.15, g: 58, lag: 2.6, w: 1.5, tw: 0.5 }); },
    crackle: function (x, y, s) { ball(x, y, 100, 205 * s, 1.6, AMBER, { crackle: 1, tw: 1, w: 1.9 }); },
    ring: function (x, y, s, c) { var t = r(0.25, 0.6), a0 = r(-0.5, 0.5); for (var i = 0; i < 54; i++) { var a = i / 54 * 6.2832, px = Math.cos(a) * 200 * s, py = Math.sin(a) * 200 * s * t; spark(x, y, px * Math.cos(a0) - py * Math.sin(a0), px * Math.sin(a0) + py * Math.cos(a0), 1.7, c, {}); } ball(x, y, 34, 70 * s, 1.3, WHITE, {}); },
    snowflake: function (x, y, s) {
      var a0 = r(0, 1); for (var k = 0; k < 6; k++) { var a = a0 + k * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a);
        for (var j = 1; j <= 11; j++) spark(x, y, ca * j * 21 * s, sa * j * 21 * s, r(1.9, 2.3), j % 3 ? WHITE : BLUE, { g: 26, tw: 0.5 });
        [5, 8].forEach(function (b) { for (var q = 1; q <= 3; q++) [-1, 1].forEach(function (d) { var e = a + d * 1.02; spark(x, y, (ca * b * 21 + Math.cos(e) * q * 20) * s, (sa * b * 21 + Math.sin(e) * q * 20) * s, r(1.9, 2.2), BLUE, { g: 26, tw: 0.5 }); }); }); }
    },
    heart: function (x, y, s) { for (var i = 0; i < 84; i++) { var t = i / 84 * 6.2832, hx = 16 * Math.pow(Math.sin(t), 3), hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); spark(x, y, hx * 12.4 * s, hy * 12.4 * s, r(2.1, 2.5), i % 5 ? RED : PINK, { g: 24, tw: 0.4 }); } }
  };
  function ball(x, y, n, sp, life, c, o) {
    if (calm) n = Math.round(n * 0.4);
    for (var i = 0; i < n; i++) {
      var a = r(0, 6.2832), z = r(-1, 1), q = Math.sqrt(1 - z * z), v = sp * r(0.88, 1.06);
      spark(x, y, Math.cos(a) * q * v, z * v, life * r(0.72, 1.08), c, o);
    }
  }
  function launch(x, y, kind, c, delay, then, scale) {
    var sx = clamp(x + r(-60, 60) * unit, W * 0.06, W * 0.94);
    shells.push({ sx: sx, sy: lakeTop - 2, x: sx, y: lakeTop, tx: x, ty: y, t: -(delay || 0), T: r(0.95, 1.15) * clamp((lakeTop - y) / 420, 0.72, 1.15), kind: kind, c: c, then: then, scale: scale || 1, whistled: false });
  }
  function burst(s) {
    var k = size();
    if (s.then) { s.then(s.x, s.y); flash(s.x, s.y, s.c, 0.95); puff(s.x, s.y, 3, 70 * k); sound.boom(0.85, s.x / W); return; }
    KINDS[s.kind](s.x, s.y, k * s.scale * r(0.8, 1.12), s.c);
    flash(s.x, s.y, s.kind === 'willow' || s.kind === 'crackle' ? GOLD : s.kind === 'snowflake' ? BLUE : s.kind === 'heart' ? RED : s.c, 1);
    puff(s.x, s.y, 4, 84 * k); sound.boom(1, s.x / W); if (s.kind === 'crackle' || s.kind === 'willow') sound.crackle(s.x / W);
  }

  // ---------- words ----------
  var FONT = "'SolaimanLipi', 'Nirmala UI', system-ui, sans-serif";
  var tc = doc.createElement('canvas'), tx2 = tc.getContext('2d', { willReadFrequently: true });
  function pieces(text) {
    if (/\s/.test(text)) return { list: text.split(' '), glue: ' ' };
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(text)) {
      try { return { list: Array.from(new Intl.Segmenter(T.lang, { granularity: 'word' }).segment(text), function (q) { return q.segment; }), glue: '' }; } catch (e) { return { list: Array.from(text), glue: '' }; }
    }
    return { list: [text], glue: ' ' };
  }
  function layout(text, zw, zh) {
    var p = pieces(text), n = p.list.length, best = null;
    tx2.font = '700 100px ' + FONT;
    for (var k = 1; k <= Math.min(4, n); k++) {
      // spread the words over k lines as evenly as possible
      var widths = p.list.map(function (w) { return tx2.measureText(w).width; }), lines = null, lo = Math.max.apply(null, widths), hi = tx2.measureText(p.list.join(p.glue)).width + 1;
      for (var it = 0; it < 14; it++) {
        var midW = (lo + hi) / 2, out = [], cur = '';
        p.list.forEach(function (w) { var next = cur ? cur + p.glue + w : w; if (cur && tx2.measureText(next).width > midW) { out.push(cur); cur = w; } else cur = next; }); out.push(cur);
        if (out.length <= k) { hi = midW; lines = out; } else lo = midW;
      }
      if (!lines) continue;
      var wide = Math.max.apply(null, lines.map(function (l) { return tx2.measureText(l).width; }));
      var f = Math.min(zw / wide * 100, zh / (lines.length * 1.04), W < 700 ? 118 : root.classList.contains('tv') ? 330 : 176);
      if (!best || f > best.f * 1.06) best = { f: f, lines: lines };
    }
    return best;
  }
  var wordBox = null;
  function points(line, f, cx, cy, budget) {
    var q = 1, w = Math.ceil(measure(line, f) + f * 0.5), h = Math.ceil(f * 1.5);
    tc.width = w; tc.height = h; tx2.font = '700 ' + f + 'px ' + FONT; tx2.textBaseline = 'middle'; tx2.textAlign = 'center'; tx2.fillStyle = '#fff';
    tx2.fillText(line, w / 2, h / 2);
    var d = tx2.getImageData(0, 0, w, h).data, area = 0, i;
    for (i = 3; i < d.length; i += 4 * 3) if (d[i] > 120) area++;
    area *= 3;
    var step = Math.max(W < 700 ? 3.3 : 3.6, Math.sqrt(area / budget)), out = [];
    for (var y = step / 2, row = 0; y < h; y += step * 0.87, row++) for (var x = (row % 2) * step / 2; x < w; x += step) {
      var X = Math.round(x + (rnd() - 0.5) * step * 0.35), Y = Math.round(y + (rnd() - 0.5) * step * 0.35);
      if (X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] > 120) out.push([cx - w / 2 + X, cy - h / 2 + Y]);
    }
    return { p: out, step: step };
  }
  function measure(line, f) { tx2.font = '700 ' + f + 'px ' + FONT; return tx2.measureText(line).width; }
  function zone() {
    return { top: H * 0.36, bottom: H * 0.56, w: Math.min(W * 0.78, 950) };
  }
  // Writes a text in the sky: one rocket per line, and every spark flies to its own place in a letter.
  function write(text, c, hold, delay, instant, stars) {
    if (!text) return 0;
    var z = zone(), l = layout(text, z.w, (z.bottom - z.top) * 0.86), total = l.lines.length * l.f * 1.04, y = (z.top + z.bottom) / 2 - total / 2 + l.f * 0.52;
    var budget = (W < 700 ? 620 : 980) / l.lines.length;
    wordBox = [y - l.f * 0.6, y - l.f * 0.6 + total];
    l.lines.forEach(function (line, i) {
      var cy = y + i * l.f * 1.04, set = points(line, l.f, W / 2, cy, budget), col = Array.isArray(c) ? c[i % c.length] : c;
      var go = function (bx, by) {
        var k = Math.max(0.95, set.step * 0.6);
        set.p.forEach(function (p) {
          if (stars) {
            const x = r(W * 0.07, W * 0.93);
            const y = r(H * 0.14, H * 0.78);
            letters.push({
              x0: x, y0: y, x, y, tx: p[0], ty: p[1], stars: true,
              age: 0, fly: r(1.1, 1.8), hold, c: rnd() < 0.3 ? WHITE : col,
              s: k * r(0.75, 1.1), ph: r(0, 6.28), sp: r(3, 7)
            });
            return;
          }
          letters.push({ x0: bx, y0: by, x: bx, y: by, lx: bx, ly: by, tx: p[0], ty: p[1], age: 0, fly: instant ? r(0.16, 0.26) : r(0.62, 0.98), hold: hold + r(-0.12, 0.5), c: rnd() < 0.2 ? WHITE : col, s: k * r(0.8, 1.2), ph: r(0, 6.28), sp: r(5, 13) });
        });
        if (!stars) ball(bx, by, 26, 250 * size(), 0.9, WHITE, { tw: 1 });
      };
      if (stars) go(W / 2, cy);
      else if (instant) { go(W / 2, cy); flash(W / 2, cy, col, 0.6); sound.boom(0.5, 0.5); }
      else launch(W / 2 + (i % 2 ? 1 : -1) * Math.min(90, W * 0.08) * (l.lines.length > 1 ? 1 : 0), cy, 'words', col, (delay || 0) + i * 0.28, go);
    });
    // Begin the transition to solid text as the first stars fade.
    return hold + (stars ? 0.8 : 1.7);
  }

  // ---------- drawing ----------
  var dots = COLORS.map(function (c) {
    var k = doc.createElement('canvas'); k.width = k.height = 48; var g2 = k.getContext('2d'), g = g2.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.13, 'rgba(255,255,255,.9)'); g.addColorStop(0.27, 'rgba(' + c + ',.95)'); g.addColorStop(0.5, 'rgba(' + c + ',.2)'); g.addColorStop(1, 'rgba(' + c + ',0)');
    g2.fillStyle = g; g2.fillRect(0, 0, 48, 48); return k;
  });
  var fog = (function () { var k = doc.createElement('canvas'); k.width = k.height = 64; var q = k.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(180,195,230,.5)'); g.addColorStop(1, 'rgba(180,195,230,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return k; })();
  var A = 7;
  const motes = Array.from({length: 56}, () => ({
    x: rnd(), y: rnd(), phase: rnd() * 6.28, speed: r(0.01, 0.035)
  }));

  function starlight(c) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const mote of motes) {
      const pulse = Math.sin(time * 1.8 + mote.phase);
      const x = W * mote.x + 12 * Math.sin(time * 0.6 + mote.phase);
      const y = H * (1 - (mote.y + time * mote.speed) % 1);
      const radius = 3 + pulse * 2;
      c.globalAlpha = 0.36 + 0.28 * pulse;
      c.drawImage(dots[GOLD], x - radius, y - radius, radius * 2, radius * 2);
    }
    const progress = (time + 6) % 11;
    if (progress < 1) {
      const x = W * (0.77 - progress * 0.56);
      const y = H * (0.16 + progress * 0.19);
      const tail = c.createLinearGradient(x, y, x + W * 0.12, y - H * 0.04);
      tail.addColorStop(0, '#fff4cf');
      tail.addColorStop(1, 'transparent');
      c.globalAlpha = Math.sin(progress * Math.PI);
      c.strokeStyle = tail;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + W * 0.12, y - H * 0.04);
      c.stroke();
      c.drawImage(dots[WHITE], x - 5, y - 5, 10, 10);
    }
    c.restore();
  }

  function draw(dt) {
    var i, s, c = ctx, buckets = {};
    c.setTransform(D, 0, 0, D, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    if (!calm) starlight(c);
    // smoke, lit by the bursts around it
    var glowNow = 0; flashes.forEach(function (f) { glowNow += f.v || 0; });
    for (i = smoke.length - 1; i >= 0; i--) {
      s = smoke[i]; s.age += dt; if (s.age > s.life) { smoke.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y -= 3 * dt; var q = s.age / s.life, sz = s.s * (1 + q * 1.5);
      c.globalAlpha = 0.045 * (1 - q) * clamp(0.35 + glowNow, 0, 1.4); c.drawImage(fog, s.x - sz, s.y - sz, sz * 2, sz * 2);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    function seg(x1, y1, x2, y2, col, al, w) {
      var k = col * 100 + Math.min(A - 1, Math.floor(al * A)) * 10 + (w > 1.7 ? 1 : 0);
      (buckets[k] || (buckets[k] = [])).push(x1, y1, x2, y2);
    }
    // rockets
    for (i = shells.length - 1; i >= 0; i--) {
      s = shells[i]; s.t += dt; if (s.t < 0) continue;
      if (!s.whistled) { s.whistled = true; sound.lift(s.sx / W); }
      var e = clamp(s.t / s.T, 0, 1), k = 1 - Math.pow(1 - e, 2.3), ox = s.x, oy = s.y;
      s.x = s.sx + (s.tx - s.sx) * k + Math.sin(e * 9 + s.sx) * 2 * (1 - e); s.y = s.sy + (s.ty - s.sy) * k;
      if (e >= 1) { shells.splice(i, 1); burst(s); continue; }
      seg(ox, oy + 3, s.x, s.y, GOLD, 0.9 * (1 - e * 0.55), 2);
      if (rnd() < dt * 90) spark(s.x, s.y + 3, r(-9, 9), r(14, 60), r(0.25, 0.7), GOLD, { drag: 2.4, g: 40, w: 1, tw: 1, lag: 16 });
    }
    // sparks
    for (i = sparks.length - 1; i >= 0; i--) {
      s = sparks[i]; s.age += dt; var p = s.age / s.life;
      if (p >= 1) {
        if (s.crackle && !calm) for (var n = 0; n < 3; n++) spark(s.x, s.y, r(-46, 46), r(-46, 46), r(0.12, 0.34), WHITE, { drag: 4, g: 20, w: 1, lag: 22 });
        sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue;
      }
      var dr = Math.exp(-s.drag * dt); s.vx *= dr; s.vy = s.vy * dr + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      var lg = 1 - Math.exp(-s.lag * dt); s.lx += (s.x - s.lx) * lg; s.ly += (s.y - s.ly) * lg;
      var al = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45; if (s.tw && p > 0.35 && rnd() < s.tw * 0.5) al *= 0.15; if (al < 0.03) continue;
      var col = s.c2 !== undefined && p > 0.5 ? s.c2 : s.c, mxx = (s.x + s.lx) / 2, my = (s.y + s.ly) / 2;
      seg(s.lx, s.ly, mxx, my, col, al * 0.36, s.w); seg(mxx, my, s.x, s.y, col, al * 0.95, s.w);
    }
    // sparks that are part of a letter; laid over each other instead of added up, so they keep their colour
    c.lineCap = 'round'; c.globalCompositeOperation = 'source-over';
    for (i = letters.length - 1; i >= 0; i--) {
      s = letters[i]; s.age += dt; var a2 = s.age;
      if (s.stars) {
        const progress = Math.min(1, a2 / s.fly);
        const ease = progress * progress * (3 - 2 * progress);
        const arc = Math.sin(progress * Math.PI);
        s.x = s.x0 + (s.tx - s.x0) * ease + Math.cos(s.ph) * arc * W * 0.07;
        s.y = s.y0 + (s.ty - s.y0) * ease + Math.sin(s.ph) * arc * H * 0.05;
        const pulse = (1 + Math.sin(time * s.sp + s.ph)) / 2;
        c.globalAlpha = (0.38 + pulse * 0.52) * clamp((s.fly + s.hold - a2) / 0.45, 0, 1);
        dot(s, s.s * (1.2 + pulse * 0.85));
        if (pulse > 0.92 && i % 6 === 0) {
          const ray = s.s * (pulse - 0.92) * 40;
          c.fillStyle = '#fff3c7';
          c.fillRect(s.x - ray, s.y, ray * 2, 0.9);
          c.fillRect(s.x, s.y - ray, 0.9, ray * 2);
        }
        if (a2 >= s.fly + s.hold) letters.splice(i, 1);
        continue;
      }
      if (a2 < s.fly) {
        var f = a2 / s.fly, z = 1 - Math.pow(1 - f, 3.4), px = s.x, py = s.y;
        s.x = s.x0 + (s.tx - s.x0) * z; s.y = s.y0 + (s.ty - s.y0) * z + Math.sin(f * 3.1416) * 7;
        seg(px - (s.x - px) * 1.6, py - (s.y - py) * 1.6, s.x, s.y, s.c, 0.62, 1.4); c.globalAlpha = 0.9; dot(s, s.s * 2.1); continue;
      }
      if (a2 > s.fly + s.hold) {
        if (!calm || rnd() < 0.3) spark(s.x, s.y, r(-26, 26), r(-22, 18), r(0.7, 1.7), s.c, { g: 74, drag: 1.1, w: 1.2, tw: 0.9, lag: 6 });
        letters[i] = letters[letters.length - 1]; letters.pop(); continue;
      }
      var settle = Math.min(1, (a2 - s.fly) / 0.5), tw = 0.72 + 0.28 * Math.sin(time * s.sp + s.ph), late = clamp((s.fly + s.hold - a2) / 0.6, 0.5, 1);
      s.x = s.tx; s.y = s.ty + (a2 - s.fly) * 1.5; c.globalAlpha = (1 - 0.06 * settle) * (calm ? 1 : tw) * late; dot(s, s.s * (2.7 - 0.5 * settle));
    }
    function dot(o, w2) { c.drawImage(dots[o.c], o.x - w2, o.y - w2, w2 * 2, w2 * 2); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    for (var key in buckets) {
      var b = buckets[key], kk = +key, cc = COLORS[Math.floor(kk / 100)], alpha = (Math.floor(kk / 10) % 10 + 1) / A;
      c.strokeStyle = 'rgba(' + cc + ',' + alpha.toFixed(2) + ')'; c.lineWidth = kk % 10 ? 2.3 : 1.45; c.beginPath();
      for (i = 0; i < b.length; i += 4) { c.moveTo(b[i], b[i + 1]); c.lineTo(b[i + 2], b[i + 3]); }
      c.stroke();
    }
    // bloom: the same picture, small and blurred, laid over itself
    var from = fxC, many = clamp(1 - letters.length / 1700, 0.4, 1), n5 = chain.length;
    for (i = 0; i < n5; i++) { var ch = chain[i]; ch.x.globalCompositeOperation = 'copy'; ch.x.globalAlpha = 1; ch.x.drawImage(from, 0, 0, ch.c.width, ch.c.height); from = ch.c; }
    for (i = n5 - 2; i >= 1; i--) { ch = chain[i]; ch.x.globalCompositeOperation = 'lighter'; ch.x.globalAlpha = 0.85; ch.x.drawImage(chain[i + 1].c, 0, 0, ch.c.width, ch.c.height); }
    c.globalAlpha = 0.95 * many; c.drawImage(bloomA, 0, 0, W, H); c.globalAlpha = 1;
    for (i = flashes.length - 1; i >= 0; i--) {
      var f = flashes[i];
      f.age += dt;
      if (f.age > 2.6) { flashes.splice(i, 1); continue; }
      f.v = f.p * Math.exp(-f.age * 1.9);
      var v = f.v * (calm ? 0.35 : 1);
      var hr = 260 * size(), hg = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, hr);
      hg.addColorStop(0, 'rgba(' + f.c + ',' + (0.17 * v).toFixed(3) + ')');
      hg.addColorStop(1, 'rgba(' + f.c + ',0)');
      c.fillStyle = hg;
      c.fillRect(f.x - hr, f.y - hr, hr * 2, hr * 2);
    }
    // Reflect the fireworks in the river beneath the palace.
    var lh = Math.min(lakeBottom, H) - lakeTop, strips = 12;
    c.save();
    var srcH = lakeTop / BA;
    for (i = 0; i < strips; i++) {
      var y0 = i / strips, y1 = (i + 1) / strips, sy0 = srcH * (1 - y1), sh = srcH / strips, wob = Math.sin(time * 1.6 + i * 1.7) * (1.2 + i * 0.35);
      c.globalAlpha = 0.62 * (1 - y0 * 0.72);
      c.save(); c.translate(wob, lakeTop + lh * y1); c.scale(1, -1); c.drawImage(bloomA, 0, sy0, bloomA.width, sh, 0, 0, W, lh / strips + 0.6); c.restore();
    }
    c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // ---------- sound, made on the spot ----------
  var sound = (function () {
    var ac = null, out, wet, noise, master, volume = 1, on = false;
    function start() {
      if (ac) return; var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createDynamicsCompressor(); master = ac.createGain();
      master.gain.value = volume;
      out.connect(master);
      master.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var ir = ac.createBuffer(2, ac.sampleRate * 2.6, ac.sampleRate); for (var ch = 0; ch < 2; ch++) { var b = ir.getChannelData(ch); for (i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3.2) * (i < 900 ? 0 : 1); }
      wet = ac.createConvolver(); wet.buffer = ir; var g = ac.createGain(); g.gain.value = 0.55; wet.connect(g); g.connect(out);
    }
    function chain(pan, gain) { var g = ac.createGain(); g.gain.value = gain; var last = g; if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = clamp((pan - 0.5) * 1.3, -0.8, 0.8); g.connect(p); last = p; } last.connect(out); last.connect(wet); return g; }
    function hiss(at, dur, type, f0, f1, vol, pan) {
      var s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); var f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); f.Q.value = type === 'bandpass' ? 3 : 0.4;
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.03, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(f); f.connect(g); g.connect(chain(pan, 1)); s.start(at, Math.random()); s.stop(at + dur + 0.05);
    }
    var last = 0;
    return {
      get on() { return on; },
      volume: function (value) {
        volume = value;
        if (master) master.gain.setTargetAtTime(value, ac.currentTime, 0.08);
      },
      set: function (v) { on = v; if (v) { start(); if (ac && ac.state === 'suspended') ac.resume(); } else if (ac) ac.suspend(); },
      lift: function (pan) { if (on && ac) hiss(ac.currentTime, 0.75, 'bandpass', 700, 2600, 0.05, pan); },
      boom: function (v, pan) {
        if (!on || !ac) return; var t = ac.currentTime + 0.1; if (t - last < 0.05) return; last = t;
        var o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.35); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.75 * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g); g.connect(chain(pan, 0.8)); o.start(t); o.stop(t + 0.75);
        hiss(t, 0.5, 'lowpass', 2400, 160, 0.5 * v, pan);
      },
      crackle: function (pan) { if (!on || !ac) return; for (var i = 0; i < 26; i++) hiss(ac.currentTime + 0.9 + Math.random() * 1.2, 0.035, 'highpass', 2600, 4200, 0.05 + Math.random() * 0.12, pan); }
    };
  })();

  // ---------- the show ----------
  var queue = [], nextShell = 0, busyUntil = 0, script = [], pos = 0, onEnd = null, lively = 1;
  function play(list, end) { script = list; pos = 0; onEnd = end || null; busyUntil = time + 0.25; }
  function direct() {
    if (time >= busyUntil && script.length) {
      if (pos >= script.length) { if (onEnd) { var f = onEnd; onEnd = null; f(); } pos = 0; busyUntil = time + (looping ? 3.4 : 1e9); return; }
      var s = script[pos++];
      if (s.call) s.call();
      else if (s.words) busyUntil = time + write(s.words, s.c, s.hold || 2.7, 0, false, s.stars);
      else if (s.salvo) { salvo(s.salvo); busyUntil = time + (s.wait || 2.2); }
      else busyUntil = time + (s.wait || 1);
    }
    if (time >= nextShell && lively > 0) {
      nextShell = time + r(0.7, 1.9) / lively / (calm ? 0.4 : 1);
      // While words hang in the sky, the other fireworks stay at the sides.
      var words = letters.length > 0, x = words ? (rnd() < 0.5 ? r(0.05, 0.17) : r(0.83, 0.95)) * W : r(0.12, 0.88) * W, y = ground * r(words ? 0.3 : 0.16, words ? 0.62 : 0.5), small = 1;
      if (words && W < 700) { var z = wordBox; small = 0.5; x = r(0.12, 0.88) * W; y = z && rnd() < 0.55 && z[0] > 150 ? r(74, z[0] - 62) : Math.min(ground - 40, (z ? z[1] : ground * 0.6) + r(48, 90)); }
      launch(x, Math.max(56, y), pick(['peony', 'peony', 'twin', 'willow', 'ring', 'snowflake', 'crackle']), pick([GOLD, WHITE, RED, BLUE, PINK, MINT, VIOLET]), 0, null, small);
    }
  }
  function salvo(n) { for (var i = 0; i < n; i++) launch((n === 1 ? 0.5 : 0.12 + 0.76 * i / (n - 1)) * W, Math.max(60, ground * (0.24 + 0.16 * ((i + 1) % 2))), pick(['peony', 'twin', 'willow', 'ring', 'snowflake']), pick([GOLD, RED, BLUE, MINT, PINK, VIOLET]), i * 0.13); }
  var looping = true;

  var past = 0, running = false, hidden = false, frameId = 0;
  function step(dt) { time += dt; direct(); draw(dt); }
  function frame(t) {
    if (!running) return; frameId = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - past) / 1000 || 0.016); past = t; if (hidden) return; step(dt);
    // A device that cannot keep up gets a coarser picture instead of a slower show.
    slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70 && thrift > 0.5 && time > 2) { thrift *= 0.72; slow = 0; resize(); }
  }
  function start() { if (running || manual) return; running = true; past = performance.now(); frameId = requestAnimationFrame(frame); }
  function pause() { running = false; cancelAnimationFrame(frameId); }
  function reset() {
    sparks = []; shells = []; flashes = []; letters = []; smoke = [];
    script = []; pos = 0; onEnd = null; wordBox = null;
    draw(0);
  }

  var api = window.Fireworks = {
    play: play, write: write, launch: launch, salvo: salvo, sound: sound, step: step, clean: clean, resize: resize, start: start, pause: pause, reset: reset,
    colors: { GOLD: GOLD, WHITE: WHITE, RED: RED, BLUE: BLUE, PINK: PINK, MINT: MINT, VIOLET: VIOLET, AMBER: AMBER },
    loop: function (v) { looping = v; }, lively: function (v) { lively = v; }, clear: function () { letters.forEach(function (l) { l.hold = 0; }); shells = shells.filter(function (q) { return !q.then; }); }, get time() { return time; }, get size() { return [W, H, ground]; }
  };
  resize();
  if (window.ResizeObserver) { var tmo; new ResizeObserver(function () { clearTimeout(tmo); tmo = setTimeout(function () { var b = fxC.parentNode.getBoundingClientRect(); if (Math.round(b.width) !== W || Math.round(b.height) !== H) resize(); }, 120); }).observe(fxC.parentNode); }
  // The show rests when nobody can see it.
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { hidden = !e[0].isIntersecting; }).observe(fxC.parentNode);
  fxC.addEventListener('pointerdown', function (e) { if (!running) return; var b = fxC.getBoundingClientRect(), y = e.clientY - b.top; if (y > ground) y = ground * r(0.2, 0.5); launch(e.clientX - b.left, Math.max(50, y), pick(['peony', 'twin', 'willow', 'ring', 'snowflake', 'heart', 'crackle']), pick([GOLD, RED, BLUE, MINT, PINK, VIOLET]), 0); });
})();
