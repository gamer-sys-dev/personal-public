// A drawing pad with two layers: paint underneath, lines on top.
// Fill uses the lines as walls, so colouring stays inside them.
(function () {
'use strict';
const SIZE = 1024, INK = '#2b2230';

class Pad {
  constructor(host, opts) {
    opts = opts || {};
    this.opts = opts;
    this.tool = opts.tool || 'pen';
    this.color = opts.color || INK;
    this.size = opts.size || 2;
    this.sticker = '⭐';
    this.undoStack = [];
    this.hue = 0;
    this.penSeen = false;
    this.el = document.createElement('div');
    this.el.className = 'pad';
    this.guide = document.createElement('div');
    this.guide.className = 'guide';
    this.paint = this.layer(); this.lines = this.layer();
    this.stage = document.createElement('div');
    this.stage.className = 'stage';
    this.stage.append(this.guide, this.paint, this.lines);
    this.fit = document.createElement('button');
    this.fit.className = 'fit'; this.fit.textContent = '⤢ Zoom out'; this.fit.type = 'button';
    this.fit.addEventListener('click', () => this.zoom(1, 0, 0));
    this.el.append(this.stage, this.fit);
    this.z = { s: 1, x: 0, y: 0 };
    this.touches = new Map();
    host.appendChild(this.el);
    this.pc = this.paint.getContext('2d', { willReadFrequently: true });
    this.lc = this.lines.getContext('2d', { willReadFrequently: true });
    this.bind();
  }
  layer() { const c = document.createElement('canvas'); c.width = c.height = SIZE; return c; }
  widths() { return [6, 12, 24, 44][this.size] || 12; }

  pos(e) {
    const r = this.lines.getBoundingClientRect();
    return { x: (e.clientX - r.left) * SIZE / r.width, y: (e.clientY - r.top) * SIZE / r.height, p: e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5 };
  }
  bind() {
    const c = this.lines;
    c.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (e.pointerType === 'pen') this.penSeen = true;
      if (e.pointerType === 'touch') {
        if (this.penSeen) return; // resting hand while using a pencil
        this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { c.setPointerCapture(e.pointerId); } catch (_) {}
        if (this.touches.size === 2) { this.cancelStroke(); this.startGesture(); return; }
        if (this.touches.size > 2 || this.gesture) return;
      }
      if (this.active != null) return;
      this.active = e.pointerId;
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
      this.start(this.pos(e));
    });
    c.addEventListener('pointermove', e => {
      if (this.touches.has(e.pointerId)) {
        this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.gesture) { e.preventDefault(); this.moveGesture(); return; }
      }
      if (e.pointerId !== this.active) return;
      e.preventDefault();
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (list.length ? list : [e])) this.move(this.pos(ev));
    });
    const end = e => {
      this.touches.delete(e.pointerId);
      if (this.gesture) { if (!this.touches.size) this.gesture = null; return; }
      if (e.pointerId !== this.active) return;
      this.active = null; this.finish(e.type === 'pointerup');
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('contextmenu', e => e.preventDefault());
  }
  // two fingers: zoom and move around
  local(p) { const r = this.el.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; }
  startGesture() {
    const [a, b] = [...this.touches.values()].map(p => this.local(p));
    this.gesture = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, z: Object.assign({}, this.z) };
  }
  moveGesture() {
    if (this.touches.size < 2) return;
    const g = this.gesture, [a, b] = [...this.touches.values()].slice(0, 2).map(p => this.local(p));
    const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const s = Math.max(1, Math.min(5, g.z.s * d / g.d));
    const cx = (g.m.x - g.z.x) / g.z.s, cy = (g.m.y - g.z.y) / g.z.s;
    this.zoom(s, m.x - cx * s, m.y - cy * s);
  }
  zoom(s, x, y) {
    const W = this.el.clientWidth;
    x = Math.min(0, Math.max(W - W * s, x)); y = Math.min(0, Math.max(W - W * s, y));
    if (s < 1.03) { s = 1; x = 0; y = 0; }
    this.z = { s, x, y };
    this.stage.style.transform = s === 1 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
    this.fit.classList.toggle('on', s > 1);
  }
  cancelStroke() {
    if (this.active == null) return;
    this.active = null; this.pendingTap = null;
    if (this.drawing) {
      this.drawing = false;
      const s = this.undoStack.pop();
      if (s) { if (s.l) this.lc.putImageData(s.l, 0, 0); if (s.p) this.pc.putImageData(s.p, 0, 0); }
    }
  }

  snapshot(which) {
    const s = {};
    if (which.includes('l')) s.l = this.lc.getImageData(0, 0, SIZE, SIZE);
    if (which.includes('p')) s.p = this.pc.getImageData(0, 0, SIZE, SIZE);
    this.undoStack.push(s);
    if (this.undoStack.length > 10) this.undoStack.shift();
  }
  undo() {
    const s = this.undoStack.pop();
    if (!s) return false;
    if (s.l) this.lc.putImageData(s.l, 0, 0);
    if (s.p) this.pc.putImageData(s.p, 0, 0);
    this.changed();
    return true;
  }
  clear() { this.snapshot('lp'); this.lc.clearRect(0, 0, SIZE, SIZE); this.pc.clearRect(0, 0, SIZE, SIZE); this.changed(); }
  changed() { if (this.opts.onchange) this.opts.onchange(); }

  start(pt) {
    const t = this.tool;
    if (t === 'fill' || t === 'sticker') { this.pendingTap = pt; return; }
    this.snapshot(t === 'pen' ? 'l' : t === 'rubber' ? 'lp' : 'p');
    this.last = pt; this.mid = pt; this.drawing = true;
    this.dot(pt);
  }
  ctxFor() { return this.tool === 'pen' ? this.lc : this.pc; }
  w(pt) {
    const base = this.widths() * (this.tool === 'pen' ? 1 : 1.8);
    return pt.p === 0.5 ? base : base * (0.35 + pt.p * 1.2);
  }
  style(ctx) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (this.tool === 'rainbow') { this.hue = (this.hue + 3) % 360; ctx.strokeStyle = ctx.fillStyle = `hsl(${this.hue} 90% 62%)`; }
    else ctx.strokeStyle = ctx.fillStyle = this.color;
  }
  dot(pt) {
    if (this.tool === 'glitter') return this.sparkle(pt);
    const list = this.tool === 'rubber' ? [this.lc, this.pc] : [this.ctxFor()];
    for (const ctx of list) {
      ctx.save();
      if (this.tool === 'rubber') ctx.globalCompositeOperation = 'destination-out';
      this.style(ctx);
      ctx.beginPath(); ctx.arc(pt.x, pt.y, this.w(pt) / 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  move(pt) {
    if (!this.drawing) return;
    if (this.tool === 'glitter') { if (Math.hypot(pt.x - this.last.x, pt.y - this.last.y) > 10) { this.sparkle(pt); this.last = pt; } return; }
    const mid = { x: (this.last.x + pt.x) / 2, y: (this.last.y + pt.y) / 2, p: pt.p };
    const list = this.tool === 'rubber' ? [this.lc, this.pc] : [this.ctxFor()];
    for (const ctx of list) {
      ctx.save();
      if (this.tool === 'rubber') ctx.globalCompositeOperation = 'destination-out';
      this.style(ctx);
      ctx.lineWidth = this.w(pt);
      ctx.beginPath(); ctx.moveTo(this.mid.x, this.mid.y); ctx.quadraticCurveTo(this.last.x, this.last.y, mid.x, mid.y); ctx.stroke();
      ctx.restore();
    }
    this.last = pt; this.mid = mid;
  }
  finish(up) {
    const pt = this.pendingTap; this.pendingTap = null;
    if (pt && up) {
      if (this.tool === 'fill') { this.snapshot('p'); this.fill(pt.x, pt.y); }
      else { this.snapshot('l'); this.stamp(pt); }
      this.changed(); return;
    }
    if (this.drawing) { this.drawing = false; this.changed(); }
  }

  // Turn a photo of a pencil drawing into lines to colour in.
  // Adaptive threshold: a pixel is a line if it is darker than the paper around it.
  fromPhoto(img, strength) {
    const S = SIZE, t = document.createElement('canvas'); t.width = t.height = S;
    const x = t.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(S / w, S / h) * 0.96;
    const ix = (S - w * k) / 2, iy = (S - h * k) / 2, iw = w * k, ih = h * k, band = 14;
    x.drawImage(img, ix, iy, iw, ih);
    const d = x.getImageData(0, 0, S, S).data, N = S * S, L = new Float32Array(N);
    for (let i = 0; i < N; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    const W = S + 1, I = new Float64Array(W * W);
    for (let yy = 0; yy < S; yy++) { let row = 0; for (let xx = 0; xx < S; xx++) { row += L[yy * S + xx]; I[(yy + 1) * W + xx + 1] = I[yy * W + xx + 1] + row; } }
    const r = 22, c = [22, 14, 8][strength] || 14, on = new Uint8Array(N);
    for (let yy = 0; yy < S; yy++) {
      const y0 = Math.max(0, yy - r), y1 = Math.min(S, yy + r + 1);
      for (let xx = 0; xx < S; xx++) {
        const x0 = Math.max(0, xx - r), x1 = Math.min(S, xx + r + 1);
        const mean = (I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0]) / ((x1 - x0) * (y1 - y0));
        const v = L[yy * S + xx];
        if (v < mean - c && v < 225 && xx > ix + band && xx < ix + iw - band && yy > iy + band && yy < iy + ih - band) on[yy * S + xx] = 1;
      }
    }
    // drop specks, then thicken a little so the lines hold the fill
    const clean = new Uint8Array(N);
    for (let i = S + 1; i < N - S - 1; i++) {
      if (!on[i]) continue;
      const n = on[i - 1] + on[i + 1] + on[i - S] + on[i + S] + on[i - S - 1] + on[i - S + 1] + on[i + S - 1] + on[i + S + 1];
      if (n >= 2) clean[i] = 1;
    }
    const img2 = this.lc.createImageData(S, S), D = img2.data, [ir, ig, ib] = rgb(INK);
    for (let i = S; i < N - S; i++) {
      if (clean[i] || clean[i - 1] || clean[i + 1] || clean[i - S] || clean[i + S]) { const q = i * 4; D[q] = ir; D[q + 1] = ig; D[q + 2] = ib; D[q + 3] = 255; }
    }
    this.snapshot('l');
    this.lc.putImageData(img2, 0, 0);
    this.changed();
  }

  sparkle(pt) {
    const ctx = this.pc, r = this.widths() * 1.6;
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * r;
      const x = pt.x + Math.cos(a) * d, y = pt.y + Math.sin(a) * d, s = 2 + Math.random() * 4;
      ctx.fillStyle = Math.random() < 0.3 ? '#ffffff' : Math.random() < 0.5 ? this.color : lighten(this.color);
      ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
    }
    if (Math.random() < 0.35) starShape(ctx, pt.x + (Math.random() - 0.5) * r, pt.y + (Math.random() - 0.5) * r, 8 + Math.random() * 8, '#ffffff');
    ctx.restore();
  }
  stamp(pt) {
    const px = [70, 110, 160, 230][this.size] || 110;
    const ctx = this.lc;
    ctx.save();
    ctx.font = `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(this.sticker, pt.x, pt.y);
    ctx.restore();
  }

  // Flood fill on the paint layer, using the line layer as the walls.
  fill(x, y) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    const L = this.lc.getImageData(0, 0, SIZE, SIZE).data;
    const wall = new Uint8Array(SIZE * SIZE);
    for (let i = 0; i < wall.length; i++) wall[i] = L[i * 4 + 3] > 150 ? 1 : 0;
    const seed = y * SIZE + x;
    if (wall[seed]) return;
    const mask = new Uint8Array(SIZE * SIZE);
    const stack = new Int32Array(SIZE * SIZE);
    let sp = 0; stack[sp++] = seed; mask[seed] = 1;
    while (sp) {
      const i = stack[--sp], px = i % SIZE;
      if (px > 0 && !mask[i - 1] && !wall[i - 1]) { mask[i - 1] = 1; stack[sp++] = i - 1; }
      if (px < SIZE - 1 && !mask[i + 1] && !wall[i + 1]) { mask[i + 1] = 1; stack[sp++] = i + 1; }
      if (i >= SIZE && !mask[i - SIZE] && !wall[i - SIZE]) { mask[i - SIZE] = 1; stack[sp++] = i - SIZE; }
      if (i < SIZE * (SIZE - 1) && !mask[i + SIZE] && !wall[i + SIZE]) { mask[i + SIZE] = 1; stack[sp++] = i + SIZE; }
    }
    // grow the fill 3px under the lines so no white edge shows
    for (let pass = 0; pass < 3; pass++) {
      const add = [];
      for (let i = 0; i < mask.length; i++) {
        if (mask[i] || !wall[i]) continue;
        const px = i % SIZE;
        if ((px > 0 && mask[i - 1] === 1) || (px < SIZE - 1 && mask[i + 1] === 1) || (i >= SIZE && mask[i - SIZE] === 1) || (i < SIZE * (SIZE - 1) && mask[i + SIZE] === 1)) add.push(i);
      }
      for (const i of add) mask[i] = 1;
    }
    const img = this.pc.getImageData(0, 0, SIZE, SIZE), D = img.data;
    const [r, g, b] = rgb(this.color);
    for (let i = 0; i < mask.length; i++) if (mask[i]) { const k = i * 4; D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 255; }
    this.pc.putImageData(img, 0, 0);
  }

  // load lesson line art (array of path strings in a 400 box)
  drawPaths(paths) {
    const ctx = this.lc, k = SIZE / 400;
    ctx.save(); ctx.scale(k, k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = ctx.fillStyle = INK;
    for (const d of paths) {
      if (d[0] === '~') continue;
      if (d[0] === '*') { ctx.fillStyle = INK; ctx.fill(new Path2D(d.slice(1))); }
      else if (d[0] === '!') { ctx.fillStyle = '#fff'; ctx.fill(new Path2D(d.slice(1))); }
      else ctx.stroke(new Path2D(d));
    }
    ctx.restore();
  }
  loadImage(which, url) {
    return new Promise(res => {
      if (!url) return res();
      const im = new Image();
      im.onload = () => { (which === 'l' ? this.lc : this.pc).drawImage(im, 0, 0, SIZE, SIZE); res(); };
      im.onerror = () => res();
      im.src = url;
    });
  }
  isBlank() {
    const a = this.lc.getImageData(0, 0, SIZE, SIZE).data, b = this.pc.getImageData(0, 0, SIZE, SIZE).data;
    for (let i = 3; i < a.length; i += 64) if (a[i] || b[i]) return false;
    return true;
  }
  flat(size, type) {
    const c = document.createElement('canvas'); c.width = c.height = size || SIZE;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(this.paint, 0, 0, c.width, c.height); x.drawImage(this.lines, 0, 0, c.width, c.height);
    return c.toDataURL(type || 'image/png', 0.85);
  }
  data() { return { lines: this.lines.toDataURL('image/png'), paint: this.paint.toDataURL('image/png') }; }
}

function rgb(c) {
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  return [0, 0, 0];
}
function lighten(c) { const [r, g, b] = rgb(c); return `rgb(${(r + 255) >> 1},${(g + 255) >> 1},${(b + 255) >> 1})`; }
function starShape(ctx, x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}

window.Pad = Pad;
window.PAD_SIZE = SIZE;
})();
