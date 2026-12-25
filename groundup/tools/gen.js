// Makes levels.js: ten levels of each puzzle, every one solved here by the game's own rules (logic.js).
// node tools/gen.js [puzzle]   makes just that one again and leaves the rest. Solutions go to tools/solutions.json for tests.
const fs = require('fs'), path = require('path'), L = require('../logic.js');
const OUT = path.join(__dirname, '../levels.js'), SOL = path.join(__dirname, 'solutions.json');
let seed = 1; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const G = {};

G.gates = (n, spec) => {
  const [w, h, nb, nc, arrows, target, hold, shut, twos] = spec || [[4, 5, 3, 3, 0, 1], [5, 5, 4, 3, 0, 1], [5, 6, 5, 4, 0, 2], [5, 6, 6, 4, 0, 3], [5, 6, 6, 4, .4, 4], [5, 6, 7, 5, .3, 5], [5, 6, 7, 5, .3, 6], [5, 6, 8, 5, .3, 7], [5, 7, 8, 5, .3, 8], [5, 7, 9, 6, .3, 10]][n];
  const BARS = [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]]];
  const SH = [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1]], [[0, 0]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]];
  let best = null; const t0 = Date.now(), lim = spec ? 75000 : n < 4 ? 8000 : n < 7 ? 45000 : 80000;
  while (Date.now() - t0 < lim) {
    const lv = { w, h, walls: [], blocks: [], gates: [] };
    if (n > 2 && R() < .5) for (let i = 0; i < ri(1, 2); i++) { const p = [ri(0, w - 1), ri(0, h - 1)]; if (!lv.walls.some(q => q.join() === p.join())) lv.walls.push(p); }
    const pos = [];
    for (let t = 0; t < 200 && lv.blocks.length < nb; t++) {
      const cells = pick(arrows === 1 ? BARS : SH), x = ri(0, w - 1), y = ri(0, h - 1), b = { c: lv.blocks.length < nc ? lv.blocks.length : ri(0, nc - 1), cells, x, y };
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
        const len = Math.max(...bs.map(b => Math.max(...b.cells.map(q => q[v ? 0 : 1])) + 1)), rail = bs.find(b => b.d), at = rail ? (v ? rail.x : rail.y) : ri(0, (v ? w : h) - len);
        if (at < 0 || at + len > (v ? w : h) || edge[side].slice(at, at + len).some(Boolean)) continue;
        edge[side].fill(1, at, at + len); lv.gates.push({ c, side, at, len }); ok = true;
      }
    }
    if (!ok) continue;
    const plain = hold || shut || twos ? L.gates.solve(lv, 1500) : null; if ((hold || shut || twos) && !plain) continue;
    for (const b of mix(lv.blocks.filter(b => !b.d)).slice(0, twos || 0)) b.c2 = pick(lv.gates.filter(q => q.c !== b.c).map(q => q.c)); if (twos && lv.blocks.filter(b => b.c2 != null).length < twos) continue;
    for (const b of mix(lv.blocks).slice(0, hold || 0)) b.hold = ri(1, nb - 3);
    for (const q of mix(lv.gates).slice(0, shut || 0)) q.shut = ri(1, nb - 3);
    const s = L.gates.solve(lv, n < 4 ? 1500 : 2500); if (!s || (plain && s.reloc <= plain.reloc)) continue;
    const d = Math.abs(s.reloc - target); if (!best || d < best.d) { best = { d, lv, s }; if (!d) break; }
  }
  const { lv, s } = best; lv.par = s.moves.length; lv.lim = lv.par + Math.max(3, Math.ceil(lv.par * .6));
  return [lv, s.moves, 'drags ' + lv.par + ' reloc ' + s.reloc];
};

const play = (lv, A, N) => { let w = 0; for (let k = 0; k < N; k++) { let S = A.start(lv); while (!A.won(lv, S) && !A.stuck(lv, S)) { const m = A.next(lv, S); if (m == null) break; S = A.go(lv, S, m); } if (A.won(lv, S)) w++; } return w / N; };
// a hasty player: takes what obviously helps, otherwise anything
const hastyCar = { ...L.cars, go: L.cars.send, next: (lv, S) => { const c = lv.cars.map((_, i) => i).filter(i => !S.gone[i] && L.cars.block(lv, S, i) < 0), g = c.filter(i => lv.cars[i].c === lv.queue[S.q]); return c.length ? pick(g.length ? g : c) : null; } };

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

// One level a process, a few at once. A child prints its level as JSON.
const ids = Object.keys(G), [a1, a2] = process.argv.slice(2);
if (a2 != null && a1 !== 'one') { const n = +a2; seed = 1000 * ids.indexOf(a1) + n * 77 + 5; process.stdout.write(JSON.stringify(G[a1](n))); process.exit(); }
// the story's levels, in the order of the jobs in story.js: a puzzle, then its size (or a block gates recipe:
// w, h, blocks, colours, share with arrows, blocks to shift out of the way, nailed blocks, shuttered gates)
const STORY = [['gates', [4, 5, 4, 3, 0, 1]], ['pipes', 1], ['gates', [5, 5, 5, 4, 0, 2]], ['wires', 2], ['gates', [5, 6, 6, 4, .3, 3]], ['paint', 3],
  ['cars', 2], ['gates', [5, 6, 6, 4, 0, 4]], ['gates', [5, 6, 6, 6, 1, 3]], ['wires', 5], ['gates', [5, 6, 7, 5, 0, 4, 2]], ['pipes', 4], ['gates', [5, 6, 7, 5, 0, 5, 0, 2]], ['paint', 5], ['cars', 5], ['gates', [5, 7, 8, 5, .3, 7, 1, 1]],
  // the house: kitchen, living room, bathroom, bedroom, front. The last number is blocks with two colours
  ['gates', [5, 5, 5, 4, 0, 2, 0, 0, 1]], ['pipes', 3], ['gates', [5, 6, 6, 5, .3, 4, 0, 0, 2]], ['paint', 4], ['wires', 4],
  ['gates', [5, 6, 7, 5, 0, 5, 2]], ['gates', [5, 6, 6, 6, 1, 4]], ['paint', 5], ['gates', [5, 7, 7, 5, 0, 5, 0, 1, 2]],
  ['gates', [5, 6, 7, 5, .3, 5, 0, 2]], ['pipes', 5], ['gates', [5, 6, 6, 4, 0, 5, 0, 0, 3]], ['gates', [5, 7, 8, 5, .3, 6, 2, 0, 1]],
  ['gates', [6, 6, 8, 5, .3, 5, 1, 1]], ['wires', 6], ['paint', 6], ['gates', [5, 7, 8, 6, 0, 6, 0, 0, 2]],
  ['cars', 6], ['gates', [5, 7, 8, 5, .3, 7, 0, 2, 1]], ['gates', [6, 7, 9, 6, .3, 7, 1, 0, 1]], ['paint', 7]], OLD = 16;
if (a1 === 'one') { const [k, z] = STORY[+a2]; seed = 90001 + 131 * a2; const o = typeof z === 'number' ? G[k](z) : G[k](5, z); process.stdout.write(JSON.stringify([{ p: k, lv: o[0] }, o[1], k + ' ' + o[2]])); process.exit(); }
// `house` makes only the jobs after the first OLD and keeps the rest
const { execFile } = require('child_process'), want = a1 === 'house' ? ['story'] : a1 ? a1.split(',') : [...ids, 'story'], jobs = want.flatMap(id => Array.from({ length: id === 'story' ? STORY.length : 10 }, (_, n) => [id, n])), got = {};
const lvs = fs.existsSync(OUT) ? require(OUT) : {}, sols = fs.existsSync(SOL) ? JSON.parse(fs.readFileSync(SOL)) : {};
if (a1 === 'house') { got.story = {}; for (let i = 0; i < OLD; i++) got.story[i] = [lvs.story[i], sols.story[i]]; got.story = Object.assign([], got.story); jobs.splice(0, OLD); }
const save = id => {
  // another run may have saved since
  if (fs.existsSync(OUT)) { delete require.cache[require.resolve(OUT)]; Object.assign(lvs, require(OUT)); Object.assign(sols, JSON.parse(fs.readFileSync(SOL))); }
  if (id === 'gates') got[id].sort((a, b) => a[0].par - b[0].par);
  lvs[id] = got[id].map(g => g[0]); sols[id] = got[id].map(g => g[1]);
  fs.writeFileSync(OUT, '// Made by tools/gen.js. Change the maker, not this file.\nconst LEVELS = {\n' + [...ids, 'story'].filter(k => lvs[k]).map(k => k + ': [\n' + lvs[k].map(l => JSON.stringify(l)).join(',\n') + '\n]').join(',\n') + '\n};\nif (typeof module !== \'undefined\') module.exports = LEVELS;\n'); for (const k in sols) if (!lvs[k] || ![...ids, 'story'].includes(k)) delete sols[k]; fs.writeFileSync(SOL, JSON.stringify(sols));
};
if (a1 === 'sort') { got.gates = lvs.gates.map((l, i) => [l, sols.gates[i]]); save('gates'); process.exit(); }
const next = () => { const j = jobs.shift(); if (!j) return; const [id, n] = j; execFile(process.execPath, [__filename, id === 'story' ? 'one' : id, n], { maxBuffer: 1e7 }, (e, out) => { if (e) { console.log('FAILED', id, n + 1, e.message); return next(); } (got[id] = got[id] || [])[n] = JSON.parse(out); console.log(id, n + 1, got[id][n][2]); if (Object.keys(got[id]).length === (id === 'story' ? STORY.length : 10)) save(id); next(); }); };
if (a1 !== 'sort') for (let i = 0; i < Math.max(2, require('os').cpus().length); i++) next();
