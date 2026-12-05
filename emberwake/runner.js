// Emberwake: Defend the road. The siege rebuilt as a one-thumb runner.
// Your column marches up the road by itself. Steer left or right through gates (+men, x2, archers, or red gates
// that cost men), clash with Hollow squads on the way, and meet the Hollow host at the end. Heroes' powers are
// buttons with a cooldown. Buildings at the keep make every run start stronger; a boon is chosen before each night.
// Rules (RUN.Night) run without the DOM so node can balance them; RUN.play draws it on a canvas.
(function (root) {
'use strict';
const RUN = {};
RUN.MAX_NIGHT = 12;
RUN.SPEED = 175;       // road units a second
RUN.GAP = 430;         // road between rows
RUN.CD = 22;           // seconds between uses of a hero power

// Hero powers on the road. kind decides what happens.
RUN.POWERS = {
  hero:   { name: 'Brand Flare', kind: 'burn', desc: 'Fire tears down the road and burns away the next squad. Costs him a little health.' },
  bram:   { name: 'Rally', kind: 'rally', desc: 'The column fights half as hard again for 6 seconds.' },
  wren:   { name: 'Arrow Storm', kind: 'storm', desc: 'Arrows rain on the next squad: six in ten of them fall.' },
  isolde: { name: 'Ember Nova', kind: 'burn', desc: 'A blast of fire wipes out the next squad.' },
  hesk:   { name: 'Wild Hunt', kind: 'pack', desc: 'Wolves join the column: a fifth more fighters.' },
  aldric: { name: 'Oath of Iron', kind: 'oath', desc: 'The column loses half as many in its next clash.' },
  morwen: { name: 'Mire', kind: 'mire', desc: 'Everything ahead fights a third weaker for 8 seconds.' },
  dace:   { name: 'Powder Keg', kind: 'keg', desc: 'Blows apart the next squad\'s front: half of it falls.' },
};
// One boon is chosen before each night, from three (four with a training yard at level 2 or more).
RUN.BOONS = {
  levy:    { name: 'Call the levy', desc: 'Twelve more men march out.' },
  archers: { name: 'Archers', desc: 'Four more archers on the flanks. They shoot whatever comes at you.' },
  fire:    { name: 'Flaming arrows', desc: 'Your archers kill twice as fast.' },
  spears:  { name: 'Spearmen', desc: 'Hound packs do half the harm.', req: ['barracks', 1] },
  priests: { name: 'Priests', desc: 'After every clash, a quarter of the fallen get back up.', req: ['barracks', 1] },
  knights: { name: 'Knights', desc: 'Every man fights a quarter harder.', req: ['barracks', 2] },
  oil:     { name: 'Burning oil', desc: 'The gate is half as strong again when the host reaches it.', req: ['walls', 1] },
  luck:    { name: 'Quartermaster', desc: 'Blue gates give half as much again.' },
  scouts:  { name: 'Scouts', desc: 'Red gates cost half as much.' },
};
RUN.boonOk = (S, k) => { const r = RUN.BOONS[k].req; return !r || ((S.buildings || {})[r[0]] || 0) >= r[1]; };

// Seeded randomness so a night is the same night each time it's played.
function rng(seed) { let h = 2166136261 ^ seed; return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }

// The road for night n: gate pairs and Hollow squads in turn, then the host.
RUN.road = function (n, seed) {
  const r = rng(n * 7919 + (seed || 0)), rows = [], R = 10 + n;
  const good = i => {
    const x = r();
    if (x < 0.12 && i < R - 3) return { op: 'mul', v: 2 };
    if (x < 0.32) return { op: 'arch', v: 2 + Math.floor(r() * 2) + Math.floor(n / 4) };
    return { op: 'add', v: Math.round(4 + n * 0.7 + r() * 5) };
  };
  const bad = () => r() < 0.18 ? { op: 'div', v: 2 } : { op: 'sub', v: Math.round(3 + n * 0.9 + r() * 5) };
  for (let i = 0; i < R; i++) {
    const d = 500 + i * RUN.GAP;
    if (i % 2 === 0) {
      let a = good(i), b = r() < 0.3 ? good(i) : bad();
      if (r() < 0.5) [a, b] = [b, a];
      rows.push({ d, type: 'gate', left: a, right: b });
    } else {
      const hound = n >= 2 && r() < 0.35;
      const m = Math.round((3 + 2.7 * n) * (0.7 + i / R) * (hound ? 0.6 : 1));
      rows.push({ d, type: 'squad', kind: hound ? 'hound' : 'soldier', m, t: hound ? 1.5 : 1 });
    }
  }
  const captain = n % 5 === 0 || n === RUN.MAX_NIGHT;
  rows.push({ d: 500 + R * RUN.GAP + 200, type: 'host', kind: 'soldier', m: Math.round((16 + 11 * n) * (captain ? 0.85 : 1)), t: 1, captain, boss: captain ? Math.round(20 + 6 * n) : 0 });
  return rows;
};

// One night on the road.
class Night {
  constructor(S, n, opts) {
    opts = opts || {};
    this.S = S; this.n = n; this.boon = opts.boon || null; this.events = [];
    const b = S.buildings || {}, bar = b.barracks || 0, wl = b.walls || 0;
    this.rows = RUN.road(n, opts.seed);
    this.end = this.rows[this.rows.length - 1].d;
    this.d = 0; this.x = 0; this.tx = 0; this.t = 0;
    const party = (S.party || []).filter(id => S.heroes && S.heroes[id]);
    const avg = party.length ? party.reduce((s, id) => s + S.heroes[id].lvl, 0) / party.length : 1;
    this.level = avg;
    this.men = 10 + 6 * bar + (this.boon === 'levy' ? 12 : 0);
    this.peak = this.men; this.start = this.men;
    this.p = (1 + 0.15 * bar) * (1 + 0.025 * (avg - 1)) * (this.boon === 'knights' ? 1.25 : 1);
    this.archers = 2 + (this.boon === 'archers' ? 4 : 0);
    this.arrowRate = 0.35 * (this.boon === 'fire' ? 2 : 1) * (1 + 0.02 * (avg - 1));
    this.gateMax = Math.round(100 * [1, 1.5, 2.1, 2.8][wl] * (this.boon === 'oil' ? 1.5 : 1));
    this.gate = this.gateMax;
    this.kills = 0; this.lost = 0; this.over = false; this.won = false;
    this.cd = {}; for (const id of party) if (RUN.POWERS[id]) this.cd[id] = 4;
    this.rally = 0; this.mire = 0; this.oath = false;
  }
  ahead() { return this.rows.find(r => !r.done && (r.type === 'squad' || r.type === 'host')); }
  emit(e) { this.events.push(e); }
  // dt in seconds; returns events since last call
  step(dt) {
    if (this.over) return this.drain();
    this.t += dt;
    this.x += (this.tx - this.x) * Math.min(1, dt * 9);
    this.d += RUN.SPEED * dt;
    for (const id in this.cd) this.cd[id] = Math.max(0, this.cd[id] - dt);
    this.rally = Math.max(0, this.rally - dt); this.mire = Math.max(0, this.mire - dt);
    // archers shoot the nearest squad in range
    const tg = this.ahead();
    if (tg && tg.d - this.d < 900 && tg.m > 0 && this.archers > 0) {
      const k = Math.min(tg.m, this.archers * this.arrowRate * dt * (this.mire ? 1.3 : 1));
      tg.m -= k; this.kills += k; tg.shot = (tg.shot || 0) + k;
    }
    for (const row of this.rows) {
      if (row.done || this.d < row.d) continue;
      row.done = true;
      if (row.type === 'gate') this.passGate(row);
      else this.clash(row);
      if (this.over) break;
    }
    return this.drain();
  }
  drain() { const e = this.events; this.events = []; return e; }
  passGate(row) {
    const side = this.x < 0 ? 'left' : 'right', g = row[side];
    row.took = side;
    const before = Math.round(this.men);
    const luck = this.boon === 'luck' ? 1.5 : 1, scouts = this.boon === 'scouts' ? 0.5 : 1;
    if (g.op === 'add') this.men += g.v * luck;
    else if (g.op === 'mul') this.men *= g.v;
    else if (g.op === 'arch') this.archers += Math.round(g.v * luck);
    else if (g.op === 'sub') this.men = Math.max(1, this.men - g.v * scouts);
    else if (g.op === 'div') this.men = Math.max(1, this.men - (this.men - this.men / g.v) * scouts);
    this.peak = Math.max(this.peak, this.men);
    this.emit({ t: 'gate', op: g.op, v: g.v, good: g.op === 'add' || g.op === 'mul' || g.op === 'arch', delta: Math.round(this.men) - before });
  }
  strengthOf(row) {
    let e = Math.max(0, row.m) * row.t + (row.boss || 0);
    if (this.mire) e *= 0.67;
    if (row.kind === 'hound' && this.boon === 'spears') e *= 0.5;
    return e;
  }
  clash(row) {
    const E = this.strengthOf(row), P = this.p * (this.rally ? 1.5 : 1);
    const mine = this.men * P;
    if (mine >= E) {
      let loss = (E / P) * 0.85 * (this.oath ? 0.5 : 1);
      this.oath = false;
      if (this.boon === 'priests') loss *= 0.75;
      this.men = Math.max(1, this.men - loss); this.lost += loss; this.kills += row.m;
      this.emit({ t: 'clash', row, loss: Math.round(loss), host: row.type === 'host' });
      row.m = 0;
      if (row.type === 'host') this.finish(true);
      return;
    }
    // the column is overrun
    this.lost += this.men; this.kills += row.m * (mine / E);
    const left = E - mine;
    this.men = 0;
    if (row.type !== 'host') { this.emit({ t: 'overrun', row }); this.finish(false); return; }
    // what's left of the host hits the gate
    const hit = left * 3;
    this.gate = Math.max(0, this.gate - hit);
    this.emit({ t: 'gatehit', n: Math.round(hit) });
    this.finish(this.gate > 0);
  }
  finish(won) {
    this.over = true; this.won = won;
    let stars = 0;
    if (won) { stars = 1; if (this.gate >= this.gateMax) stars++; if (this.men >= this.peak * 0.4) stars++; }
    this.stars = stars;
    this.emit({ t: 'end', won, stars });
  }
  canPower(id) { return this.cd[id] === 0 && !this.over; }
  power(id) {
    if (!this.canPower(id)) return false;
    const P = RUN.POWERS[id], tg = this.ahead();
    this.cd[id] = RUN.CD;
    if (P.kind === 'rally') this.rally = 6;
    else if (P.kind === 'mire') this.mire = 8;
    else if (P.kind === 'oath') this.oath = true;
    else if (P.kind === 'pack') { this.men *= 1.2; this.peak = Math.max(this.peak, this.men); }
    else if (tg) {
      const frac = P.kind === 'burn' ? (tg.type === 'host' ? 0.45 : 1) : P.kind === 'storm' ? 0.6 : 0.5;
      const k = tg.m * frac; tg.m -= k; this.kills += k;
      if (id === 'hero' && this.S.heroes && this.S.heroes.hero && !(this.S.flags || {}).fire_shared) this.brandCost = (this.brandCost || 0) + 1;
    }
    this.emit({ t: 'power', id, kind: P.kind, target: tg });
    return true;
  }
}
RUN.Night = Night;

// A bot that steers for the better gate (used for balance; skill 1 = always right, 0.7 = wrong three times in ten).
RUN.botValue = (G, g) => g.op === 'add' ? g.v : g.op === 'mul' ? G.men * (g.v - 1) : g.op === 'arch' ? g.v * 3 : g.op === 'sub' ? -g.v : -G.men / 2;
RUN.simulate = function (S, n, opts) {
  opts = opts || {};
  const G = new Night(S, n, opts), skill = opts.skill == null ? 1 : opts.skill, r = rng(opts.botSeed || 1);
  let guard = 0;
  while (!G.over && guard++ < 20000) {
    const next = G.rows.find(x => !x.done);
    if (next && next.type === 'gate') {
      const best = RUN.botValue(G, next.left) >= RUN.botValue(G, next.right) ? -0.5 : 0.5;
      if (!next.decided) { next.decided = r() < skill ? best : -best; }
      G.tx = next.decided;
    }
    if (opts.powers !== false) for (const id in G.cd) if (G.canPower(id)) { const tg = G.ahead(); if (tg && tg.d - G.d < 300) G.power(id); }
    G.step(1 / 30);
  }
  return { won: G.won, stars: G.stars, men: Math.round(G.men), peak: Math.round(G.peak), gate: G.gate, kills: Math.round(G.kills) };
};

// Rewards for a night: first time pays the milestone (from SIEGE.MILESTONES when loaded), every night pays gold and materials.
RUN.MILESTONES = {
  1: { text: 'The survivors swear themselves to Emberwake. The barracks and stone walls can be built.', gold: 150 },
  2: { tome: true }, 3: { gear: 'ashby_banner' }, 4: { gold: 400, mats: { shard: 3 } }, 5: { gear: 'emberwake_blade' },
  7: { tome: true }, 8: { gold: 900 }, 10: { gear: 'keepers_mantle' },
};
RUN.reward = function (S, E, n, stars) {
  S.siege = S.siege || { best: 0, stars: {} };
  const first = n > S.siege.best, out = { first, got: [] };
  S.siege.stars[n] = Math.max(S.siege.stars[n] || 0, stars);
  if (first) {
    S.siege.best = n;
    const m = RUN.MILESTONES[n];
    if (m) { const r = Object.assign({}, m); out.got = out.got.concat(E.applyReward(S, r)); out.gearUid = r._uid; if (m.text) out.text = m.text; }
  }
  const gold = 80 + 45 * n, mats = { ore: 2 + Math.floor(n / 2) };
  if (n >= 3) mats.shard = Math.ceil(n / 3);
  out.got = out.got.concat(E.applyReward(S, { gold: first ? gold : Math.round(gold * 0.6), mats }));
  return out;
};
// The three (or four) boons on offer tonight.
RUN.offer = function (S, n, seed) {
  const r = rng(n * 131 + (seed || 0) + ((S.siege && S.siege.best) || 0) * 17);
  const pool = Object.keys(RUN.BOONS).filter(k => RUN.boonOk(S, k));
  const k = ((S.buildings || {}).yard || 0) >= 2 ? 4 : 3, out = [];
  while (out.length < k && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
};

// ---------- drawing and play ----------
RUN.play = function (S, n, opts, done) {
  if (typeof document === 'undefined') return;
  opts = opts || {};
  const AU = root.AUDIO || { sfx() {}, play() {} }, ART = root.ART || {}, FOE = root.ART_FOE || {}, BG = root.ART_BG || {}, D = root.DATA;
  const el = document.createElement('div'); el.id = 'run';
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  if (root.CINE) { try { root.CINE.ambient(false); root.CINE.setMode('battle', true); } catch (e) { /* decoration only */ } }
  const heroName = id => (D && D.HEROES[id] && D.HEROES[id].name) || id;
  const portrait = id => { const sp = D && D.HEROES[id] && D.HEROES[id].sprite; const a = sp && ART[sp]; return a && a.portrait; };
  const close = res => { cancelAnimationFrame(raf); el.remove(); document.body.style.overflow = ''; if (root.CINE) { try { root.CINE.setMode('battle', false); } catch (e) { /* ok */ } } done && done(res); };
  let raf = 0;
  // 1. choose a boon
  const offer = RUN.offer(S, n, opts.seed);
  el.innerHTML = `<div class="runpick"><div class="runtitle">${opts.title || 'Night ' + n}</div>
    <div class="muted small" style="text-align:center;margin-bottom:10px">${opts.sub || 'The Hollow are on the road. Choose one thing for tonight.'}</div>
    ${offer.map(k => `<button class="runcard" data-b="${k}"><b>${RUN.BOONS[k].name}</b><span>${RUN.BOONS[k].desc}</span></button>`).join('')}
    <div class="small muted" style="text-align:center;margin-top:10px">Drag left and right to steer. Blue gates help, red gates cost men. Hero powers are the buttons at the bottom.</div>
    ${opts.war ? '' : '<button class="runback" data-x="1">Not tonight</button>'}</div>`;
  if (!opts.war) el.querySelector('[data-x]').onclick = () => close({ result: 'retreat', n });
  el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => begin(b.dataset.b));

  function begin(boon) {
    const G = new Night(S, n, { boon, seed: opts.seed });
    el.innerHTML = `<canvas class="runc"></canvas><div class="runhud"><span>${opts.title || 'Night ' + n}</span><span class="runmen">⚔ ${G.men}</span></div>
      <div class="rungate"><i></i></div>
      <div class="runpow">${Object.keys(G.cd).map(id => `<button data-p="${id}"><img src="${portrait(id) || ''}" alt=""><span>${RUN.POWERS[id].name}</span><em></em></button>`).join('')}</div>
      ${opts.war ? '' : '<button class="runquit">Retreat</button>'}`;
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), menEl = el.querySelector('.runmen'), gateEl = el.querySelector('.rungate i');
    let W = 0, H = 0, dpr = Math.min(2, root.devicePixelRatio || 1);
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); root.addEventListener('resize', size);
    const steer = ev => { const r = cv.getBoundingClientRect(); G.tx = Math.max(-0.85, Math.min(0.85, ((ev.clientX - r.left) / r.width) * 2 - 1)); };
    cv.addEventListener('pointerdown', ev => { steer(ev); cv.setPointerCapture && cv.setPointerCapture(ev.pointerId); });
    cv.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType === 'touch') steer(ev); });
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (G.power(b.dataset.p)) AU.sfx(RUN.POWERS[b.dataset.p].kind === 'burn' ? 'fire' : 'surge'); });
    if (!opts.war) el.querySelector('.runquit').onclick = () => close({ result: 'retreat', n });
    const imgs = {};
    const load = (k, src) => { if (!src) return; const i = new Image(); i.src = src; imgs[k] = i; };
    load('bg', BG.millroad); load('soldier', FOE.soldier && FOE.soldier.idle); load('hound', FOE.hound && FOE.hound.idle); load('captain', FOE.hand && FOE.hand.idle);
    const pops = [], flashes = [];
    const pop = (text, col, y) => pops.push({ text, col, y: y || 0, t: 0 });
    // perspective: z is road ahead of the column
    const proj = (lx, z) => { const s = 620 / (620 + Math.max(0, z)), hz = H * 0.3, by = H * 0.8; return { x: W / 2 + lx * W * 0.46 * s, y: hz + (by - hz) * s, s }; };
    const man = (x, y, s, col) => {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, 6 * s, 2.4 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(x - 3.5 * s, y - 14 * s, 7 * s, 10 * s);
      ctx.fillStyle = '#d9b48a'; ctx.beginPath(); ctx.arc(x, y - 17 * s, 3.1 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a5a2a'; ctx.fillRect(x - 5 * s, y - 13 * s, 2.6 * s, 7 * s);
      ctx.fillStyle = '#cfd6de'; ctx.fillRect(x + 3 * s, y - 21 * s, 1.2 * s, 15 * s);
      ctx.fillStyle = '#2a2a33'; ctx.fillRect(x - 3 * s, y - 4 * s, 2.4 * s, 4 * s); ctx.fillRect(x + 0.6 * s, y - 4 * s, 2.4 * s, 4 * s);
    };
    const GATE_TXT = g => g.op === 'add' ? '+' + g.v : g.op === 'mul' ? '×' + g.v : g.op === 'arch' ? '+' + g.v + ' bows' : g.op === 'sub' ? '−' + g.v : '÷' + g.v;
    const isGood = g => g.op === 'add' || g.op === 'mul' || g.op === 'arch';
    let last = performance.now(), endT = 0, shake = 0;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const bg = imgs.bg;
      if (bg && bg.complete && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight); ctx.drawImage(bg, (W - bg.naturalWidth * k) / 2, 0, bg.naturalWidth * k, bg.naturalHeight * k); }
      ctx.fillStyle = 'rgba(10,14,34,.55)'; ctx.fillRect(0, 0, W, H);
      const sx = shake ? (Math.random() - 0.5) * shake : 0; ctx.save(); ctx.translate(sx, 0);
      // road
      const a = proj(-1.05, 1800), b = proj(1.05, 1800), c = proj(1.05, -60), d = proj(-1.05, -60);
      ctx.fillStyle = 'rgba(110,86,54,.92)'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(W * 1.2, H); ctx.lineTo(-W * 0.2, H); ctx.fill();
      // road marks to show speed
      ctx.fillStyle = 'rgba(70,52,30,.6)';
      for (let k = 0; k < 14; k++) { const z = ((k * 140 - G.d) % 1960 + 1960) % 1960 - 60; const p = proj(0, z), q = proj(0, z + 50); ctx.fillRect(p.x - 2 * p.s, q.y, 4 * p.s, Math.max(1, p.y - q.y)); }
      // rows, far first
      const vis = G.rows.filter(r => !r.done && r.d - G.d < 1800).sort((x, y) => y.d - x.d);
      for (const r of vis) {
        const z = r.d - G.d;
        if (r.type === 'gate') {
          for (const side of ['left', 'right']) {
            const g = r[side], l = side === 'left' ? -1 : 0.02, rr = side === 'left' ? -0.02 : 1;
            const p1 = proj(l, z), p2 = proj(rr, z), h = 74 * p1.s;
            ctx.fillStyle = isGood(g) ? 'rgba(70,140,255,.42)' : 'rgba(230,60,50,.45)'; ctx.fillRect(p1.x, p1.y - h, p2.x - p1.x, h);
            ctx.strokeStyle = isGood(g) ? '#a8d0ff' : '#ffa090'; ctx.lineWidth = Math.max(1, 3 * p1.s); ctx.strokeRect(p1.x, p1.y - h, p2.x - p1.x, h);
            ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.max(9, 30 * p1.s)}px Cinzel, serif`; ctx.textAlign = 'center'; ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
            ctx.fillText(GATE_TXT(g), (p1.x + p2.x) / 2, p1.y - h / 2 + 10 * p1.s); ctx.shadowBlur = 0;
          }
        } else {
          const cnt = Math.min(36, Math.ceil(Math.max(0, r.m))), cols = Math.min(9, Math.max(3, Math.ceil(Math.sqrt(cnt * 2)))), im = imgs[r.kind];
          for (let i = 0; i < cnt; i++) {
            const row = Math.floor(i / cols), col = i % cols, rowN = Math.min(cols, cnt - row * cols);
            const lx = (col - (rowN - 1) / 2) * 0.19, p = proj(lx, z + row * 34);
            const hh = (r.kind === 'hound' ? 50 : 76) * p.s;
            if (im && im.complete && im.naturalWidth) ctx.drawImage(im, p.x - hh * im.naturalWidth / im.naturalHeight / 2, p.y - hh, hh * im.naturalWidth / im.naturalHeight, hh);
            else { ctx.fillStyle = '#3a3450'; ctx.fillRect(p.x - 5 * p.s, p.y - 16 * p.s, 10 * p.s, 16 * p.s); }
          }
          if (r.captain) { const p = proj(0, z + 120), hh = 150 * p.s, im2 = imgs.captain; if (im2 && im2.complete && im2.naturalWidth) ctx.drawImage(im2, p.x - hh * im2.naturalWidth / im2.naturalHeight / 2, p.y - hh, hh * im2.naturalWidth / im2.naturalHeight, hh); }
          const p0 = proj(0, z);
          ctx.fillStyle = 'rgba(0,0,0,.6)'; const lab = (r.type === 'host' ? 'Host ' : '') + Math.ceil(Math.max(0, r.m)) + (r.captain ? ' + captain' : '');
          ctx.font = `700 ${Math.max(10, 18 * p0.s + 4)}px Cinzel, serif`; ctx.textAlign = 'center'; const tw = ctx.measureText(lab).width + 12;
          ctx.fillRect(p0.x - tw / 2, p0.y - 86 * p0.s - 20, tw, 20); ctx.fillStyle = '#ffb4a8'; ctx.fillText(lab, p0.x, p0.y - 86 * p0.s - 5);
        }
      }
      // arrows from the flanks to the squad being shot
      const tg = G.ahead();
      if (tg && tg.d - G.d < 900 && G.archers > 0 && tg.m > 0) {
        ctx.strokeStyle = G.boon === 'fire' ? 'rgba(255,150,60,.9)' : 'rgba(255,235,180,.85)'; ctx.lineWidth = 2;
        const t = proj(0, tg.d - G.d);
        for (let k = 0; k < Math.min(8, G.archers); k++) { const ph = (G.t * 2.3 + k * 0.37) % 1, fx = k % 2 ? W * 0.06 : W * 0.94, fy = H * 0.82; const x = fx + (t.x - fx) * ph, y = fy + (t.y - 40 * t.s - fy) * ph - Math.sin(ph * 3.14) * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (t.x - fx) * 0.05, y - (t.y - fy) * 0.05 + 6); ctx.stroke(); }
      }
      // the column
      const cnt = Math.min(120, Math.round(G.men)), cx = W / 2 + G.x * W * 0.42, by = H * 0.8, sc = Math.min(2, W / 230);
      for (let i = 0, rowI = 0, k = 0; k < cnt; rowI++) {
        const m = Math.min(cnt - k, 3 + rowI * 2, 13);
        for (let j = 0; j < m; j++, k++) man(cx + (j - (m - 1) / 2) * 11 * sc + Math.sin(G.t * 9 + k) * 0.8, by + rowI * 8.5 * sc + (Math.sin(G.t * 12 + k * 1.7) > 0 ? 1 : 0), sc * (1 + rowI * 0.03), G.rally ? '#c06a2a' : '#3f63a0');
        i = k;
      }
      ctx.fillStyle = '#fff'; ctx.font = `700 ${18 * sc}px Cinzel, serif`; ctx.textAlign = 'center'; ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
      ctx.fillText(Math.round(G.men), cx, by - 26 * sc); ctx.shadowBlur = 0;
      // pops and flashes
      for (const f of flashes) { ctx.fillStyle = `rgba(${f.col},${Math.max(0, 0.5 - f.t)})`; ctx.fillRect(0, 0, W, H); }
      for (const pp of pops) { ctx.globalAlpha = Math.max(0, 1 - pp.t / 1.2); ctx.fillStyle = pp.col; ctx.font = `700 ${26 * sc}px Cinzel, serif`; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; ctx.fillText(pp.text, cx, by - 60 * sc - pp.t * 50 + pp.y); ctx.shadowBlur = 0; ctx.globalAlpha = 1; }
      ctx.restore();
    }
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const ev = G.step(G.over ? 0 : dt);
      for (const e of ev) {
        if (e.t === 'gate') { pop((e.delta >= 0 ? '+' : '') + (e.op === 'arch' ? e.v + ' bows' : e.delta), e.good ? '#9fd0ff' : '#ff8a7a'); AU.sfx(e.good ? 'magic' : 'hit'); }
        if (e.t === 'clash') { pop('−' + e.loss, '#ffb4a8', 20); shake = e.host ? 12 : 6; flashes.push({ col: '255,200,120', t: 0 }); AU.sfx(e.host ? 'boom' : 'crit'); }
        if (e.t === 'overrun') { shake = 14; flashes.push({ col: '200,40,30', t: 0 }); AU.sfx('ko'); }
        if (e.t === 'gatehit') { pop('Gate −' + e.n, '#ff8a7a', 40); AU.sfx('gate'); shake = 12; }
        if (e.t === 'power') { flashes.push({ col: e.kind === 'burn' ? '255,120,40' : e.kind === 'mire' ? '90,160,90' : '255,230,160', t: 0 }); pop(RUN.POWERS[e.id].name, '#ffd27a', -30); }
        if (e.t === 'end') endT = 0.001;
      }
      for (const pp of pops) pp.t += dt; while (pops.length && pops[0].t > 1.2) pops.shift();
      for (const f of flashes) f.t += dt; while (flashes.length && flashes[0].t > 0.5) flashes.shift();
      shake = Math.max(0, shake - dt * 30);
      menEl.textContent = '⚔ ' + Math.round(G.men);
      gateEl.style.width = (100 * G.gate / G.gateMax) + '%';
      el.querySelectorAll('[data-p]').forEach(b => { const c = G.cd[b.dataset.p]; b.disabled = c > 0 || G.over; b.querySelector('em').style.height = (100 * c / RUN.CD) + '%'; });
      draw();
      if (endT) { endT += dt; if (endT > 1.4) { root.removeEventListener('resize', size); close({ result: G.won ? 'won' : 'lost', n, stars: G.stars, kills: Math.round(G.kills), lost: Math.round(G.lost), men: Math.round(G.men), brandCost: G.brandCost || 0 }); return; } }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(t => { last = t; tick(t); });
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = RUN; else root.RUN = RUN;
})(this);
