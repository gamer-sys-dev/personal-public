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
    this.el.append(this.guide, this.paint, this.lines);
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
      if (e.pointerType === 'pen') this.penSeen = true;
      if (this.penSeen && e.pointerType === 'touch') return; // resting hand while using a pencil
      if (this.active != null) return;
      e.preventDefault();
      this.active = e.pointerId;
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
      this.start(this.pos(e));
    });
    c.addEventListener('pointermove', e => {
      if (e.pointerId !== this.active) return;
      e.preventDefault();
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (list.length ? list : [e])) this.move(this.pos(ev));
    });
    const end = e => { if (e.pointerId !== this.active) return; this.active = null; this.finish(); };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('contextmenu', e => e.preventDefault());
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
    if (t === 'fill') { this.snapshot('p'); this.fill(pt.x, pt.y); this.changed(); return; }
    if (t === 'sticker') { this.snapshot('l'); this.stamp(pt); this.changed(); return; }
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
  finish() { if (this.drawing) { this.drawing = false; this.changed(); } }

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
