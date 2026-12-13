// The farm behind the keep: plant, harvest, feed, cook, fill the carts. Real time, and a night at the keep finishes everything.
// FARM.* rules have no DOM (node can load them); FARM.open draws it with MINI.stage.
(function (root) {
'use strict';
const FARM = {};
const now = () => Date.now();

// ---------- what grows, lays and gets made ----------
FARM.CROPS = {
  wheat:      { name: 'Wheat', t: 60, xp: 1, lvl: 1 },
  carrot:     { name: 'Carrots', t: 180, xp: 2, lvl: 1 },
  emberleaf:  { name: 'Emberleaf', t: 480, xp: 4, lvl: 2 },
  pumpkin:    { name: 'Pumpkin', t: 1200, xp: 7, lvl: 4 },
  frostberry: { name: 'Frostberries', t: 2700, xp: 12, lvl: 6 },
};
FARM.ANIMALS = {
  hens: { name: 'Hens', lvl: 2, n: 3, feed: { wheat: 1 }, out: 'egg', t: 300, xp: 2 },
  cows: { name: 'Cows', lvl: 5, n: 2, feed: { carrot: 2 }, out: 'milk', t: 720, xp: 4 },
};
// Products that are bag items (potion, ether, hi_potion, tonic) go straight to the bag.
FARM.BUILDINGS = {
  mill:    { name: 'The mill', lvl: 1, make: { flour: { in: { wheat: 3 }, t: 120, xp: 2 } } },
  still:   { name: 'Herb still', lvl: 2, make: { potion: { in: { emberleaf: 2 }, t: 180, xp: 3 }, ether: { in: { emberleaf: 1, milk: 1 }, t: 300, xp: 5, lvl: 5 }, hi_potion: { in: { emberleaf: 3, frostberry: 1 }, t: 600, xp: 10, lvl: 6 } } },
  kitchen: { name: 'The kitchen', lvl: 3, make: { bread: { in: { flour: 1, egg: 2 }, t: 240, xp: 3 }, pie: { in: { pumpkin: 1, flour: 1, egg: 1 }, t: 480, xp: 6, lvl: 4 }, tonic: { in: { carrot: 3, milk: 1, pumpkin: 1 }, t: 600, xp: 8, lvl: 5 } } },
};
FARM.GOODS = {
  wheat: 3, carrot: 6, emberleaf: 12, pumpkin: 22, frostberry: 40,
  egg: 8, milk: 16, flour: 14, bread: 40, pie: 75,
  potion: 25, ether: 70, hi_potion: 90, tonic: 120,
};
FARM.NAMES = { egg: 'Eggs', milk: 'Milk', flour: 'Flour', bread: 'Bread', pie: 'Pumpkin pie', potion: 'Potion', ether: 'Mana Tonic', hi_potion: 'Greater Potion', tonic: 'Camp Stew' };
FARM.name = k => (FARM.CROPS[k] && FARM.CROPS[k].name) || FARM.NAMES[k] || k;
FARM.BAG = ['potion', 'ether', 'hi_potion', 'tonic'];
FARM.LV = [0, 15, 45, 100, 180, 300, 480, 750, 1150, 1700, 2400, 3300];
FARM.level = F => { let l = 1; while (l < FARM.LV.length && F.xp >= FARM.LV[l]) l++; return l; };
FARM.plotsAt = l => Math.min(16, 6 + 2 * (l - 1));
FARM.slotsAt = l => l >= 7 ? 3 : 2;
FARM.ordersAt = l => l >= 3 ? 3 : 2;
FARM.open = S => !!(S.areas && S.areas.millroad && S.areas.millroad.cleared);

FARM.ensure = function (S) {
  if (!S.farm && S.areas) S.farm = { xp: 0, plots: [], store: {}, pens: {}, bld: {}, orders: [], done: 0, seed: 1, intro: 0 };
  const F = S.farm, l = FARM.level(F);
  while (F.plots.length < FARM.plotsAt(l)) F.plots.push({ c: null, t: 0 });
  for (const k in FARM.ANIMALS) if (l >= FARM.ANIMALS[k].lvl) { F.pens[k] = F.pens[k] || []; while (F.pens[k].length < FARM.ANIMALS[k].n) F.pens[k].push({ t: 0, fed: false }); }
  for (const k in FARM.BUILDINGS) if (l >= FARM.BUILDINGS[k].lvl) F.bld[k] = F.bld[k] || [];
  while (F.orders.length < FARM.ordersAt(l)) F.orders.push(FARM.newOrder(F));
  return F;
};
// stock: the barn, or the bag for bag items
FARM.have = (S, k) => FARM.BAG.includes(k) ? (S.bag[k] || 0) : (S.farm.store[k] || 0);
FARM.take = (S, k, n) => { if (FARM.BAG.includes(k)) S.bag[k] = (S.bag[k] || 0) - n; else S.farm.store[k] = (S.farm.store[k] || 0) - n; };
FARM.give = (S, k, n) => { if (FARM.BAG.includes(k)) S.bag[k] = (S.bag[k] || 0) + n; else S.farm.store[k] = (S.farm.store[k] || 0) + n; };
FARM.addXp = function (F, n) { const a = FARM.level(F); F.xp += n; const b = FARM.level(F); if (b > a) FARM.ensure({ farm: F }); return b > a ? b : 0; };
// what a new level brings, as text
FARM.unlocks = function (l) {
  const out = [];
  if (FARM.plotsAt(l) > FARM.plotsAt(l - 1)) out.push((FARM.plotsAt(l) - FARM.plotsAt(l - 1)) + ' more plots');
  for (const k in FARM.CROPS) if (FARM.CROPS[k].lvl === l) out.push(FARM.CROPS[k].name + ' seed');
  for (const k in FARM.ANIMALS) if (FARM.ANIMALS[k].lvl === l) out.push(FARM.ANIMALS[k].name);
  for (const k in FARM.BUILDINGS) { const B = FARM.BUILDINGS[k]; if (B.lvl === l) out.push(B.name); for (const p in B.make) if (B.make[p].lvl === l) out.push(FARM.name(p) + ' at ' + B.name.replace(/^The /, 'the ')); }
  if (FARM.slotsAt(l) > FARM.slotsAt(l - 1)) out.push('a third slot in every workshop');
  if (FARM.ordersAt(l) > FARM.ordersAt(l - 1)) out.push('a third cart');
  return out;
};

// ---------- the field ----------
FARM.ready = p => p.c && now() >= p.t;
FARM.plant = function (S, i, crop) {
  const F = S.farm, p = F.plots[i], C = FARM.CROPS[crop];
  if (!p || p.c || !C || FARM.level(F) < C.lvl) return false;
  p.c = crop; p.t = now() + C.t * 1000 * (F.intro < 2 ? 0.25 : 1);
  return true;
};
// harvest: 2, or a bumper crop of 4 one time in six
FARM.harvest = function (S, i, rng) {
  const F = S.farm, p = F.plots[i];
  if (!FARM.ready(p)) return null;
  const c = p.c, n = (rng || Math.random)() < 1 / 6 ? 4 : 2;
  FARM.give(S, c, n); p.c = null; p.t = 0;
  const up = FARM.addXp(F, FARM.CROPS[c].xp);
  return { c, n, xp: FARM.CROPS[c].xp, up };
};

// ---------- animals ----------
FARM.feed = function (S, kind, i) {
  const A = FARM.ANIMALS[kind], a = S.farm.pens[kind] && S.farm.pens[kind][i];
  if (!a || a.fed) return false;
  for (const k in A.feed) if (FARM.have(S, k) < A.feed[k]) return false;
  for (const k in A.feed) FARM.take(S, k, A.feed[k]);
  a.fed = true; a.t = now() + A.t * 1000; return true;
};
FARM.collect = function (S, kind, i) {
  const A = FARM.ANIMALS[kind], a = S.farm.pens[kind] && S.farm.pens[kind][i];
  if (!a || !a.fed || now() < a.t) return null;
  a.fed = false; a.t = 0; FARM.give(S, A.out, 1);
  return { out: A.out, xp: A.xp, up: FARM.addXp(S.farm, A.xp) };
};

// ---------- workshops: a queue, one thing at a time ----------
FARM.canMake = function (S, b, p) {
  const B = FARM.BUILDINGS[b], R = B && B.make[p], F = S.farm, l = FARM.level(F);
  if (!R || l < B.lvl || l < (R.lvl || 1)) return 'locked';
  if ((F.bld[b] || []).length >= FARM.slotsAt(l)) return 'full';
  for (const k in R.in) if (FARM.have(S, k) < R.in[k]) return 'short';
  return '';
};
FARM.make = function (S, b, p) {
  if (FARM.canMake(S, b, p)) return false;
  const R = FARM.BUILDINGS[b].make[p], q = S.farm.bld[b];
  for (const k in R.in) FARM.take(S, k, R.in[k]);
  const start = Math.max(now(), q.length ? q[q.length - 1].end : 0);
  q.push({ p, end: start + R.t * 1000, len: R.t * 1000 });
  return true;
};
FARM.collectMade = function (S, b) {
  const q = S.farm.bld[b] || [], got = []; let xp = 0, up = 0;
  while (q.length && now() >= q[0].end) { const j = q.shift(); FARM.give(S, j.p, 1); got.push(j.p); xp += FARM.BUILDINGS[b].make[j.p].xp; }
  if (xp) up = FARM.addXp(S.farm, xp);
  return { got, xp, up };
};

// ---------- carts ----------
// An order asks for things you can make at your level. Seeded so it doesn't change when you look away.
FARM.newOrder = function (F) {
  let s = (F.seed = ((F.seed || 1) * 48271 + 11) % 2147483647); const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const l = FARM.level(F), pool = [];
  for (const k in FARM.CROPS) if (FARM.CROPS[k].lvl <= l) pool.push(k);
  for (const k in FARM.ANIMALS) if (FARM.ANIMALS[k].lvl <= l) pool.push(FARM.ANIMALS[k].out);
  for (const b in FARM.BUILDINGS) { const B = FARM.BUILDINGS[b]; if (B.lvl <= l) for (const p in B.make) if ((B.make[p].lvl || 1) <= l) pool.push(p); }
  if (F.intro < 2) return { want: { wheat: 3 }, who: 'Tilly\'s first customer' };
  const lines = 1 + Math.floor(r() * Math.min(3, 1 + l / 3)), want = {};
  for (let i = 0; i < lines; i++) {
    const k = pool[Math.floor(r() * pool.length)], v = FARM.GOODS[k];
    want[k] = (want[k] || 0) + Math.max(1, Math.round((v < 10 ? 3 + l / 3 : v < 30 ? 1.5 + l / 5 : 1) * (0.6 + r() * 0.6)));
  }
  return { want, who: ['A carter from Brightwater', 'The miller\'s boy', 'Three hungry soldiers', 'A tinker with a mule', 'The temple almoner', 'Somebody\'s nan', 'A very large man called Tiny'][Math.floor(r() * 7)] };
};
FARM.orderValue = o => Object.keys(o.want).reduce((t, k) => t + FARM.GOODS[k] * o.want[k], 0);
FARM.canDeliver = (S, o) => Object.keys(o.want).every(k => FARM.have(S, k) >= o.want[k]);
// Pay: gold (scaled by the party's level), farm XP, the odd material; every 6th cart a crate of gear, every 15th a Tome.
FARM.deliver = function (S, i, partyLvl) {
  const F = S.farm, o = F.orders[i];
  if (!o || !FARM.canDeliver(S, o)) return null;
  for (const k in o.want) FARM.take(S, k, o.want[k]);
  const v = FARM.orderValue(o), gold = Math.round((v * 1.2 + 10) * (1 + (partyLvl || 1) / 12));
  const xp = Math.max(3, Math.round(v / 6));
  S.gold += gold; F.done++;
  const up = FARM.addXp(F, xp);
  if (F.intro < 2) { F.intro = 2; F.orders = F.orders.map((x, j) => j === i || x.who === 'Tilly\'s first customer' ? FARM.newOrder(F) : x); }
  else F.orders[i] = FARM.newOrder(F);
  return { gold, xp, up, crate: F.done % 6 === 0, tome: F.done % 15 === 0 };
};
FARM.skip = function (S, i) { const F = S.farm; if (!F.orders[i]) return; F.orders[i] = FARM.newOrder(F); };

// A night at the keep: everything growing, laying or cooking is done by morning.
FARM.night = function (S) {
  const F = S.farm; if (!F) return;
  for (const p of F.plots) if (p.c) p.t = 0;
  for (const k in F.pens) for (const a of F.pens[k]) if (a.fed) a.t = 0;
  for (const b in F.bld) for (const j of F.bld[b]) j.end = 0;
};
// How many things are waiting (for the keep button)
FARM.waiting = function (S) {
  const F = S.farm; if (!F) return 0; const t = now(); let n = 0;
  for (const p of F.plots) if (p.c && t >= p.t) n++;
  for (const k in F.pens) for (const a of F.pens[k]) if (a.fed && t >= a.t) n++;
  for (const b in F.bld) for (const j of F.bld[b]) if (t >= j.end) n++;
  return n;
};

if (typeof module !== 'undefined') module.exports = FARM;
root.FARM = FARM;
if (typeof document === 'undefined' || !root.MINI) return;

// =====================================================================================
// The farm screen
// =====================================================================================
const TILLY = {
  hello: ['Oh good, hands. The field won\'t plant itself. I asked it.', 'Morning! The hens have been plotting again.', 'You look like a man who\'s never held a hoe. Here. It\'s the pointy end that goes down.', 'Bram tried to help yesterday. We don\'t talk about the scarecrow.'],
  intro1: ['Wheat\'s ready! Drag your finger across the lot. One swipe. Go on.'],
  intro2: ['Now pick the wheat seed down there and swipe across the empty plots.'],
  intro3: ['That cart\'s waiting on three wheat. Open the Carts and send it off!'],
  harvest: ['Lovely!', 'Look at that!', 'Into the barn!', 'That\'s a proper crop, that.', 'Mind the worms. They\'re friends.'],
  bumper: ['BUMPER CROP! I\'m telling everyone!', 'Three from one! That\'s witchcraft, that is. Don\'t tell Morwen.', 'Would you look at the size of THAT.'],
  plant: ['In they go.', 'Seeds in, fingers crossed.', 'Grow, you little beauties.'],
  grow: ['Patience. It\'s a carrot, not a miracle.', 'Not yet! You\'ll hurt its feelings.', 'Staring at it doesn\'t help. I\'ve tried.'],
  hens: ['The hens are fed. One of them looked at me funny.', 'Eggs! Still warm. Don\'t ask how I know.'],
  cows: ['Milk! Buttercup kicked the bucket. Not like that. The actual bucket.'],
  make: ['On it.', 'I\'ll get that going.', 'Smells good already. It\'s probably the cow.'],
  short: ['We haven\'t got enough. Back to the field!', 'Can\'t make that out of hope. Need more stuff.'],
  cart: ['Off it goes! Lovely doing business.', 'Paid in full! I counted it twice. Then I bit it.', 'Another happy customer. Well. A customer.'],
  level: ['We\'re a proper farm now! Practically gentry.', 'Look at us! Nan would be so proud. She hated farming.'],
  night: ['Everything grew overnight. Funny how sleep does that.'],
};
const PIX = {};
// draw an icon for any good, cached as a data URL for the HTML tray
function icon(k, s) {
  s = s || 56; const key = k + s; if (PIX[key]) return PIX[key];
  const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  g.translate(s / 2, s / 2); g.scale(s / 56, s / 56); drawGood(g, k, 1, 0); PIX[key] = c.toDataURL(); return PIX[key];
}
// crops drawn at growth k (0 to 1) centred on 0,0 at about 50px across; t for sway
function drawGood(g, k, gr, t) {
  const sw = Math.sin(t * 2 + gr * 3) * 0.06;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (gr < 0.35 && FARM.CROPS[k]) { // sprout
    g.strokeStyle = '#6fbf4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 12); g.quadraticCurveTo(-2, 2, 0, -4); g.stroke();
    g.fillStyle = '#86d65a'; g.beginPath(); g.ellipse(-6, -4, 6, 3, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(6, -6, 6, 3, 0.5, 0, 7); g.fill();
    g.restore(); return;
  }
  const z = 0.6 + 0.4 * Math.min(1, gr); g.scale(z, z); g.rotate(sw);
  switch (k) {
    case 'wheat':
      for (let i = -2; i <= 2; i++) { g.save(); g.rotate(i * 0.16); g.strokeStyle = '#b8902e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 22); g.lineTo(0, -8); g.stroke();
        for (let j = 0; j < 5; j++) { g.fillStyle = j % 2 ? '#f2c54b' : '#e3ad2c'; g.beginPath(); g.ellipse(-3, -10 - j * 5, 3, 5, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(3, -10 - j * 5, 3, 5, 0.5, 0, 7); g.fill(); }
        g.restore(); }
      break;
    case 'carrot':
      g.fillStyle = '#e8702a'; g.beginPath(); g.moveTo(-9, 4); g.quadraticCurveTo(0, 30, 2, 30); g.quadraticCurveTo(4, 30, 9, 4); g.closePath(); g.fill();
      g.strokeStyle = '#b8501a'; g.lineWidth = 1.5; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(-6 + j, 10 + j * 6); g.lineTo(-1 + j, 10 + j * 6); g.stroke(); }
      for (let i = -2; i <= 2; i++) { g.fillStyle = i % 2 ? '#4e9e34' : '#66bb44'; g.beginPath(); g.ellipse(i * 4, -8, 3.5, 13, i * 0.3, 0, 7); g.fill(); }
      break;
    case 'emberleaf':
      g.globalCompositeOperation = 'lighter'; const eg = g.createRadialGradient(0, -4, 2, 0, -4, 26); eg.addColorStop(0, 'rgba(255,140,50,0.55)'); eg.addColorStop(1, 'rgba(255,100,30,0)'); g.fillStyle = eg; g.fillRect(-28, -30, 56, 56); g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(-1.2 + i * 0.6); g.fillStyle = i % 2 ? '#d8452a' : '#f07a2e'; g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(10, -6, 0, -22); g.quadraticCurveTo(-10, -6, 0, 14); g.fill(); g.strokeStyle = '#ffd08a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -18); g.stroke(); g.restore(); }
      break;
    case 'pumpkin':
      g.strokeStyle = '#4e9e34'; g.lineWidth = 3; g.beginPath(); g.moveTo(-18, 10); g.quadraticCurveTo(-26, -6, -14, -12); g.stroke();
      for (const [x, w] of [[-9, 11], [9, 11], [0, 12]]) { g.fillStyle = x ? '#e07a1c' : '#f29a2e'; g.beginPath(); g.ellipse(x, 6, w, 15, 0, 0, 7); g.fill(); }
      g.fillStyle = '#6a4a20'; g.fillRect(-2, -12, 4, 8);
      break;
    case 'frostberry':
      g.fillStyle = '#3e7a5a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.cos(i) * 12, Math.sin(i * 1.7) * 8, 9, 6, i, 0, 7); g.fill(); }
      for (let i = 0; i < 8; i++) { const x = Math.cos(i * 2.4) * 13, y = Math.sin(i * 2.4) * 10 - 2; g.fillStyle = '#7ec8ff'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); g.fillStyle = '#e8f6ff'; g.beginPath(); g.arc(x - 1.3, y - 1.5, 1.4, 0, 7); g.fill(); }
      break;
    case 'egg':
      for (const [x, y] of [[-8, 4], [8, 4], [0, -6]]) { g.fillStyle = '#f6ecd6'; g.beginPath(); g.ellipse(x, y, 9, 12, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x - 3, y - 4, 2.5, 4, 0, 0, 7); g.fill(); }
      break;
    case 'milk':
      g.fillStyle = '#9aa7b0'; g.beginPath(); g.moveTo(-12, -14); g.lineTo(12, -14); g.lineTo(15, 20); g.lineTo(-15, 20); g.closePath(); g.fill();
      g.fillStyle = '#f8f8f2'; g.fillRect(-12, -14, 24, 6); g.strokeStyle = '#6a7680'; g.lineWidth = 2; g.beginPath(); g.arc(0, -16, 10, Math.PI, 0); g.stroke();
      break;
    case 'flour':
      g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(-14, -10); g.quadraticCurveTo(0, -18, 14, -10); g.lineTo(17, 20); g.quadraticCurveTo(0, 26, -17, 20); g.closePath(); g.fill();
      g.strokeStyle = '#a88a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -12); g.lineTo(10, -12); g.stroke(); g.fillStyle = '#c8a86a'; g.font = '900 14px serif'; g.textAlign = 'center'; g.fillText('F', 0, 10);
      break;
    case 'bread':
      g.fillStyle = '#b8742e'; g.beginPath(); g.ellipse(0, 4, 22, 13, 0, 0, 7); g.fill(); g.fillStyle = '#d8964a'; g.beginPath(); g.ellipse(0, 0, 20, 10, 0, 0, 7); g.fill();
      g.strokeStyle = '#8a5020'; g.lineWidth = 2; for (const x of [-9, 0, 9]) { g.beginPath(); g.moveTo(x - 4, -6); g.lineTo(x + 4, 4); g.stroke(); }
      break;
    case 'pie':
      g.fillStyle = '#9a6a3a'; g.beginPath(); g.ellipse(0, 8, 24, 10, 0, 0, 7); g.fill(); g.fillStyle = '#e8a050'; g.beginPath(); g.ellipse(0, 2, 22, 10, 0, 0, 7); g.fill();
      g.strokeStyle = '#c87a2a'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 8, -6); g.lineTo(i * 8, 10); g.stroke(); }
      break;
    case 'tonic':
      g.fillStyle = '#6a4a30'; g.beginPath(); g.ellipse(0, 6, 22, 14, 0, 0, Math.PI); g.fill(); g.fillStyle = '#c86a2a'; g.beginPath(); g.ellipse(0, 4, 20, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#e8902a'; g.beginPath(); g.arc(-7, 3, 3, 0, 7); g.arc(6, 5, 3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; for (const x of [-6, 4]) { g.beginPath(); g.moveTo(x, -4); g.quadraticCurveTo(x + 4, -10, x, -16); g.stroke(); }
      break;
    default: { // potions
      const col = k === 'ether' ? '#4a8cff' : '#e03a3a', big = k === 'hi_potion';
      g.fillStyle = 'rgba(220,235,255,0.5)'; g.beginPath(); g.arc(0, 8, big ? 16 : 13, 0, 7); g.fill(); g.fillRect(-4, -18, 8, 14);
      g.fillStyle = col; g.beginPath(); g.arc(0, 8, big ? 13 : 10.5, 0, 7); g.fill(); g.fillStyle = '#8a5a2a'; g.fillRect(-5, -22, 10, 6);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-4, 4, 3, 5, 0.4, 0, 7); g.fill();
    }
  }
  g.restore();
}
const fmt = s => s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm' : s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60 ? (s % 60) + 's' : '') : s + 's';
const left = t => fmt(Math.max(0, Math.ceil((t - now()) / 1000)));
const ingr = (S, want) => Object.keys(want).map(k => { const h = FARM.have(S, k), ok = h >= want[k]; return `<span class="fi ${ok ? '' : 'short'}"><img src="${icon(k, 40)}" alt="">${Math.min(h, want[k])}/${want[k]}</span>`; }).join('');

FARM.show = function (S, o) {
  const F = FARM.ensure(S), MINI = root.MINI;
  const st = MINI.stage('farm', { bg: o.bg, face: o.face }), g = st.g;
  const say = (k, force) => { const L = TILLY[k]; if (!L) return; if (!force && Math.random() < 0.45 && k !== 'level' && !k.startsWith('intro')) return; st.say('Tilly', L[Math.floor(Math.random() * L.length)]); sayT = 4; };
  let sayT = 5, seed = null, tab = 'seeds', mode = null, dragging = false, lastI = -1, hand = 0;
  const flies = [], sway = [];
  // the first visit is the advert: a field of ripe wheat and a finger showing the swipe
  if (!F.intro) { F.intro = 1; F.plots.forEach(p => { p.c = 'wheat'; p.t = 0; }); o.save(); }
  const tray = document.createElement('div'); tray.className = 'farm-tray';
  st.o.appendChild(tray);
  const top = document.createElement('div'); top.className = 'farm-top'; st.o.appendChild(top);
  const lv = () => FARM.level(F);
  const drawTop = () => {
    const l = lv(), a = FARM.LV[l - 1], b = FARM.LV[l] || a + 1, k = Math.min(1, (F.xp - a) / (b - a));
    top.innerHTML = `<div class="farm-lv"><b>${l}</b><div class="bar"><i style="width:${k * 100}%"></i></div><span>${F.xp - a}/${b - a}</span></div><div class="farm-gold">${S.gold} gold</div>`;
    st.title('The farm', '');
  };
  // ---------- tray ----------
  const drawTray = () => {
    const l = lv(), ready = F.orders.some(x => FARM.canDeliver(S, x)), wait = Object.keys(F.bld).some(b => F.bld[b].some(j => now() >= j.end)) || Object.keys(F.pens).some(k => F.pens[k].some(a => a.fed && now() >= a.t));
    let body = '';
    if (tab === 'seeds') {
      body = `<div class="farm-seeds">${Object.keys(FARM.CROPS).map(k => { const C = FARM.CROPS[k], lock = l < C.lvl; return `<button class="seed ${seed === k ? 'on' : ''} ${lock ? 'lock' : ''}" data-seed="${k}" ${lock ? 'disabled' : ''}><img src="${icon(k)}" alt=""><b>${C.name}</b><span>${lock ? 'Level ' + C.lvl : fmt(C.t)} · ${FARM.have(S, k)} in barn</span></button>`; }).join('')}</div>
        <p class="farm-tip">${seed ? `Swipe across empty plots to plant ${FARM.CROPS[seed].name.toLowerCase()}. Swipe ripe ones to harvest.` : 'Pick a seed, then swipe across the field. Ripe crops harvest with a swipe too.'} Resting at the keep finishes everything overnight.</p>`;
    } else if (tab === 'work') {
      const pens = Object.keys(FARM.ANIMALS).map(k => { const A = FARM.ANIMALS[k]; if (l < A.lvl) return `<div class="farm-card lock"><b>${A.name}</b><span>Farm level ${A.lvl}</span></div>`;
        const P = F.pens[k], fed = P.filter(a => a.fed && now() < a.t), done = P.filter(a => a.fed && now() >= a.t), hungry = P.filter(a => !a.fed);
        return `<div class="farm-card"><div class="spread"><b>${A.name} <span class="muted">${P.length}</span></b><img src="${icon(A.out, 40)}" alt=""></div>
          <div class="small">${done.length ? `<span class="up">${done.length} ${FARM.name(A.out).toLowerCase()} waiting</span> ` : ''}${fed.length ? `${fed.length} busy, next in ${left(Math.min(...fed.map(a => a.t)))} ` : ''}${hungry.length ? `${hungry.length} hungry` : ''}</div>
          <div class="farm-row">${done.length ? `<button class="sm gold" data-pen="${k}" data-do="collect">Collect</button>` : ''}${hungry.length ? `<button class="sm" data-pen="${k}" data-do="feed">Feed ${ingr(S, A.feed)}</button>` : ''}</div></div>`; }).join('');
      const blds = Object.keys(FARM.BUILDINGS).map(b => { const B = FARM.BUILDINGS[b]; if (l < B.lvl) return `<div class="farm-card lock"><b>${B.name}</b><span>Farm level ${B.lvl}</span></div>`;
        const q = F.bld[b], doneN = q.filter(j => now() >= j.end).length;
        const slots = Array.from({ length: FARM.slotsAt(l) }, (_, i) => { const j = q[i]; if (!j) return '<span class="slot"></span>'; const k = Math.max(0, Math.min(1, 1 - (j.end - now()) / j.len)); const ok = now() >= j.end; return `<span class="slot ${ok ? 'done' : ''}"><img src="${icon(j.p, 40)}" alt="">${ok ? '' : `<i style="width:${(i === 0 || now() >= j.end - j.len ? k : 0) * 100}%"></i>`}</span>`; }).join('');
        const recs = Object.keys(B.make).map(p => { const R = B.make[p], why = FARM.canMake(S, b, p); if (why === 'locked') return `<span class="rec lock">${FARM.name(p)} · level ${R.lvl}</span>`;
          return `<button class="rec ${why ? 'no' : ''}" data-b="${b}" data-p="${p}"><img src="${icon(p, 40)}" alt=""><b>${FARM.name(p)}</b><span class="ing">${ingr(S, R.in)}</span><span class="muted">${fmt(R.t)}</span></button>`; }).join('');
        return `<div class="farm-card"><div class="spread"><b>${B.name}</b>${doneN ? `<button class="sm gold" data-col="${b}">Collect ${doneN}</button>` : ''}</div><div class="slots">${slots}</div><div class="recs">${recs}</div></div>`; }).join('');
      body = `<div class="farm-work">${pens}${blds}</div>`;
    } else {
      body = `<div class="farm-work">${F.orders.map((x, i) => { const ok = FARM.canDeliver(S, x); return `<div class="farm-card ${ok ? 'ready' : ''}"><div class="spread"><b>${x.who}</b><span class="small up">~${Math.round((FARM.orderValue(x) * 1.2 + 10) * (1 + o.partyLvl() / 12))} gold</span></div>
        <div class="farm-row">${ingr(S, x.want)}</div><div class="farm-row"><button class="sm ${ok ? 'gold' : ''}" data-ord="${i}" ${ok ? '' : 'disabled'}>Send the cart</button>${F.intro >= 2 ? `<button class="sm" data-skip="${i}">Another</button>` : ''}</div></div>`; }).join('')}
        <p class="farm-tip">${F.done} carts sent. Every 6th brings back a crate of gear, every 15th a Tome of Insight.</p></div>`;
    }
    const html = `<div class="farm-tabs"><button data-tab="seeds" class="${tab === 'seeds' ? 'on' : ''}">Field</button><button data-tab="work" class="${tab === 'work' ? 'on' : ''}">Workshops${wait ? ' ●' : ''}</button><button data-tab="carts" class="${tab === 'carts' ? 'on' : ''}">Carts${ready ? ' ●' : ''}</button></div>${body}`;
    if (html !== lastHtml) { const sc = tray.querySelector('.farm-work,.farm-seeds'), y = sc ? sc.scrollTop : 0; tray.innerHTML = html; lastHtml = html; const sc2 = tray.querySelector('.farm-work,.farm-seeds'); if (sc2) sc2.scrollTop = y; }
  };
  let lastHtml = '', touching = 0;
  tray.addEventListener('pointerdown', () => { touching = 1; });
  const untouch = () => { setTimeout(() => { touching = 0; }, 400); };
  tray.addEventListener('pointerup', untouch); tray.addEventListener('pointercancel', untouch);
  let trayT = 0;
  const refresh = () => { drawTop(); drawTray(); };
  const levelUp = l => {
    FARM.ensure(S); st.flash = 0.5; st.flashCol = '255,230,150'; st.shake = 6; MINI_buzz([40, 40, 120]);
    st.pop('LEVEL ' + l + '!', '255,220,120', st.W / 2, st.H * 0.3, 44); st.burst(st.W / 2, st.H * 0.3, 90, { v0: 200, v1: 700 });
    say('level', true);
    const c = st.card(`<h2>Farm level ${l}</h2><p>${FARM.unlocks(l).join(', ') || 'Bigger carts and better pay'}.</p><button class="big gold">Lovely</button>`);
    c.querySelector('button').onclick = () => { c.hidden = true; refresh(); };
  };
  const MINI_buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* iPhone */ } };
  tray.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; drawTray(); return; }
    if (b.dataset.seed) { seed = seed === b.dataset.seed ? null : b.dataset.seed; drawTray(); return; }
    if (b.dataset.pen) {
      const k = b.dataset.pen; let n = 0, up = 0;
      if (b.dataset.do === 'feed') { F.pens[k].forEach((a, i) => { if (FARM.feed(S, k, i)) n++; }); if (n) say(k, true); else say('short', true); }
      else { F.pens[k].forEach((a, i) => { const r = FARM.collect(S, k, i); if (r) { n++; up = r.up || up; fly(r.out, b); } }); if (n) st.pop('+' + n, '255,240,200', st.W / 2, st.H * 0.4, 30); }
      o.save(); refresh(); if (up) levelUp(up); return;
    }
    if (b.dataset.b) { if (FARM.make(S, b.dataset.b, b.dataset.p)) { say('make'); MINI_buzz(15); } else say('short', true); o.save(); refresh(); return; }
    if (b.dataset.col) { const r = FARM.collectMade(S, b.dataset.col); r.got.forEach(p => fly(p, b)); o.save(); refresh(); if (r.up) levelUp(r.up); return; }
    if (b.dataset.ord) {
      const r = FARM.deliver(S, +b.dataset.ord, o.partyLvl()); if (!r) return;
      say('cart', true); MINI_buzz([30, 30, 60]); st.flash = 0.3; st.flashCol = '255,220,120';
      st.pop('+' + r.gold + ' GOLD', '255,215,90', st.W / 2, st.H * 0.35, 36); st.burst(st.W / 2, st.H * 0.35, 60, { col: '255,215,90', v0: 200, v1: 600 });
      const extra = o.pay(r); o.save(); refresh();
      if (extra) toastIn(extra);
      if (r.up) levelUp(r.up); return;
    }
    if (b.dataset.skip) { FARM.skip(S, +b.dataset.skip); o.save(); drawTray(); }
  });
  const toastIn = t => { const c = st.card(`<p>${t}</p><button class="big gold">Lovely</button>`); c.querySelector('button').onclick = () => { c.hidden = true; }; };
  // fly a good from a point to the barn (top right)
  const fly = (k, from) => { const im = new Image(); im.src = icon(k); let x = st.W / 2, y = st.H * 0.4; if (from && from.getBoundingClientRect) { const r = from.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; } else if (from) { x = from[0]; y = from[1]; } flies.push({ im, x0: x, y0: y, t: 0 }); };
  // ---------- the field ----------
  const geo = () => {
    const W = st.W, H = st.H, trayH = tray.offsetHeight || H * 0.44, sb = st.o.querySelector('.mini-say'), y0 = sb ? sb.offsetTop + sb.offsetHeight + 22 : 170, y1 = H - trayH - 10, n = F.plots.length, cols = 4, rows = Math.ceil(n / cols);
    const cs = Math.min((W - 24) / cols, (y1 - y0) / rows), ox = (W - cs * cols) / 2, oy = y0 + Math.max(0, (y1 - y0 - cs * rows) / 2);
    return { cs, ox, oy, cols, rows, n, y1 };
  };
  const plotAt = (x, y) => { const G = geo(), i = Math.floor((x - G.ox) / G.cs), j = Math.floor((y - G.oy) / G.cs); if (i < 0 || j < 0 || i >= G.cols) return -1; const k = j * G.cols + i; return k < G.n ? k : -1; };
  const centre = k => { const G = geo(); return [G.ox + (k % G.cols + 0.5) * G.cs, G.oy + (Math.floor(k / G.cols) + 0.5) * G.cs]; };
  const act = k => {
    if (k < 0 || k === lastI) return; lastI = k;
    const p = F.plots[k], [cx, cy] = centre(k);
    if ((mode === 'harvest' || !mode) && FARM.ready(p)) {
      mode = 'harvest'; const r = FARM.harvest(S, k);
      fly(r.c, [cx, cy]); fly(r.c, [cx + 8, cy - 6]); if (r.n > 2) { fly(r.c, [cx - 10, cy]); fly(r.c, [cx + 10, cy]); st.pop('BUMPER!', '255,220,90', cx, cy - 30, 26); say('bumper', true); MINI_buzz([20, 20, 60]); } else { MINI_buzz(12); if (Math.random() < 0.15) say('harvest'); }
      st.pop('+' + r.xp, '170,255,150', cx, cy - 10, 18); st.burst(cx, cy, 10, { col: '200,170,90', v0: 60, v1: 220, grav: 600, l0: 0.3, l1: 0.6 });
      sway[k] = 1; root.AUDIO && root.AUDIO.sfx && root.AUDIO.sfx('place');
      if (F.intro === 1 && F.plots.every(q => !q.c)) { say('intro2', true); seed = 'wheat'; tab = 'seeds'; }
      if (r.up) { dragging = false; levelUp(r.up); }
      dirty = true; return;
    }
    if ((mode === 'plant' || !mode) && !p.c && seed) {
      if (FARM.plant(S, k, seed)) { mode = 'plant'; sway[k] = 1; st.burst(cx, cy + 6, 8, { col: '120,80,40', v0: 40, v1: 160, grav: 500, l0: 0.3, l1: 0.5 }); MINI_buzz(8); dirty = true;
        if (F.intro === 1 && F.plots.every(q => q.c)) { say('intro3', true); } else if (Math.random() < 0.1) say('plant'); }
      return;
    }
    if (!mode && p.c && !FARM.ready(p)) { st.pop(left(p.t), '255,255,255', cx, cy - 20, 18); say('grow'); mode = 'look'; }
    else if (!mode && !p.c && !seed) { st.pop('Pick a seed', '255,255,255', cx, cy - 20, 16); mode = 'look'; }
  };
  let dirty = false;
  const pt = e => [e.clientX, e.clientY];
  st.o.addEventListener('pointerdown', e => { if (e.target.closest('button,.farm-tray,.mini-card,.farm-top')) return; dragging = true; mode = null; lastI = -1; hand = -1; const [x, y] = pt(e); act(plotAt(x, y)); });
  st.o.addEventListener('pointermove', e => { if (!dragging) return; const [x, y] = pt(e); act(plotAt(x, y)); });
  const up = () => { if (dragging && dirty) { o.save(); refresh(); dirty = false; } dragging = false; mode = null; lastI = -1; };
  st.o.addEventListener('pointerup', up); st.o.addEventListener('pointercancel', up);
  st.onLeave = () => { o.save(); st.end(); o.onDone(); };
  if (F.intro === 1) say('intro1', true); else say('hello', true);
  // canvas: the evening field
  const barn = () => [st.W - 34, 70];
  refresh();
  st.loop((dt, t) => {
    const W = st.W, H = st.H, G = geo();
    trayT += dt; if (trayT > 1) { trayT = 0; if (!dragging && !touching) drawTray(); }
    sayT -= dt;
    st.pre(dt);
    // sky and the keep in the distance
    const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#3a2a40'); sk.addColorStop(0.25, '#c8784a'); sk.addColorStop(0.5, '#5a6a32'); sk.addColorStop(1, '#2e3a1c'); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    if (st.backdrop(0)) { /* painting drawn full; overlay the meadow below */ g.fillStyle = 'rgba(60,30,20,0.25)'; g.fillRect(0, 0, W, H); }
    const mg = g.createLinearGradient(0, G.oy - 30, 0, H); mg.addColorStop(0, 'rgba(70,96,40,0.0)'); mg.addColorStop(0.08, 'rgba(70,96,40,0.95)'); mg.addColorStop(1, '#2a3818'); g.fillStyle = mg; g.fillRect(0, G.oy - 30, W, H);
    // fence
    g.fillStyle = '#6a4a2a'; for (let x = 6; x < W; x += 34) g.fillRect(x, G.oy - 26, 5, 22); g.fillRect(0, G.oy - 20, W, 4); g.fillRect(0, G.oy - 12, W, 3);
    // plots
    for (let k = 0; k < G.n; k++) {
      const p = F.plots[k], x = G.ox + (k % G.cols) * G.cs, y = G.oy + Math.floor(k / G.cols) * G.cs, s = G.cs, ripe = FARM.ready(p);
      const sv = sway[k] || 0; if (sv) sway[k] = Math.max(0, sv - dt * 3);
      g.fillStyle = '#3a2412'; rr(g, x + 3, y + 5, s - 6, s - 6, 10); g.fill();
      g.fillStyle = p.c ? '#6a4224' : '#7a5030'; rr(g, x + 3, y + 3, s - 6, s - 8, 10); g.fill();
      g.strokeStyle = 'rgba(40,24,10,0.5)'; g.lineWidth = 2; for (let r = 1; r < 4; r++) { g.beginPath(); g.moveTo(x + 10, y + r * s / 4); g.lineTo(x + s - 10, y + r * s / 4); g.stroke(); }
      if (ripe) { g.globalCompositeOperation = 'lighter'; const a = 0.25 + 0.15 * Math.sin(t * 4 + k); const rg = g.createRadialGradient(x + s / 2, y + s / 2, 4, x + s / 2, y + s / 2, s * 0.6); rg.addColorStop(0, `rgba(255,230,140,${a})`); rg.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = rg; g.fillRect(x, y, s, s); g.globalCompositeOperation = 'source-over'; }
      if (p.c) {
        const C = FARM.CROPS[p.c], gr = ripe ? 1 : Math.max(0, 1 - (p.t - now()) / (C.t * 1000));
        g.save(); g.translate(x + s / 2, y + s * 0.5); const z = s / 64 * (1 + sv * 0.25); g.scale(z, z); drawGood(g, p.c, gr, t + k); g.restore();
        if (!ripe) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 10, y + s - 14, s - 20, 5); g.fillStyle = '#9cd66a'; g.fillRect(x + 10, y + s - 14, (s - 20) * gr, 5); }
        else if (Math.random() < 0.02) st.burst(x + s / 2 + rnd(-s / 3, s / 3), y + s / 3, 1, { col: '255,240,180', v0: 10, v1: 40, grav: -40, l0: 0.6, l1: 1.2, r0: 1, r1: 2 });
      } else if (seed) { g.strokeStyle = `rgba(255,230,150,${0.25 + 0.15 * Math.sin(t * 3)})`; g.lineWidth = 2; g.setLineDash([6, 6]); rr(g, x + 8, y + 8, s - 16, s - 18, 8); g.stroke(); g.setLineDash([]); }
    }
    // the barn badge (top right) where goods fly to
    const [bx, by] = barn(); g.fillStyle = '#8a2a1a'; g.beginPath(); g.moveTo(bx - 22, by + 16); g.lineTo(bx - 22, by - 4); g.lineTo(bx, by - 20); g.lineTo(bx + 22, by - 4); g.lineTo(bx + 22, by + 16); g.closePath(); g.fill();
    g.strokeStyle = '#f2e6d0'; g.lineWidth = 2; g.strokeRect(bx - 8, by + 2, 16, 14); g.beginPath(); g.moveTo(bx - 8, by + 2); g.lineTo(bx + 8, by + 16); g.moveTo(bx + 8, by + 2); g.lineTo(bx - 8, by + 16); g.stroke();
    for (let i = flies.length - 1; i >= 0; i--) {
      const f = flies[i]; f.t += dt * 1.6; if (f.t >= 1) { flies.splice(i, 1); st.burst(bx, by, 6, { col: '255,230,150', v0: 40, v1: 160, grav: 300, l0: 0.2, l1: 0.5 }); continue; }
      const e = f.t * f.t * (3 - 2 * f.t), x = f.x0 + (bx - f.x0) * e, y = f.y0 + (by - f.y0) * e - Math.sin(f.t * Math.PI) * 90, z = 1 - f.t * 0.4;
      if (f.im.complete) g.drawImage(f.im, x - 20 * z, y - 20 * z, 40 * z, 40 * z);
    }
    // the advert hand: shows the swipe on the first visit
    if (F.intro === 1 && hand >= 0 && !dragging) {
      hand += dt; const ph = (hand % 2.4) / 2.4, ready = F.plots.some(FARM.ready), target = ready ? F.plots.map((q, k) => FARM.ready(q) ? k : -1).filter(k => k >= 0) : (seed ? F.plots.map((q, k) => !q.c ? k : -1).filter(k => k >= 0) : []);
      if (target.length) { const a = centre(target[0]), b = centre(target[Math.min(target.length - 1, 3)]), k = Math.min(1, ph * 1.4), hx = a[0] + (b[0] - a[0]) * k, hy = a[1] + (b[1] - a[1]) * k + 20;
        g.globalAlpha = ph > 0.85 ? (1 - ph) / 0.15 : 1; g.font = '44px serif'; g.textAlign = 'center'; g.fillText('👆', hx, hy + 20); g.globalAlpha = 1; }
    } else if (F.intro === 1 && hand < 0) hand = dragging ? -1 : 0;
    st.drawParts(dt); st.drawPops(dt);
    st.post(dt);
  });
};
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const rnd = (a, b) => a + Math.random() * (b - a);
})(typeof window !== 'undefined' ? window : globalThis);
