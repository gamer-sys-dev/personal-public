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

// ---------- block gates ----------
P.gates = { name: 'Block gates', job: 'Clear the room', how: 'Slide each block out through the gate that matches it. Blocks with arrows only slide that way.',
  make(lv, api) {
    let pos = L.gates.start(lv), moves = 0, sel = null, shake = null; const cs = Math.min(340 / lv.w, 480 / lv.h), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, out = [], shed = [];
    const vis = pos.map(p => p.slice()), two = i => lv.blocks[i].c2 != null, bare = i => two(i) && (!pos[i] || pos[i][2]);
    const go = (i, k) => { // walk the drawn block along open floor, never through another
      const R = sel.reach, from = sel.cur.join(), q = [from], back = { [from]: null };
      while (q.length && back[k] === undefined) { const c = q.shift(), [x, y] = c.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (x + dx) + ',' + (y + dy); if (R.has(n) && back[n] === undefined) { back[n] = c; q.push(n); } } }
      const path = []; for (let c = k; c && c !== from; c = back[c]) path.unshift(c.split(',').map(Number)); sel.path.push(...path); sel.cur = k.split(',').map(Number);
    };
    const finish = r => { const i = sel.i, left = L.gates.after(lv, pos, i, r); api.push(sel.snap); pos[i] = left; moves++; api.snd('out'); if (left) { vis[i].path = sel.path; shed.push({ i, x: r.x, y: r.y, g: r.exit, t: 0 }); } else out.push({ i, x: r.x, y: r.y, g: r.exit, path: sel.path, t: 0 }); sel = null; check(); };
    const check = () => { if (pos.every(p => !p)) api.win(moves <= lv.par + 1); else if (moves >= lv.lim) api.fail('Out of moves.'); };
    const step = (v, path, dt) => { let d = dt * 26; while (d > 0 && path.length) { const [x, y] = path[0], q = Math.hypot(x - v[0], y - v[1]); if (q <= d) { v[0] = x; v[1] = y; path.shift(); d -= q; } else { v[0] += (x - v[0]) / q * d; v[1] += (y - v[1]) / q * d; d = 0; } } };
    const drawB = (i, x, y, lift) => { const b = lv.blocks[i]; g.save(); g.translate(bx + x * cs, by + y * cs - (lift ? 4 : 0)); const C = bare(i) ? b.c2 : b.c; piece(b.cells, cs, COL[C], lift); const [mx, my] = centre(b.cells); if (two(i) && !bare(i)) { // the second colour shows through the middle
        const has = (a, c) => b.cells.some(q => q[0] === a && q[1] === c), m = cs * .2; for (const [col, dy, e] of [[shade(COL[b.c], -.45), 0, 2.5], [COL[b.c2], 0, 0]]) { g.fillStyle = col; g.beginPath(); for (const [a, c] of b.cells) { const l = has(a - 1, c) ? -1 : m - e, r = has(a + 1, c) ? -1 : m - e, u = has(a, c - 1) ? -1 : m - e, d = has(a, c + 1) ? -1 : m - e; g.rect(a * cs + l, c * cs + u + dy, cs - l - r, cs - u - d); } g.fill(); } mark(b.c, b.cells[0][0] * cs + 9, b.cells[0][1] * cs + 9, 4.5); } if (b.d) for (const s of [-1, 1]) arrow((mx + (b.d === 'h' ? s * .52 : 0)) * cs, (my + (b.d === 'v' ? s * .52 : 0)) * cs, (b.d === 'h' ? 0 : Math.PI / 2) + (s < 0 ? Math.PI : 0), cs * .17, 'rgba(255,255,255,.95)'); mark(two(i) ? b.c2 : b.c, mx * cs, my * cs, cs * .17);
      const left = (b.hold || 0) - L.gates.out(pos); if (left > 0) { const xs = b.cells.map(c => c[0]), ys = b.cells.map(c => c[1]); g.fillStyle = 'rgba(25,18,12,.34)'; { const has = (a, c) => b.cells.some(q => q[0] === a && q[1] === c); for (const [a, c] of b.cells) { const l = has(a - 1, c) ? 0 : 2, u = has(a, c - 1) ? 0 : 1; g.fillRect(a * cs + l, c * cs + u, cs - l - (has(a + 1, c) ? 0 : 2), cs - u - (has(a, c + 1) ? 0 : 3)); } } for (const [a, c] of b.cells) if ((a === Math.min(...xs) || a === Math.max(...xs)) && (c === Math.min(...ys) || c === Math.max(...ys))) { disc((a + .5) * cs + (a === Math.max(...xs) ? 1 : -1) * cs * .3, (c + .5) * cs + (c === Math.max(...ys) ? 1 : -1) * cs * .28, 5, '#4b5257'); disc((a + .5) * cs + (a === Math.max(...xs) ? 1 : -1) * cs * .3 - 1, (c + .5) * cs + (c === Math.max(...ys) ? 1 : -1) * cs * .28 - 1.5, 3.4, '#c6ced2'); } disc(mx * cs, my * cs, cs * .27, '#2a2320'); text(left, mx * cs, my * cs + 1, cs * .32, '#ffd23f', 'center', 900); }
      g.restore(); };
    return {
      snap: () => ({ pos: pos.map(p => p && p.slice()), moves }), load(s) { pos = s.pos.map(p => p && p.slice()); moves = s.moves; sel = null; out.length = shed.length = 0; pos.forEach((p, i) => { if (p) vis[i] = p.slice(); }); },
      tall: [by - 26, by + cs * lv.h + 28], prog: () => pos.reduce((n, p, i) => n + (!p ? 1 : p[2] ? .5 : 0), 0) / pos.length,
      info: () => `Moves ${moves} of ${lv.lim} \u00b7 clean in ${lv.par + 1}`,
      at: (i, x, y) => { const m = mid(lv.blocks[i].cells); return [bx + (x + m[0]) * cs, by + (y + m[1]) * cs]; },
      down(x, y) { const X = Math.floor((x - bx) / cs), Y = Math.floor((y - by) / cs); if (X < 0 || Y < 0 || X >= lv.w || Y >= lv.h) return; const i = L.gates.grid(lv, pos)[Y * lv.w + X]; if (i < 0 || i === 99) return;
        sel = { i, reach: L.gates.reach(lv, pos, i), cur: pos[i].slice(0, 2), path: [], ox: (x - bx) / cs - pos[i][0], oy: (y - by) / cs - pos[i][1], snap: this.snap() }; vis[i] = pos[i].slice(); const r = sel.reach.get(sel.cur.join()); if (r.held) { sel = null; shake = { i, t: 1 }; api.snd('no'); api.say(`Nailed down till ${r.held} more ${r.held > 1 ? 'are' : 'is'} out`); return; } api.snd('pick'); if (r.exit) finish(r); },
      move(x, y) { if (!sel) return; const fx = (x - bx) / cs - sel.ox, fy = (y - by) / cs - sel.oy; let b = null, bd = 1e9; for (const [k, r] of sel.reach) { const d = Math.hypot(r.x - fx, r.y - fy) + (k === sel.cur.join() ? -.12 : 0); if (d < bd) { bd = d; b = [k, r]; } }
        if (b[0] !== sel.cur.join()) { go(sel.i, b[0]); api.snd('tick'); if (b[1].exit) finish(b[1]); } },
      up() { if (!sel) return; const { i, cur, path, snap } = sel; if (cur.join() !== pos[i].slice(0, 2).join()) { api.push(snap); pos[i] = [...cur, ...pos[i].slice(2)]; moves++; vis[i].path = path; sel = null; api.snd('drop'); check(); } else { vis[i].path = path; sel = null; } },
      draw(ctx, t, dt) { g = ctx;
        box(bx - 18, by - 14, cs * lv.w + 36, cs * lv.h + 36, 16, 'rgba(0,0,0,.35)'); box(bx - 18, by - 18, cs * lv.w + 36, cs * lv.h + 36, 16, '#d8c3a0'); box(bx - 3, by - 3, cs * lv.w + 6, cs * lv.h + 6, 6, '#4a3f38');
        for (let y = 0; y < lv.h; y++) for (let x = 0; x < lv.w; x++) box(bx + x * cs + 1.5, by + y * cs + 1.5, cs - 3, cs - 3, 5, (x + y) % 2 ? '#5d5048' : '#625549');
        for (const [x, y] of lv.walls) { box(bx + x * cs + 1, by + y * cs + 1, cs - 2, cs - 2, 4, '#d8c3a0'); g.strokeStyle = '#b89f78'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + x * cs + 6, by + y * cs + 6); g.lineTo(bx + (x + 1) * cs - 6, by + (y + 1) * cs - 6); g.moveTo(bx + (x + 1) * cs - 6, by + y * cs + 6); g.lineTo(bx + x * cs + 6, by + (y + 1) * cs - 6); g.stroke(); }
        for (const q of lv.gates) { const v = q.side === 't' || q.side === 'b', x = v ? bx + q.at * cs : q.side === 'l' ? bx - 20 : bx + lv.w * cs, y = v ? (q.side === 't' ? by - 20 : by + lv.h * cs) : by + q.at * cs, w = v ? q.len * cs : 20, h = v ? 20 : q.len * cs; box(x, y, w, h, 5, shade(COL[q.c], -.3)); box(x + 1.5, y + 1.5, w - 3, h - 5, 4, COL[q.c]); mark(q.c, x + w / 2, y + h / 2 - 1, 6); if (q.len > 1) for (const s of [-1, 1]) arrow(x + w / 2 + (v ? s * Math.min(cs * .6, w / 2 - 12) : 0), y + h / 2 - 1 + (v ? 0 : s * Math.min(cs * .6, h / 2 - 12)), { t: -Math.PI / 2, b: Math.PI / 2, l: Math.PI, r: 0 }[q.side], 6, 'rgba(255,255,255,.8)'); const sh = (q.shut || 0) - L.gates.out(pos); if (sh > 0) { box(x + 1.5, y + 1.5, w - 3, h - 3, 3, 'rgba(38,44,48,.86)'); g.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 5; k < (v ? w : h) - 4; k += 7) v ? g.fillRect(x + k, y + 3, 2, h - 6) : g.fillRect(x + 3, y + k, w - 6, 2); mark(q.c, x + (v ? 12 : w / 2), y + (v ? h / 2 : 12), 6, COL[q.c]); disc(x + w / 2, y + h / 2, 10, '#1a1f22'); text(sh, x + w / 2, y + h / 2 + 1, 13, '#ffd23f', 'center', 900); } }
        pos.forEach((p, i) => { if (!p || (sel && sel.i === i)) return; if (vis[i].path && vis[i].path.length) step(vis[i], vis[i].path, dt); else { vis[i][0] = p[0]; vis[i][1] = p[1]; } const w = shake && shake.i === i ? Math.sin(shake.t * 26) * .05 * shake.t : 0; drawB(i, vis[i][0] + w, vis[i][1]); }); if (shake && (shake.t -= dt * 2.5) <= 0) shake = null;
        for (const o of out) { if (o.path.length) { step(vis[o.i], o.path, dt); drawB(o.i, vis[o.i][0], vis[o.i][1], 1); continue; } o.t += dt * 3; const d = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[o.g.side], f = o.t * o.t * 3.2; g.save(); g.beginPath(); g.rect(bx - 16, by - 16, cs * lv.w + 32, cs * lv.h + 32); g.clip(); g.globalAlpha = clamp(1.4 - o.t, 0, 1); drawB(o.i, o.x + d[0] * f, o.y + d[1] * f); g.restore(); }
        for (const o of shed) { o.t += dt * 2.6; const d = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[o.g.side], b = lv.blocks[o.i]; g.globalAlpha = clamp(1.2 - o.t, 0, 1); g.strokeStyle = COL[b.c]; g.lineWidth = 7 * (1 - o.t * .6); for (const [a, c] of b.cells) { rr(bx + (o.x + a + d[0] * o.t * .7) * cs + 5, by + (o.y + c + d[1] * o.t * .7) * cs + 5, cs - 10, cs - 10, 7); g.stroke(); } g.globalAlpha = 1; } for (let k = shed.length; k--;) if (shed[k].t > 1) shed.splice(k, 1);
        for (let k = out.length; k--;) if (out[k].t > 1) out.splice(k, 1);
        if (sel) { step(vis[sel.i], sel.path, dt); drawB(sel.i, vis[sel.i][0], vis[sel.i][1], 1); }
      } };
  } };

// ---------- car park jam ----------
P.cars = { name: 'Car park jam', job: 'Clear the yard', how: 'Tap a car to drive it out. It parks at the kerb until its driver is first in line. Don\u2019t fill the kerb.',
  make(lv, api) {
    let S = L.cars.start(lv), undone = 0; const cs = Math.min(360 / lv.w, 430 / lv.h), bx = (W - cs * lv.w) / 2, by = 150 + (438 - cs * lv.h) / 2, sw = Math.min(74, 330 / lv.kerb);
    const home = i => { const c = lv.cars[i], q = L.cars.cells(c), e = q[q.length - 1]; return [bx + (c.x + e[0] + 1) / 2 * cs, by + (c.y + e[1] + 1) / 2 * cs, (c.dir - 1) * Math.PI / 2]; };
    const slot = k => [W / 2 + (k - (lv.kerb - 1) / 2) * sw, 110, 0], vis = lv.cars.map((_, i) => ({ p: home(i), way: [], bump: 0, k: 1 }));
    const near = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
    let qv = 0, flash = null;
    return {
      snap: () => ({ S }), load(s) { S = s.S; undone++; qv = S.q; vis.forEach((v, i) => { v.way = []; v.off = 0; v.p = S.gone[i] ? (S.kerb.includes(i) ? slot(S.kerb.indexOf(i)) : [-80, 110, 0]) : home(i); v.k = S.gone[i] ? .75 : 1; }); },
      tall: [16, by + cs * lv.h + 14], prog: () => S.q / lv.queue.length,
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

// ---------- pipe turn ----------
P.pipes = { name: 'Pipe turn', job: 'Get the water on', how: 'Tap a pipe to turn it. Join every pipe up with no open ends. Hot and cold mustn\u2019t mix.',
  make(lv, api) {
    let m = lv.m.slice(), moves = 0, F = L.pipes.flow(lv, m); const most = F.leaks.length || 1; const clean = Math.ceil(lv.par * 1.25), cs = Math.min(372 / lv.w, 560 / lv.h, 84), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, an = m.map(() => 0), WET = ['#8a969b', '#39a7f2', '#f0593e', '#a066ea'];
    return {
      snap: () => ({ m: m.slice(), moves }), load(s) { m = s.m.slice(); moves = s.moves; F = L.pipes.flow(lv, m); }, tall: [by - 16, by + cs * lv.h + 18], prog: () => F.won ? 1 : Math.max(0, Math.min(.92, 1 - F.leaks.length / most)), info: () => `Turns ${moves} \u00b7 clean in ${clean}`, at: i => [bx + (i % lv.w + .5) * cs, by + ((i / lv.w | 0) + .5) * cs],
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

// ---------- wire match ----------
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
      tall: [by - 16, by + cs * lv.h + 18], prog: () => L.wires.won(lv, ps) ? 1 : lv.pairs.filter((_, i) => L.wires.joined(lv, ps, i)).length / lv.pairs.length * .96,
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

// ---------- one line paint ----------
P.paint = { name: 'One line paint', job: 'Paint the floor', how: 'Drag the roller over every bit of floor without going over wet paint. Slide back to undo a step.',
  make(lv, api) {
    let p = [lv.start], back = 0, on = false, before = null, ang = 0; const cs = Math.min(360 / lv.w, 550 / lv.h, 82), bx = (W - cs * lv.w) / 2, by = (H - cs * lv.h) / 2, need = lv.w * lv.h - lv.no.length, ctr = i => [bx + (i % lv.w + .5) * cs, by + ((i / lv.w | 0) + .5) * cs]; let v = ctr(lv.start);
    return {
      snap: () => ({ p: p.slice(), back }), load(s) { p = s.p.slice(); back = s.back; on = false; }, at: ctr, tall: [by - 18, by + cs * lv.h + 20], prog: () => p.length < 2 ? 0 : p.length / need, info: () => `Painted ${p.length} of ${need} \u00b7 ${back <= 4 ? 'clean if you barely back up' : 'backed up ' + back}`,
      down(x, y) { const c = cellAt(lv, bx, by, cs, x, y), k = p.indexOf(c); if (k < 0 && !(c >= 0 && L.wires.near(lv.w, c, p[p.length - 1]))) return; before = this.snap(); on = true; if (k >= 0 && k < p.length - 1) { back += p.length - 1 - k; p.length = k + 1; } this.move(x, y); },
      move(x, y) { if (!on) return; const c = cellAt(lv, bx, by, cs, x, y); if (c < 0 || c === p[p.length - 1]) return; for (const s of steps(lv.w, p[p.length - 1], c)) { const k = p.indexOf(s); if (k === p.length - 2 && k >= 0) { p.pop(); back++; } else if (k >= 0 || lv.no.includes(s)) break; else { p.push(s); api.snd('tick'); } } },
      up() { if (!on) return; on = false; if (p.join() === before.p.join()) return; api.push(before); if (L.paint.won(lv, p)) api.win(back <= 4); else if (!L.paint.nbr(lv, p[p.length - 1]).some(i => !lv.no.includes(i) && !p.includes(i))) api.say('Painted into a corner. Slide back a bit'); },
      draw(ctx, t, dt) { g = ctx; box(bx - 12, by - 8, cs * lv.w + 24, cs * lv.h + 24, 12, 'rgba(0,0,0,.3)'); box(bx - 12, by - 12, cs * lv.w + 24, cs * lv.h + 24, 12, '#efe6d6');
        for (let i = 0; i < lv.w * lv.h; i++) { const x = bx + i % lv.w * cs, y = by + (i / lv.w | 0) * cs; if (lv.no.includes(i)) { box(x + 3, y + 5, cs - 6, cs - 6, 6, '#8a6a48'); box(x + 3, y + 2, cs - 6, cs - 7, 6, '#b48a5e'); g.fillStyle = '#d9b98c'; g.fillRect(x + cs * .44, y + 2, cs * .12, cs - 7); } else { box(x + .5, y + .5, cs - 1, cs - 1, 2, '#a98a68'); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, y + cs * .33, cs, 1.5); g.fillRect(x, y + cs * .66, cs, 1.5); } }
        const C = lv.col || '#1fb8a6'; g.strokeStyle = C; g.lineWidth = cs * .86; g.lineCap = 'square'; g.lineJoin = 'miter'; g.beginPath(); p.forEach((i, k) => { const [x, y] = ctr(i); k ? g.lineTo(x, y) : g.moveTo(x, y); }); if (p.length === 1) { const [x, y] = ctr(p[0]); g.lineTo(x + .1, y); } g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.setLineDash([2, 9]); g.beginPath(); p.forEach((i, k) => { const [x, y] = ctr(i); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
        const [hx, hy] = ctr(p[p.length - 1]), f = Math.min(1, dt * 22); if (Math.hypot(hx - v[0], hy - v[1]) > 3) ang = Math.abs(hx - v[0]) > Math.abs(hy - v[1]) ? Math.PI / 2 : 0; v = [lerp(v[0], hx, f), lerp(v[1], hy, f)];
        g.save(); g.translate(v[0], v[1]); g.rotate(ang); box(-cs * .36, -cs * .13 + 4, cs * .72, cs * .28, 6, 'rgba(0,0,0,.3)'); box(-cs * .36, -cs * .15, cs * .72, cs * .28, 6, shade(C, -.3)); box(-cs * .36, -cs * .15, cs * .72, cs * .09, 4, shade(C, .35)); g.strokeStyle = '#d5dadc'; g.lineWidth = 4; g.beginPath(); g.moveTo(cs * .36, 0); g.lineTo(cs * .43, 0); g.lineTo(cs * .43, cs * .26); g.lineTo(0, cs * .26); g.stroke(); box(-5, cs * .24, 10, cs * .24, 4, '#ff8a2b'); g.restore();
      } };
  } };

P.order = ['gates', 'pipes', 'wires', 'paint', 'cars'];
root.PUZ_H = { mark, COL };
})(this);
