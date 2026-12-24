// Ground Up: the rules of every puzzle, with no drawing. The game and the level maker (tools/gen.js) both use this,
// so a level the maker solves is solved by the same rules you play by.
(function (root) {
'use strict';
const L = {};

// ---------- block gates ----------
// level { w, h, walls: [[x,y]], blocks: [{ c, cells: [[dx,dy]], x, y, d }], gates: [{ c, side, at, len }] }
// pos: [[x,y] or null once out]. d 'h' or 'v' means it only slides that way.
L.gates = {
  start: lv => lv.blocks.map(b => [b.x, b.y]),
  grid(lv, pos, skip) {
    const G = new Int8Array(lv.w * lv.h).fill(-1);
    for (const [x, y] of lv.walls) G[y * lv.w + x] = 99;
    pos.forEach((p, i) => { if (p && i !== skip) for (const [dx, dy] of lv.blocks[i].cells) G[(p[1] + dy) * lv.w + p[0] + dx] = i; });
    return G;
  },
  fits(lv, G, b, x, y) {
    for (const [dx, dy] of b.cells) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= lv.w || Y >= lv.h || G[Y * lv.w + X] !== -1) return false; }
    return true;
  },
  // the gate this block would go out of from x,y, or null
  exit(lv, G, b, x, y) {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const [dx, dy] of b.cells) { x0 = Math.min(x0, x + dx); x1 = Math.max(x1, x + dx); y0 = Math.min(y0, y + dy); y1 = Math.max(y1, y + dy); }
    for (const g of lv.gates) {
      if (g.c !== b.c) continue;
      const v = g.side === 't' || g.side === 'b';
      if ((b.d === 'h' && v) || (b.d === 'v' && !v)) continue;
      if (g.side === 't' ? y0 !== 0 : g.side === 'b' ? y1 !== lv.h - 1 : g.side === 'l' ? x0 !== 0 : x1 !== lv.w - 1) continue;
      if (v ? x0 < g.at || x1 >= g.at + g.len : y0 < g.at || y1 >= g.at + g.len) continue;
      const [ox, oy] = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[g.side];
      let ok = true;
      for (const [dx, dy] of b.cells) for (let X = x + dx, Y = y + dy; ok && X >= 0 && Y >= 0 && X < lv.w && Y < lv.h; X += ox, Y += oy) if (G[Y * lv.w + X] !== -1) ok = false;
      if (ok) return g;
    }
    return null;
  },
  // everywhere block i can be slid to: Map key -> { x, y, from, exit }
  reach(lv, pos, i) {
    const b = lv.blocks[i], G = L.gates.grid(lv, pos, i), out = new Map(), q = [[pos[i][0], pos[i][1], null]];
    const dirs = b.d === 'h' ? [[1, 0], [-1, 0]] : b.d === 'v' ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    out.set(q[0][0] + ',' + q[0][1], { x: q[0][0], y: q[0][1], from: null, exit: L.gates.exit(lv, G, b, q[0][0], q[0][1]) });
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of dirs) {
        const X = x + dx, Y = y + dy, k = X + ',' + Y;
        if (out.has(k) || !L.gates.fits(lv, G, b, X, Y)) continue;
        out.set(k, { x: X, y: Y, from: x + ',' + y, exit: L.gates.exit(lv, G, b, X, Y) }); q.push([X, Y]);
      }
    }
    return out;
  },
  // fewest drags. Taking a block out when it can go never hurts, so that's always done first.
  solve(lv, cap) {
    const settle = (pos, mv) => {
      for (let again = true; again;) { again = false;
        for (let i = 0; i < pos.length; i++) if (pos[i]) for (const r of L.gates.reach(lv, pos, i).values()) if (r.exit) { mv = [...mv, [i, r.x, r.y, 1]]; pos = pos.slice(); pos[i] = null; again = true; break; } }
      return [pos, mv];
    };
    const first = settle(L.gates.start(lv), []), seen = new Set();
    // levels by relocations: every solution has the same number of exits
    let layer = [first]; seen.add(JSON.stringify(first[0]));
    while (layer.length) {
      const next = [];
      for (const [pos, mv] of layer) {
        if (pos.every(p => !p)) return { moves: mv, reloc: mv.filter(m => !m[3]).length, seen: seen.size };
        for (let i = 0; i < pos.length; i++) if (pos[i]) for (const r of L.gates.reach(lv, pos, i).values()) {
          if (r.x === pos[i][0] && r.y === pos[i][1]) continue;
          const p2 = pos.slice(); p2[i] = [r.x, r.y]; const k0 = JSON.stringify(p2); if (seen.has(k0)) continue; seen.add(k0);
          const s = settle(p2, [...mv, [i, r.x, r.y, 0]]), k = JSON.stringify(s[0]);
          if (k !== k0) { if (seen.has(k)) continue; seen.add(k); }
          next.push(s); if (seen.size > cap) return null;
        }
      }
      layer = next;
    }
    return false;
  },
};

// ---------- car park jam ----------
// level { w, h, cars: [{ x, y, len, dir, c }], queue: [c], kerb }  dir 0 up, 1 right, 2 down, 3 left. x,y is the nose.
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
L.cars = {
  cells: c => Array.from({ length: c.len }, (_, i) => [c.x - DX[c.dir] * i, c.y - DY[c.dir] * i]),
  start: lv => ({ gone: lv.cars.map(() => 0), kerb: [], q: 0 }),
  // the car in the way, or -1 if it's clear
  block(lv, S, i) {
    const c = lv.cars[i], at = {};
    lv.cars.forEach((o, j) => { if (j !== i && !S.gone[j]) for (const [x, y] of L.cars.cells(o)) at[x + ',' + y] = j; });
    for (let x = c.x + DX[c.dir], y = c.y + DY[c.dir]; x >= 0 && y >= 0 && x < lv.w && y < lv.h; x += DX[c.dir], y += DY[c.dir]) if (at[x + ',' + y] != null) return at[x + ',' + y];
    return -1;
  },
  send(lv, S, i) {
    const T = { gone: S.gone.slice(), kerb: [...S.kerb, i], q: S.q, left: [] }; T.gone[i] = 1;
    for (let k; (k = T.kerb.findIndex(j => lv.cars[j].c === lv.queue[T.q])) >= 0;) { T.left.push(T.kerb[k]); T.kerb.splice(k, 1); T.q++; }
    return T;
  },
  won: (lv, S) => S.q >= lv.queue.length,
  stuck: (lv, S) => S.q < lv.queue.length && S.kerb.length >= lv.kerb,
  solve(lv) {
    const bad = new Set(); let n = 0;
    const go = (S, mv) => {
      if (L.cars.won(lv, S)) return mv; if (L.cars.stuck(lv, S)) return null;
      const k = S.gone.join(''); if (bad.has(k) || ++n > 60000) return null;
      for (let i = 0; i < lv.cars.length; i++) if (!S.gone[i] && L.cars.block(lv, S, i) < 0) { const r = go(L.cars.send(lv, S, i), [...mv, i]); if (r) return r; }
      bad.add(k); return null;
    };
    return go(L.cars.start(lv), []);
  },
};

// ---------- load the van ----------
// level { w, h, no: [[x,y]], pieces: [{ cells }], rot }
L.van = {
  turn(cells, r) { let c = cells; for (let i = 0; i < r; i++) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1])); return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); },
  fits(lv, put, i, x, y, r) {
    const used = new Set(lv.no.map(p => p.join()));
    put.forEach((p, j) => { if (p && j !== i) for (const [a, b] of L.van.turn(lv.pieces[j].cells, p[2])) used.add((a + p[0]) + ',' + (b + p[1])); });
    return L.van.turn(lv.pieces[i].cells, r).every(([a, b]) => a + x >= 0 && b + y >= 0 && a + x < lv.w && b + y < lv.h && !used.has((a + x) + ',' + (b + y)));
  },
  won: put => put.every(Boolean),
  // how many ways it packs, up to cap. Same shaped pieces swapped don't count as different.
  count(lv, cap) {
    const n = lv.w * lv.h, G = new Uint8Array(n); for (const [x, y] of lv.no) G[y * lv.w + x] = 1;
    const kinds = [], key = c => c.map(p => p.join()).join(' ');
    for (const p of lv.pieces) {
      const forms = []; for (let r = 0; r < (lv.rot ? 4 : 1); r++) { const t = L.van.turn(p.cells, r), k = key(t); if (!forms.some(f => f.k === k)) forms.push({ k, t }); }
      const id = forms.map(f => f.k).sort().join('|'), old = kinds.find(k => k.id === id); if (old) old.n++; else kinds.push({ id, forms, n: 1 });
    }
    let found = 0, steps = 0;
    const go = () => {
      if (found >= cap || ++steps > 3e6) return;
      let i = 0; while (i < n && G[i]) i++; if (i === n) { found++; return; }
      const X = i % lv.w, Y = (i / lv.w) | 0;
      for (const K of kinds) if (K.n) for (const f of K.forms) {
        const [ax] = f.t[0], cs = f.t.map(([a, b]) => [a - ax + X, b + Y]);
        if (!cs.every(([a, b]) => a >= 0 && a < lv.w && b < lv.h && !G[b * lv.w + a])) continue;
        cs.forEach(([a, b]) => { G[b * lv.w + a] = 1; }); K.n--; go(); K.n++; cs.forEach(([a, b]) => { G[b * lv.w + a] = 0; });
      }
    };
    go(); return steps > 3e6 ? cap : found;
  },
};

// ---------- screws and planks ----------
// level { planks: [{ x, y, len, a, c }] bottom first, screws: [{ p, x, y, c }], boxes: [c], open, spare }
const PW = 17, SR = 11;       // half a plank's width, a screw head's radius
L.screws = {
  PW, SR,
  // how far a point is from a plank's edge (minus is underneath it)
  gap(p, x, y) { const dx = x - p.x, dy = y - p.y, u = Math.abs(dx * Math.cos(p.a) + dy * Math.sin(p.a)) - p.len / 2, v = Math.abs(-dx * Math.sin(p.a) + dy * Math.cos(p.a)) - PW; return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); },
  start: lv => ({ out: lv.screws.map(() => 0), spare: [], box: lv.boxes.slice(0, lv.open).map(c => ({ c, n: 0 })), next: Math.min(lv.open, lv.boxes.length) }),
  up: (lv, S, p) => lv.screws.some((s, i) => s.p === p && !S.out[i]),
  // the plank lying over this screw, or -1
  under(lv, S, i) { const s = lv.screws[i]; for (let p = lv.planks.length - 1; p > s.p; p--) if (L.screws.gap(lv.planks[p], s.x, s.y) < SR && L.screws.up(lv, S, p)) return p; return -1; },
  can(lv, S, i) { return !S.out[i] && L.screws.under(lv, S, i) < 0 && (S.box.some(b => b && b.c === lv.screws[i].c) || S.spare.length < lv.spare); },
  // log says where things went, for the animation
  undo1(lv, S, i) {
    const T = { out: S.out.slice(), spare: S.spare.slice(), box: S.box.map(b => b && { ...b }), next: S.next, log: [] }, c = lv.screws[i].c;
    T.out[i] = 1; const b = T.box.findIndex(b => b && b.c === c);
    if (b >= 0) { T.log.push(['box', i, b, T.box[b].n]); T.box[b].n++; } else { T.log.push(['spare', i, T.spare.length]); T.spare.push(i); }
    for (let k; (k = T.box.findIndex(b => b && b.n >= 3)) >= 0;) {
      T.log.push(['full', k]); T.box[k] = T.next < lv.boxes.length ? { c: lv.boxes[T.next++], n: 0 } : null;
      if (T.box[k]) for (let j; T.box[k].n < 3 && (j = T.spare.findIndex(s => lv.screws[s].c === T.box[k].c)) >= 0;) { T.log.push(['box', T.spare[j], k, T.box[k].n]); T.spare.splice(j, 1); T.box[k].n++; }
    }
    return T;
  },
  won: S => S.out.every(Boolean),
  stuck: (lv, S) => !L.screws.won(S) && !lv.screws.some((s, i) => L.screws.can(lv, S, i)),
  solve(lv) {
    const bad = new Set(); let n = 0;
    const go = (S, mv) => {
      if (L.screws.won(S)) return mv;
      const k = S.out.join('') + S.box.map(b => b ? b.c + '' + b.n : '-').join('') + S.next; if (bad.has(k) || ++n > 40000) return null;
      const can = lv.screws.map((s, i) => i).filter(i => L.screws.can(lv, S, i)).sort((a, b) => S.box.some(x => x && x.c === lv.screws[b].c) - S.box.some(x => x && x.c === lv.screws[a].c));
      for (const i of can) { const r = go(L.screws.undo1(lv, S, i), [...mv, i]); if (r) return r; }
      bad.add(k); return null;
    };
    return go(L.screws.start(lv), []);
  },
};

// ---------- pipe turn ----------
// level { w, h, m: [mask], src: [[cell, kind]], end: { cell: kind } }  mask 1 up, 2 right, 4 down, 8 left. kind 0 cold, 1 hot
L.pipes = {
  turn: m => ((m << 1) & 15) | (m >> 3),
  // where the water gets to, where it leaks and whether it mixes
  flow(lv, m) {
    const wet = m.map(() => 0), leaks = []; let mix = false;
    m.forEach((k, i) => { for (let d = 0; d < 4; d++) if (k & (1 << d)) { const x = i % lv.w + DX[d], y = ((i / lv.w) | 0) + DY[d], j = y * lv.w + x; if (x < 0 || y < 0 || x >= lv.w || y >= lv.h || !(m[j] & (1 << ((d + 2) % 4)))) leaks.push([i, d]); } });
    for (const [s, kind] of lv.src) {
      const q = [s], bit = kind + 1; if (wet[s] & bit) continue; wet[s] |= bit;
      while (q.length) { const i = q.pop(); for (let d = 0; d < 4; d++) if (m[i] & (1 << d)) { const x = i % lv.w + DX[d], y = ((i / lv.w) | 0) + DY[d], j = y * lv.w + x; if (x < 0 || y < 0 || x >= lv.w || y >= lv.h || !(m[j] & (1 << ((d + 2) % 4))) || wet[j] & bit) continue; wet[j] |= bit; q.push(j); } }
    }
    if (wet.some(w => w === 3)) mix = true;
    const wrong = Object.keys(lv.end).some(i => wet[i] && wet[i] !== lv.end[i] + 1);
    return { wet, leaks, mix, won: !mix && !wrong && !leaks.length && wet.every((w, i) => w || !m[i]) };
  },
};

// ---------- wire match ----------
// level { w, h, pairs: [[a, b]] }  cells are y * w + x
L.wires = {
  near(w, a, b) { const dx = Math.abs(a % w - b % w), dy = Math.abs(((a / w) | 0) - ((b / w) | 0)); return dx + dy === 1; },
  joined: (lv, paths, i) => { const p = paths[i], [a, b] = lv.pairs[i]; return p.length > 1 && ((p[0] === a && p[p.length - 1] === b) || (p[0] === b && p[p.length - 1] === a)); },
  won: (lv, paths) => lv.pairs.every((_, i) => L.wires.joined(lv, paths, i)) && paths.reduce((n, p) => n + p.length, 0) === lv.w * lv.h,
};

// ---------- one line paint ----------
// level { w, h, no: [cell], start }
L.paint = {
  won: (lv, path) => path.length === lv.w * lv.h - lv.no.length,
  nbr(lv, i) { const x = i % lv.w, y = (i / lv.w) | 0, o = []; if (y) o.push(i - lv.w); if (x < lv.w - 1) o.push(i + 1); if (y < lv.h - 1) o.push(i + lv.w); if (x) o.push(i - 1); return o; },
};

// ---------- untangle ----------
// level { n: [[x, y]], e: [[a, b]], fix: [i] }
L.tangle = {
  R: 13,
  hit(p, e, f) {      // do two cables cross?
    const [a, b] = e, [c, d] = f; if (a === c || a === d || b === c || b === d) return false;
    const o = (i, j, k) => (p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) - (p[j][1] - p[i][1]) * (p[k][0] - p[i][0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  },
  far(p, e, i) { const [a, b] = [p[e[0]], p[e[1]]], dx = b[0] - a[0], dy = b[1] - a[1], q = p[i], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]); },
  // cables that still cross another, or run under a plug that isn't theirs
  bad(lv, p) {
    const B = new Set();
    lv.e.forEach((e, i) => { for (let j = i + 1; j < lv.e.length; j++) if (L.tangle.hit(p, e, lv.e[j])) { B.add(i); B.add(j); } p.forEach((_, k) => { if (k !== e[0] && k !== e[1] && L.tangle.far(p, e, k) < L.tangle.R - 2) B.add(i); }); });
    return B;
  },
};

// ---------- gear train ----------
// level { pegs: [[x, y]], motor: { x, y, r }, outs: [{ x, y, r, dir }], cogs: [r] }  put[cog] = peg or -1
L.gears = {
  EPS: 1.2,
  all(lv, put) { const g = [{ ...lv.motor, k: 'm' }, ...lv.outs.map((o, i) => ({ ...o, k: 'o', i }))]; put.forEach((p, i) => { if (p >= 0) g.push({ x: lv.pegs[p][0], y: lv.pegs[p][1], r: lv.cogs[i], k: 'c', i }); }); return g; },
  clash(lv, put, i, peg) { const [x, y] = lv.pegs[peg], r = lv.cogs[i]; return L.gears.all(lv, put.map((p, j) => j === i ? -1 : p)).some(g => Math.hypot(g.x - x, g.y - y) < g.r + r - L.gears.EPS); },
  run(lv, put) {
    const g = L.gears.all(lv, put), sp = g.map(() => 0), q = [0]; sp[0] = 1; let jam = false;
    while (q.length) { const i = q.shift(); for (let j = 0; j < g.length; j++) if (j !== i && Math.abs(Math.hypot(g[i].x - g[j].x, g[i].y - g[j].y) - g[i].r - g[j].r) <= L.gears.EPS) { if (!sp[j]) { sp[j] = -sp[i]; q.push(j); } else if (sp[j] === sp[i]) jam = true; } }
    return { g, sp, jam, won: !jam && g.every((o, i) => o.k !== 'o' || sp[i] === o.dir) };
  },
};

// ---------- room planner ----------
// level { w, h, no: [cell], win: [cell], items: [id], clues: [[kind, a, b]] }  at[item] = cell or -1
const row = (lv, c) => (c / lv.w) | 0, col = (lv, c) => c % lv.w;
L.rooms = {
  // true, false, or null when it can't be told yet
  ok(lv, at, [k, a, b]) {
    const A = at[a], B2 = b == null ? 0 : at[b]; if (A < 0 || B2 < 0) return null;
    const near = () => L.wires.near(lv.w, A, B2);
    switch (k) {
      case 'by': return near();
      case 'notby': return !near();
      case 'left': return row(lv, A) === row(lv, B2) && col(lv, A) === col(lv, B2) - 1;
      case 'above': return col(lv, A) === col(lv, B2) && row(lv, A) === row(lv, B2) - 1;
      case 'samerow': return row(lv, A) === row(lv, B2);
      case 'samecol': return col(lv, A) === col(lv, B2);
      case 'win': return lv.win.includes(A);
      case 'notwin': return !lv.win.includes(A);
      case 'corner': return (row(lv, A) === 0 || row(lv, A) === lv.h - 1) && (col(lv, A) === 0 || col(lv, A) === lv.w - 1);
      case 'top': return row(lv, A) === 0;
      case 'bottom': return row(lv, A) === lv.h - 1;
    }
  },
  won: (lv, at) => at.every(c => c >= 0) && lv.clues.every(c => L.rooms.ok(lv, at, c)),
  count(lv, cap) {
    const at = lv.items.map(() => -1), free = []; for (let i = 0; i < lv.w * lv.h; i++) if (!lv.no.includes(i)) free.push(i);
    const by = lv.items.map((_, i) => lv.clues.filter(c => Math.max(c[1], c[2] == null ? 0 : c[2]) === i)); let n = 0;
    const go = i => { if (n >= cap) return; if (i === at.length) { n++; return; } for (const c of free) if (!at.includes(c)) { at[i] = c; if (by[i].every(q => L.rooms.ok(lv, at, q))) go(i + 1); at[i] = -1; } };
    go(0); return n;
  },
};

if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
