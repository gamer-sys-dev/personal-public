// Emberwake: painted battle backgrounds and spell effects for turn based fights.
(function (root) {
'use strict';
function seeded(seed) {
  let h = seed >>> 0 || 1;
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };

function hills(g, w, hy, amp, col, r, base) {
  g.fillStyle = col;
  g.beginPath(); g.moveTo(0, hy + base);
  let y = hy - amp * r();
  for (let x = 0; x <= w + 20; x += 20) { y += (r() - 0.5) * amp * 0.6; y = Math.max(hy - amp, Math.min(hy, y)); g.lineTo(x, y); }
  g.lineTo(w, hy + base); g.closePath(); g.fill();
}
function pines(g, w, hy, n, hmin, hmax, col, r) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = r() * w, h = hmin + r() * (hmax - hmin), y = hy + r() * 4;
    g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * 0.32, y); g.lineTo(x - h * 0.32, y); g.closePath(); g.fill();
  }
}
function groundSpecks(g, w, h, hy, n, cols, r) {
  for (let i = 0; i < n; i++) {
    const y = hy + Math.pow(r(), 0.8) * (h - hy), x = r() * w, s = 1 + (y - hy) / (h - hy) * 2.5;
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.fillRect(x, y, s, s * (0.6 + r()));
  }
}

const PAINT = {
  thornwood(g, w, h, hy, r) {
    g.fillStyle = lin(g, 0, 0, 0, hy, [[0, '#6aa0cc'], [1, '#cfe3ea']]); g.fillRect(0, 0, w, hy + 2);
    g.fillStyle = 'rgba(255,250,220,.5)'; g.beginPath(); g.arc(w * 0.8, hy * 0.35, hy * 0.18, 0, 7); g.fill();
    hills(g, w, hy, hy * 0.35, '#8fb0a0', r, 4);
    pines(g, w, hy, 40, 14, 26, '#5a7e68', r);
    pines(g, w, hy + 4, 18, 30, 52, '#2f5a3a', r);
    g.fillStyle = lin(g, 0, hy, 0, h, [[0, '#4f8040'], [1, '#24461f']]); g.fillRect(0, hy, w, h - hy);
    groundSpecks(g, w, h, hy, 500, ['#3a6a30', '#6a9a4a', '#2a5224', '#e8e0a0'], r);
  },
  millroad(g, w, h, hy, r) {
    g.fillStyle = lin(g, 0, 0, 0, hy, [[0, '#d8704a'], [0.6, '#f0b070'], [1, '#f8dca0']]); g.fillRect(0, 0, w, hy + 2);
    g.fillStyle = 'rgba(255,230,160,.9)'; g.beginPath(); g.arc(w * 0.72, hy * 0.82, hy * 0.22, 0, 7); g.fill();
    hills(g, w, hy, hy * 0.3, '#9a6a50', r, 4);
    // windmill on a hill
    const mx = w * 0.22, my = hy - hy * 0.12;
    g.fillStyle = '#4a3028';
    g.beginPath(); g.moveTo(mx - 8, my); g.lineTo(mx + 8, my); g.lineTo(mx + 5, my - 34); g.lineTo(mx - 5, my - 34); g.closePath(); g.fill();
    g.strokeStyle = '#4a3028'; g.lineWidth = 3;
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; g.beginPath(); g.moveTo(mx, my - 32); g.lineTo(mx + Math.cos(a) * 26, my - 32 + Math.sin(a) * 26); g.stroke(); }
    g.fillStyle = lin(g, 0, hy, 0, h, [[0, '#9a8450'], [1, '#5a4626']]); g.fillRect(0, hy, w, h - hy);
    g.fillStyle = 'rgba(200,170,120,.45)';
    g.beginPath(); g.moveTo(w * 0.42, hy); g.lineTo(w * 0.58, hy); g.lineTo(w * 0.95, h); g.lineTo(w * 0.05, h); g.closePath(); g.fill();
    g.fillStyle = '#5a4030';
    for (let x = 6; x < w; x += 26) { g.fillRect(x, hy + 6, 3, 12); }
    g.fillRect(0, hy + 9, w, 2);
    groundSpecks(g, w, h, hy, 400, ['#7a6438', '#b09a60', '#5a4a2a'], r);
  },
  barrows(g, w, h, hy, r) {
    g.fillStyle = lin(g, 0, 0, 0, hy, [[0, '#46506a'], [1, '#a0a8b8']]); g.fillRect(0, 0, w, hy + 2);
    g.fillStyle = '#3e4e46';
    for (let i = 0; i < 5; i++) { const x = r() * w, rw = 40 + r() * 70; g.beginPath(); g.ellipse(x, hy + 4, rw, 18 + r() * 14, 0, Math.PI, 0); g.fill(); }
    g.fillStyle = '#6a6e74';
    for (let i = 0; i < 7; i++) { const x = r() * w, sh = 14 + r() * 14; g.fillRect(x, hy - sh + 4, 6 + r() * 4, sh); }
    g.fillStyle = lin(g, 0, hy, 0, h, [[0, '#4e5e50'], [1, '#26322a']]); g.fillRect(0, hy, w, h - hy);
    groundSpecks(g, w, h, hy, 400, ['#3a4a3e', '#5e6e60', '#8a8e88'], r);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(220,225,235,.10)'; g.fillRect(0, hy - 6 + i * 22 + r() * 10, w, 10 + r() * 8); }
  },
  fenmire(g, w, h, hy, r) {
    g.fillStyle = lin(g, 0, 0, 0, hy, [[0, '#2a3e3a'], [1, '#748e80']]); g.fillRect(0, 0, w, hy + 2);
    g.strokeStyle = '#1c2a26'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const x = r() * w, th = 30 + r() * 30;
      g.beginPath(); g.moveTo(x, hy + 4); g.lineTo(x + (r() - 0.5) * 6, hy - th);
      g.moveTo(x, hy - th * 0.6); g.lineTo(x + 12 * (r() < 0.5 ? -1 : 1), hy - th * 0.9); g.stroke();
    }
    g.fillStyle = lin(g, 0, hy, 0, h, [[0, '#34463a'], [1, '#18241c']]); g.fillRect(0, hy, w, h - hy);
    g.fillStyle = 'rgba(40,70,70,.8)'; g.fillRect(0, hy + (h - hy) * 0.18, w, (h - hy) * 0.22);
    g.strokeStyle = 'rgba(180,220,210,.25)'; g.lineWidth = 1;
    for (let i = 0; i < 30; i++) { const y = hy + (h - hy) * (0.2 + r() * 0.18), x = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 20, y); g.stroke(); }
    g.strokeStyle = '#2a3a22'; g.lineWidth = 2;
    for (let i = 0; i < 60; i++) { const x = r() * w, y = hy + 2 + r() * 10, l = 10 + r() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - l); g.stroke(); }
    groundSpecks(g, w, h, hy, 300, ['#2a3a2a', '#4a5a3a'], r);
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(200,220,210,.09)'; g.fillRect(0, hy - 10 + i * 30 + r() * 12, w, 14); }
  },
  tower(g, w, h, hy, r) {
    g.fillStyle = lin(g, 0, 0, 0, hy, [[0, '#120c24'], [1, '#4a3868']]); g.fillRect(0, 0, w, hy + 2);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * hy * 0.8, 1, 1); }
    const tx = w * 0.5, tw = w * 0.16;
    g.fillStyle = '#0e0a18';
    g.fillRect(tx - tw / 2, hy - hy * 0.95, tw, hy * 0.95 + 4);
    for (let k = 0; k < 5; k++) g.fillRect(tx - tw / 2 - 3 + k * (tw + 6) / 5, hy - hy * 0.95 - 8, (tw + 6) / 8, 9);
    g.fillRect(tx - tw * 0.9, hy - hy * 0.4, tw * 1.8, hy * 0.4 + 4);
    hills(g, w, hy, hy * 0.18, '#1e182c', r, 4);
    g.fillStyle = lin(g, 0, hy, 0, h, [[0, '#3a3448'], [1, '#1a1724']]); g.fillRect(0, hy, w, h - hy);
    g.fillStyle = '#2a2436';
    for (let i = 0; i < 8; i++) { const x = r() * w, y = hy + 8 + r() * (h - hy) * 0.6, s = 6 + r() * 10; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s * 1.4); g.lineTo(x + s, y); g.fill(); }
    groundSpecks(g, w, h, hy, 300, ['#2a2436', '#4a4058', '#5a3a7a'], r);
  },
  arena(g, w, h, hy, r) {
    g.fillStyle = '#3a2a20'; g.fillRect(0, 0, w, hy + 4);
    for (let row = 0; row < 6; row++) {
      const y = 6 + row * (hy - 10) / 6;
      g.fillStyle = row % 2 ? '#5a4232' : '#4e3828'; g.fillRect(0, y, w, (hy - 10) / 6);
      for (let x = 4 + (row % 2) * 4; x < w; x += 8 + r() * 3) {
        g.fillStyle = ['#c86a4a', '#e0c070', '#6a8ac8', '#8ac06a', '#d8d0c0', '#a05aa0', '#e8a07a'][Math.floor(r() * 7)];
        g.fillRect(x, y + 2, 4, 5); g.fillStyle = '#e0b48a'; g.fillRect(x + 0.5, y - 1, 3, 3);
      }
    }
    for (const bx of [0.15, 0.5, 0.85]) {
      g.fillStyle = bx === 0.5 ? '#c8a040' : '#9a2a2a';
      g.beginPath(); g.moveTo(w * bx - 10, 0); g.lineTo(w * bx + 10, 0); g.lineTo(w * bx + 10, 30); g.lineTo(w * bx, 24); g.lineTo(w * bx - 10, 30); g.closePath(); g.fill();
    }
    g.fillStyle = '#6a5040'; g.fillRect(0, hy - 2, w, 8);
    g.fillStyle = lin(g, 0, hy, 0, h, [[0, '#d8b878'], [1, '#a8844c']]); g.fillRect(0, hy + 6, w, h - hy);
    g.strokeStyle = 'rgba(140,100,60,.35)'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(w / 2, hy + (h - hy) * 0.55, w * 0.42, (h - hy) * 0.32, 0, 0, 7); g.stroke();
    groundSpecks(g, w, h, hy + 6, 300, ['#c8a468', '#e8cc90', '#9a7a48'], r);
  },
};

// Paints the background for an area onto a canvas sized to its box.
function paint(canvas, kind) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const hy = Math.round(h * 0.32);
  (PAINT[kind] || PAINT.thornwood)(g, w, h, hy, seeded(kind.length * 977 + 3));
}

// Battle effects: soft light, not pixels. Every particle is a pre-rendered glow sprite drawn with additive
// blending (smoke and mist use normal blending), so hits bloom, fire licks upwards, ice shards spin and spells
// fly as glowing bolts with trails. Particle counts stay modest for phones.
const SPRITES = {};
function glowSprite(col, hard) {
  const key = col + (hard ? 'h' : '');
  if (SPRITES[key]) return SPRITES[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  const rgb = hexRgb(col);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(hard ? 0.35 : 0.18, `rgba(${rgb},${hard ? 0.9 : 0.75})`);
  gr.addColorStop(0.55, `rgba(${rgb},0.22)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (SPRITES[key] = c);
}
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; }
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function fx(field) {
  const c = document.createElement('canvas');
  c.className = 'fxc';
  field.appendChild(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let w = field.clientWidth, h = field.clientHeight;
  c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const parts = [], MAX = 260;
  let alive = true, last = performance.now();
  const add = p => { if (parts.length < MAX) parts.push(Object.assign({ t: 0, vx: 0, vy: 0, drag: 0, grav: 0, size: 8, grow: 0, alpha: 1, spin: 0, rot: 0 }, p)); };

  function draw(p) {
    const k = p.t / p.life, fade = p.fadeIn ? Math.min(1, p.t / p.fadeIn) * (1 - k) : 1 - k * k;
    g.globalAlpha = Math.max(0, Math.min(1, p.alpha * fade));
    if (p.kind === 'slash') {
      // a curved blade stroke that sweeps through, bright edge and a softer wide glow behind it
      const sweep = Math.min(1, p.t / (p.life * 0.45));
      const a0 = p.a, a1 = p.a + p.span * sweep;
      g.lineCap = 'round';
      for (const [lw, col, al] of [[p.lw * 3.2, p.glow, 0.35], [p.lw * 1.4, p.mid, 0.8], [p.lw * 0.45, '#ffffff', 1]]) {
        g.globalAlpha = Math.max(0, al * (1 - k)); g.strokeStyle = col; g.lineWidth = lw * (1 - k * 0.6);
        g.beginPath(); g.arc(p.x, p.y, p.r, a0 + (a1 - a0) * Math.max(0, k * 1.2 - 0.2), a1, p.span < 0); g.stroke();
      }
      return;
    }
    if (p.kind === 'ring') {
      const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3));
      g.save(); g.shadowColor = p.col; g.shadowBlur = 18;
      for (const [lw, al] of [[p.lw * 3, 0.25], [p.lw, 0.9]]) { g.globalAlpha *= 1; g.strokeStyle = `rgba(${hexRgb(p.col)},${al * (1 - k)})`; g.lineWidth = lw * (1 - k * 0.7);
        g.beginPath(); g.ellipse(p.x, p.y, r, r * (p.flat || 1), 0, 0, 7); g.stroke(); }
      g.restore();
      return;
    }
    if (p.kind === 'ray') {
      const len = p.len * Math.min(1, p.t / (p.life * 0.3));
      const gr = g.createLinearGradient(p.x, p.y, p.x + Math.cos(p.a) * len, p.y + Math.sin(p.a) * len);
      gr.addColorStop(0, `rgba(${hexRgb(p.col)},0.9)`); gr.addColorStop(1, `rgba(${hexRgb(p.col)},0)`);
      g.strokeStyle = gr; g.lineWidth = p.lw; g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(p.a) * len, p.y + Math.sin(p.a) * len); g.stroke();
      return;
    }
    if (p.kind === 'shard') {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      const s = p.size * (1 - k * 0.4);
      g.fillStyle = p.col; g.shadowColor = p.glowCol || p.col; g.shadowBlur = 8;
      g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.28, 0); g.lineTo(0, s * 0.9); g.lineTo(-s * 0.28, 0); g.closePath(); g.fill();
      g.restore();
      return;
    }
    const size = Math.max(0.5, p.size * (1 + p.grow * k) * (p.shrink ? 1 - k * 0.7 : 1));
    if (p.streak) {
      // a hot spark: drawn as a short glowing line along its velocity
      const sp = Math.hypot(p.vx, p.vy) || 1, L = Math.min(28, sp * 0.05) * (1 - k * 0.5);
      g.strokeStyle = p.col; g.lineWidth = size * 0.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / sp * L, p.y - p.vy / sp * L); g.stroke();
    }
    const spr = glowSprite(p.col, p.hard);
    g.drawImage(spr, p.x - size, p.y - size, size * 2, size * 2);
  }
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (field.clientWidth !== w || field.clientHeight !== h) { w = field.clientWidth; h = field.clientHeight; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    g.clearRect(0, 0, w, h);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) { parts.splice(i, 1); continue; }
      if (p.delay) { if (p.t < p.delay) continue; }
      p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; p.vy += p.grav * dt;
      if (p.wobble) p.vx += Math.sin((p.t + p.seed) * 9) * p.wobble * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      if (p.flicker) p.size = p.base * (0.8 + Math.random() * 0.4);
    }
    // smoke and mist first, with normal blending, then light on top
    g.globalCompositeOperation = 'source-over';
    for (const p of parts) if (p.dark && (!p.delay || p.t >= p.delay)) draw(p);
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) if (!p.dark && (!p.delay || p.t >= p.delay)) draw(p);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const where = el => {
    const fr = field.getBoundingClientRect(), img = el && (el.querySelector('img') || el), r = img.getBoundingClientRect();
    return { x: r.left - fr.left + r.width / 2, y: r.top - fr.top + r.height * 0.5, w: Math.max(30, r.width), h: Math.max(30, r.height) };
  };

  // ----- building blocks -----
  const bloom = (x, y, col, size, life) => { add({ x, y, col, size, life: life || 0.3, grow: 0.6, hard: true }); add({ x, y, col: '#ffffff', size: size * 0.45, life: (life || 0.3) * 0.6 }); };
  const sparks = (x, y, n, cols, sp, o) => { for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), v = rnd(sp * 0.4, sp);
    add(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col: pick(cols), size: rnd(1.5, 3.5), life: rnd(0.25, 0.5), drag: 3, streak: true, hard: true }, o || {})); } };
  const smoke = (x, y, n, cols, o) => { for (let i = 0; i < n; i++) add(Object.assign({ x: x + rnd(-12, 12), y: y + rnd(-8, 8), vx: rnd(-15, 15), vy: rnd(-45, -15), col: pick(cols), size: rnd(12, 20), grow: 1.6,
    life: rnd(0.7, 1.2), alpha: 0.45, dark: true, drag: 1, fadeIn: 0.12 }, o || {})); };
  const flames = (x, y, n, spread, o) => { for (let i = 0; i < n; i++) { const s = rnd(7, 15);
    add(Object.assign({ x: x + rnd(-spread, spread), y: y + rnd(-spread * 0.4, spread * 0.4), vx: rnd(-20, 20), vy: rnd(-120, -60), col: pick(['#ffd27a', '#ff9a3d', '#ff6a2a', '#ff4a1a']),
      size: s, base: s, flicker: true, shrink: true, life: rnd(0.35, 0.7), drag: 1.5, wobble: 60, seed: Math.random() * 6, delay: rnd(0, 0.12) }, o || {})); } };
  const ring = (x, y, col, r0, r1, lw, life, flat) => add({ kind: 'ring', x, y, col, r0, r1, lw, life: life || 0.45, flat });

  const HIT = {
    phys(p, big) {
      const a = rnd(-2.6, -1.9), r = Math.max(40, p.w * 0.7);
      add({ kind: 'slash', x: p.x + r * 0.25, y: p.y + r * 0.15, r, a, span: rnd(1.7, 2.2) * (Math.random() < 0.5 ? 1 : -1), lw: big ? 10 : 7, life: 0.32, glow: '#ffb070', mid: '#fff0d8' });
      for (const ang of [0.6, -0.6]) add({ kind: 'ray', x: p.x, y: p.y, a: ang + Math.PI * (Math.random() < 0.5 ? 0 : 1), len: r * 0.9, lw: big ? 4 : 3, col: '#fff6e0', life: 0.2 });
      if (big) add({ kind: 'slash', x: p.x - r * 0.1, y: p.y, r: r * 0.85, a: a + 2.6, span: -1.9, lw: 5, life: 0.3, glow: '#ff8a50', mid: '#fff0d8', delay: 0.06 });
      bloom(p.x, p.y, '#fff0d0', big ? 46 : 32, 0.25);
      sparks(p.x, p.y, big ? 16 : 9, ['#fff6e0', '#ffd090', '#ffb060'], big ? 420 : 300, { grav: 380 });
      smoke(p.x, p.y + p.h * 0.35, 2, ['#8a7a68', '#6a5e50'], { size: 10, alpha: 0.3, vy: rnd(-20, -5) });
    },
    fire(p, big) {
      bloom(p.x, p.y, '#ff9a3d', big ? 60 : 40, 0.35);
      flames(p.x, p.y + p.h * 0.15, big ? 26 : 16, p.w * 0.32);
      sparks(p.x, p.y, big ? 18 : 10, ['#ffe08a', '#ff9a3d'], 220, { grav: -60, life: 0.7 });
      smoke(p.x, p.y - p.h * 0.2, big ? 5 : 3, ['#3a2a22', '#2a2020', '#4a3a30'], { delay: 0.15 });
      ring(p.x, p.y + p.h * 0.3, '#ff7a30', 6, p.w * 0.9, 4, 0.45, 0.35);
    },
    frost(p, big) {
      bloom(p.x, p.y, '#a8e4ff', big ? 64 : 46, 0.4);
      for (let i = 0; i < 6; i++) add({ kind: 'ray', x: p.x, y: p.y, a: i / 6 * Math.PI * 2 + rnd(-0.15, 0.15), len: p.w * rnd(0.5, 0.8), lw: 3, col: '#dff4ff', life: 0.35 });
      for (let i = 0; i < (big ? 14 : 9); i++) { const a = rnd(0, Math.PI * 2), v = rnd(120, 260);
        add({ kind: 'shard', x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: a + Math.PI / 2, spin: rnd(-6, 6), size: rnd(10, 18), col: pick(['#f0fbff', '#c8eeff', '#9ad8ff']), glowCol: '#7ac8ff', life: rnd(0.4, 0.65), drag: 4, grav: 160 }); }
      smoke(p.x, p.y, big ? 5 : 3, ['#cfeaff', '#a8d4f0'], { alpha: 0.35, vy: rnd(-12, 4) });
      for (let i = 0; i < 10; i++) add({ x: p.x + rnd(-p.w * 0.5, p.w * 0.5), y: p.y + rnd(-p.h * 0.5, p.h * 0.3), vy: rnd(10, 40), col: '#ffffff', size: rnd(1.5, 3), life: rnd(0.5, 1), fadeIn: 0.1 });
      ring(p.x, p.y, '#bfe8ff', 6, p.w * 0.7, 3, 0.4);
    },
    light(p, big) {
      bloom(p.x, p.y, '#ffe9a0', big ? 64 : 44, 0.45);
      for (let i = 0; i < (big ? 12 : 8); i++) add({ kind: 'ray', x: p.x, y: p.y, a: i / (big ? 12 : 8) * Math.PI * 2 + rnd(-0.2, 0.2), len: rnd(p.w * 0.6, p.w * 1.1), lw: rnd(2, 5), col: '#fff2b8', life: 0.45 });
      for (let i = 0; i < 14; i++) add({ x: p.x + rnd(-p.w * 0.4, p.w * 0.4), y: p.y + rnd(-p.h * 0.3, p.h * 0.4), vy: rnd(-70, -30), col: pick(['#fff6d0', '#ffe27a']), size: rnd(2, 4), life: rnd(0.6, 1), fadeIn: 0.1 });
      add({ x: p.x, y: p.y - p.h * 0.9, vy: 0, col: '#fff2b8', size: p.w * 0.25, grow: 0.4, life: 0.5, alpha: 0.6 });
    },
    dark(p, big) {
      smoke(p.x, p.y, big ? 8 : 5, ['#1a0e28', '#2a1640', '#120a1a'], { alpha: 0.7, size: 16 });
      bloom(p.x, p.y, '#a03aff', big ? 40 : 28, 0.35);
      for (let i = 0; i < 14; i++) { const a = rnd(0, Math.PI * 2), r = rnd(30, 55);
        add({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3 + Math.sin(a) * 60, vy: -Math.sin(a) * r * 3 - Math.cos(a) * 60, col: pick(['#c070ff', '#7a3ad0']), size: rnd(2, 3.5), life: 0.35, streak: true, hard: true }); }
    },
    nature(p, big) {
      bloom(p.x, p.y, '#9ae07a', big ? 40 : 28, 0.3);
      for (let i = 0; i < 12; i++) add({ x: p.x + rnd(-14, 14), y: p.y + rnd(-10, 10), vx: rnd(-90, 90), vy: rnd(-140, -40), grav: 260, spin: rnd(-8, 8), kind: 'shard', size: rnd(4, 7), col: pick(['#7ac85a', '#a8e080', '#5a9a3a']), glowCol: '#5ac04a', life: rnd(0.5, 0.8) });
    },
    poison(p) {
      for (let i = 0; i < 10; i++) add({ x: p.x + rnd(-p.w * 0.3, p.w * 0.3), y: p.y + rnd(0, p.h * 0.3), vy: rnd(-60, -25), wobble: 40, seed: Math.random() * 6, col: pick(['#9aff6a', '#5ad04a']), size: rnd(3, 6), life: rnd(0.5, 0.9), fadeIn: 0.1 });
      smoke(p.x, p.y, 3, ['#3a5a2a', '#2a4a20'], { alpha: 0.4 });
    },
    mag(p, big) {
      bloom(p.x, p.y, '#a8b8ff', big ? 48 : 32, 0.3);
      sparks(p.x, p.y, big ? 16 : 10, ['#ffffff', '#c8d4ff', '#8aa0ff'], 260);
      ring(p.x, p.y, '#b8c8ff', 6, p.w * 0.7, 3, 0.35);
    },
  };
  HIT.surge = (p, big) => { HIT.fire(p, true); ring(p.x, p.y, '#ffd27a', 10, p.w * 1.3, 6, 0.6); };
  const PUFF = {
    heal(p) { ring(p.x, p.y + p.h * 0.35, '#8affaa', 6, p.w * 0.7, 3, 0.6, 0.35); bloom(p.x, p.y, '#7aff9a', 30, 0.5);
      for (let i = 0; i < 16; i++) add({ x: p.x + rnd(-p.w * 0.4, p.w * 0.4), y: p.y + rnd(-p.h * 0.1, p.h * 0.45), vy: rnd(-90, -40), wobble: 30, seed: Math.random() * 6, col: pick(['#9affb0', '#d8ffe0', '#7ae0ff']), size: rnd(2, 4.5), life: rnd(0.7, 1.1), fadeIn: 0.15 }); },
    death(p) { smoke(p.x, p.y, 7, ['#2a2230', '#3a3040', '#1a1620'], { alpha: 0.6, size: 18 });
      for (let i = 0; i < 12; i++) add({ x: p.x + rnd(-p.w * 0.4, p.w * 0.4), y: p.y + rnd(-p.h * 0.3, p.h * 0.3), vy: rnd(-60, -20), col: pick(['#8a8aa0', '#b0a8c0']), size: rnd(1.5, 3), life: rnd(0.6, 1), fadeIn: 0.1 }); },
  };
  PUFF.light = p => HIT.light(p, false);
  const BOLT = {
    phys: { head: '#fff6e0', trail: ['#ffe0b0', '#fff'], size: 5 },
    fire: { head: '#ffd27a', trail: ['#ff9a3d', '#ff6a2a', '#ffb84a'], size: 11, flames: true },
    frost: { head: '#e8f8ff', trail: ['#a8e4ff', '#ffffff'], size: 9 },
    light: { head: '#fff8d0', trail: ['#ffe27a', '#ffffff'], size: 10 },
    dark: { head: '#c070ff', trail: ['#7a3ad0', '#2a1640'], size: 10, smoky: true },
    nature: { head: '#c8f0a0', trail: ['#7ac85a'], size: 8 },
    mag: { head: '#e0e8ff', trail: ['#a8b8ff', '#ffffff'], size: 9 },
  };
  return {
    hit(el, kind, big) { if (!el) return; (HIT[kind] || HIT.mag)(where(el), big); },
    puff(el, kind) { if (!el) return; const p = where(el); (PUFF[kind] || PUFF.heal)(p); },
    // A spell or arrow flying from the caster to the target: a glowing head on an arc with a trail behind it.
    bolt(from, to, kind, dur) {
      if (!from || !to) return;
      const a = where(from), b = where(to), st = BOLT[kind] || BOLT.mag, T = Math.max(0.15, dur || 0.28), steps = 14;
      const arc = Math.min(40, Math.abs(b.x - a.x) * 0.15);
      for (let i = 0; i <= steps; i++) {
        const k = i / steps, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * arc;
        const d = k * T;
        add({ x, y, col: st.head, size: st.size * 1.5, life: 0.14 + d, delay: d, hard: true });
        add({ x, y, col: '#ffffff', size: st.size * 0.5, life: 0.1 + d, delay: d });
        add({ x, y, vx: rnd(-25, 25), vy: rnd(-25, 25), col: pick(st.trail), size: st.size * 0.7, grow: -0.3, life: 0.3 + d, delay: d, alpha: 0.8 });
        if (st.flames && i % 2) add({ x, y, vy: rnd(-60, -20), col: pick(['#ff9a3d', '#ff6a2a']), size: rnd(6, 10), base: 8, flicker: true, shrink: true, life: 0.35 + d, delay: d });
        if (st.smoky && i % 3 === 0) add({ x, y, col: '#1a0e28', size: 10, grow: 1.2, life: 0.6 + d, delay: d, alpha: 0.5, dark: true });
      }
    },
    // A caster gathering power: motes drawn in towards them, then a soft bloom.
    gather(el, kind) {
      if (!el) return;
      const p = where(el), col = (BOLT[kind] || BOLT.mag).head, tr = (BOLT[kind] || BOLT.mag).trail;
      for (let i = 0; i < 18; i++) { const ang = rnd(0, Math.PI * 2), r = rnd(40, 70);
        add({ x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r, vx: -Math.cos(ang) * r * 3.2, vy: -Math.sin(ang) * r * 3.2, col: pick(tr), size: rnd(2, 4), life: 0.3, streak: true, hard: true }); }
      add({ x: p.x, y: p.y, col, size: 26, grow: 0.5, life: 0.4, delay: 0.2, alpha: 0.8 });
    },
    surge() { const p = { x: w / 2, y: h * 0.55, w: w * 0.5, h: h * 0.3 };
      bloom(p.x, p.y, '#ffb84a', w * 0.25, 0.6); ring(p.x, p.y, '#ffd27a', 10, w * 0.6, 7, 0.7); ring(p.x, p.y, '#ff6a2a', 10, w * 0.45, 4, 0.8);
      sparks(p.x, p.y, 40, ['#fff0a0', '#ffb84a', '#ff6a2a'], 520, { life: 0.8, grav: 120 }); flames(p.x, p.y, 20, w * 0.25); },
    stop() { alive = false; c.remove(); },
  };
}

root.BFX = { paint, fx };
})(this);
