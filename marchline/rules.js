// Marchline rules. No DOM, so node can run whole runs for balance (see CLAUDE.md).
// A run: the column marches up a road by itself. Steer through gate pairs, clash with squads, storm the fort.
(function (root) {
'use strict';
const ML = {};

// ---------- random ----------
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
ML.rng = rng;

// ---------- tuning ----------
ML.SPEED = 190;          // road units a second
ML.ROW = 520;            // road between rows
ML.SIGHT = 820;          // gates further than this show "?"
ML.RANGE = 700;          // archer range
ML.CLASH_T = 0.9;        // seconds a clash takes on screen
// ranks: promote gates lift soldiers one rank. Higher ranks are unlocked at the camp's Hall of Ranks.
ML.RANKS = [
  { name: 'Recruit', pow: 1 },
  { name: 'Veteran', pow: 2.5 },
  { name: 'Sergeant', pow: 4.5, cost: 500, fort: 5 },
  { name: 'Elite', pow: 7.5, cost: 1500, fort: 8 },
  { name: 'Champion', pow: 12, cost: 4000, fort: 12 },
  { name: 'Hero', pow: 20, cost: 10000, fort: 16 },
  { name: 'War Hero', pow: 33, cost: 25000, fort: 20 },
  { name: 'Legend', pow: 55, cost: 60000, fort: 25 },
];
ML.TOP = ML.RANKS.length - 1;
ML.BOW = 0.7;            // an archer in a melee
ML.SHOT = 0.45;          // enemy power an archer kills a second

// ---------- the camp ----------
// Each building has ten tiers; tiers 6 to 10 open at later forts (ML.TIER_FORT). Plots are limited, so building one thing means not building another.
ML.BUILD = {
  barracks: { name: 'Barracks', desc: 'More men march out.', fx: t => '+' + (5 * t) + ' men at the start' },
  forge:    { name: 'Forge', desc: 'Better blades for everyone.', fx: t => '+' + (8 * t) + '% power' },
  archery:  { name: 'Archery range', desc: 'Bowmen who shoot squads before they reach you, the fort\'s defenders and the archers on its wall.', fx: t => '+' + (2 * t) + ' archers at the start' },
  drill:    { name: 'Drill yard', desc: 'Veterans from the start, and every ranked soldier fights harder.', fx: t => '+' + (2 * t) + ' veterans, ranked soldiers +' + (5 * t) + '%' },
  shrine:   { name: 'Shrine', desc: 'Blue gates give more. Mystery gates lean kind.', fx: t => 'blue gates +' + (15 * t) + '%, mystery gates ' + Math.min(92, 50 + 7 * t) + '% kind' },
  tower:    { name: 'Watchtower', desc: 'Read gates from further away.', fx: t => 'see gates ' + (ML.SIGHT + 220 * t) + ' paces ahead' },
  siege:    { name: 'Siege yard', desc: 'Rams and ladders: hit the fort\'s walls harder.', fx: t => '+' + (35 * t) + '% damage to walls' },
  treasury: { name: 'Treasury', desc: 'More coin from every run.', fx: t => '+' + (15 * t) + '% coins' },
  infirmary:{ name: 'Infirmary', desc: 'Some of the fallen get back up after a clash.', fx: t => Math.min(60, 10 * t) + '% of the fallen get up' },
  palisade: { name: 'Palisade', desc: 'Stakes and shields. The horde slows as it nears your line, and the fort\'s arrows hit less.', fx: t => 'horde ' + (8 * t) + '% slower near you, wall arrows -' + (5 * t) + '%' },
};
ML.BUILD_IDS = Object.keys(ML.BUILD);
ML.HOLD_FX = {
  barracks: t => '+' + (4 * t) + ' archers on the line',
  forge: t => '+' + (8 * t) + '% damage',
  archery: t => '+' + (10 * t) + '% faster shooting',
  drill: t => '+' + (2 * t) + ' veteran archers',
  shrine: t => 'gates start ' + Math.min(60, 10 * t) + '% kinder and grow ' + (15 * t) + '% faster',
  tower: t => 'shoot ' + (70 * t) + ' paces further',
  siege: t => '+' + (35 * t) + '% damage to brutes and bosses',
  treasury: t => '+' + (15 * t) + '% coins',
  infirmary: t => Math.min(60, 10 * t) + '% of those cut down get up',
  palisade: t => 'the horde ' + (8 * t) + '% slower near your line',
};
ML.MAX_TIER = 10;
ML.TIER_FORT = [0, 0, 0, 0, 0, 0, 10, 14, 18, 22, 26];   // fort needed to build tier t
ML.canTier = (save, t) => save.stage >= ML.TIER_FORT[t];
ML.canRank = (save, i) => i === save.rank + 1 && i <= ML.TOP && save.stage >= ML.RANKS[i].fort && save.coins >= ML.RANKS[i].cost;
ML.cost = t => Math.round(40 * Math.pow(1.9, t - 1));     // cost of reaching tier t
ML.spent = t => { let s = 0; for (let i = 1; i <= t; i++) s += ML.cost(i); return s; };
ML.plots = stage => 3 + (stage >= 4) + (stage >= 8) + (stage >= 13);
ML.PLOT_AT = [4, 8, 13];

ML.newSave = () => ({ v: 1, coins: 0, stage: 1, best: 1, runs: 0, wins: 0, rank: 1, hold: 1, plots: [null, null, null, null, null, null], seen: {} });
ML.tierOf = (save, id) => { const p = save.plots.find(p => p && p.b === id); return p ? p.t : 0; };

// ---------- orders: one of three before each run, each with a price ----------
ML.ORDERS = {
  muster:  { name: 'Muster', up: '+60% men at the start', down: 'Every enemy is 15% stronger' },
  drill:   { name: 'Drill', up: 'Half your men start as veterans', down: '20% fewer men' },
  gamble:  { name: 'Gamble', up: 'Multiply gates hit one higher (x2 becomes x3)', down: 'Minus and divide gates hit twice as hard' },
  bowmen:  { name: 'Bowmen', up: '+6 archers', down: '35% fewer men' },
  scouts:  { name: 'Scouts', up: 'See every gate, mystery ones too', down: 'Power -10%' },
  plunder: { name: 'Plunder', up: 'Coins x1.6', down: 'Every enemy is 20% stronger' },
  march:   { name: 'Forced march', up: 'Fort walls 30% weaker', down: 'The column marches 30% faster' },
  shields: { name: 'Shield wall', up: 'Clash losses -40%', down: 'No archers on this run' },
};
ML.ORDER_IDS = Object.keys(ML.ORDERS);
ML.offerOrders = (seed) => {
  const r = rng(seed * 7919 + 13), ids = ML.ORDER_IDS.slice(), out = [];
  while (out.length < 3) out.push(ids.splice(Math.floor(r() * ids.length), 1)[0]);
  return out;
};

// ---------- the road ----------
ML.rows = stage => Math.min(16, 8 + Math.floor(stage / 2));
// enemy squad power at stage and how far up the road (0..1)
ML.squadPow = (stage, f) => (2 + 3.2 * Math.pow(stage, 1.18)) * (0.7 + 0.8 * f);
ML.fortDef = stage => Math.round(11 * Math.pow(1.29, stage - 1));
ML.fortWall = stage => Math.round(110 * Math.pow(1.34, stage - 1));
ML.wallFire = stage => 1.4 * Math.pow(1.28, stage - 1);   // men the wall's archers kill a second
ML.COVER = 0.04;         // each archer of yours cuts the wall's fire a little
ML.BATTER = 0.9;         // wall damage a second, per point of power
ML.RAM = 0.07;           // a ram tap, per point of power
ML.RAM_GAP = 0.09;       // fastest tapping counts about 11 a second
ML.FAST = [1.5, 3.5];        // break it in this many seconds for x2, x1.5

function gateGood(r, stage, gamble) {
  const k = r();
  if (k < 0.42) return { k: 'add', v: Math.max(2, Math.round((3 + 1.6 * stage) * (0.7 + r() * 0.7))) };
  if (k < 0.66) return { k: 'mul', v: (stage >= 3 && r() < 0.22 ? 3 : 2) + (gamble ? 1 : 0) };
  if (k < 0.8) return { k: 'bow', v: Math.max(1, Math.round((1.5 + 0.6 * stage) * (0.7 + r() * 0.6))) };
  return { k: 'vet', v: 40 };   // promote
}
function gateBad(r, stage, gamble) {
  const g = gamble ? 2 : 1;
  if (r() < 0.62) return { k: 'sub', v: Math.max(2, Math.round((2 + 1.3 * stage) * (0.7 + r() * 0.7) * g)) };
  return { k: 'div', v: 2 * g };
}

// seed decides the road. Each attempt has its own seed, so roads can't be learned.
ML.road = (stage, seed, o) => {
  const r = rng(seed), n = ML.rows(stage), ev = [], gamble = o === 'gamble';
  let sinceSquad = 0;
  for (let i = 0; i < n; i++) {
    const d = 700 + i * ML.ROW, f = i / (n - 1);
    const squad = i >= 1 && (sinceSquad >= 2 || (sinceSquad >= 1 && r() < 0.4));
    if (squad) {
      sinceSquad = 0;
      const side = r() < 0.55 ? (r() < 0.5 ? -1 : 1) : 0;
      const pw = ML.squadPow(stage, f) * (0.75 + r() * 0.5) * (side ? 1.25 : 1);
      ev.push({ t: 'squad', d, side, pow: pw, chest: side ? Math.round(6 + 3 * stage) : 0, kind: r() < 0.3 && stage >= 3 ? 'brute' : 'foot' });
    } else {
      sinceSquad++;
      const k = r();
      let a, b;
      if (k < 0.5) { a = gateGood(r, stage, gamble); b = gateBad(r, stage, gamble); }
      else if (k < 0.82) { a = gateGood(r, stage, gamble); b = gateGood(r, stage, gamble); if (a.k === b.k && a.k !== 'add') b = { k: 'add', v: Math.round((3 + 1.6 * stage) * (0.8 + r() * 0.6)) }; }
      else { a = gateBad(r, stage, gamble); b = gateBad(r, stage, gamble); if (a.k === 'div' && b.k === 'div') b = gateBad(r, stage, gamble); }
      if (r() < 0.5) [a, b] = [b, a];
      if (i >= 2 && r() < 0.16) { const m = r() < 0.5 ? a : b; m.myst = true; m.roll = r(); }
      ev.push({ t: 'gate', d, g: [a, b] });
    }
  }
  const end = 700 + n * ML.ROW + 200;
  return { ev, end, len: end };
};

// ---------- a run ----------
class Run {
  constructor(save, order, seed) {
    this.save = save; this.order = order; this.seed = seed; this.stage = save.stage;
    const T = id => ML.tierOf(save, id);
    this.tier = {}; ML.BUILD_IDS.forEach(id => this.tier[id] = T(id));
    let men = 14 + 5 * this.tier.barracks, vets = 2 * Math.min(this.tier.drill, 5) + 3 * Math.max(0, this.tier.drill - 5), bows = 2 * this.tier.archery;
    if (order === 'muster') men = Math.round(men * 1.6);
    if (order === 'drill') { men = Math.round(men * 0.8); const h = Math.floor(men / 2); vets += h; men -= h; }
    if (order === 'bowmen') { men = Math.round(men * 0.65); bows += 6; }
    if (order === 'shields') bows = 0;
    this.top = Math.min(ML.TOP, save.rank || 1);
    const r = ML.RANKS.map(() => 0); r[0] = men; r[1] = vets;
    this.army = { r, bows };
    this.rankPow = ML.RANKS.map((k, i) => i ? k.pow * (1 + 0.05 * this.tier.drill) : 1);
    this.mult = (1 + 0.08 * this.tier.forge) * (order === 'scouts' ? 0.9 : 1);
    this.foeMult = (order === 'plunder' ? 1.2 : 1) * (order === 'muster' ? 1.15 : 1);
    this.lossMult = order === 'shields' ? 0.6 : 1;
    this.speed = ML.SPEED * (order === 'march' ? 1.3 : 1);
    this.sight = order === 'scouts' ? 1e9 : ML.SIGHT + 220 * this.tier.tower;
    this.blue = 1 + 0.15 * this.tier.shrine;
    this.kind = Math.min(0.92, 0.5 + 0.07 * this.tier.shrine);
    this.siege = (1 + 0.35 * this.tier.siege) * (order === 'march' ? 1 / 0.7 : 1);
    this.coinMult = (1 + 0.15 * this.tier.treasury) * (order === 'plunder' ? 1.6 : 1);
    this.heal = Math.min(0.6, 0.1 * this.tier.infirmary);
    const rd = ML.road(this.stage, seed, order);
    this.ev = rd.ev; this.end = rd.end;
    this.fort = { def: ML.fortDef(this.stage) * this.foeMult, wall: ML.fortWall(this.stage) * (order === 'march' ? 0.7 : 1) };
    this.fort.wallMax = this.fort.wall; this.fort.defMax = this.fort.def;
    this.z = 0; this.x = 0; this.tx = 0; this.t = 0;
    this.coins = 0; this.kills = 0; this.peak = this.count();
    this.busy = 0;            // clash time left (column stops)
    this.state = 'march';     // march, storm, won, lost
    this.log = [];            // events for the screen to show: {k, ...}
  }
  count() { return this.army.r.reduce((x, y) => x + y, 0) + this.army.bows; }
  ranked() { return this.count() - this.army.r[0] - this.army.bows; }
  power() { return this.powerOf(this.army); }
  powerOf(a) { let p = a.bows * ML.BOW; a.r.forEach((n, i) => p += n * this.rankPow[i]); return p * this.mult; }
  // what a gate would do, for showing and for bots
  applyGate(g, dry) {
    const a = dry ? { r: this.army.r.slice(), bows: this.army.bows } : this.army;
    let k = g.k, v = g.v;
    if (g.myst) {
      // a mystery gate is whatever its roll says: kind is a good add or x2, unkind a subtract
      if (g.roll < this.kind) { k = g.roll < this.kind / 2 ? 'mul' : 'add'; v = k === 'mul' ? 2 : Math.round((4 + 2 * this.stage)); }
      else { k = 'sub'; v = Math.round(3 + 1.6 * this.stage); }
    }
    const good = k === 'add' || k === 'mul' || k === 'bow' || k === 'vet';
    const bv = good && k !== 'mul' && k !== 'vet' ? Math.round(v * this.blue) : v;
    const r = a.r;
    if (k === 'add') r[0] += bv;
    else if (k === 'mul') { for (let i = 0; i < r.length; i++) r[i] = Math.round(r[i] * v); a.bows = Math.round(a.bows * (1 + (v - 1) * 0.5)); }
    else if (k === 'bow') { if (this.order !== 'shields') a.bows += bv; else r[0] += bv; }
    else if (k === 'vet') {
      // promote: four in ten of every rank step up one, as far as the Hall of Ranks allows
      const f = 0.4 * this.blue;
      for (let i = this.top - 1; i >= 0; i--) { if (!r[i]) continue; const q = Math.min(r[i], Math.max(1, Math.round(r[i] * f))); r[i] -= q; r[i + 1] += q; }
    }
    else if (k === 'sub') { let n = v; const m = Math.min(r[0], n); r[0] -= m; n -= m; const b = Math.min(a.bows, n); a.bows -= b; n -= b; for (let i = 1; i < r.length && n > 0; i++) { const c = Math.min(r[i], n); r[i] -= c; n -= c; } }
    else if (k === 'div') { for (let i = 0; i < r.length; i++) r[i] = Math.floor(r[i] / v); a.bows = Math.floor(a.bows / v); }
    return { a, k, v: bv };
  }
  shown(g, dist) { return this.order === 'scouts' || (!g.myst && dist <= this.sight); }
  // take a loss worth p power: recruits fall first, then archers, then each rank from the lowest
  lose(p) {
    const a = this.army, r = a.r;
    let need = p / this.mult;
    const dm = Math.min(r[0], Math.ceil(need)); r[0] -= dm; need -= dm;
    const db = Math.min(a.bows, Math.ceil(Math.max(0, need) / ML.BOW)); a.bows -= db; need -= db * ML.BOW;
    let dv = 0;
    for (let i = 1; i < r.length && need > 0; i++) { const c = Math.min(r[i], Math.ceil(need / this.rankPow[i])); r[i] -= c; need -= c * this.rankPow[i]; dv += c; }
    return { men: dm, bows: db, vets: dv };
  }
  wipe() { this.army = { r: ML.RANKS.map(() => 0), bows: 0 }; }
  clash(q) {
    const P = this.power();
    if (P <= q) { const lost = { men: this.count() }; this.wipe(); return { won: false, lost }; }
    const lost = this.lose(q * this.lossMult);
    if (this.heal) { const back = Math.round(lost.men * this.heal); this.army.r[0] += back; lost.back = back; }
    if (this.count() === 0) return { won: false, lost };
    return { won: true, lost };
  }
  // dt seconds; tx is where the player steers (-1 left to 1 right)
  step(dt, tx) {
    if (this.state === 'won' || this.state === 'lost') return;
    this.t += dt;
    if (tx !== undefined) this.tx = Math.max(-1, Math.min(1, tx));
    this.x += (this.tx - this.x) * Math.min(1, dt * 7);
    if (this.busy > 0) { this.busy -= dt; return; }
    if (this.state === 'storm') return this.stormStep(dt);
    const z0 = this.z; this.z += this.speed * dt;
    // archers
    if (this.army.bows > 0) {
      const tgt = this.ev.find(e => e.t === 'squad' && !e.done && e.d - this.z < ML.RANGE + 60 * this.tier.archery && e.d > this.z);
      if (tgt) {
        const k = Math.min(tgt.pow, this.army.bows * ML.SHOT * dt * (1 + 0.1 * this.tier.archery));
        tgt.pow -= k; tgt.shot = (tgt.shot || 0) + k; this.kills += k;
        this.coins += k * 0.35 * this.coinMult;
        if (tgt.pow <= 0.3) { tgt.done = true; tgt.gone = true; this.log.push({ k: 'shot', e: tgt }); if (tgt.chest && Math.sign(this.x) === tgt.side) { this.coins += tgt.chest * this.coinMult; this.log.push({ k: 'chest', e: tgt, v: Math.round(tgt.chest * this.coinMult) }); } }
      }
      // nothing else in range: shoot the fort's defenders as the column closes in
      else if (this.fort.def > 0 && this.end - this.z < ML.RANGE + 60 * this.tier.archery) {
        const k = Math.min(this.fort.def, this.army.bows * ML.SHOT * dt * (1 + 0.1 * this.tier.archery) * this.foeMult);
        this.fort.def -= k; this.kills += k / this.foeMult; this.coins += k / this.foeMult * 0.35 * this.coinMult;
      }
    }
    for (const e of this.ev) {
      if (e.done || e.d > this.z || e.d < z0 - 1) continue;
      e.done = true;
      if (e.t === 'gate') {
        const i = this.x < 0 ? 0 : 1, g = e.g[i];
        const before = this.count(), res = this.applyGate(g);
        e.took = i; e.res = res;
        this.log.push({ k: 'gate', e, g, res, d: this.count() - before });
        if (this.count() <= 0) { this.state = 'lost'; this.log.push({ k: 'lost', why: 'gate' }); return; }
      } else if (e.t === 'squad') {
        const hit = e.side === 0 || Math.sign(this.x || 0.0001) === e.side && Math.abs(this.x) > 0.08;
        if (!hit) { e.dodged = true; this.log.push({ k: 'dodge', e }); continue; }
        const q = e.pow * this.foeMult, before = this.count();
        const r = this.clash(q);
        this.kills += e.pow; this.coins += e.pow * 0.35 * this.coinMult;
        e.res = r; this.busy = ML.CLASH_T;
        this.log.push({ k: 'clash', e, r, d: this.count() - before });
        if (!r.won) { this.state = 'lost'; this.log.push({ k: 'lost', why: 'squad' }); return; }
        if (e.chest) { this.coins += e.chest * this.coinMult; this.log.push({ k: 'chest', e, v: Math.round(e.chest * this.coinMult) }); }
      }
      this.peak = Math.max(this.peak, this.count());
    }
    if (this.z >= this.end) { this.z = this.end; this.state = 'storm'; this.sphase = 'def'; this.st = 0; this.wallT = 0; this.lastRam = -1; this.log.push({ k: 'fort' }); }
  }
  stormStep(dt) {
    this.st += dt;
    const f = this.fort;
    if (this.sphase === 'def') {
      // defenders and the column trade blows over about two seconds
      const P = this.power(), Q = f.def;
      if (P <= Q) { f.def -= P; this.wipe(); this.state = 'lost'; this.log.push({ k: 'lost', why: 'fort' }); return; }
      this.lose(Q * this.lossMult); this.kills += Q / this.foeMult; this.coins += Q / this.foeMult * 0.35 * this.coinMult;
      f.def = 0; this.sphase = 'wall'; this.busy = 1.4; this.log.push({ k: 'defenders' });
      return;
    }
    if (this.sphase === 'wall') {
      // the race: the column batters the wall while the wall's archers shoot it down
      this.wallT += dt;
      this.hitWall(this.power() * this.siege * dt * ML.BATTER);
      if (this.state === 'won') return;
      // your archers shoot back at the wall's archers, which slows their volleys
      const cover = 1 / (1 + this.army.bows * ML.COVER * (1 + 0.1 * this.tier.archery)) / (1 + 0.05 * this.tier.palisade);
      const loss = ML.wallFire(this.stage) * cover * dt * this.lossMult;
      this.wear = (this.wear || 0) + loss;
      if (this.wear >= 1) { const n = Math.floor(this.wear); this.wear -= n; const l = this.lose(n * this.mult); this.log.push({ k: 'volley', n: l.men + l.bows + l.vets }); }
      if (this.count() <= 0) { this.state = 'lost'; this.log.push({ k: 'lost', why: 'wall' }); }
    }
  }
  hitWall(hit) {
    const f = this.fort;
    f.wall = Math.max(0, f.wall - hit);
    if (f.wall <= 0 && this.state === 'storm') { this.state = 'won'; this.log.push({ k: 'won' }); this.finish(true); }
  }
  // a tap swings the ram: a burst worth a slice of the column's power
  ram() {
    if (this.state !== 'storm' || this.sphase !== 'wall' || this.busy > 0 || this.st - this.lastRam < ML.RAM_GAP) return 0;
    this.lastRam = this.st;
    const hit = this.power() * this.siege * ML.RAM;
    this.hitWall(hit);
    return hit;
  }
  speedMult() { const t = this.wallT; return t <= ML.FAST[0] ? 2 : t <= ML.FAST[1] ? 1.5 : 1; }
  // coins for the run; a win is multiplied by how fast the wall broke, a loss keeps 60% of the road's coins
  finish(won) {
    if (won) { this.coins += (25 + 9 * this.stage + this.count() * 0.4) * this.coinMult; this.speed2 = this.speedMult(); this.coins *= this.speed2; }
    return this.payout();
  }
  payout() { return Math.round(this.state === 'won' ? this.coins : this.coins * 0.6); }
}
ML.Run = Run;


// ---------- Hold the line: the horde comes to you ----------
// Your archers stand at the bottom of the road and shoot up their lane. Gates drift down with the horde:
// every hit raises a gate's number, walk under it to collect. Crates break into upgrades. A boss comes last.
ML.HOLD_AT = 5;                 // fort needed to open it
ML.H = {
  FAR: 1150,                    // where things appear
  RANGE: 820,                   // how far arrows reach
  SPD: 92,                      // foot speed, paces a second
  FIRE: 1.0,                    // damage a second per point of power
  LANES: 7,
};
ML.HFOES = {
  foot:   { hp: 1, pow: 1, spd: 1, coin: 0.35 },
  runner: { hp: 0.6, pow: 1, spd: 1.8, coin: 0.35 },
  shield: { hp: 3, pow: 1.5, spd: 0.8, coin: 0.8 },
  brute:  { hp: 6, pow: 4, spd: 0.75, coin: 1.6 },
  giant:  { hp: 60, pow: 25, spd: 0.5, coin: 12 },   // mid boss
  boss:   { hp: 220, pow: 80, spd: 0.42, coin: 40 },
};
ML.HCRATES = {
  fire:    { name: 'Fire arrows', desc: '+30% damage' },
  volley:  { name: 'Second volley', desc: '+30% shooting speed' },
  ballista:{ name: 'Ballista', desc: 'double damage to brutes and bosses' },
  promote: { name: 'Promotion', desc: 'four in ten step up a rank' },
  levy:    { name: 'Reinforcements', desc: 'fresh archers join the line' },
};
ML.holdLen = n => 55 + Math.min(35, 2.5 * n);      // seconds before the boss walks on
ML.holdHP = n => 2 * Math.pow(1.13, n - 1);        // enemy health scale for night n
ML.holdPlan = (n, seed) => {
  const r = rng(seed), plan = [], len = ML.holdLen(n);
  // packs of the horde
  for (let t = 1.5; t < len; t += 1.8 + r() * 1.6) {
    const k = r();
    let kind = 'foot';
    if (n >= 2 && k < 0.22) kind = 'runner';
    else if (n >= 3 && k < 0.34) kind = 'shield';
    else if (n >= 4 && k < 0.42) kind = 'brute';
    const base = kind === 'brute' ? 1 + n / 6 : kind === 'shield' ? 3 + n / 2 : 5 + n * 1.3;
    plan.push({ t, o: 'pack', kind, n: Math.max(1, Math.round(base * (0.6 + r() * 0.8) * (0.6 + 0.4 * t / len))), x: -0.7 + r() * 1.4 });
  }
  // gates: one side or the other, sometimes right behind a pack
  let side = r() < 0.5 ? -1 : 1;
  for (let t = 4 + r() * 3; t < len - 4; t += 7 + r() * 4) {
    const mul = n >= 2 && r() < 0.25;
    plan.push({ t, o: 'gate', x: side * 0.5, kind: mul ? 'mul' : 'add', start: mul ? 0.5 : -Math.round((3 + 1.4 * n) * (0.6 + r() * 0.8)) });
    side = -side;
  }
  // crates
  const ups = Object.keys(ML.HCRATES);
  for (let t = 9 + r() * 4; t < len - 6; t += 11 + r() * 6) plan.push({ t, o: 'crate', x: -0.6 + r() * 1.2, up: ups[Math.floor(r() * ups.length)] });
  if (n >= 3) plan.push({ t: len * 0.5, o: 'pack', kind: 'giant', n: 1, x: 0 });
  plan.push({ t: len, o: 'pack', kind: 'boss', n: 1, x: 0 });
  plan.push({ t: len + 0.5, o: 'pack', kind: n >= 4 ? 'shield' : 'foot', n: 4 + n, x: 0 });
  plan.sort((a, b) => a.t - b.t);
  return { plan, len };
};

class Hold {
  constructor(save, seed) {
    this.save = save; this.seed = seed; this.night = save.hold || 1; this.mode = 'hold';
    const T = id => ML.tierOf(save, id);
    this.tier = {}; ML.BUILD_IDS.forEach(id => this.tier[id] = T(id));
    const n = this.night, td = this.tier;
    this.top = Math.min(ML.TOP, save.rank || 1);
    const r = ML.RANKS.map(() => 0);
    r[0] = 10 + 4 * td.barracks; r[1] = 2 * Math.min(td.drill, 5) + 3 * Math.max(0, td.drill - 5);
    this.army = { r, bows: 0 };
    this.rankPow = ML.RANKS.map((k, i) => i ? k.pow * (1 + 0.05 * td.drill) : 1);
    this.mult = 1 + 0.08 * td.forge;
    this.rate = 1 + 0.1 * td.archery;
    this.bigMult = 1 + 0.35 * td.siege;
    this.range = ML.H.RANGE + 70 * td.tower;
    this.blue = 1 + 0.15 * td.shrine;
    this.kindStart = 1 - Math.min(0.6, 0.1 * td.shrine);
    this.coinMult = 1 + 0.15 * td.treasury;
    this.heal = Math.min(0.6, 0.1 * td.infirmary);
    this.slow = 1 / (1 + 0.08 * td.palisade);
    this.hp = ML.holdHP(n);
    this.gateCost = 1.3 * this.hp;      // damage per +1 on a gate
    this.gateCap = Math.round((10 + 5 * n) * this.blue);
    const p = ML.holdPlan(n, seed); this.plan = p.plan; this.len = p.len;
    this.obj = []; this.x = 0; this.tx = 0; this.t = 0; this.pi = 0; this.z = 0;
    this.coins = 0; this.kills = 0; this.peak = this.count();
    this.state = 'hold'; this.log = []; this.ups = {};
    this.stage = n; this.order = null; this.kind = 0.5;
  }
  // the spread of your line across the road (-1 to 1)
  band() { return Math.min(0.5, 0.1 + 0.022 * Math.sqrt(this.count())); }
  spawn(e) {
    if (e.o === 'pack') {
      const f = ML.HFOES[e.kind], big = e.kind === 'boss' || e.kind === 'giant';
      for (let i = 0; i < e.n; i++) {
        const a = i * 2.4, rr = Math.sqrt(i) * 0.07;
        const hp = f.hp * this.hp * (e.kind === 'boss' ? 1 + 0.06 * this.night : 1);
        this.obj.push({ o: 'foe', kind: e.kind, big, x: Math.max(-0.92, Math.min(0.92, e.x + Math.cos(a) * rr)), d: ML.H.FAR + Math.sin(a) * rr * 260 + (big ? 60 : 0), hp, max: hp, pow: f.pow * this.hp, spd: ML.H.SPD * f.spd, coin: f.coin * (1 + 0.15 * this.night), hw: big ? (e.kind === 'boss' ? 0.32 : 0.22) : 0.06 });
        if (e.kind === 'boss') this.log.push({ k: 'boss' });
      }
    } else if (e.o === 'gate') {
      const start = e.kind === 'mul' ? e.start : Math.round(e.start * this.kindStart);
      this.obj.push({ o: 'gate', kind: e.kind, x: e.x, d: ML.H.FAR, val: start, hw: 0.48, spd: ML.H.SPD * 0.85 });
    } else if (e.o === 'crate') {
      const hp = 22 * this.hp;
      this.obj.push({ o: 'crate', up: e.up, x: e.x, d: ML.H.FAR, hp, max: hp, hw: 0.11, spd: ML.H.SPD * 0.85 });
    }
  }
  hitObj(o, dmg) {
    if (o.o === 'gate') {
      // each step up costs more, and every gate has a ceiling
      const g = dmg * this.blue / (this.gateCost * (1 + Math.max(0, o.val) / (o.kind === 'mul' ? 1 : 8)));
      if (o.kind === 'mul') o.val = Math.min(2, o.val + g * 0.05); else o.val = Math.min(this.gateCap, o.val + g);
      o.flash = 1;
      return;
    }
    if (o.o === 'foe' && o.big) dmg *= this.bigMult * (this.ups.ballista ? 2 : 1);
    o.hp -= dmg; o.flash = 1;
    if (o.hp <= 0 && !o.dead) {
      o.dead = true;
      if (o.o === 'foe') { this.kills++; this.coins += o.coin * this.coinMult; this.log.push({ k: 'kill', o }); }
      else if (o.o === 'crate') this.openCrate(o);
    }
  }
  openCrate(o) {
    const u = o.up; this.ups[u] = (this.ups[u] || 0) + 1;
    if (u === 'fire') this.mult *= 1.3;
    else if (u === 'volley') this.rate *= 1.3;
    else if (u === 'promote') Run.prototype.applyGate.call(this, { k: 'vet', v: 40 });
    else if (u === 'levy') this.army.r[0] += Math.round(6 + 2.5 * this.night);
    this.log.push({ k: 'crate', o, u });
  }
  step(dt, tx) {
    if (this.state !== 'hold') return;
    this.t += dt;
    if (tx !== undefined) this.tx = Math.max(-1, Math.min(1, tx));
    this.x += (this.tx - this.x) * Math.min(1, dt * 9);
    while (this.pi < this.plan.length && this.plan[this.pi].t <= this.t) this.spawn(this.plan[this.pi++]);
    // move
    for (const o of this.obj) {
      if (o.dead) continue;
      const near = o.o === 'foe' && o.d < 450 ? this.slow : 1;
      o.d -= o.spd * near * dt;
      // the horde closes on your line as it comes
      if (o.o === 'foe' && o.d < 900) o.x += (this.x - o.x) * Math.min(1, dt * (o.big ? 0.4 : 0.9) * (1 - o.d / 900));
      if (o.flash) o.flash = Math.max(0, o.flash - dt * 6);
    }
    // shoot: the line splits into lanes; each lane hits the nearest thing in front of it
    const P = this.power() * ML.H.FIRE * this.rate * dt, b = this.band(), L = ML.H.LANES;
    this.aim = [];
    for (let i = 0; i < L; i++) {
      const lx = this.x - b + (2 * b) * (i + 0.5) / L;
      let best = null;
      for (const o of this.obj) { if (o.dead || o.d > this.range || o.d < -20) continue; if (Math.abs(o.x - lx) <= o.hw + 0.03 && (!best || o.d < best.d)) best = o; }
      if (best) { this.hitObj(best, P / L); this.aim.push({ x: lx, o: best }); }
      else this.aim.push({ x: lx, o: null });
    }
    // arrivals
    for (const o of this.obj) {
      if (o.dead || o.d > 0) continue;
      o.dead = true;
      if (o.o === 'foe') {
        const before = this.count(), l = this.lose(o.hp / o.max * o.pow * (o.big ? 1 : 1));
        if (this.heal) this.army.r[0] += Math.round(l.men * this.heal);
        this.log.push({ k: 'breach', o, n: before - this.count() });
      } else if (o.o === 'gate') {
        if (Math.abs(this.x - o.x) <= o.hw) {
          const before = this.count();
          if (o.kind === 'mul') { const v = Math.max(0.5, Math.round(o.val * 10) / 10); this.army.r = this.army.r.map(c => Math.round(c * v)); }
          else { const v = Math.floor(o.val); if (v >= 0) this.army.r[0] += v; else this.lose(-v * this.mult); }
          this.log.push({ k: 'gate', o, d: this.count() - before });
        } else this.log.push({ k: 'gatemiss', o });
      }
      if (this.count() <= 0) { this.state = 'lost'; this.log.push({ k: 'lost', why: 'breach' }); return; }
    }
    if (this.obj.length > 200) this.obj = this.obj.filter(o => !o.dead);
    this.peak = Math.max(this.peak, this.count());
    if (this.pi >= this.plan.length && !this.obj.some(o => !o.dead && o.o === 'foe')) {
      this.state = 'won'; this.coins += (25 + 9 * this.night + Math.min(this.count(), 40 + 15 * this.night) * 0.4) * this.coinMult; this.log.push({ k: 'won' });
    }
  }
  payout() { return Math.round(this.state === 'won' ? this.coins : this.coins * 0.6); }
}
['count', 'ranked', 'power', 'powerOf', 'lose', 'wipe'].forEach(k => Hold.prototype[k] = Run.prototype[k]);
ML.Hold = Hold;
ML.holdOpen = save => save.best >= ML.HOLD_AT;
// the first night you play starts you part way in, so a built-up camp isn't wasted on easy nights
ML.holdStart = save => Math.max(1, Math.round(save.best * 0.75));

// bank a finished run into the save
ML.bank = (save, run) => {
  const c = run.payout();
  save.coins += c; save.runs++;
  if (run.mode === 'hold') { if (run.state === 'won') save.hold = (save.hold || 1) + 1; return c; }
  if (run.state === 'won') { save.wins++; save.stage++; save.best = Math.max(save.best, save.stage); }
  return c;
};

if (typeof module !== 'undefined') module.exports = ML; else root.ML = ML;
})(this);
