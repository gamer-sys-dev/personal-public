// Makes levels.js: ten levels of each puzzle, every one solved here by the game's own rules (logic.js).
// node tools/gen.js [puzzle]   makes just that one again and leaves the rest. Solutions go to tools/solutions.json for tests.
const fs = require('fs'), path = require('path'), L = require('../logic.js');
const OUT = path.join(__dirname, '../levels.js'), SOL = path.join(__dirname, 'solutions.json');
let seed = 1; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const G = {};

G.gates = n => {
  const [w, h, nb, nc, arrows, target] = [[4, 5, 3, 3, 0, 1], [5, 5, 4, 3, 0, 1], [5, 6, 5, 4, 0, 2], [5, 6, 6, 4, 0, 3], [5, 6, 6, 4, .4, 4], [5, 6, 7, 5, .3, 5], [5, 6, 7, 5, .3, 6], [5, 6, 8, 5, .3, 7], [5, 7, 8, 5, .3, 8], [5, 7, 9, 6, .3, 10]][n];
  const SH = [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]];
  let best = null; const t0 = Date.now(), lim = n < 4 ? 8000 : n < 7 ? 45000 : 80000;
  while (Date.now() - t0 < lim) {
    const lv = { w, h, walls: [], blocks: [], gates: [] };
    if (n > 2 && R() < .5) for (let i = 0; i < ri(1, 2); i++) { const p = [ri(0, w - 1), ri(0, h - 1)]; if (!lv.walls.some(q => q.join() === p.join())) lv.walls.push(p); }
    const pos = [];
    for (let t = 0; t < 200 && lv.blocks.length < nb; t++) {
      const cells = pick(SH), x = ri(0, w - 1), y = ri(0, h - 1), b = { c: lv.blocks.length < nc ? lv.blocks.length : ri(0, nc - 1), cells, x, y };
      if (!L.gates.fits(lv, L.gates.grid(lv, pos), b, x, y)) continue;
      const bw = Math.max(...cells.map(c => c[0])) + 1, bh = Math.max(...cells.map(c => c[1])) + 1;
      if (R() < arrows && bw !== bh) b.d = bw > bh ? 'h' : 'v';
      lv.blocks.push(b); pos.push([x, y]);
    }
    if (lv.blocks.length < nb) continue;
    let ok = true; const edge = { t: Array(w).fill(0), b: Array(w).fill(0), l: Array(h).fill(0), r: Array(h).fill(0) };
    for (let c = 0; ok && c < nc; c++) {
      const bs = lv.blocks.filter(b => b.c === c); ok = false;
      for (let t = 0; t < 30 && !ok; t++) {
        const side = pick(['t', 'b', 'l', 'r']), v = side === 't' || side === 'b';
        if (bs.some(b => (b.d === 'h' && v) || (b.d === 'v' && !v))) continue;
        const len = Math.max(...bs.map(b => Math.max(...b.cells.map(q => q[v ? 0 : 1])) + 1)), at = ri(0, (v ? w : h) - len);
        if (at < 0 || edge[side].slice(at, at + len).some(Boolean)) continue;
        edge[side].fill(1, at, at + len); lv.gates.push({ c, side, at, len }); ok = true;
      }
    }
    if (!ok) continue;
    const s = L.gates.solve(lv, n < 4 ? 1500 : 2500); if (!s) continue;
    const d = Math.abs(s.reloc - target); if (!best || d < best.d) { best = { d, lv, s }; if (!d) break; }
  }
  const { lv, s } = best; lv.par = s.moves.length; lv.lim = lv.par + Math.max(3, Math.ceil(lv.par * .6));
  return [lv, s.moves, 'drags ' + lv.par + ' reloc ' + s.reloc];
};

const play = (lv, A, N) => { let w = 0; for (let k = 0; k < N; k++) { let S = A.start(lv); while (!A.won(lv, S) && !A.stuck(lv, S)) { const m = A.next(lv, S); if (m == null) break; S = A.go(lv, S, m); } if (A.won(lv, S)) w++; } return w / N; };
// a hasty player: takes what obviously helps, otherwise anything
const hastyCar = { ...L.cars, go: L.cars.send, next: (lv, S) => { const c = lv.cars.map((_, i) => i).filter(i => !S.gone[i] && L.cars.block(lv, S, i) < 0), g = c.filter(i => lv.cars[i].c === lv.queue[S.q]); return c.length ? pick(g.length ? g : c) : null; } };
const hastyScrew = { start: L.screws.start, won: (lv, S) => L.screws.won(S), stuck: L.screws.stuck, go: L.screws.undo1, next: (lv, S) => { const c = lv.screws.map((_, i) => i).filter(i => L.screws.can(lv, S, i)), g = c.filter(i => S.box.some(b => b && b.c === lv.screws[i].c)); return c.length ? pick(g.length ? g : c) : null; } };

G.cars = n => {
  const [w, h, nc, cols, kerb, rate] = [[5, 5, 5, 3, 3, .7], [5, 6, 7, 3, 3, .5], [6, 6, 9, 4, 3, .35], [6, 7, 11, 4, 3, .2], [6, 7, 12, 5, 4, .2], [6, 8, 13, 5, 3, .1], [7, 8, 15, 5, 4, .1], [7, 8, 16, 6, 4, .05], [7, 9, 18, 6, 4, .02], [7, 9, 20, 6, 4, .008]][n];
  let best = null; const t0 = Date.now();
  while (Date.now() - t0 < 12000) {
    const lv = { w, h, cars: [], queue: [], kerb }, used = {};
    for (let t = 0; t < 600 && lv.cars.length < nc; t++) { const c = { x: ri(0, w - 1), y: ri(0, h - 1), len: R() < .25 ? 3 : 2, dir: ri(0, 3), c: ri(0, cols - 1) }, cs = L.cars.cells(c); if (cs.some(([x, y]) => x < 0 || y < 0 || x >= w || y >= h || used[x + ',' + y])) continue; cs.forEach(p => { used[p] = 1; }); lv.cars.push(c); }
    if (lv.cars.length < nc) continue;
    const S = L.cars.start(lv), hold = [];
    for (let left = nc; left || hold.length;) {
      const clear = lv.cars.map((_, i) => i).filter(i => !S.gone[i] && L.cars.block(lv, S, i) < 0);
      if (hold.length && (hold.length >= kerb - 1 || !clear.length || R() < .3)) { lv.queue.push(lv.cars[hold.splice(ri(0, hold.length - 1), 1)[0]].c); continue; }
      if (!clear.length) break; const i = pick(clear); S.gone[i] = 1; hold.push(i); left--;
    }
    if (lv.queue.length < nc) continue;
    const r = play(lv, hastyCar, 60), d = Math.abs(r - rate); if (best && d >= best.d) continue;
    const s = L.cars.solve(lv); if (!s) continue; best = { d, lv, s, r }; if (d < .01 && rate > .1) break;
  }
  return [best.lv, best.s, 'hasty wins ' + best.r];
};

G.van = n => {
  const [w, h, no, rot, lo, hi, want] = [[4, 3, 0, 0, 2, 4, 6], [4, 4, 1, 0, 3, 4, 4], [4, 5, 2, 0, 3, 5, 3], [5, 5, 2, 0, 3, 5, 2], [4, 4, 1, 1, 3, 4, 4], [5, 5, 2, 1, 3, 5, 4], [5, 6, 2, 1, 3, 5, 3], [6, 6, 3, 1, 3, 5, 2], [6, 7, 3, 1, 4, 5, 2], [6, 7, 2, 1, 5, 5, 1]][n];
  let best = null; const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    const id = Array(w * h).fill(-1), noC = []; const spots = mix([[0, h - 1], [w - 1, h - 1], [0, 0], [w - 1, 0]]); for (let i = 0; i < no; i++) { noC.push(spots[i]); id[spots[i][1] * w + spots[i][0]] = -2; }
    const ps = [];
    for (;;) {
      // start from the most hemmed in gap so nothing gets stranded
      const free = id.map((v, i) => v === -1 ? i : -1).filter(i => i >= 0); if (!free.length) break;
      const nb = i => L.paint.nbr({ w, h }, i).filter(j => id[j] === -1); free.sort((a, b) => nb(a).length - nb(b).length || a - b);
      const cs = [free[0]]; id[free[0]] = ps.length; const size = ri(lo, hi);
      while (cs.length < size) { const f = [...new Set(cs.flatMap(nb))]; if (!f.length) break; const c = pick(f); id[c] = ps.length; cs.push(c); }
      ps.push(cs);
    }
    if (ps.some(p => p.length < lo) || (rot && ps.length > 9)) continue;
    const keys = new Set(), lv = { w, h, no: noC, rot, pieces: [] }, sol = [];
    for (const p of ps) { const xy = p.map(i => [i % w, (i / w) | 0]), mx = Math.min(...xy.map(q => q[0])), my = Math.min(...xy.map(q => q[1])), cells = L.van.turn(xy, 0), r = rot ? ri(0, 3) : 0; lv.pieces.push({ cells: L.van.turn(cells, r) }); sol.push([mx, my, (4 - r) % 4]); keys.add([0, 1, 2, 3].map(k => L.van.turn(cells, k).join(' ')).sort()[0]); }
    const c = L.van.count(lv, 40), d = Math.abs(c - want) + (ps.length - keys.size) * 2 + ps.filter(p => p.length < 3).length;
    if (!best || d < best.d) { best = { d, lv, sol, c }; if (!d) break; }
  }
  const o = mix(best.lv.pieces.map((_, i) => i)); best.lv.pieces = o.map(i => best.lv.pieces[i]);
  return [best.lv, o.map(i => best.sol[i]), best.lv.pieces.length + ' pieces, packs ' + best.c + ' ways'];
};

G.screws = n => {
  const [np, cols, open, spare, rate] = [[3, 3, 2, 3, .9], [4, 3, 2, 3, .7], [5, 4, 2, 3, .5], [6, 4, 2, 3, .4], [7, 5, 2, 3, .3], [8, 5, 2, 3, .2], [8, 6, 2, 3, .12], [9, 6, 2, 3, .08], [10, 6, 2, 3, .04], [11, 6, 2, 3, .015]][n];
  let best = null; const t0 = Date.now();
  while (Date.now() - t0 < 25000) {
    const lv = { planks: [], screws: [], boxes: [], open, spare }; let ok = true;
    for (let i = 0, t = 0; i < np && ok; t++) {
      if (t > 300) { ok = false; break; }
      const len = ri(95, 230), a = pick([0, 0, 90, 90, 45, -45, 30, -30, 60, -60]) * Math.PI / 180, ex = Math.abs(Math.cos(a)) * len / 2 + 18, ey = Math.abs(Math.sin(a)) * len / 2 + 18;
      if (ex > 170 || ey > 185) continue;
      const p = { x: Math.round(30 + ex + R() * (340 - 2 * ex)), y: Math.round(190 + ey + R() * (380 - 2 * ey)), len, a: +a.toFixed(4), c: ri(0, 4) };
      const k = len > 170 && R() < .7 ? [-1, 0, 1] : [-1, 1], ss = k.map(q => ({ p: i, x: Math.round(p.x + Math.cos(a) * q * (len / 2 - 19)), y: Math.round(p.y + Math.sin(a) * q * (len / 2 - 19)) }));
      if (ss.some(s => lv.screws.some(o => Math.hypot(o.x - s.x, o.y - s.y) < 2 * L.screws.SR + 5))) continue;
      if (lv.screws.some(o => { const g = L.screws.gap(p, o.x, o.y); return g > -5 && g < L.screws.SR + 2; })) continue;
      if (i && !lv.planks.some(o => { for (let u = -.5; u <= .5; u += .1) if (L.screws.gap(o, p.x + Math.cos(a) * len * u, p.y + Math.sin(a) * len * u) < 0) return true; return false; })) continue;
      lv.planks.push(p); lv.screws.push(...ss); i++;
    }
    if (!ok || lv.screws.length % 3) continue;
    const hid = lv.screws.filter((s, i) => { s.c = 0; return L.screws.under(lv, L.screws.start(lv), i) >= 0; }).length; if (hid < np * .4 - 1) continue;
    // colour them from an order that works
    const out = lv.screws.map(() => 0), ord = []; while (ord.length < out.length) { const S = { out }, i = pick(out.map((_, i) => i).filter(i => !out[i] && L.screws.under(lv, S, i) < 0)); out[i] = 1; ord.push(i); }
    const left = ord.slice(); let last = -1; while (left.length) { let c; do c = ri(0, cols - 1); while (c === last && cols > 1); last = c; for (let k = 0; k < 3; k++) lv.screws[left.splice(Math.min(left.length - 1, ri(0, n < 2 ? 2 : 5)), 1)[0]].c = c; lv.boxes.push(c); }
    const r = play(lv, hastyScrew, 60), d = Math.abs(r - rate) - hid * .002; if (best && d >= best.d) continue;
    const s = L.screws.solve(lv); if (!s) continue; best = { d, lv, s, r, hid };
  }
  return [best.lv, best.s, best.lv.screws.length + ' screws, ' + best.hid + ' covered, hasty wins ' + best.r];
};

G.pipes = n => {
  const [w, h, kinds] = [[4, 4, 1], [5, 5, 1], [5, 6, 1], [5, 5, 2], [5, 7, 2], [6, 7, 2], [6, 8, 2], [7, 8, 2], [7, 9, 2], [8, 10, 2]][n];
  for (;;) {
    const N = w * h, own = Array(N).fill(-1), m = Array(N).fill(0), src = [], act = [];
    const roots = kinds === 1 ? [ri(0, w - 1)] : [0, w - 1]; roots.forEach((c, k) => { own[c] = k; src.push([c, k]); act.push([c]); });
    for (let k = 0; act.some(a => a.length); k = (k + 1) % kinds) {
      const a = act[k]; if (!a.length) continue; const ai = R() < .7 ? a.length - 1 : ri(0, a.length - 1), i = a[ai];
      const ds = mix([0, 1, 2, 3]).filter(d => { const x = i % w + DX[d], y = ((i / w) | 0) + DY[d]; return x >= 0 && y >= 0 && x < w && y < h && own[y * w + x] < 0; });
      const deg = [1, 2, 4, 8].filter(b => m[i] & b).length; if (!ds.length || deg >= 3) { a.splice(ai, 1); continue; }
      const d = ds[0], j = i + DX[d] + DY[d] * w; own[j] = k; m[i] |= 1 << d; m[j] |= 1 << ((d + 2) % 4); a.push(j);
    }
    if (own.includes(-1) || m.includes(0)) continue;
    const size = own.filter(o => o === 0).length; if (kinds === 2 && Math.abs(size - N / 2) > N * .15) continue;
    const end = {}; if (kinds === 2) m.forEach((k, i) => { if ([1, 2, 4, 8].includes(k) && !src.some(s => s[0] === i)) end[i] = own[i]; });
    const taps = [], st = m.map((k, i) => { let r = ri(1, 3), s = k; for (let q = 0; q < r; q++) s = L.pipes.turn(s); let t = 0, z = s; while (z !== k) { z = L.pipes.turn(z); t++; } for (let q = 0; q < t; q++) taps.push(i); return s; });
    const lv = { w, h, m: st, src, end, par: taps.length }; if (!L.pipes.flow(lv, m).won || L.pipes.flow(lv, st).won) continue;
    return [lv, taps, 'taps ' + taps.length];
  }
};

// every way to join the pairs and fill the board, up to cap (null if it takes too long)
function wireCount(lv, cap, budget) {
  const { w, h } = lv, N = w * h, own = Array(N).fill(-1), nb = Array.from({ length: N }, (_, i) => L.paint.nbr(lv, i)); lv.pairs.forEach(([a, b], k) => { own[a] = own[b] = k; });
  let n = 0, st = 0; const goal = lv.pairs.map(p => p[1]);
  const dead = (k, head) => { for (let i = 0; i < N; i++) if (own[i] < 0) { let f = 0; for (const j of nb[i]) if (own[j] < 0 || j === head || j === goal[k]) f++; else for (let q = k + 1; q < goal.length; q++) if (j === lv.pairs[q][0] || j === lv.pairs[q][1]) { f++; break; } if (f < 2) return true; } return false; };
  const joined = (k, head) => { // can each later pair still meet?
    const comp = Array(N).fill(-1); let c = 0; for (let i = 0; i < N; i++) if (own[i] < 0 && comp[i] < 0) { const q = [i]; comp[i] = c; while (q.length) for (const j of nb[q.pop()]) if (own[j] < 0 && comp[j] < 0) { comp[j] = c; q.push(j); } c++; }
    const meet = (a, b) => nb[a].includes(b) || nb[a].some(x => comp[x] >= 0 && nb[b].some(y => comp[y] === comp[x])); if (!meet(head, goal[k])) return false;
    for (let q = k + 1; q < goal.length; q++) if (!meet(lv.pairs[q][0], goal[q])) return false; return true; };
  const go = (k, head) => {
    if (n >= cap || st > budget) return; st++;
    if (dead(k, head) || !joined(k, head)) return;
    for (const j of nb[head]) {
      if (j === goal[k]) { if (k === goal.length - 1) { if (!own.includes(-1)) n++; } else go(k + 1, lv.pairs[k + 1][0]); }
      else if (own[j] < 0) { own[j] = k; go(k, j); own[j] = -1; }
    }
  };
  go(0, lv.pairs[0][0]); return st > budget ? null : n;
}
// a random path through every cell, shuffled by backbiting
function snake(w, h, no, turns) {
  const N = w * h, p = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.push(y * w + (y % 2 ? w - 1 - x : x));
  const lv = { w, h }; let q = p; for (let t = 0; t < turns; t++) { if (R() < .5) q.reverse(); const e = q[q.length - 1], i = q.indexOf(pick(L.paint.nbr(lv, e))); if (i === q.length - 2) continue; q = [...q.slice(0, i + 1), ...q.slice(i + 1).reverse()]; } return q;
}
G.wires = n => {
  const [w, h, k] = [[4, 4, 3], [5, 5, 4], [5, 5, 5], [6, 6, 5], [6, 6, 6], [6, 7, 6], [6, 7, 7], [7, 7, 7], [7, 7, 8], [7, 8, 9]][n];
  for (let t = 0; ; t++) {
    const p = snake(w, h, [], w * h * 12), cut = mix(Array.from({ length: w * h - 1 }, (_, i) => i + 1)).slice(0, k - 1).sort((a, b) => a - b), segs = [0, ...cut].map((c, i) => p.slice(c, cut[i] || p.length));
    if (segs.some(s => s.length < 3 || L.wires.near(w, s[0], s[s.length - 1]))) continue;
    if (segs.some(s => s.some((a, i) => s.some((b, j) => j > i + 1 && L.wires.near(w, a, b))))) continue;   // no doubling back on itself
    const lv = { w, h, pairs: segs.map(s => [s[0], s[s.length - 1]]) }; if (wireCount(lv, 2, 60000) !== 1) continue;
    return [lv, segs, 'only one answer, try ' + t];
  }
};

G.paint = n => {
  const [w, h, holes] = [[3, 4, 1], [4, 4, 2], [4, 5, 3], [5, 5, 4], [5, 6, 5], [5, 7, 6], [6, 7, 7], [6, 8, 8], [7, 8, 9], [7, 9, 10]][n];
  let best = null; const t0 = Date.now();
  while (Date.now() - t0 < 9000) {
    // cut the ends off a full path to make holes, then swap which cells by backbiting again
    const no = new Set(); let path = null; const nb = i => L.paint.nbr({ w, h }, i);
    while (no.size < holes) no.add(ri(0, w * h - 1));
    const need = w * h - holes; let st = 0; const s0 = ri(0, w * h - 1); if (no.has(s0)) continue;
    const seen = new Set([s0]), go = (i, d) => { if (d === need) return [i]; if (++st > 6000) return null; const o = mix(nb(i).filter(j => !no.has(j) && !seen.has(j))).sort((a, b) => nb(a).filter(j => !no.has(j) && !seen.has(j)).length - nb(b).filter(j => !no.has(j) && !seen.has(j)).length); for (const j of o) { seen.add(j); const r = go(j, d + 1); if (r) return [i, ...r]; seen.delete(j); } return null; };
    path = go(s0, 1); if (!path) continue;
    const lv = { w, h, no: [...no], start: s0 }; let wins = 0; for (let k = 0; k < 400; k++) { const v = new Set([s0]); let i = s0; for (;;) { const o = nb(i).filter(j => !no.has(j) && !v.has(j)); if (!o.length) break; i = pick(o); v.add(i); } if (v.size === need) wins++; }
    if (!best || wins < best.wins) best = { wins, lv, path }; if (n < 2 && wins < 120) break;
  }
  return [best.lv, best.path, 'blind luck wins ' + best.wins / 400];
};

G.tangle = n => {
  const [k, ek, fx] = [[5, 6, 0], [6, 8, 0], [7, 10, 0], [8, 12, 0], [9, 14, 0], [10, 16, 2], [11, 18, 2], [13, 21, 3], [15, 25, 3], [17, 29, 4]][n];
  for (;;) {
    const p = []; for (let t = 0; t < 4000 && p.length < k; t++) { const q = [ri(35, 365), ri(45, 555)]; if (p.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > 66)) p.push(q); } if (p.length < k) continue;
    const all = []; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) all.push([i, j]); all.sort((a, b) => Math.hypot(p[a[0]][0] - p[a[1]][0], p[a[0]][1] - p[a[1]][1]) * (.7 + R() * .6) - Math.hypot(p[b[0]][0] - p[b[1]][0], p[b[0]][1] - p[b[1]][1]) * (.7 + R() * .6));
    const e = []; for (const c of all) { if (e.length >= ek) break; if (e.some(f => L.tangle.hit(p, c, f)) || p.some((_, i) => i !== c[0] && i !== c[1] && L.tangle.far(p, c, i) < 24)) continue; e.push(c); }
    if (e.length < ek || p.some((_, i) => e.filter(c => c.includes(i)).length < 2)) continue;
    const fix = mix(p.map((_, i) => i)).slice(0, fx), ring = mix(p.map((_, i) => i)), s = [];
    ring.forEach((i, a) => { s[i] = fix.includes(i) ? p[i] : [Math.round(200 + 160 * Math.cos(a / k * 6.283)), Math.round(300 + 235 * Math.sin(a / k * 6.283))]; });
    if (s.some((a, i) => s.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 34))) continue;
    const lv = { n: s, e, fix }, bad = L.tangle.bad(lv, s).size; if (bad < ek * .6 || L.tangle.bad(lv, p).size) continue;
    return [lv, p, bad + ' of ' + ek + ' cables crossed'];
  }
};

G.gears = n => {
  const [chain, outs, decoy, extra] = [[1, 1, 1, 0], [2, 1, 2, 0], [3, 1, 3, 0], [3, 1, 5, 1], [4, 1, 6, 1], [4, 2, 5, 0], [5, 2, 6, 0], [5, 2, 7, 1], [6, 2, 8, 1], [7, 3, 8, 1]][n], RS = [24, 36, 48];
  let best = null; const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    const motor = { x: ri(60, 340), y: ri(60, 110), r: 36 }, g = [{ ...motor, s: 1 }], pegs = [], cogs = [], O = []; let ok = true;
    const add = (from, r) => { for (let t = 0; t < 40; t++) { const a = R() * 6.283, d = from.r + r, x = Math.round(from.x + Math.cos(a) * d), y = Math.round(from.y + Math.sin(a) * d); if (Math.abs(Math.hypot(x - from.x, y - from.y) - d) > .9 || x < r + 14 || y < r + 14 || x > 386 - r || y > 440 - r) continue; if (g.every(o => o === from || Math.hypot(o.x - x, o.y - y) > o.r + r + 7)) return { x, y, r, s: -from.s }; } return null; };
    for (let i = 0; i < chain && ok; i++) { const from = i === 0 ? g[0] : R() < .7 ? g[g.length - 1] : pick(g.slice(1)), c = add(from, pick(RS)); if (!c) ok = false; else { g.push(c); pegs.push([c.x, c.y]); cogs.push(c.r); } }
    for (let i = 0; i < outs && ok; i++) { const deg = q => g.filter(o => o !== q && Math.hypot(o.x - q.x, o.y - q.y) < o.r + q.r + 2).length, mine = g.slice(1, chain + 1), ends = mine.filter(q => deg(q) < 2), from = pick(ends.length ? ends : mine), c = add(from, 36); if (!c) ok = false; else { g.push(c); O.push({ x: c.x, y: c.y, r: 36, dir: c.s }); } }
    if (!ok) continue;
    const base = [...g]; for (let t = 0; t < 300 && pegs.length < chain + decoy; t++) { const f = pick(base), r = pick(RS), a = R() * 6.283, x = Math.round(f.x + Math.cos(a) * (f.r + r)), y = Math.round(f.y + Math.sin(a) * (f.r + r)); if (x < 36 || y < 36 || x > 364 || y > 416 || Math.abs(Math.hypot(x - f.x, y - f.y) - f.r - r) > .9) continue; if (pegs.some(p => Math.hypot(p[0] - x, p[1] - y) < 26) || [motor, ...O].some(o => Math.hypot(o.x - x, o.y - y) < o.r + 14)) continue; pegs.push([x, y]); }
    if (pegs.length < chain + decoy) continue; for (let i = 0; i < extra; i++) cogs.push(pick(RS));
    const pm = mix(pegs.map((_, i) => i)), cm = mix(cogs.map((_, i) => i)), lv = { pegs: pm.map(i => pegs[i]), motor, outs: O, cogs: cm.map(i => cogs[i]) }, sol = cm.map(i => i < chain ? pm.indexOf(i) : -1);
    if (!L.gears.run(lv, sol).won) continue;
    // count finishing layouts by growing out from the motor: only cogs that end up turning matter
    const wins = new Set(), seen = new Set(); let st = 0; const go = put => { if (st > 6000 || wins.size > 12) return; const k = lv.pegs.map((_, p) => { const c = put.indexOf(p); return c < 0 ? 0 : lv.cogs[c]; }).join(); if (seen.has(k)) return; seen.add(k); st++; const r = L.gears.run(lv, put); if (r.jam) return; if (r.won) { wins.add(k); return; } const live = r.g.filter((_, i) => r.sp[i]); const used = new Set(); put.forEach((p, i) => { if (p >= 0 || used.has(lv.cogs[i])) return; used.add(lv.cogs[i]); lv.pegs.forEach((q, j) => { if (put.includes(j) || !live.some(o => Math.abs(Math.hypot(o.x - q[0], o.y - q[1]) - o.r - lv.cogs[i]) <= L.gears.EPS) || L.gears.clash(lv, put, i, j)) return; const z = put.slice(); z[i] = j; go(z); }); }); };
    go(lv.cogs.map(() => -1)); if (st > 6000) continue;
    const sc = Math.min(st, 1500) / wins.size, want = [2, 4, 12, 25, 60, 60, 120, 200, 400, 1500][n], d = Math.abs(Math.log(sc / want)); if (!best || d < best.d) best = { d, lv, sol, st, w: wins.size };
  }
  return [best.lv, best.sol, 'layouts tried ' + best.st + ', ' + best.w + ' work'];
};

G.rooms = n => {
  const [w, h, k, no] = [[3, 2, 4, 1], [3, 3, 5, 1], [3, 3, 6, 1], [3, 3, 7, 1], [3, 4, 6, 1], [3, 4, 7, 1], [4, 4, 7, 2], [4, 4, 8, 2], [4, 4, 9, 2], [4, 4, 9, 3]][n];
  for (;;) {
    const N = w * h, noC = mix(Array.from({ length: N }, (_, i) => i).filter(i => (i / w | 0) === h - 1 || i % w === 0)).slice(0, no), free = Array.from({ length: N }, (_, i) => i).filter(i => !noC.includes(i));
    const win = [...new Set([...mix(free.filter(i => i < w)).slice(0, 2), ...mix(free.filter(i => i % w === w - 1)).slice(0, h > 2 ? 1 : 0)])];
    const items = mix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k), at = mix(free).slice(0, k), lv = { w, h, no: noC, win, items, clues: [] };
    const all = []; for (let a = 0; a < k; a++) { for (const q of ['win', 'notwin', 'corner', 'top', 'bottom']) all.push([q, a]); for (let b = 0; b < k; b++) if (a !== b) for (const q of ['left', 'above', ...(a < b ? ['by', 'notby', 'notby', 'samerow', 'samecol'] : [])]) all.push([q, a, b]); }
    const good = mix(all.filter(c => L.rooms.ok(lv, at, c))); let num = 99; const uses = {};
    for (const c of good) { if ((uses[c[0]] || 0) >= 3 || (c[2] == null && Object.entries(uses).filter(u => ['win', 'notwin', 'corner', 'top', 'bottom'].includes(u[0])).reduce((s, u) => s + u[1], 0) >= Math.ceil(k * .5))) continue; const m = L.rooms.count({ ...lv, clues: [...lv.clues, c] }, 300); if (m < num || m === 300) { lv.clues.push(c); uses[c[0]] = (uses[c[0]] || 0) + 1; num = m; } if (m === 1 || lv.clues.length > k + 5) break; }
    if (num !== 1) continue;
    for (let i = lv.clues.length - 1; i >= 0; i--) { const t = lv.clues.filter((_, j) => j !== i); if (L.rooms.count({ ...lv, clues: t }, 2) === 1) lv.clues = t; }
    if (lv.clues.length > (n < 4 ? 6 : 9)) continue;
    return [lv, at, lv.clues.length + ' clues'];
  }
};

// One level a process, a few at once. A child prints its level as JSON.
const ids = Object.keys(G), [a1, a2] = process.argv.slice(2);
if (a2 != null) { const n = +a2; seed = 1000 * ids.indexOf(a1) + n * 77 + 5; process.stdout.write(JSON.stringify(G[a1](n))); process.exit(); }
const { execFile } = require('child_process'), want = a1 ? a1.split(',') : ids, jobs = want.flatMap(id => Array.from({ length: 10 }, (_, n) => [id, n])), got = {};
const lvs = fs.existsSync(OUT) ? require(OUT) : {}, sols = fs.existsSync(SOL) ? JSON.parse(fs.readFileSync(SOL)) : {};
const save = id => {
  // another run may have saved since
  if (fs.existsSync(OUT)) { delete require.cache[require.resolve(OUT)]; Object.assign(lvs, require(OUT)); Object.assign(sols, JSON.parse(fs.readFileSync(SOL))); }
  if (id === 'gates') got[id].sort((a, b) => a[0].par - b[0].par);
  lvs[id] = got[id].map(g => g[0]); sols[id] = got[id].map(g => g[1]);
  fs.writeFileSync(OUT, '// Made by tools/gen.js. Change the maker, not this file.\nconst LEVELS = {\n' + ids.filter(k => lvs[k]).map(k => k + ': [\n' + lvs[k].map(l => JSON.stringify(l)).join(',\n') + '\n]').join(',\n') + '\n};\nif (typeof module !== \'undefined\') module.exports = LEVELS;\n'); fs.writeFileSync(SOL, JSON.stringify(sols));
};
if (a1 === 'sort') { got.gates = lvs.gates.map((l, i) => [l, sols.gates[i]]); save('gates'); process.exit(); }
const next = () => { const j = jobs.shift(); if (!j) return; const [id, n] = j; execFile(process.execPath, [__filename, id, n], { maxBuffer: 1e7 }, (e, out) => { if (e) { console.log('FAILED', id, n + 1, e.message); return next(); } (got[id] = got[id] || [])[n] = JSON.parse(out); console.log(id, n + 1, got[id][n][2]); if (Object.keys(got[id]).length === 10) save(id); next(); }); };
if (a1 !== 'sort') for (let i = 0; i < Math.max(2, require('os').cpus().length); i++) next();
