// Ground Up: how each puzzle looks and feels. The board is 400 x 600 whatever the screen. The rules are in logic.js.
// make(lv, api) gives { draw(g, t, dt), down, move, up, snap, load, info }. api: push(state) for undo, win(clean), fail(why), snd, say.
(function (root) {
'use strict';
const L = root.L, P = root.PUZ = {}, W = 400, H = 600, TAU = Math.PI * 2;
const COL = ['#e5484d', '#3b82f0', '#f4b92f', '#2fb170', '#a066ea', '#f5802e', '#1fb8c8', '#ea62a8', '#8d6b4a'];
const lerp = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = f => 1 - (1 - f) * (1 - f);
const shade = (h, k) => { const n = parseInt(h.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
let g;
const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const box = (x, y, w, h, r, c) => { g.fillStyle = c; rr(x, y, w, h, r); g.fill(); };
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const text = (s, x, y, size, c, al, w) => { g.font = `${w || 700} ${size}px system-ui,-apple-system,sans-serif`; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
// a mark for each colour, so nothing depends on telling red from green
function mark(c, x, y, s, col) {
  g.fillStyle = col || 'rgba(255,255,255,.92)'; g.beginPath();
  const poly = (n, a, k) => { for (let i = 0; i < n * (k ? 2 : 1); i++) { const q = a + i * TAU / (n * (k ? 2 : 1)), r = k && i % 2 ? s * k : s; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } };
  if (c === 0) g.arc(x, y, s * .8, 0, TAU); else if (c === 1) poly(3, -Math.PI / 2); else if (c === 2) g.rect(x - s * .7, y - s * .7, s * 1.4, s * 1.4); else if (c === 3) poly(4, 0); else if (c === 4) poly(5, -Math.PI / 2, .45);
  else if (c === 5) { const a = s * .3, b = s * .9; g.rect(x - a, y - b, a * 2, b * 2); g.rect(x - b, y - a, b * 2, a * 2); } else if (c === 6) poly(6, 0); else if (c === 7) { g.arc(x, y, s * .85, 0, TAU); g.arc(x, y, s * .4, 0, TAU, true); } else { g.rect(x - s * .9, y - s * .35, s * 1.8, s * .7); }
  g.closePath(); g.fill();
}
const arrow = (x, y, a, s, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(s, 0); g.lineTo(0, -s * .8); g.lineTo(0, -s * .3); g.lineTo(-s * .9, -s * .3); g.lineTo(-s * .9, s * .3); g.lineTo(0, s * .3); g.lineTo(0, s * .8); g.closePath(); g.fill(); g.restore(); };
// one solid piece made of squares, with a lit top and a thick edge
function piece(cells, cs, col, lift) {
  const has = new Set(cells.map(c => c.join())), pad = 2, r = Math.min(9, cs * .2);
  const path = (dy, grow) => { g.beginPath(); for (const [x, y] of cells) { const R = has.has((x + 1) + ',' + y), D = has.has(x + ',' + (y + 1)), Lf = has.has((x - 1) + ',' + y), U = has.has(x + ',' + (y - 1)), x0 = x * cs + (Lf ? -1 : pad) - grow, x1 = (x + 1) * cs - (R ? -1 : pad) + grow, y0 = y * cs + (U ? -1 : pad) - grow, y1 = (y + 1) * cs - (D ? -1 : pad) + grow; g.roundRect(x0, y0 + dy, x1 - x0, y1 - y0, [Lf || U ? 0 : r, R || U ? 0 : r, R || D ? 0 : r, Lf || D ? 0 : r]); } };
  g.fillStyle = 'rgba(0,0,0,.28)'; path(lift ? 13 : 6, 0); g.fill();
  g.fillStyle = shade(col, -.38); path(3, 0); g.fill(); g.fillStyle = col; path(-1, 0); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; for (const [x, y] of cells) if (!has.has(x + ',' + (y - 1))) { const Lf = has.has((x - 1) + ',' + y), R = has.has((x + 1) + ',' + y); g.fillRect(x * cs + (Lf ? 0 : r), y * cs + pad + 1, cs - (Lf ? 0 : r) - (R ? 0 : r), 3); }
}
const mid = cells => { const cx = cells.reduce((s, c) => s + c[0] + .5, 0) / cells.length, cy = cells.reduce((s, c) => s + c[1] + .5, 0) / cells.length; return cells.map(c => [c[0] + .5, c[1] + .5]).sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy))[0]; };
const isRect = cells => (Math.max(...cells.map(c => c[0])) + 1) * (Math.max(...cells.map(c => c[1])) + 1) === cells.length;
const centre = cells => isRect(cells) ? [(Math.max(...cells.map(c => c[0])) + 1) / 2, (Math.max(...cells.map(c => c[1])) + 1) / 2] : mid(cells);

// ---------- 1 block gates ----------
P.gates = { name: 'Block gates', job: 'Clear the room', how: 'Slide each block out through the gate that matches it. Blocks with an arrow only slide that way.',
  make(lv, api) {
    let pos = L.gates.start(lv), moves = 0, sel = null; const cs = Math.min(340 / lv.w, 480 / lv.h), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, out = [];
    const vis = pos.map(p => p.slice());
    const go = (i, k) => { // walk the drawn block along open floor, never through another
      const R = sel.reach, from = sel.cur.join(), q = [from], back = { [from]: null };
      while (q.length && back[k] === undefined) { const c = q.shift(), [x, y] = c.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (R.has(n) && back[n] === undefined) { back[n] = c; q.push(n); } } }
      const path = []; for (let c = k; c && c !== from; c = back[c]) path.unshift(c.split(',').map(Number)); sel.path.push(...path); sel.cur = k.split(',').map(Number);
    };
    const finish = r => { const i = sel.i; out.push({ i, x: r.x, y: r.y, g: r.exit, path: sel.path, t: 0 }); api.push(sel.snap); pos[i] = null; sel = null; moves++; api.snd('out'); check(); };
    const check = () => { if (pos.every(p => !p)) api.win(moves <= lv.par + 1); else if (moves >= lv.lim) api.fail('Out of moves.'); };
    const step = (v, path, dt) => { let d = dt * 26; while (d > 0 && path.length) { const [x, y] = path[0], q = Math.hypot(x - v[0], y - v[1]); if (q <= d) { v[0] = x; v[1] = y; path.shift(); d -= q; } else { v[0] += (x - v[0]) / q * d; v[1] += (y - v[1]) / q * d; d = 0; } } };
    const drawB = (i, x, y, lift) => { const b = lv.blocks[i]; g.save(); g.translate(bx + x * cs, by + y * cs - (lift ? 4 : 0)); piece(b.cells, cs, COL[b.c], lift); const [mx, my] = centre(b.cells); if (b.d) for (const s of [-1, 1]) arrow((mx + (b.d === 'h' ? s * .52 : 0)) * cs, (my + (b.d === 'v' ? s * .52 : 0)) * cs, (b.d === 'h' ? 0 : Math.PI / 2) + (s < 0 ? Math.PI : 0), cs * .17, 'rgba(255,255,255,.95)'); mark(b.c, mx * cs, my * cs, cs * .17); g.restore(); };
    return {
      snap: () => ({ pos: pos.map(p => p && p.slice()), moves }), load(s) { pos = s.pos.map(p => p && p.slice()); moves = s.moves; sel = null; out.length = 0; pos.forEach((p, i) => { if (p) vis[i] = p.slice(); }); },
      info: () => `Moves ${moves} of ${lv.lim} \u00b7 clean in ${lv.par + 1}`,
      at: (i, x, y) => { const m = mid(lv.blocks[i].cells); return [bx + (x + m[0]) * cs, by + (y + m[1]) * cs]; },
      down(x, y) { const X = Math.floor((x - bx) / cs), Y = Math.floor((y - by) / cs); if (X < 0 || Y < 0 || X >= lv.w || Y >= lv.h) return; const i = L.gates.grid(lv, pos)[Y * lv.w + X]; if (i < 0 || i === 99) return;
        sel = { i, reach: L.gates.reach(lv, pos, i), cur: pos[i].slice(), path: [], ox: (x - bx) / cs - pos[i][0], oy: (y - by) / cs - pos[i][1], snap: this.snap() }; vis[i] = pos[i].slice(); api.snd('pick'); const r = sel.reach.get(sel.cur.join()); if (r.exit) finish(r); },
      move(x, y) { if (!sel) return; const fx = (x - bx) / cs - sel.ox, fy = (y - by) / cs - sel.oy; let b = null, bd = 1e9; for (const [k, r] of sel.reach) { const d = Math.hypot(r.x - fx, r.y - fy) + (k === sel.cur.join() ? -.12 : 0); if (d < bd) { bd = d; b = [k, r]; } }
        if (b[0] !== sel.cur.join()) { go(sel.i, b[0]); api.snd('tick'); if (b[1].exit) finish(b[1]); } },
      up() { if (!sel) return; const { i, cur, path, snap } = sel; if (cur.join() !== pos[i].join()) { api.push(snap); pos[i] = cur; moves++; vis[i].path = path; sel = null; api.snd('drop'); check(); } else { vis[i].path = path; sel = null; } },
      draw(ctx, t, dt) { g = ctx;
        box(bx - 18, by - 14, cs * lv.w + 36, cs * lv.h + 36, 16, 'rgba(0,0,0,.35)'); box(bx - 18, by - 18, cs * lv.w + 36, cs * lv.h + 36, 16, '#d8c3a0'); box(bx - 3, by - 3, cs * lv.w + 6, cs * lv.h + 6, 6, '#4a3f38');
        for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) box(bx + x * cs + 1.5, by + y * cs + 1.5, cs - 3, cs - 3, 5, (x + y) % 2 ? '#5d5048' : '#625549');
        for (const [x, y] of lv.walls) { box(bx + x * cs + 1, by + y * cs + 1, cs - 2, cs - 2, 4, '#d8c3a0'); g.strokeStyle = '#b89f78'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + x * cs + 6, by + y * cs + 6); g.lineTo(bx + (x + 1) * cs - 6, by + (y + 1) * cs - 6); g.moveTo(bx + (x + 1) * cs - 6, by + y * cs + 6); g.lineTo(bx + x * cs + 6, by + (y + 1) * cs - 6); g.stroke(); }
        for (const q of lv.gates) { const v = q.side === 't' || q.side === 'b', x = v ? bx + q.at * cs : q.side === 'l' ? bx - 20 : bx + lv.w * cs, y = v ? (q.side === 't' ? by - 20 : by + lv.h * cs) : by + q.at * cs, w = v ? q.len * cs : 20, h = v ? 20 : q.len * cs; box(x, y, w, h, 5, shade(COL[q.c], -.3)); box(x + 1.5, y + 1.5, w - 3, h - 5, 4, COL[q.c]); mark(q.c, x + w / 2, y + h / 2 - 1, 6); if (q.len > 1) for (const s of [-1, 1]) arrow(x + w / 2 + (v ? s * Math.min(cs * .6, w / 2 - 12) : 0), y + h / 2 - 1 + (v ? 0 : s * Math.min(cs * .6, h / 2 - 12)), { t: -Math.PI / 2, b: Math.PI / 2, l: Math.PI, r: 0 }[q.side], 6, 'rgba(255,255,255,.8)'); }
        pos.forEach((p, i) => { if (!p || (sel && sel.i === i)) return; if (vis[i].path && vis[i].path.length) step(vis[i], vis[i].path, dt); else { vis[i][0] = p[0]; vis[i][1] = p[1]; } drawB(i, vis[i][0], vis[i][1]); });
        for (const o of out) { if (o.path.length) { step(vis[o.i], o.path, dt); drawB(o.i, vis[o.i][0], vis[o.i][1], 1); continue; } o.t += dt * 3; const d = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[o.g.side], f = o.t * o.t * 3.2; g.save(); g.beginPath(); g.rect(bx - 16, by - 16, cs * lv.w + 32, cs * lv.h + 32); g.clip(); g.globalAlpha = clamp(1.4 - o.t, 0, 1); drawB(o.i, o.x + d[0] * f, o.y + d[1] * f); g.restore(); }
        for (let k = out.length; k--;) if (out[k].t > 1) out.splice(k, 1);
        if (sel) { step(vis[sel.i], sel.path, dt); drawB(sel.i, vis[sel.i][0], vis[sel.i][1], 1); }
      } };
  } };

// ---------- 2 car park jam ----------
P.cars = { name: 'Car park jam', job: 'Clear the yard', how: 'Tap a car to drive it out. It parks at the kerb until its driver is first in line. Don\u2019t fill the kerb.',
  make(lv, api) {
    let S = L.cars.start(lv), undone = 0; const cs = Math.min(360 / lv.w, 430 / lv.h), bx = (W - cs * lv.w) / 2, by = 150 + (438 - cs * lv.h) / 2, sw = Math.min(74, 330 / lv.kerb);
    const home = i => { const c = lv.cars[i], q = L.cars.cells(c), e = q[q.length - 1]; return [bx + (c.x + e[0] + 1) / 2 * cs, by + (c.y + e[1] + 1) / 2 * cs, (c.dir - 1) * Math.PI / 2]; };
    const slot = k => [W / 2 + (k - (lv.kerb - 1) / 2) * sw, 110, 0], vis = lv.cars.map((_, i) => ({ p: home(i), way: [], bump: 0, k: 1 }));
    const near = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
    let qv = 0, flash = null;
    return {
      snap: () => ({ S }), load(s) { S = s.S; undone++; qv = S.q; vis.forEach((v, i) => { v.way = []; v.off = 0; v.p = S.gone[i] ? (S.kerb.includes(i) ? slot(S.kerb.indexOf(i)) : [-80, 110, 0]) : home(i); v.k = S.gone[i] ? .75 : 1; }); },
      info: () => `${lv.queue.length - S.q} drivers waiting \u00b7 ${undone ? 'undo used' : 'clean if you don\u2019t undo'}`,
      at: i => home(i),
      down(x, y) {
        const X = Math.floor((x - bx) / cs), Y = Math.floor((y - by) / cs), i = lv.cars.findIndex((c, i) => !S.gone[i] && L.cars.cells(c).some(q => q[0] === X && q[1] === Y)); if (i < 0) return;
        const b = L.cars.block(lv, S, i), c = lv.cars[i], v = vis[i]; if (b >= 0) { v.bump = 1; flash = { i: b, t: 1 }; api.snd('no'); return; }
        api.push(this.snap()); const old = S.kerb.length; S = L.cars.send(lv, S, i); api.snd('car');
        const ex = [0, 1, 0, -1][c.dir], ey = [-1, 0, 1, 0][c.dir], a = v.p[2], o = [ex ? (ex > 0 ? W + 40 : -40) : v.p[0], ey ? (ey > 0 ? H + 40 : by - 26) : v.p[1], a]; v.way = [o]; if (ey > 0) v.way.push([W + 40, H + 40, 0], [W + 40, 110, 0]); else if (ex) v.way.push([o[0], 110, a]); v.way.push([...slot(old), 1]);
        for (const j of S.left) vis[j].off = 1;
        if (L.cars.won(lv, S)) api.win(!undone, .9); else if (L.cars.stuck(lv, S)) api.fail('The kerb\u2019s full and nobody can get in.', .8);
      }, move() {}, up() {},
      draw(ctx, t, dt) { g = ctx;
        // the line of drivers, first on the left
        qv += (S.q - qv) * Math.min(1, dt * 6); text('NEXT', 30, 40, 11, '#ffd23f', 'center', 800);
        for (let k = S.q; k < Math.min(lv.queue.length, S.q + 11); k++) { const x = 66 + (k - qv) * 32, c = COL[lv.queue[k]]; if (x > 392) break; g.globalAlpha = clamp((400 - x) / 40, 0, 1); disc(x, 58, 9, 'rgba(0,0,0,.2)'); box(x - 10, 38, 20, 22, 8, c); disc(x, 30, 8, '#e8b98f'); g.fillStyle = shade(c, -.35); g.beginPath(); g.arc(x, 29, 8.5, Math.PI, 0); g.fill(); mark(lv.queue[k], x, 49, 5); g.globalAlpha = 1; }
        box(20, 82, 360, 56, 10, '#2c3338'); for (let k = 0; k < lv.kerb; k++) { const [x, y] = slot(k); g.strokeStyle = S.kerb.length >= lv.kerb - 1 && k >= S.kerb.length ? '#ff8a5c' : 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([6, 5]); rr(x - sw / 2 + 4, y - 21, sw - 8, 42, 6); g.stroke(); g.setLineDash([]); }
        box(bx - 8, by - 8, cs * lv.w + 16, cs * lv.h + 16, 10, '#3b444a'); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (let x = 1; x < lv.w; x++) { g.beginPath(); g.moveTo(bx + x * cs, by); g.lineTo(bx + x * cs, by + lv.h * cs); g.stroke(); } for (let y = 1; y < lv.h; y++) { g.beginPath(); g.moveTo(bx, by + y * cs); g.lineTo(bx + lv.w * cs, by + y * cs); g.stroke(); }
        if (flash && (flash.t -= dt * 2) <= 0) flash = null;
        lv.cars.map((_, i) => i).sort((a, b) => S.gone[a] - S.gone[b]).forEach(i => { const v = vis[i], c = lv.cars[i];
          if (S.gone[i] && !v.way.length) { const k = S.kerb.indexOf(i); if (k >= 0) v.way = [slot(k)]; else if (v.off === 1) { v.way = [[-90, 110, 0]]; v.off = 2; } else return; }
          let d = dt * (v.off === 2 ? 620 : 1150); while (d > 0 && v.way.length) { const w = v.way[0], q = Math.hypot(w[0] - v.p[0], w[1] - v.p[1]); if (q > 2) v.p[2] += near(v.p[2], v.way.length > 1 || v.off === 2 ? (v.off === 2 ? 0 : Math.atan2(w[1] - v.p[1], w[0] - v.p[0])) : 0) * Math.min(1, dt * 16); if (q <= d) { v.p[0] = w[0]; v.p[1] = w[1]; v.way.shift(); d -= q; if (!v.way.length) v.p[2] = 0; } else { v.p[0] += (w[0] - v.p[0]) / q * d; v.p[1] += (w[1] - v.p[1]) / q * d; d = 0; } }
          if (S.gone[i]) v.k = lerp(v.k, Math.min(1, (sw - 14) / (c.len * cs)), Math.min(1, dt * 8)); let [x, y, a] = v.p; if (v.bump > 0) { v.bump -= dt * 4; const b = Math.sin(clamp(v.bump, 0, 1) * Math.PI) * 6; x += Math.cos(a) * b; y += Math.sin(a) * b; }
          g.save(); g.translate(x, y); g.rotate(a); g.scale(v.k, v.k); const l = c.len * cs - 8, w = Math.min(cs - 9, 40), k = COL[c.c];
          box(-l / 2 + 2, -w / 2 + 4, l, w, 9, 'rgba(0,0,0,.3)'); for (const s of [-1, 1]) for (const e of [-.3, .3]) box(l * e - 5, s * w / 2 - 3, 11, 6, 2, '#15181a'); box(-l / 2, -w / 2, l, w, 9, flash && flash.i === i ? shade(k, .45) : k); box(-l / 2, w / 2 - 5, l, 5, 4, shade(k, -.25));
          box(l * .12, -w / 2 + 4, l * .16, w - 8, 4, '#1f2a33'); if (c.len === 3) { box(-l / 2 + 4, -w / 2 + 3, l * .56, w - 6, 4, shade(k, .25)); mark(c.c, -l * .2, 0, w * .24, 'rgba(0,0,0,.55)'); } else { box(-l / 2 + l * .12, -w / 2 + 4, l * .1, w - 8, 3, '#1f2a33'); mark(c.c, -l * .07, 0, w * .22); }
          for (const s of [-1, 1]) disc(l / 2 - 3, s * (w / 2 - 6), 3, '#fff3b8'); arrow(l * .38, 0, 0, 5, 'rgba(255,255,255,.95)'); g.restore(); });
      } };
  } };

// ---------- 3 load the van ----------
const BLANKET = ['#d9795d', '#5b93c7', '#e0b04c', '#6fae7f', '#a98bd0', '#d889a8', '#58b0ad', '#b58c62', '#8b99a8'];
P.van = { name: 'Load the van', job: 'Moving day', how: 'Fit everything into the van with no gaps.',
  make(lv, api) {
    let put = lv.pieces.map(() => null), rot = lv.pieces.map(() => 0), moves = 0, d = null; const cs = Math.min(310 / lv.w, 330 / lv.h, 62), bx = (W - cs * lv.w) / 2, by = 24 + (340 - cs * lv.h) / 2, n = lv.pieces.length, cols = n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols);
    const cells = i => L.van.turn(lv.pieces[i].cells, rot[i]), slot = i => [(W - 16) / cols * (i % cols + .5) + 8, 392 + 200 / rows * ((i / cols | 0) + .5)], ts = i => Math.min(26, ((W - 16) / cols - 8) / 5, (200 / rows - 8) / 4.2), dim = c => [Math.max(...c.map(p => p[0])) + 1, Math.max(...c.map(p => p[1])) + 1];
    const spot = () => { const c = cells(d.i), [w, h] = dim(c), x = Math.round((d.x - bx) / cs - w / 2), y = Math.round((d.y - by) / cs - h / 2); return L.van.fits(lv, put, d.i, x, y, rot[d.i]) ? [x, y, rot[d.i]] : null; };
    const pc = (i, x, y, s, lift) => { const c = cells(i); g.save(); g.translate(x, y); piece(c, s, BLANKET[i % 9], lift); const [mx, my] = mid(c); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = s * .1; g.strokeRect((mx - .22) * s, (my - .22) * s, s * .44, s * .44); g.restore(); };
    return {
      snap: () => ({ put: put.slice(), rot: rot.slice(), moves }), load(s) { put = s.put.slice(); rot = s.rot.slice(); moves = s.moves; d = null; },
      info: () => `${lv.rot ? 'Tap a piece to turn it \u00b7 ' : ''}Moves ${moves} \u00b7 clean in ${n + 3}`, slot, board: (i, x, y, r) => { const [w, h] = dim(L.van.turn(lv.pieces[i].cells, r)); return [bx + (x + w / 2) * cs, by + (y + h / 2) * cs + 34]; },
      down(x, y) { const X = (x - bx) / cs, Y = (y - by) / cs; let i = put.findIndex((p, i) => p && cells(i).some(([a, b]) => Math.floor(X) === a + p[0] && Math.floor(Y) === b + p[1])); const on = i >= 0; if (!on) { let bd = 1e9; put.forEach((p, k) => { if (p) return; const [sx, sy] = slot(k), q = Math.max(Math.abs(sx - x) / (W / cols), Math.abs(sy - y) / (200 / rows)); if (q < .55 && q < bd) { bd = q; i = k; } }); } if (i < 0) return;
        d = { i, x, y: y - 34, sx: x, sy: y, drag: 0, was: put[i], snap: this.snap() }; api.snd('pick'); },
      move(x, y) { if (!d) return; if (!d.drag && Math.hypot(x - d.sx, y - d.sy) < 8) return; if (!d.drag) { d.drag = 1; put[d.i] = null; } d.x = x; d.y = y - 34; },
      up() { if (!d) return; const { i, was, snap } = d;
        if (!d.drag) { if (lv.rot) { api.push(snap); rot[i] = (rot[i] + 1) % 4; if (was) put[i] = L.van.fits(lv, put, i, was[0], was[1], rot[i]) ? [was[0], was[1], rot[i]] : null; api.snd('tick'); } }
        else { const s = spot(); if (s || was) api.push(snap); put[i] = s; if (s) { moves++; api.snd('drop'); } }
        d = null; if (L.van.won(put)) api.win(moves <= n + 3); },
      draw(ctx, t) { g = ctx; const w = cs * lv.w, h = cs * lv.h;
        box(bx - 22, by - 16, w + 44, h + 40, 18, 'rgba(0,0,0,.3)'); box(bx - 22, by - 20, w + 44, h + 38, 18, '#f1f3f2'); box(bx - 22, by + h * .45, w + 44, 8, 0, '#ff8a2b'); for (const s of [0, 1]) { box(s ? bx + w + 9 : bx - 19, by + h - 18, 10, 24, 3, '#e5484d'); }
        box(bx + w * .12, by + h + 12, w * .16, 14, 4, '#1b1f22'); box(bx + w * .72, by + h + 12, w * .16, 14, 4, '#1b1f22'); box(bx - 5, by - 5, w + 10, h + 10, 6, '#3d3a37');
        for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) { const no = lv.no.some(p => p[0] === x && p[1] === y); box(bx + x * cs + 1, by + y * cs + 1, cs - 2, cs - 2, 4, no ? '#c9cfcd' : '#57524d'); if (no) disc(bx + (x + .5) * cs, by + (y + .5) * cs, cs * .26, '#8d9694'); }
        box(8, 386, W - 16, 208, 14, 'rgba(0,0,0,.2)');
        put.forEach((p, i) => { if (p) pc(i, bx + p[0] * cs, by + p[1] * cs, cs); else if (!d || d.i !== i || !d.drag) { const s = ts(i), [a, b] = dim(cells(i)), [x, y] = slot(i); pc(i, x - a * s / 2, y - b * s / 2, s); } });
        if (d && d.drag) { const s = spot(), c = cells(d.i), [a, b] = dim(c); if (s) { g.fillStyle = 'rgba(255,255,255,.35)'; for (const [q, r] of c) g.fillRect(bx + (q + s[0]) * cs + 1, by + (r + s[1]) * cs + 1, cs - 2, cs - 2); } pc(d.i, d.x - a * cs / 2, d.y - b * cs / 2, cs, 1); }
      } };
  } };

// ---------- 4 screws and planks ----------
const WOOD = ['#c98f55', '#b57a45', '#d9a86c', '#a8683a', '#c79f72'];
function screwHead(x, y, r, c, k) { disc(x + 1, y + 2, r, 'rgba(0,0,0,.35)'); disc(x, y, r, shade(COL[c], -.3)); disc(x, y - 1, r - 1.5, COL[c]); mark(c, x, y - 1, r * .52, k || 'rgba(255,255,255,.95)'); }
P.screws = { name: 'Screws and planks', job: 'Strip it out', how: 'Tap a screw to undo it. Matching ones go in the toolbox, the rest need a spare hole. Planks fall once their screws are out.',
  make(lv, api) {
    let S = L.screws.start(lv), V = S, undone = 0, ev = [], fly = [], fall = [], gone = lv.planks.map(() => 0), wob = {}, done = 0;
    const bxy = b => [118 + b * 164, 42], hole = (b, n) => [bxy(b)[0] - 34 + n * 34, 44], sp = k => [W / 2 + (k - (lv.spare - 1) / 2) * 46, 140], { SR, PW } = L.screws;
    const copy = s => ({ out: s.out.slice(), spare: s.spare.slice(), box: s.box.map(b => b && { ...b }), next: s.next });
    const apply = e => { V = copy(V); if (e[0] === 'box') { const k = V.spare.indexOf(e[1]); if (k >= 0) V.spare.splice(k, 1); V.box[e[2]].n++; api.snd('tick'); } else if (e[0] === 'spare') V.spare.push(e[1]); else { fall.push({ box: e[1], c: V.box[e[1]].c, t: 0 }); V.box[e[1]] = V.next < lv.boxes.length ? { c: lv.boxes[V.next++], n: 0 } : null; api.snd('drop'); } };
    const flush = () => { while (ev.length) apply(ev.shift().e); fly = []; };
    return {
      snap: () => ({ S }), load(s) { S = s.S; ev = []; fly = []; fall = []; V = copy(S); undone++; gone = lv.planks.map((_, p) => L.screws.up(lv, S, p) ? 0 : 1); },
      info: () => `${S.out.filter(o => !o).length} screws left \u00b7 ${undone ? 'undo used' : 'clean if you don\u2019t undo'}`, at: i => [lv.screws[i].x, lv.screws[i].y],
      down(x, y) { flush(); let i = -1, bd = 26; lv.screws.forEach((s, k) => { if (S.out[k]) return; const q = Math.hypot(s.x - x, s.y - y) + (L.screws.under(lv, S, k) >= 0 ? 8 : 0); if (q < bd) { bd = q; i = k; } }); if (i < 0) return;
        const u = L.screws.under(lv, S, i); if (u >= 0) { wob[u] = 1; api.snd('no'); api.say('There\u2019s a plank over that one'); return; } if (!L.screws.can(lv, S, i)) { api.snd('no'); api.say('No spare holes left'); return; }
        api.push(this.snap()); V = copy(S); S = L.screws.undo1(lv, S, i); V.out[i] = 1; api.snd('screw'); let at = 0; const from = {}; from[i] = [lv.screws[i].x, lv.screws[i].y];
        for (const e of S.log) { if (e[0] === 'full') { ev.push({ e, at: at += .16 }); continue; } const a = from[e[1]] || sp(V.spare.indexOf(e[1])), b = e[0] === 'box' ? hole(e[2], e[3]) : sp(e[2]); fly.push({ i: e[1], a, b, t: -at }); ev.push({ e, at: at += .24 }); }
        const p = lv.screws[i].p; if (!L.screws.up(lv, S, p)) { gone[p] = 1; fall.push({ p, t: 0, v: Math.random() - .5 }); }
        if (L.screws.won(S)) api.win(!undone, at + .5); else if (L.screws.stuck(lv, S)) api.fail('No spare holes left, and nothing fits the toolboxes.', at + .3); }, move() {}, up() {},
      draw(ctx, t, dt) { g = ctx; ev.forEach(e => { e.at -= dt; }); while (ev.length && ev[0].at <= 0) apply(ev.shift().e);
        const tb = (x, y, c, n, al) => { g.globalAlpha = al; box(x - 14, y - 39, 28, 14, 5, shade(COL[c], -.45)); box(x - 9, y - 35, 18, 12, 3, '#1c3c40'); box(x - 60, y - 24, 120, 52, 9, shade(COL[c], -.35)); box(x - 60, y - 26, 120, 48, 9, COL[c]); for (let k = 0; k < 3; k++) { const hx = x - 34 + k * 34; disc(hx, y + 2, 13, shade(COL[c], -.5)); if (k < n) screwHead(hx, y + 2, 11, c); else mark(c, hx, y + 2, 5, 'rgba(255,255,255,.3)'); } g.globalAlpha = 1; };
        for (let b = 0; b < lv.open; b++) { const [x, y] = bxy(b); if (V.box[b]) tb(x, y, V.box[b].c, V.box[b].n, 1); else { g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([5, 5]); g.lineWidth = 2; rr(x - 60, y - 26, 120, 50, 9); g.stroke(); g.setLineDash([]); } }
        const more = lv.boxes.slice(V.next); if (more.length) { text('NEXT', 34, 92, 10, '#ffd23f', 'center', 800); more.slice(0, 9).forEach((c, k) => { box(56 + k * 27, 84, 22, 16, 4, COL[c]); mark(c, 67 + k * 27, 92, 5); }); }
        text('SPARE', 34, 140, 10, '#ffd23f', 'center', 800); for (let k = 0; k < lv.spare; k++) { const [x, y] = sp(k); disc(x, y, 15, '#122b2e'); g.strokeStyle = V.spare.length >= lv.spare - 1 && k >= V.spare.length ? '#ff8a5c' : 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.stroke(); if (k < V.spare.length && !fly.some(f => f.i === V.spare[k] && f.t >= 0)) screwHead(x, y, SR, lv.screws[V.spare[k]].c); }
        box(14, 172, 372, 420, 14, 'rgba(0,0,0,.3)'); box(14, 169, 372, 420, 14, '#6d5a4a'); g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = 200; y < 585; y += 34) g.fillRect(16, y, 368, 2);
        const plank = (p, i) => { box(-p.len / 2 + 3, -PW + 6, p.len, PW * 2, 9, 'rgba(0,0,0,.3)'); box(-p.len / 2, -PW + 2, p.len, PW * 2, 9, shade(WOOD[p.c], -.35)); box(-p.len / 2, -PW, p.len, PW * 2 - 2, 9, WOOD[p.c]); g.strokeStyle = shade(WOOD[p.c], -.16); g.lineWidth = 1.2; for (const q of [-7, 1, 8]) { g.beginPath(); g.moveTo(-p.len / 2 + 9, q); g.bezierCurveTo(-p.len / 6, q + 3, p.len / 6, q - 3, p.len / 2 - 9, q); g.stroke(); } };
        lv.planks.forEach((p, i) => { if (gone[i]) return; let w = 0; if (wob[i] > 0) { wob[i] -= dt * 3; w = Math.sin(wob[i] * 22) * .03 * wob[i]; } g.save(); g.translate(p.x, p.y); g.rotate(p.a + w); plank(p, i); g.restore(); lv.screws.forEach((s, k) => { if (s.p === i && !S.out[k]) screwHead(s.x, s.y, SR, s.c); }); });
        // covered screws show through as a ring, so nothing is a guess
        lv.screws.forEach((s, k) => { if (!S.out[k] && L.screws.under(lv, S, k) >= 0) { g.globalAlpha = .85; g.strokeStyle = COL[s.c]; g.lineWidth = 2.5; g.setLineDash([4, 3]); g.beginPath(); g.arc(s.x, s.y, SR - 1, 0, TAU); g.stroke(); g.setLineDash([]); mark(s.c, s.x, s.y, 4.5, COL[s.c]); g.globalAlpha = 1; } });
        for (const f of fall) { f.t += dt * (f.box == null ? 1.5 : 2.6); if (f.box == null) { const p = lv.planks[f.p]; g.save(); g.globalAlpha = clamp(1.3 - f.t, 0, 1); g.translate(p.x + f.v * 60 * f.t, p.y + f.t * f.t * 520); g.rotate(p.a + f.v * 2.4 * f.t); plank(p); g.restore(); } else { const [x, y] = bxy(f.box); tb(x, y - f.t * 90, f.c, 3, clamp(1 - f.t, 0, 1)); } } fall = fall.filter(f => f.t < 1.3);
        for (const f of fly) { f.t += dt; const q = ease(clamp(f.t / .22, 0, 1)); if (f.t >= 0) screwHead(lerp(f.a[0], f.b[0], q), lerp(f.a[1], f.b[1], q) - Math.sin(q * Math.PI) * 26, SR + Math.sin(q * Math.PI) * 3, lv.screws[f.i].c); } fly = fly.filter(f => f.t < .24);
      } };
  } };

// ---------- 5 pipe turn ----------
P.pipes = { name: 'Pipe turn', job: 'Get the water on', how: 'Tap a pipe to turn it. Join every pipe up with no open ends. Hot and cold mustn\u2019t mix.',
  make(lv, api) {
    let m = lv.m.slice(), moves = 0, F = L.pipes.flow(lv, m), lvl = m.map(() => 0); const clean = Math.ceil(lv.par * 1.25), cs = Math.min(372 / lv.w, 560 / lv.h, 84), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, an = m.map(() => 0), WET = ['#8a969b', '#39a7f2', '#f0593e', '#a066ea'];
    return {
      snap: () => ({ m: m.slice(), moves }), load(s) { m = s.m.slice(); moves = s.moves; F = L.pipes.flow(lv, m); }, info: () => `Turns ${moves} \u00b7 clean in ${clean}`, at: i => [bx + (i % lv.w + .5) * cs, by + ((i / lv.w | 0) + .5) * cs],
      down(x, y) { const X = Math.floor((x - bx) / cs), Y = Math.floor((y - by) / cs); if (X < 0 || Y < 0 || X >= lv.w || Y >= lv.h) return; const i = Y * lv.w + X; api.push(this.snap()); m[i] = L.pipes.turn(m[i]); an[i] = Math.max(-Math.PI, an[i] - Math.PI / 2); moves++; F = L.pipes.flow(lv, m); api.snd('tick'); if (F.won) { api.snd('water'); api.win(moves <= clean, .6); } }, move() {}, up() {},
      draw(ctx, t, dt) { g = ctx; box(bx - 10, by - 10, cs * lv.w + 20, cs * lv.h + 20, 12, 'rgba(0,0,0,.28)');
        for (let i = 0; i < m.length; i++) { const x = bx + (i % lv.w) * cs, y = by + (i / lv.w | 0) * cs; box(x + 1, y + 1, cs - 2, cs - 2, 5, (i % lv.w + (i / lv.w | 0)) % 2 ? '#2d4a4e' : '#315054'); }
        for (let i = 0; i < m.length; i++) { an[i] *= Math.max(0, 1 - dt * 18); const x = bx + (i % lv.w + .5) * cs, y = by + ((i / lv.w | 0) + .5) * cs, wet = F.wet[i], src = lv.src.find(s => s[0] === i), leaf = [1, 2, 4, 8].includes(m[i]) && !src;
          g.save(); g.translate(x, y); g.rotate(an[i]); g.lineCap = 'butt';
          for (const [w, c] of [[cs * .36, '#152a2d'], [cs * .29, wet ? shade(WET[wet], -.2) : '#6f7c81'], [cs * .15, WET[wet]]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; for (let d = 0; d < 4; d++) if (m[i] & (1 << d)) { g.save(); g.rotate(d * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -cs / 2); g.stroke(); g.restore(); } disc(0, 0, w / 2, c); }
          for (let d = 0; d < 4; d++) if (m[i] & (1 << d)) { g.save(); g.rotate(d * Math.PI / 2); box(-cs * .2, -cs / 2 + 1, cs * .4, cs * .09, 2, '#c9d0d2'); g.restore(); } g.restore();
          if (src) { const c = lv.src.length > 1 ? WET[src[1] + 1] : WET[1]; disc(x, y, cs * .3, '#152a2d'); disc(x, y, cs * .27, c); g.strokeStyle = '#fff'; g.lineWidth = cs * .06; g.beginPath(); g.arc(x, y, cs * .16, 0, TAU); for (let a = 0; a < 3; a++) { g.moveTo(x - Math.cos(a * 1.047 + t * .4) * cs * .16, y - Math.sin(a * 1.047 + t * .4) * cs * .16); g.lineTo(x + Math.cos(a * 1.047 + t * .4) * cs * .16, y + Math.sin(a * 1.047 + t * .4) * cs * .16); } g.stroke(); }
          else if (leaf) { const e = lv.end[i], c = e == null ? '#e9edee' : WET[e + 1]; disc(x, y, cs * .25, '#152a2d'); disc(x, y, cs * .22, c); disc(x, y, cs * .12, wet ? '#fff' : 'rgba(0,0,0,.35)'); if (e != null) text(e ? 'H' : 'C', x, y + .5, cs * .2, wet ? shade(WET[e + 1], -.3) : '#fff', 'center', 800); } }
        for (const [i, d] of F.leaks) if (F.wet[i]) { const x = bx + (i % lv.w + .5) * cs + [0, .5, 0, -.5][d] * cs, y = by + ((i / lv.w | 0) + .5) * cs + [-.5, 0, .5, 0][d] * cs, f = (t * 1.6 + i * .37) % 1; g.globalAlpha = 1 - f; disc(x + Math.sin(i) * 3, y + f * 14, 3.2, WET[F.wet[i]]); g.globalAlpha = 1; }
      } };
  } };

// ---------- 6 wire match ----------
const cellAt = (lv, bx, by, cs, x, y) => { const X = Math.floor((x - bx) / cs), Y = Math.floor((y - by) / cs); return X < 0 || Y < 0 || X >= lv.w || Y >= lv.h ? -1 : Y * lv.w + X; };
// the cells between two, one step at a time, so a quick swipe doesn't skip any
const steps = (w, a, b) => { const o = []; let x = a % w, y = (a / w) | 0; const X = b % w, Y = (b / w) | 0; while (x !== X || y !== Y) { if (Math.abs(X - x) >= Math.abs(Y - y)) x += Math.sign(X - x); else y += Math.sign(Y - y); o.push(y * w + x); } return o; };
P.wires = { name: 'Wire match', job: 'Rewire the place', how: 'Drag between matching plugs. Wires can\u2019t cross, and every square needs a wire.',
  make(lv, api) {
    let ps = lv.pairs.map(() => []), moves = 0, cur = -1, before = null; const cs = Math.min(372 / lv.w, 560 / lv.h, 80), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, clean = lv.pairs.length + 3, end = i => lv.pairs.findIndex(p => p.includes(i));
    const ctr = i => [bx + (i % lv.w + .5) * cs, by + ((i / lv.w | 0) + .5) * cs]; let fx = 0, fy = 0;
    const add = c => { const p = ps[cur], h = p[p.length - 1], at = p.indexOf(c); if (at >= 0) { p.length = at + 1; return true; } if (!L.wires.near(lv.w, h, c) || L.wires.joined(lv, ps, cur)) return false; const e = end(c); if (e >= 0 && e !== cur) return false; ps.forEach((q, k) => { if (k !== cur && q.includes(c)) q.length = q.indexOf(c); }); p.push(c); api.snd('tick'); return true; };
    return {
      snap: () => ({ ps: ps.map(p => p.slice()), moves }), load(s) { ps = s.ps.map(p => p.slice()); moves = s.moves; cur = -1; }, at: ctr,
      info: () => `Wired ${ps.reduce((n, p) => n + p.length, 0)} of ${lv.w * lv.h} \u00b7 Drags ${moves} \u00b7 clean in ${clean}`,
      down(x, y) { const c = cellAt(lv, bx, by, cs, x, y); if (c < 0) return; before = this.snap(); const e = end(c); fx = x; fy = y; if (e >= 0) { cur = e; ps[e] = [c]; } else { cur = ps.findIndex(p => p.includes(c)); if (cur >= 0) ps[cur].length = ps[cur].indexOf(c) + 1; } if (cur >= 0) api.snd('pick'); },
      move(x, y) { if (cur < 0) return; fx = x; fy = y; const c = cellAt(lv, bx, by, cs, x, y), p = ps[cur]; if (c < 0 || c === p[p.length - 1]) return; for (const s of steps(lv.w, p[p.length - 1], c)) if (!add(s)) break; },
      up() { if (cur < 0) return; const k = cur; cur = -1; if (JSON.stringify(ps) === JSON.stringify(before.ps)) return; api.push(before); moves++; if (L.wires.joined(lv, ps, k)) api.snd('drop'); if (L.wires.won(lv, ps)) api.win(moves <= clean); else if (lv.pairs.every((_, i) => L.wires.joined(lv, ps, i))) api.say('All joined, but some squares are empty'); },
      draw(ctx, t) { g = ctx; box(bx - 10, by - 10, cs * lv.w + 20, cs * lv.h + 20, 12, '#15272a');
        for (let i = 0; i < lv.w * lv.h; i++) box(bx + i % lv.w * cs + 1.5, by + (i / lv.w | 0) * cs + 1.5, cs - 3, cs - 3, 6, '#28454a');
        ps.forEach((p, k) => { if (!p.length) return; const c = COL[k], j = L.wires.joined(lv, ps, k); g.globalAlpha = .2; for (const i of p) box(bx + i % lv.w * cs + 1.5, by + (i / lv.w | 0) * cs + 1.5, cs - 3, cs - 3, 6, c); g.globalAlpha = 1; for (const [w, s] of [[cs * .32, shade(c, -.35)], [cs * .22, c], [cs * .05, 'rgba(255,255,255,.45)']]) { g.strokeStyle = s; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((i, n) => { const [x, y] = ctr(i); n ? g.lineTo(x, y) : g.moveTo(x, y); }); if (cur === k && !j) { const [x, y] = ctr(p[p.length - 1]), dx = clamp(fx - x, -cs * .4, cs * .4), dy = clamp(fy - y, -cs * .4, cs * .4); Math.abs(dx) > Math.abs(dy) ? g.lineTo(x + dx, y) : g.lineTo(x, y + dy); } g.stroke(); } });
        lv.pairs.forEach((p, k) => { const j = L.wires.joined(lv, ps, k); for (const i of p) { const [x, y] = ctr(i), r = cs * .33; disc(x, y + 2, r, 'rgba(0,0,0,.4)'); disc(x, y, r, shade(COL[k], -.3)); disc(x, y - 1, r - 2, COL[k]); mark(k, x, y - 1, r * .5); if (j) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.stroke(); } } });
      } };
  } };

// ---------- 7 one line paint ----------
P.paint = { name: 'One line paint', job: 'Paint the floor', how: 'Drag the roller over every bit of floor without going over wet paint. Slide back to undo a step.',
  make(lv, api) {
    let p = [lv.start], back = 0, on = false, before = null, ang = 0; const cs = Math.min(360 / lv.w, 550 / lv.h, 82), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, need = lv.w * lv.h - lv.no.length, ctr = i => [bx + (i % lv.w + .5) * cs, by + ((i / lv.w | 0) + .5) * cs]; let v = ctr(lv.start);
    return {
      snap: () => ({ p: p.slice(), back }), load(s) { p = s.p.slice(); back = s.back; on = false; }, at: ctr, info: () => `Painted ${p.length} of ${need} \u00b7 ${back <= 4 ? 'clean if you barely back up' : 'backed up ' + back}`,
      down(x, y) { const c = cellAt(lv, bx, by, cs, x, y), k = p.indexOf(c); if (k < 0 && !(c >= 0 && L.wires.near(lv.w, c, p[p.length - 1]))) return; before = this.snap(); on = true; if (k >= 0 && k < p.length - 1) { back += p.length - 1 - k; p.length = k + 1; } this.move(x, y); },
      move(x, y) { if (!on) return; const c = cellAt(lv, bx, by, cs, x, y); if (c < 0 || c === p[p.length - 1]) return; for (const s of steps(lv.w, p[p.length - 1], c)) { const k = p.indexOf(s); if (k === p.length - 2 && k >= 0) { p.pop(); back++; } else if (k >= 0 || lv.no.includes(s)) break; else { p.push(s); api.snd('tick'); } } },
      up() { if (!on) return; on = false; if (p.join() === before.p.join()) return; api.push(before); if (L.paint.won(lv, p)) api.win(back <= 4); else if (!L.paint.nbr(lv, p[p.length - 1]).some(i => !lv.no.includes(i) && !p.includes(i))) api.say('Painted into a corner. Slide back a bit'); },
      draw(ctx, t, dt) { g = ctx; box(bx - 12, by - 8, cs * lv.w + 24, cs * lv.h + 24, 12, 'rgba(0,0,0,.3)'); box(bx - 12, by - 12, cs * lv.w + 24, cs * lv.h + 24, 12, '#efe6d6');
        for (let i = 0; i < lv.w * lv.h; i++) { const x = bx + i % lv.w * cs, y = by + (i / lv.w | 0) * cs; if (lv.no.includes(i)) { box(x + 3, y + 5, cs - 6, cs - 6, 6, '#8a6a48'); box(x + 3, y + 2, cs - 6, cs - 7, 6, '#b48a5e'); g.fillStyle = '#d9b98c'; g.fillRect(x + cs * .44, y + 2, cs * .12, cs - 7); } else { box(x + .5, y + .5, cs - 1, cs - 1, 2, '#a98a68'); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, y + cs * .33, cs, 1.5); g.fillRect(x, y + cs * .66, cs, 1.5); } }
        g.strokeStyle = '#1fb8a6'; g.lineWidth = cs * .86; g.lineCap = 'square'; g.lineJoin = 'miter'; g.beginPath(); p.forEach((i, k) => { const [x, y] = ctr(i); k ? g.lineTo(x, y) : g.moveTo(x, y); }); if (p.length === 1) { const [x, y] = ctr(p[0]); g.lineTo(x + .1, y); } g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.setLineDash([2, 9]); g.beginPath(); p.forEach((i, k) => { const [x, y] = ctr(i); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
        const [hx, hy] = ctr(p[p.length - 1]), f = Math.min(1, dt * 22); if (Math.hypot(hx - v[0], hy - v[1]) > 3) ang = Math.abs(hx - v[0]) > Math.abs(hy - v[1]) ? Math.PI / 2 : 0; v = [lerp(v[0], hx, f), lerp(v[1], hy, f)];
        g.save(); g.translate(v[0], v[1]); g.rotate(ang); box(-cs * .36, -cs * .13 + 4, cs * .72, cs * .28, 6, 'rgba(0,0,0,.3)'); box(-cs * .36, -cs * .15, cs * .72, cs * .28, 6, '#12877a'); box(-cs * .36, -cs * .15, cs * .72, cs * .09, 4, '#4fdccb'); g.strokeStyle = '#d5dadc'; g.lineWidth = 4; g.beginPath(); g.moveTo(cs * .36, 0); g.lineTo(cs * .43, 0); g.lineTo(cs * .43, cs * .26); g.lineTo(0, cs * .26); g.stroke(); box(-5, cs * .24, 10, cs * .24, 4, '#ff8a2b'); g.restore();
      } };
  } };

// ---------- 8 untangle ----------
P.tangle = { name: 'Untangle', job: 'Sort the cables', how: 'Drag the plugs until no cables cross. Bolted plugs won\u2019t move.',
  make(lv, api) {
    let n = lv.n.map(p => p.slice()), moves = 0, d = null, bad = L.tangle.bad(lv, n); const clean = Math.ceil((lv.n.length - lv.fix.length) * 1.6);
    return {
      snap: () => ({ n: n.map(p => p.slice()), moves }), load(s) { n = s.n.map(p => p.slice()); moves = s.moves; bad = L.tangle.bad(lv, n); d = null; }, at: i => n[i], info: () => `${bad.size ? bad.size + ' cables tangled' : 'All clear'} \u00b7 Moves ${moves} \u00b7 clean in ${clean}`,
      down(x, y) { let i = -1, bd = 34; n.forEach((p, k) => { const q = Math.hypot(p[0] - x, p[1] - y); if (q < bd) { bd = q; i = k; } }); if (i < 0) return; if (lv.fix.includes(i)) { api.snd('no'); api.say('That one\u2019s bolted down'); return; } d = { i, ox: n[i][0] - x, oy: n[i][1] - y, snap: this.snap() }; api.snd('pick'); },
      move(x, y) { if (!d) return; n[d.i] = [clamp(x + d.ox, 20, W - 20), clamp(y + d.oy, 20, H - 20)]; bad = L.tangle.bad(lv, n); },
      up() { if (!d) return; const s = d.snap, i = d.i; d = null; if (Math.hypot(n[i][0] - s.n[i][0], n[i][1] - s.n[i][1]) < 3) { n[i] = s.n[i].slice(); bad = L.tangle.bad(lv, n); return; } api.push(s); moves++; api.snd('drop'); if (!bad.size) api.win(moves <= clean); },
      draw(ctx, t) { g = ctx; box(4, 4, W - 8, H - 8, 16, 'rgba(0,0,0,.22)'); g.lineCap = 'round';
        lv.e.map((e, i) => [e, i]).sort((a, b) => bad.has(a[1]) - bad.has(b[1])).forEach(([[a, b], i]) => { const x = bad.has(i); for (const [w, c, o] of [[9, 'rgba(0,0,0,.3)', 3], [8, x ? '#8f3a24' : '#1d7a4c', 0], [5, x ? '#ff7a4d' : '#46d68a', 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(n[a][0], n[a][1] + o); g.lineTo(n[b][0], n[b][1] + o); g.stroke(); } });
        n.forEach(([x, y], i) => { const f = lv.fix.includes(i), r = d && d.i === i ? 19 : 15; disc(x, y + 4, r, 'rgba(0,0,0,.35)'); if (f) { box(x - 16, y - 16, 32, 32, 5, '#59656a'); box(x - 14, y - 15, 28, 27, 4, '#8a979c'); for (const a of [-9, 9]) for (const b of [-9, 9]) disc(x + a, y + b - 1, 2.5, '#40494d'); disc(x, y - 1, 5, '#40494d'); } else { disc(x, y, r, '#c9b8a0'); disc(x, y - 1, r - 2, '#fff7e8'); for (const s of [-4, 4]) box(x + s - 1.5, y - 6, 3, 9, 1.5, '#4a4038'); } });
      } };
  } };

// ---------- 9 gear train ----------
function cog(x, y, r, a, c, hub) {
  const n = r / 2, w = TAU / n; g.beginPath(); for (let i = 0; i < n; i++) { const q = a + i * w; for (const [f, d] of [[-.32, -4], [-.17, 4], [.17, 4], [.32, -4]]) g.lineTo(x + Math.cos(q + f * w) * (r + d), y + Math.sin(q + f * w) * (r + d)); } g.closePath();
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowOffsetY = 4; g.shadowBlur = 5; g.fillStyle = c; g.fill(); g.restore(); g.strokeStyle = shade(c, -.35); g.lineWidth = 1.5; g.stroke(); disc(x, y, r * .66, shade(c, -.16)); g.strokeStyle = c; g.lineWidth = r * .16; for (let i = 0; i < 3; i++) { const q = a + i * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(q) * r * .7, y - Math.sin(q) * r * .7); g.lineTo(x + Math.cos(q) * r * .7, y + Math.sin(q) * r * .7); g.stroke(); } disc(x, y, r * .26, hub || shade(c, -.4)); disc(x, y, r * .11, '#1c2b2e');
}
const spin = (x, y, r, dir, c) => { const a0 = -2.4, a1 = -.7; g.strokeStyle = c; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); const a = dir > 0 ? a1 : a0; arrow(x + Math.cos(a) * r, y + Math.sin(a) * r, a + dir * Math.PI / 2, 9, c); };
const COGC = { 24: '#e0a23a', 36: '#c77f4a', 48: '#a9b4b8' };
P.gears = { name: 'Gear train', job: 'Get the engine turning', how: 'Drag cogs onto the pegs so the yellow motor turns every wheel the way its arrow points. You may not need them all.',
  make(lv, api) {
    let put = lv.cogs.map(() => -1), moves = 0, d = null, R, ph, T = 0, won = false; const n = lv.cogs.length, clean = n + 3, cols = Math.min(4, n), rows = Math.ceil(n / cols), slot = i => [(W - 20) / cols * (i % cols + .5) + 10, 454 + 140 / rows * ((i / cols | 0) + .5)], ts = rows > 1 ? .62 : .95;
    const calc = () => { R = L.gears.run(lv, put); ph = R.g.map(() => 0); const seen = new Set([0]), q = [0]; while (q.length) { const i = q.shift(), a = R.g[i]; R.g.forEach((b, j) => { if (seen.has(j) || Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r) > L.gears.EPS) return; seen.add(j); q.push(j); const th = Math.atan2(b.y - a.y, b.x - a.x), wa = TAU / (a.r / 2), wb = TAU / (b.r / 2), f = (th - ph[i]) / wa; ph[j] = th + Math.PI - (.5 - f) * wb; }); } }; calc();
    const peg = () => { let k = -1, bd = 30; lv.pegs.forEach((p, i) => { const q = Math.hypot(p[0] - d.x, p[1] - d.y); if (q < bd && !put.some((o, j) => o === i && j !== d.i)) { bd = q; k = i; } }); return k; };
    return {
      snap: () => ({ put: put.slice(), moves }), load(s) { put = s.put.slice(); moves = s.moves; d = null; calc(); }, slot, peg: i => [lv.pegs[i][0], lv.pegs[i][1] + 26], info: () => `${R.jam ? 'Jammed! Two cogs are fighting' : 'Moves ' + moves + ' \u00b7 clean in ' + clean}`,
      down(x, y) { let i = put.findIndex((p, i) => p >= 0 && Math.hypot(lv.pegs[p][0] - x, lv.pegs[p][1] - y) < lv.cogs[i] + 4); if (i < 0) { let bd = 60; put.forEach((p, k) => { if (p >= 0) return; const [a, b] = slot(k), q = Math.hypot(a - x, b - y); if (q < bd) { bd = q; i = k; } }); } if (i < 0) return; const s = this.snap(); d = { i, x, y: y - 26, snap: s, was: put[i] }; put[i] = -1; calc(); api.snd('pick'); },
      move(x, y) { if (d) { d.x = x; d.y = y - 26; } },
      up() { if (!d) return; const k = peg(), { i, snap, was } = d; let to = -1; if (k >= 0) { if (L.gears.clash(lv, put, i, k)) { api.say('Too big to fit there'); api.snd('no'); } else to = k; } put[i] = to; d = null; calc(); if (to === was) return; api.push(snap); if (to >= 0) { moves++; api.snd('drop'); } if (R.jam) api.snd('no'); if (R.won) { won = true; api.win(moves <= clean, 1); } },
      draw(ctx, t, dt) { g = ctx; if (!R.jam) T += dt * 34; box(6, 4, W - 12, 440, 16, 'rgba(0,0,0,.3)'); box(6, 0, W - 12, 440, 16, '#38575c'); g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 20; y < 436; y += 24) for (let x = 20; x < 392; x += 24) g.fillRect(x, y, 2.5, 2.5); box(6, 450, W - 12, 146, 14, 'rgba(0,0,0,.2)');
        lv.pegs.forEach((p, i) => { disc(p[0], p[1] + 2, 9, 'rgba(0,0,0,.35)'); disc(p[0], p[1], 9, '#93a3a7'); disc(p[0], p[1] - 1, 5, '#dbe3e5'); });
        if (d) { const k = peg(); if (k >= 0) { const no = L.gears.clash(lv, put, d.i, k); g.strokeStyle = no ? '#ff6a4d' : '#fff'; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(lv.pegs[k][0], lv.pegs[k][1], lv.cogs[d.i], 0, TAU); g.stroke(); g.setLineDash([]); } }
        R.g.forEach((q, i) => { const j = R.jam && R.sp[i] ? Math.sin(t * 50 + i) * .025 : 0, a = ph[i] + R.sp[i] * T / q.r + j; if (q.k === 'm') { cog(q.x, q.y, q.r, a, '#ffd23f', '#e5484d'); spin(q.x, q.y, q.r * .5, 1, '#7a4b00'); } else if (q.k === 'o') { const ok = R.sp[i] === q.dir && !R.jam, no = R.sp[i] && !ok; cog(q.x, q.y, q.r, a, ok ? '#46d68a' : no ? '#f0694f' : '#7fa2d6'); spin(q.x, q.y, q.r * .52, q.dir, '#fff'); } else cog(q.x, q.y, q.r, a, COGC[q.r]); });
        put.forEach((p, i) => { if (p < 0 && (!d || d.i !== i)) { const [x, y] = slot(i); g.save(); g.translate(x, y); g.scale(ts, ts); cog(0, 0, lv.cogs[i], 0, COGC[lv.cogs[i]]); g.restore(); } }); if (d) cog(d.x, d.y, lv.cogs[d.i], T * .02, COGC[lv.cogs[d.i]]);
      } };
  } };

// ---------- 10 room planner ----------
const ITEM = [['bed', '\ud83d\udecf\ufe0f'], ['sofa', '\ud83d\udecb\ufe0f'], ['bath', '\ud83d\udec1'], ['toilet', '\ud83d\udebd'], ['telly', '\ud83d\udcfa'], ['plant', '\ud83c\udf35'], ['lamp', '\ud83d\udca1'], ['piano', '\ud83c\udfb9'], ['cooker', '\ud83c\udf73'], ['clock', '\ud83d\udd70\ufe0f']];
P.rooms = { name: 'Room planner', job: 'Please the tenant', how: 'Place everything so the tenant\u2019s whole list ticks. \u201cNext to\u201d means touching sides, not corners.',
  make(lv, api) {
    let at = lv.items.map(() => -1), moves = 0, d = null; const k = lv.items.length, clean = k + 4, nc = lv.clues.length, cs = Math.min(320 / lv.w, (nc > 6 ? 270 : 300) / lv.h, 86), bx = (W - cs * lv.w) / 2, by = 22, cols = k > 5 ? 5 : k, rows = Math.ceil(k / cols), ty = by + cs * lv.h + 16, th = 50, slot = i => [(W - 24) / cols * (i % cols + .5) + 12, ty + th * ((i / cols | 0) + .5)], cy = ty + rows * th + 10, lh = Math.min(26, (H - cy - 2) / nc), fs = Math.min(15, lh * .74 + 1);
    const ctr = c => [bx + (c % lv.w + .5) * cs, by + ((c / lv.w | 0) + .5) * cs], nm = i => ITEM[lv.items[i]][0];
    const say = ([q, a, b]) => { const A = 'The ' + nm(a), B2 = b == null ? '' : 'the ' + nm(b); return { by: `${A} is next to ${B2}`, notby: `${A} isn\u2019t next to ${B2}`, left: `${A} is just left of ${B2}`, above: `${A} is just above ${B2}`, samerow: `${A} and ${B2} are in the same row`, samecol: `${A} and ${B2} are in the same column`, win: `${A} is by a window`, notwin: `${A} isn\u2019t by a window`, corner: `${A} is in a corner of the flat`, top: `${A} is in the top row`, bottom: `${A} is in the bottom row` }[q]; };
    const it = (i, x, y, s) => { g.font = `${s}px system-ui,"Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ITEM[lv.items[i]][1], x, y - s * .16); text(nm(i), x, y + s * .62, Math.max(10, s * .3), '#3a2f28', 'center', 700); };
    return {
      snap: () => ({ at: at.slice(), moves }), load(s) { at = s.at.slice(); moves = s.moves; d = null; }, slot, cell: c => ctr(c), info: () => `${lv.clues.filter(c => L.rooms.ok(lv, at, c)).length} of ${nc} happy \u00b7 Moves ${moves} \u00b7 clean in ${clean}`,
      down(x, y) { const c = cellAt(lv, bx, by, cs, x, y); let i = c >= 0 ? at.indexOf(c) : -1; if (i < 0 && y > ty - 6) { let bd = 44; at.forEach((p, q) => { if (p >= 0) return; const [a, b] = slot(q), z = Math.hypot(a - x, b - y); if (z < bd) { bd = z; i = q; } }); } if (i < 0) return; d = { i, x, y, was: at[i], snap: this.snap() }; api.snd('pick'); },
      move(x, y) { if (d) { d.x = x; d.y = y; } },
      up() { if (!d) return; const { i, was, snap } = d, c = cellAt(lv, bx, by, cs, d.x, d.y); d = null; if (c === was || lv.no.includes(c)) return; const o = c >= 0 ? at.indexOf(c) : -1; if (o >= 0) at[o] = was; at[i] = c; if (at.join() === snap.at.join()) return; api.push(snap); if (c >= 0) { moves++; api.snd('drop'); } if (L.rooms.won(lv, at)) api.win(moves <= clean); },
      draw(ctx, t) { g = ctx; const w = cs * lv.w, h = cs * lv.h; box(bx - 12, by - 8, w + 24, h + 24, 8, 'rgba(0,0,0,.3)'); box(bx - 12, by - 12, w + 24, h + 24, 8, '#efe6d6'); const over = d ? cellAt(lv, bx, by, cs, d.x, d.y) : -1;
        for (let i = 0; i < lv.w * lv.h; i++) { const x = bx + i % lv.w * cs, y = by + (i / lv.w | 0) * cs, no = lv.no.includes(i); box(x + 1, y + 1, cs - 2, cs - 2, 4, no ? '#9b8670' : i === over ? '#f6dfa8' : '#d8bf9b'); if (no) { box(x + cs * .24, y + cs * .16, cs * .52, cs * .68, 4, '#5f4a38'); disc(x + cs * .66, y + cs * .5, 3, '#ffd23f'); } else { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x + 2, y + cs / 2, cs - 4, 1.5); }
          if (lv.win.includes(i)) { if (i < lv.w) { box(x + cs * .14, y - 12, cs * .72, 11, 2, '#7fd0f5'); box(x + cs * .48, y - 12, 2, 11, 0, '#fff'); } else { box(x + cs + 1, y + cs * .14, 11, cs * .72, 2, '#7fd0f5'); box(x + cs + 1, y + cs * .48, 11, 2, 0, '#fff'); } } }
        box(12, ty - 2, W - 24, rows * th + 6, 10, '#efe6d6'); at.forEach((c, i) => { if (d && d.i === i) return; if (c >= 0) { const [x, y] = ctr(c); it(i, x, y, cs * .48); } else { const [x, y] = slot(i); it(i, x, y - 1, 27); } });
        lv.clues.forEach((c, i) => { const ok = L.rooms.ok(lv, at, c), y = cy + lh * (i + .5) + 2; disc(24, y, Math.min(8, lh * .4), ok ? '#46d68a' : ok === false ? '#ff6a4d' : 'rgba(255,255,255,.2)'); if (ok != null) text(ok ? '\u2713' : '\u00d7', 24, y + .5, 11, '#10282b', 'center', 900); text(say(c), 40, y, fs, ok ? '#a9e8c6' : ok === false ? '#ffb5a3' : '#f4f1e8', 'left', 600); });
        if (d) { disc(d.x, d.y - 20, 34, 'rgba(255,247,232,.9)'); it(d.i, d.x, d.y - 24, 38); }
      } };
  } };
P.order = ['gates', 'screws', 'van', 'pipes', 'wires', 'paint', 'cars', 'tangle', 'gears', 'rooms'];
root.PUZ_H = { mark, COL };
})(this);
