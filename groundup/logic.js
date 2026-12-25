// Ground Up: the rules of every puzzle, with no drawing. The game and the level maker (tools/gen.js) both use this,
// so a level the maker solves is solved by the same rules you play by.
(function (root) {
'use strict';
const L = {};

// ---------- block gates ----------
// level { w, h, walls: [[x,y]], blocks: [{ c, cells: [[dx,dy]], x, y, d }], gates: [{ c, side, at, len }] }
// pos: [[x,y] or null once out]. d 'h' or 'v' means it only slides that way. hold: n on a block means it's nailed down
// until n others are out. shut: n on a gate means the shutter's down until n are out. c2 on a block means two colours:
// its c gate only takes the outer colour off (pos becomes [x,y,1]) and then it needs its c2 gate.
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
  // what's left of block i once it reaches a gate: gone, or down to its second colour
  after: (lv, pos, i, r) => lv.blocks[i].c2 != null && !pos[i][2] ? [r.x, r.y, 1] : null,
  out: pos => pos.reduce((n, p) => n + (p ? 0 : 1), 0),
  // the gate this block would go out of from x,y, or null. n is how many are out already
  exit(lv, G, b, x, y, n) {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const [dx, dy] of b.cells) { x0 = Math.min(x0, x + dx); x1 = Math.max(x1, x + dx); y0 = Math.min(y0, y + dy); y1 = Math.max(y1, y + dy); }
    for (const g of lv.gates) {
      if (g.c !== b.c || (g.shut || 0) > n) continue;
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
    const b0 = lv.blocks[i], b = pos[i][2] ? { ...b0, c: b0.c2 } : b0, G = L.gates.grid(lv, pos, i), out = new Map(), n = L.gates.out(pos), q = [[pos[i][0], pos[i][1], null]];
    if ((b.hold || 0) > n) return out.set(q[0][0] + ',' + q[0][1], { x: q[0][0], y: q[0][1], from: null, exit: null, held: b.hold - n });
    const dirs = b.d === 'h' ? [[1, 0], [-1, 0]] : b.d === 'v' ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    out.set(q[0][0] + ',' + q[0][1], { x: q[0][0], y: q[0][1], from: null, exit: L.gates.exit(lv, G, b, q[0][0], q[0][1], n) });
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of dirs) {
        const X = x + dx, Y = y + dy, k = X + ',' + Y;
        if (out.has(k) || !L.gates.fits(lv, G, b, X, Y)) continue;
        out.set(k, { x: X, y: Y, from: x + ',' + y, exit: L.gates.exit(lv, G, b, X, Y, n) }); q.push([X, Y]);
      }
    }
    return out;
  },
  // fewest drags. Taking a block out when it can go never hurts, so that's always done first.
  solve(lv, cap) {
    const settle = (pos, mv) => {
      for (let again = true; again;) { again = false;
        for (let i = 0; i < pos.length; i++) if (pos[i]) for (const r of L.gates.reach(lv, pos, i).values()) if (r.exit) { mv = [...mv, [i, r.x, r.y, 1]]; pos = pos.slice(); pos[i] = L.gates.after(lv, pos, i, r); again = true; break; } }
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
          const p2 = pos.slice(); p2[i] = [r.x, r.y, ...pos[i].slice(2)]; const k0 = JSON.stringify(p2); if (seen.has(k0)) continue; seen.add(k0);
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

if (typeof module !== 'undefined') module.exports = L; else root.L = L;
})(this);
