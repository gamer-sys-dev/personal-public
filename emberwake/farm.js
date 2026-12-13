// The farm behind the keep, played like the walk-about farm adverts: steer with your thumb, scoop goods into a stack
// on your back, fill the stall, hoover up the takings, stand on price pads to build the next thing.
// FARM.* rules have no DOM (node can run them); FARM.show draws it on a MINI.stage canvas.
(function (root) {
'use strict';
const FARM = {};
const now = () => Date.now();
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- the map (world units) ----------
FARM.WW = 420; FARM.WH = 1700;
FARM.SPOT = {
  stall: { x: 210, y: 190, w: 110, h: 30 }, counterDrop: [210, 224, 30],
  cash: [84, 200, 28],
  coop: { x: 92, y: 318, w: 104, h: 62 }, eggTray: [92, 372, 26],
  field: { x: 258, y: 286, cols: 3, s: 40 },
  mill: { x: 92, y: 500, w: 96, h: 66 }, millIn: [58, 552, 22], millOut: [128, 552, 22],
  bakery: { x: 322, y: 500, w: 96, h: 66 }, bakeIn: [288, 552, 22], bakeOut: [358, 552, 22],
  cows: { x: 92, y: 690, w: 110, h: 62 }, milkTray: [128, 742, 24],
  herbs: { x: 266, y: 650, cols: 2, rows: 2, s: 34 }, still: { x: 330, y: 760, w: 84, h: 54 }, stillIn: [300, 806, 22], stillOut: [362, 806, 22],
  orchard: { x: 30, y: 930, cols: 3, rows: 2, s: 52 }, pieHouse: { x: 322, y: 960, w: 96, h: 66 }, pieIn: [288, 1012, 22], pieOut: [358, 1012, 22],
  cart: [318, 58], cartDrop: [318, 104, 32],
  pasture: { x: 92, y: 1230, w: 116, h: 64 }, woolTray: [128, 1286, 24], loom: { x: 322, y: 1230, w: 96, h: 66 }, loomIn: [288, 1282, 22], loomOut: [358, 1282, 22],
  pond: { x: 92, y: 1420, w: 124, h: 70 }, fishTray: [132, 1478, 24], smoke: { x: 322, y: 1420, w: 96, h: 66 }, smokeIn: [288, 1472, 22], smokeOut: [358, 1472, 22],
  hives: { x: 92, y: 1590, w: 116, h: 50 }, honeyTray: [128, 1634, 24],
  shopQ: [[210, 150], [250, 140], [290, 130], [330, 120], [370, 112], [406, 106]], enter: [470, 110], exit: [-50, 110],
};
// Pads: stand on one and the coins pour in. after: what has to be built first. Pads on the same spot follow each other.
FARM.PADS = [
  { id: 'mill', name: 'The mill', cost: 30, at: [92, 500], after: [], icon: 'flour' },
  { id: 'hens2', name: 'More hens', cost: 45, at: [30, 430], after: [], icon: 'egg' },
  { id: 'basket1', name: 'Bigger basket', cost: 60, at: [210, 430], after: [], icon: 'basket' },
  { id: 'cart', name: 'The cart yard', cost: 80, at: [318, 104], after: ['mill'], icon: 'cart' },
  { id: 'bakery', name: 'The bakery', cost: 120, at: [322, 500], after: ['mill'], icon: 'bread' },
  { id: 'field2', name: 'More wheat', cost: 160, at: [318, 388], after: ['bakery'], icon: 'wheat' },
  { id: 'cows', name: 'The cow pen', cost: 220, at: [92, 690], after: ['bakery'], icon: 'milk' },
  { id: 'basket2', name: 'Big basket', cost: 260, at: [210, 430], after: ['basket1', 'cows'], icon: 'basket' },
  { id: 'hand', name: 'A farmhand', cost: 300, at: [210, 600], after: ['bakery'], icon: 'hand' },
  { id: 'still', name: 'The herb still', cost: 380, at: [330, 720], after: ['cows'], icon: 'potion' },
  { id: 'mill2', name: 'Faster mill', cost: 400, at: [40, 600], after: ['still'], icon: 'flour' },
  { id: 'bake2', name: 'Bigger ovens', cost: 450, at: [380, 600], after: ['still'], icon: 'bread' },
  { id: 'stall2', name: 'A longer stall', cost: 500, at: [340, 232], after: ['still'], icon: 'coin' },
  { id: 'still2', name: 'Better still', cost: 650, at: [388, 690], after: ['stall2'], icon: 'pot:ether' },
  { id: 'hand2', name: 'Second farmhand', cost: 700, at: [210, 600], after: ['hand', 'stall2'], icon: 'hand' },
  { id: 'orchard', name: 'The orchard', cost: 800, at: [110, 980], after: ['stall2'], icon: 'apple' },
  { id: 'cows2', name: 'More cows', cost: 900, at: [60, 800], after: ['orchard'], icon: 'milk' },
  { id: 'pie', name: 'The pie house', cost: 1000, at: [322, 960], after: ['orchard'], icon: 'pie' },
  { id: 'basket3', name: 'Huge basket', cost: 1100, at: [210, 430], after: ['basket2', 'pie'], icon: 'basket' },
  { id: 'still3', name: 'Master still', cost: 1300, at: [388, 690], after: ['still2', 'pie'], icon: 'pot:hi_potion' },
  { id: 'stall3', name: 'The grand stall', cost: 1500, at: [340, 232], after: ['pie'], icon: 'coin' },
  { id: 'hand3', name: 'Third farmhand', cost: 1800, at: [210, 600], after: ['hand2', 'stall3'], icon: 'hand' },
  { id: 'still4', name: 'Alchemist\'s still', cost: 2500, at: [388, 690], after: ['still3', 'stall3'], icon: 'pot:feather' },
  // the second spread: upgrades on two spots by the cows and the still, then the south fields
  { id: 'boots', name: 'Good boots', cost: 350, at: [150, 820], after: ['still'], icon: 'boot' },
  { id: 'gwheat', name: 'Golden wheat', cost: 550, at: [270, 850], after: ['still'], icon: 'wheat' },
  { id: 'hens3', name: 'Even more hens', cost: 600, at: [30, 430], after: ['hens2', 'still'], icon: 'egg' },
  { id: 'cart2', name: 'A busy road', cost: 750, at: [318, 104], after: ['cart', 'stall2'], icon: 'cart' },
  { id: 'herbs2', name: 'Herb beds', cost: 900, at: [270, 850], after: ['gwheat', 'still2'], icon: 'leaf' },
  { id: 'boots2', name: 'Seven-league boots', cost: 1200, at: [150, 820], after: ['boots', 'orchard'], icon: 'boot' },
  { id: 'orchard2', name: 'Pruned trees', cost: 1400, at: [270, 850], after: ['herbs2', 'pie'], icon: 'apple' },
  { id: 'handboots', name: 'Boots for the hands', cost: 1600, at: [150, 820], after: ['boots2', 'hand2'], icon: 'hand' },
  { id: 'till', name: 'A till boy', cost: 2000, at: [270, 850], after: ['orchard2', 'stall3'], icon: 'coin' },
  { id: 'pasture', name: 'The sheep pasture', cost: 2200, at: [92, 1230], after: ['stall3'], icon: 'wool' },
  { id: 'loom', name: 'The loom', cost: 2600, at: [322, 1230], after: ['pasture'], icon: 'cloth' },
  { id: 'stall4', name: 'The market hall', cost: 3000, at: [340, 232], after: ['stall3', 'loom'], icon: 'coin' },
  { id: 'pond', name: 'The fish pond', cost: 3200, at: [92, 1420], after: ['loom'], icon: 'fish' },
  { id: 'smoke', name: 'The smokehouse', cost: 3800, at: [322, 1420], after: ['pond'], icon: 'smoked' },
  { id: 'hand4', name: 'Fourth farmhand', cost: 4000, at: [210, 1340], after: ['hand3', 'pond'], icon: 'hand' },
  { id: 'hives', name: 'The beehives', cost: 4500, at: [92, 1590], after: ['smoke'], icon: 'honey' },
  { id: 'sign', name: 'Market day', cost: 5000, at: [150, 820], after: ['handboots', 'hives'], icon: 'coin' },
  { id: 'hand5', name: 'Fifth farmhand', cost: 6000, at: [210, 1520], after: ['hand4', 'hives'], icon: 'hand' },
];
// The keep wagon: pads that never run out. Fill one and the wagon takes the coins up to Emberwake for something real;
// the price then rises (cap stops it running away). The reward itself is paid by game.js (o.supply).
FARM.SUPPLY = [
  { id: 'gold', name: 'Gold for the keep', icon: 'goldbag', base: 200, grow: 1, cap: 200, at: [60, 1095] },
  { id: 'mats', name: 'Forge supplies', icon: 'ore', base: 300, grow: 1.12, cap: 1500, at: [150, 1095] },
  { id: 'crate', name: 'A crate of gear', icon: 'crate', base: 700, grow: 1.2, cap: 4000, at: [270, 1095] },
  { id: 'tome', name: 'A Tome of Insight', icon: 'tome', base: 2500, grow: 1.5, cap: 40000, at: [360, 1095] },
];
FARM.wagonOpen = F => !!F.built.cart;
FARM.supplyCost = (F, s) => Math.round(Math.min(s.cap, s.base * Math.pow(s.grow, (F.sent || {})[s.id] || 0)) / 10) * 10;
FARM.PRICE = { egg: 3, wheat: 2, flour: 6, bread: 14, milk: 9, apple: 4, pie: 24, wool: 8, cloth: 30, fish: 7, smoked: 26, honey: 12 };
// The still: what each level brews, by weight. Better stills brew rarer things.
FARM.BREW = {
  1: [['potion', 1]],
  2: [['potion', 5], ['ether', 3], ['antidote', 2]],
  3: [['potion', 3], ['ether', 3], ['antidote', 1], ['hi_potion', 3]],
  4: [['potion', 2], ['ether', 2], ['hi_potion', 4], ['feather', 2]],
};
FARM.BREW_T = [0, 75, 60, 50, 40]; // seconds a brew; each takes FARM.LEAF leaves
FARM.LEAF = 3;
FARM.POT_NAME = { potion: 'Potion', ether: 'Mana Tonic', antidote: 'Antidote', hi_potion: 'Greater Potion', feather: 'Ember Feather' };
FARM.open = S => !!(S.areas && S.areas.millroad && S.areas.millroad.cleared);
FARM.cap = F => 5 + (F.built.basket1 ? 4 : 0) + (F.built.basket2 ? 6 : 0) + (F.built.basket3 ? 6 : 0);
FARM.sells = F => ['egg', 'wheat'].concat(F.built.mill ? ['flour'] : [], F.built.bakery ? ['bread'] : [], F.built.cows ? ['milk'] : [], F.built.orchard ? ['apple'] : [], F.built.pie ? ['pie'] : [], F.built.pasture ? ['wool'] : [], F.built.loom ? ['cloth'] : [], F.built.pond ? ['fish'] : [], F.built.smoke ? ['smoked'] : [], F.built.hives ? ['honey'] : []);
FARM.padOpen = (F, p) => !F.built[p.id] && p.after.every(a => F.built[a]);
FARM.stallLv = F => F.built.stall4 ? 3 : F.built.stall3 ? 2 : F.built.stall2 ? 1 : 0;
FARM.shelfCap = F => 6 + 4 * FARM.stallLv(F);       // per kind, so one item can't fill the stall
FARM.room = (F, k) => FARM.shelfCap(F) - (F.shelf[k] || 0);
FARM.stillLv = F => F.built.still4 ? 4 : F.built.still3 ? 3 : F.built.still2 ? 2 : F.built.still ? 1 : 0;
FARM.handCount = F => ['hand', 'hand2', 'hand3', 'hand4', 'hand5'].filter(k => F.built[k]).length;
FARM.speed = F => F.built.boots2 ? 215 : F.built.boots ? 180 : 150;
FARM.regrow = F => ({ wheat: F.built.gwheat ? 4.5 : 7, leaf: F.built.herbs2 ? 7 : 12, apple: F.built.orchard2 ? 5 : 9 });
FARM.patchPos = (F, i) => { const f = FARM.SPOT.field; return [f.x + (i % f.cols) * f.s + f.s / 2, f.y + Math.floor(i / f.cols) * f.s + f.s / 2]; };
FARM.herbPos = i => { const h = FARM.SPOT.herbs; return [h.x + (i % h.cols) * h.s + h.s / 2, h.y + Math.floor(i / h.cols) * h.s + h.s / 2]; };
FARM.treePos = i => { const o = FARM.SPOT.orchard; return [o.x + (i % o.cols) * o.s + o.s / 2, o.y + Math.floor(i / o.cols) * o.s + o.s / 2]; };
const TRAYK = { egg: 'eggTray', flour: 'millOut', bread: 'bakeOut', milk: 'milkTray', pie: 'pieOut', wool: 'woolTray', cloth: 'loomOut', fish: 'fishTray', smoked: 'smokeOut', honey: 'honeyTray' };
const DST = { stall: 'counterDrop', mill: 'millIn', bakeF: 'bakeIn', bakeE: 'bakeIn', still: 'stillIn', pieA: 'pieIn', pieF: 'pieIn', loom: 'loomIn', smoke: 'smokeIn' };
const INQ_CAP = { mill: 14, bakeF: 10, bakeE: 10, still: 12, pieA: 10, pieF: 10, loom: 12, smoke: 12 };

// Bring any saved farm up to date (older v2 saves had one counter list, one farmhand and a potion count).
FARM.fix = function (F) {
  if (Array.isArray(F.counter)) { F.shelf = {}; for (const k of F.counter) F.shelf[k] = Math.min(6, (F.shelf[k] || 0) + 1); delete F.counter; }
  F.shelf = F.shelf || {}; F.sent = F.sent || {}; F.spaid = F.spaid || {};
  if (typeof F.tray.potion === 'number') { F.pots = Array(F.tray.potion).fill('potion'); delete F.tray.potion; }
  F.pots = F.pots || [];
  for (const k of ['egg', 'flour', 'bread', 'milk', 'pie', 'wool', 'cloth', 'fish', 'smoked', 'honey']) F.tray[k] = F.tray[k] || 0;
  for (const k in INQ_CAP) F.inq[k] = F.inq[k] || 0;
  while (F.patches.length < (F.built.field2 ? 9 : 6)) F.patches.push(0);
  F.trees = F.trees || Array(6).fill(0);
  if (F.hand) { F.hands = [Object.assign(F.hand, { task: null })]; delete F.hand; }
  F.hands = F.hands || [];
  while (F.hands.length < FARM.handCount(F)) F.hands.push({ x: 210, y: 600, stack: [], task: null });
  return F;
};
FARM.ensure = function (S) {
  if (!S.farm || S.farm.v !== 2) {
    const old = S.farm; // the first farm (v115) is replaced; its level turns into starting coins
    S.farm = { v: 2, coins: old ? Math.min(300, old.xp || 0) : 0, pos: [210, 300], stack: [], built: {}, paid: {},
      tray: { egg: 4 }, inq: {}, tm: {}, patches: Array(6).fill(0), herbs: Array(4).fill(0), shelf: {}, pile: 0, cart: null, cartT: 4, carts: 0, sold: 0, t: now(), intro: 0 };
  }
  return FARM.fix(S.farm);
};

// ---------- farmhands: serve the queue first, then keep the shelves up, then feed the workshops ----------
function ripe(F, k) {
  if (k === 'wheat') return F.patches.map((t, i) => t <= 0 ? i : -1).filter(i => i >= 0);
  if (k === 'leaf') return F.built.still ? F.herbs.map((t, i) => t <= 0 ? i : -1).filter(i => i >= 0) : [];
  if (k === 'apple') return F.built.orchard ? F.trees.map((t, i) => t <= 0 ? i : -1).filter(i => i >= 0) : [];
  return null;
}
function think(F, H, hi) {
  const res = {}, coming = {};
  for (const o of F.hands) if (o !== H && o.task) { const t = o.task; if (t.ph === 'get') res[t.k] = (res[t.k] || 0) + t.n - t.got; if (t.dst === 'stall') coming[t.k] = (coming[t.k] || 0) + (t.ph === 'get' ? t.n : o.stack.length); }
  const avail = k => { const r = ripe(F, k); return (r ? r.length : (F.tray[k] || 0)) - (res[k] || 0); };
  const go = (k, n, dst) => { H.task = { k, n: Math.max(1, n), dst, ph: 'get', got: 0, wait: 0 }; return true; };
  const carry = 4, sells = FARM.sells(F);
  // already carrying something: take it where it's wanted
  if (H.stack.length) {
    const k = H.stack[H.stack.length - 1], d = FARM.room(F, k) > 0 && sells.includes(k) ? 'stall' : k === 'wheat' && F.built.mill ? 'mill' : k === 'flour' && F.built.bakery ? 'bakeF' : k === 'egg' && F.built.bakery ? 'bakeE' : k === 'leaf' ? 'still' : k === 'apple' && F.built.pie ? 'pieA' : k === 'wool' && F.built.loom ? 'loom' : k === 'fish' && F.built.smoke ? 'smoke' : 'stall';
    H.task = { k, n: 0, dst: d, ph: 'put', got: 0, wait: 0 }; return;
  }
  // 1. what the queue is asking for and the stall hasn't got
  for (const c of (F.cust || []).filter(c => !c.out)) {
    const need = c.n - (F.shelf[c.k] || 0) - (coming[c.k] || 0), room = FARM.room(F, c.k) - (coming[c.k] || 0), a = avail(c.k);
    if (need > 0 && room > 0 && a > 0) return go(c.k, Math.min(carry, Math.max(need, 2), room, a), 'stall');
  }
  // 2. any shelf under half full
  const low = sells.map(k => [k, ((F.shelf[k] || 0) + (coming[k] || 0)) / FARM.shelfCap(F)]).filter(([k, r]) => r < 0.5 && avail(k) > 0).sort((a, b) => a[1] - b[1]);
  if (low.length) { const k = low[0][0]; return go(k, Math.min(carry, FARM.room(F, k) - (coming[k] || 0), avail(k)), 'stall'); }
  // 3. keep the workshops fed, the emptiest first
  const jobs = [];
  if (F.built.mill && F.inq.mill < 8 && avail('wheat') > 0) jobs.push(['wheat', 'mill', F.inq.mill]);
  if (F.built.bakery && F.inq.bakeF < 5 && avail('flour') > 0) jobs.push(['flour', 'bakeF', F.inq.bakeF]);
  if (F.built.bakery && F.inq.bakeE < 5 && avail('egg') >= 3) jobs.push(['egg', 'bakeE', F.inq.bakeE]);
  if (F.built.still && F.inq.still < 8 && avail('leaf') > 0) jobs.push(['leaf', 'still', F.inq.still / 2]);
  if (F.built.pie && F.inq.pieA < 5 && avail('apple') > 0) jobs.push(['apple', 'pieA', F.inq.pieA]);
  if (F.built.pie && F.inq.pieF < 5 && avail('flour') > 0) jobs.push(['flour', 'pieF', F.inq.pieF]);
  if (F.built.loom && F.inq.loom < 6 && avail('wool') > 0) jobs.push(['wool', 'loom', F.inq.loom]);
  if (F.built.smoke && F.inq.smoke < 6 && avail('fish') > 0) jobs.push(['fish', 'smoke', F.inq.smoke]);
  if (jobs.length) { jobs.sort((a, b) => a[2] - b[2]); const [k, d] = jobs[0]; return go(k, Math.min(carry, avail(k)), d); }
  // 4. top the shelves right up
  const fill = sells.filter(k => FARM.room(F, k) - (coming[k] || 0) > 0 && avail(k) > 0);
  if (fill.length) { const k = fill[(hi + Math.floor(F.sold / 7)) % fill.length]; return go(k, Math.min(carry, FARM.room(F, k) - (coming[k] || 0), avail(k)), 'stall'); }
  H.task = null;
}
function dropInto(F, k, dst) {
  if (dst === 'stall') { if (FARM.room(F, k) > 0 && FARM.PRICE[k] != null) { F.shelf[k] = (F.shelf[k] || 0) + 1; return true; } return false; }
  const q = dst === 'bakeF' || dst === 'bakeE' ? (k === 'flour' ? 'bakeF' : k === 'egg' ? 'bakeE' : null) : dst === 'pieA' || dst === 'pieF' ? (k === 'apple' ? 'pieA' : k === 'flour' ? 'pieF' : null) : dst === 'mill' ? (k === 'wheat' ? 'mill' : null) : dst === 'loom' ? (k === 'wool' ? 'loom' : null) : dst === 'smoke' ? (k === 'fish' ? 'smoke' : null) : dst === 'still' ? (k === 'leaf' ? 'still' : null) : null;
  if (!q || F.inq[q] >= INQ_CAP[q]) return false;
  F.inq[q]++; return true;
}
function moveHand(F, H, hi, dt, ev) {
  if (!H.task) think(F, H, hi);
  const T = H.task, S = FARM.SPOT;
  let tg;
  if (!T) tg = [150 + hi * 60, 600];
  else if (T.ph === 'get') {
    const r = ripe(F, T.k);
    if (r) { if (!r.length) { if (H.stack.length) T.ph = 'put'; else H.task = null; return; }
      const pos = r.map(i => T.k === 'wheat' ? FARM.patchPos(F, i) : T.k === 'leaf' ? FARM.herbPos(i) : FARM.treePos(i)); pos.sort((a, b) => d2(a[0], a[1], H.x, H.y) - d2(b[0], b[1], H.x, H.y)); tg = pos[0]; }
    else tg = S[TRAYK[T.k]];
  } else tg = S[DST[T.dst]];
  const dx = tg[0] - H.x, dy = tg[1] - H.y, dist = Math.hypot(dx, dy), sp = (F.built.handboots ? 125 : 88) * dt;
  H.walk = dist > 5;
  if (dist > 5) { const s = Math.min(sp, dist); H.x += dx / dist * s; H.y += dy / dist * s; H.face = dx < 0 ? -1 : 1; return; }
  if (!T) return;
  H.tk = (H.tk || 0) + dt; if (H.tk < 0.14) return; H.tk = 0;
  if (T.ph === 'get') {
    const r = ripe(F, T.k);
    if (r) { const i = r.find(i => { const p = T.k === 'wheat' ? FARM.patchPos(F, i) : T.k === 'leaf' ? FARM.herbPos(i) : FARM.treePos(i); return near([H.x, H.y], p[0], p[1], 8); });
      if (i != null) { { const rg = FARM.regrow(F); if (T.k === 'wheat') F.patches[i] = rg.wheat; else if (T.k === 'leaf') F.herbs[i] = rg.leaf; else F.trees[i] = rg.apple; } H.stack.push(T.k); T.got++; ev.push({ t: 'cut', k: T.k, x: tg[0], y: tg[1], hand: true }); } }
    else if (F.tray[T.k] > 0 && T.got < T.n) { F.tray[T.k]--; H.stack.push(T.k); T.got++; }
    else T.got = T.n;
    if (T.got >= T.n) T.ph = H.stack.length ? 'put' : (H.task = null, 'get');
    return;
  }
  if (H.stack.length && dropInto(F, H.stack[H.stack.length - 1], T.dst)) { H.stack.pop(); T.wait = 0; if (!H.stack.length) H.task = null; }
  else if (!H.stack.length) H.task = null;
  else if ((T.wait += 0.14) > 2.5) H.task = null; // full: think again (it may go elsewhere)
}

// One tick of the world. ev collects what happened for the screen. live: customers, carts and farmhands move.
FARM.step = function (F, dt, ev, live) {
  const T = F.tm, add = (k, cap, n) => { F.tray[k] = Math.min(cap, F.tray[k] + n); };
  T.hen = (T.hen || 0) + dt; const henT = F.built.hens3 ? 2 : F.built.hens2 ? 3.2 : 6;
  while (T.hen >= henT) { T.hen -= henT; add('egg', 18, 1); }
  for (const a of [F.patches, F.herbs, F.trees]) for (let i = 0; i < a.length; i++) a[i] = Math.max(0, a[i] - dt);
  const work = (key, t, can, doIt) => { if (!can()) { T[key] = 0; return; } T[key] = (T[key] || 0) + dt; while (T[key] >= t && can()) { T[key] -= t; doIt(); } };
  if (F.built.mill) work('mill', F.built.mill2 ? 1.4 : 2.4, () => F.inq.mill > 0 && F.tray.flour < (F.built.mill2 ? 20 : 14), () => { F.inq.mill--; F.tray.flour++; });
  if (F.built.bakery) work('bake', F.built.bake2 ? 2 : 3.4, () => F.inq.bakeF > 0 && F.inq.bakeE > 0 && F.tray.bread < (F.built.bake2 ? 16 : 12), () => { F.inq.bakeF--; F.inq.bakeE--; F.tray.bread++; });
  if (F.built.cows) { const ct = F.built.cows2 ? 2.8 : 5; T.cow = (T.cow || 0) + dt; while (T.cow >= ct) { T.cow -= ct; add('milk', F.built.cows2 ? 18 : 12, 1); } }
  const sl = FARM.stillLv(F);
  if (sl) work('still', FARM.BREW_T[sl], () => F.inq.still >= FARM.LEAF && F.pots.length < 2 + sl, () => {
    F.inq.still -= FARM.LEAF; const w = FARM.BREW[sl], tot = w.reduce((a, b) => a + b[1], 0); let r = Math.random() * tot, id = w[0][0];
    for (const [k, n] of w) { r -= n; if (r <= 0) { id = k; break; } } F.pots.push(id); });
  const farmT = (key, k, t, cap) => { T[key] = (T[key] || 0) + dt; while (T[key] >= t) { T[key] -= t; add(k, cap, 1); } };
  if (F.built.pasture) farmT('sheep', 'wool', 4, 16);
  if (F.built.pond) farmT('pond', 'fish', 3.5, 16);
  if (F.built.hives) farmT('bees', 'honey', 5, 14);
  if (F.built.loom) work('loom', 4, () => F.inq.loom > 0 && F.tray.cloth < 12, () => { F.inq.loom--; F.tray.cloth++; });
  if (F.built.smoke) work('smoke', 4, () => F.inq.smoke > 0 && F.tray.smoked < 12, () => { F.inq.smoke--; F.tray.smoked++; });
  if (F.built.pie) work('pie', 4, () => F.inq.pieA > 0 && F.inq.pieF > 0 && F.tray.pie < 10, () => { F.inq.pieA--; F.inq.pieF--; F.tray.pie++; });
  if (!live) return;
  // the cart yard: a cart rolls in wanting a load of one thing
  if (F.built.cart && !F.cart) { F.cartT -= dt; if (F.cartT <= 0) { const k = pick(FARM.sells(F)); F.cart = { k, n: 4 + Math.floor(Math.random() * (FARM.PRICE[k] > 10 ? 3 : 6)), got: 0, x: 470 }; } }
  if (F.cart && !F.cart.leaving && F.cart.x > FARM.SPOT.cart[0]) F.cart.x = Math.max(FARM.SPOT.cart[0], F.cart.x - 160 * dt);
  if (F.cart && F.cart.leaving) { F.cart.x -= 200 * dt; if (F.cart.x < -80) { F.cart = null; F.cartT = F.built.cart2 ? 6 : 14; } }
  // customers queue at the stall, each wanting a few of one thing
  F.cust = F.cust || []; T.cust = (T.cust || 0) - dt;
  const lv = FARM.stallLv(F), queue = F.cust.filter(c => !c.out);
  if (T.cust <= 0 && queue.length < 3 + lv) {
    T.cust = [2, 1.5, 1, 0.8][lv] + Math.random() * [3, 2.5, 2, 1.6][lv];
    const ks = FARM.sells(F), stocked = ks.filter(k => (F.shelf[k] || 0) > 0);
    let k = stocked.length && Math.random() < 0.75 ? pick(stocked) : pick(ks);
    if ((F.intro || 0) < 3) k = 'egg';
    F.cust.push({ x: FARM.SPOT.enter[0], y: FARM.SPOT.enter[1], k, n: 1 + Math.floor(Math.random() * (FARM.PRICE[k] > 10 ? 2 : 3)), wait: 0, look: Math.floor(Math.random() * 6) });
  }
  let qi = 0;
  const sell = (c, n) => { F.shelf[c.k] -= n; const pay = Math.round(FARM.PRICE[c.k] * n * (F.built.sign ? 1.25 : 1)); F.pile += pay; F.sold += n; c.out = 'happy'; ev.push({ t: 'sale', n: pay, x: c.x, y: c.y }); };
  for (const c of F.cust) {
    const slot = c.out ? -1 : qi++, tgt = c.out ? FARM.SPOT.exit : FARM.SPOT.shopQ[Math.min(slot, 5)];
    const dx = tgt[0] - c.x, dy = tgt[1] - c.y, dist = Math.hypot(dx, dy), sp = 90 * dt;
    c.walk = dist > 1; if (dist > sp) { c.x += dx / dist * sp; c.y += dy / dist * sp; c.face = dx < 0 ? -1 : 1; } else { c.x = tgt[0]; c.y = tgt[1]; }
    if (slot === 0 && dist < 2) {
      c.wait += dt;
      const have = F.shelf[c.k] || 0;
      if (have >= c.n && c.wait > 0.4) sell(c, c.n);
      else if (have > 0 && c.wait > 5) sell(c, have);                       // takes what there is
      else if (!have && c.wait > 7 && !c.swapped) {                          // settles for something else
        const st = FARM.sells(F).filter(k => (F.shelf[k] || 0) > 0);
        if (st.length) { c.k = pick(st); c.n = Math.min(c.n, F.shelf[c.k]); c.swapped = true; c.wait = 3; ev.push({ t: 'swap', x: c.x, y: c.y }); }
      } else if (c.wait > 18) { c.out = 'cross'; ev.push({ t: 'cross', x: c.x, y: c.y }); }
    }
  }
  F.cust = F.cust.filter(c => !(c.out && c.x < -40));
  F.hands.forEach((H, i) => moveHand(F, H, i, dt, ev));
  if (F.built.till && F.pile > 0) { T.till = (T.till || 0) + dt; if (T.till > 1) { T.till = 0; const n = F.pile; F.pile = 0; F.coins += n; ev.push({ t: 'coins', n, till: true }); } } // the till boy carries the takings
};
// The player: move, then whatever is underfoot happens, one item a tick.
FARM.player = function (F, dt, mv, ev) {
  const P = F.pos, sp = FARM.speed(F);
  if (mv) { P[0] = Math.max(14, Math.min(FARM.WW - 14, P[0] + mv[0] * sp * dt)); P[1] = Math.max(80, Math.min(FARM.WH - 14, P[1] + mv[1] * sp * dt)); if (Math.abs(mv[0]) > 0.1) F.face = mv[0] < 0 ? -1 : 1; }
  F.tick = (F.tick || 0) + dt; if (F.tick < 0.085) return; F.tick = 0;
  const st = F.stack, cap = FARM.cap(F), S = FARM.SPOT;
  const take = k => { if (st.length >= cap || F.tray[k] <= 0) return false; F.tray[k]--; st.push(k); ev.push({ t: 'up', k }); return true; };
  const drop = (pred, to) => { for (let i = st.length - 1; i >= 0; i--) if (pred(st[i])) { const k = st.splice(i, 1)[0]; to(k); ev.push({ t: 'down', k }); return true; } return false; };
  if (near(P, ...S.eggTray) && take('egg')) return;
  if (F.built.mill && near(P, ...S.millOut) && take('flour')) return;
  if (F.built.bakery && near(P, ...S.bakeOut) && take('bread')) return;
  if (F.built.cows && near(P, ...S.milkTray) && take('milk')) return;
  if (F.built.pie && near(P, ...S.pieOut) && take('pie')) return;
  for (const [b, k, at] of [['pasture', 'wool', 'woolTray'], ['loom', 'cloth', 'loomOut'], ['pond', 'fish', 'fishTray'], ['smoke', 'smoked', 'smokeOut'], ['hives', 'honey', 'honeyTray']]) if (F.built[b] && near(P, ...S[at]) && take(k)) return;
  if (F.built.still && near(P, ...S.stillOut) && F.pots.length) { ev.push({ t: 'potion', id: F.pots.shift() }); return; }
  const cut = (arr, posOf, k, t, r) => { if (st.length >= cap) return false; for (let i = 0; i < arr.length; i++) { const [x, y] = posOf(i); if (arr[i] <= 0 && near(P, x, y, r)) { arr[i] = t; st.push(k); ev.push({ t: 'cut', k, x, y }); return true; } } return false; };
  const rg = FARM.regrow(F);
  if (cut(F.patches, i => FARM.patchPos(F, i), 'wheat', rg.wheat, 22)) return;
  if (F.built.still && cut(F.herbs, FARM.herbPos, 'leaf', rg.leaf, 20)) return;
  if (F.built.orchard && cut(F.trees, FARM.treePos, 'apple', rg.apple, 24)) return;
  if (near(P, ...S.counterDrop) && drop(k => FARM.PRICE[k] != null && FARM.room(F, k) > 0, k => { F.shelf[k] = (F.shelf[k] || 0) + 1; })) return;
  if (F.built.mill && near(P, ...S.millIn) && drop(k => k === 'wheat' && F.inq.mill < INQ_CAP.mill, () => F.inq.mill++)) return;
  if (F.built.bakery && near(P, ...S.bakeIn) && drop(k => (k === 'flour' && F.inq.bakeF < 10) || (k === 'egg' && F.inq.bakeE < 10), k => { if (k === 'flour') F.inq.bakeF++; else F.inq.bakeE++; })) return;
  if (F.built.still && near(P, ...S.stillIn) && drop(k => k === 'leaf' && F.inq.still < INQ_CAP.still, () => F.inq.still++)) return;
  if (F.built.loom && near(P, ...S.loomIn) && drop(k => k === 'wool' && F.inq.loom < INQ_CAP.loom, () => F.inq.loom++)) return;
  if (F.built.smoke && near(P, ...S.smokeIn) && drop(k => k === 'fish' && F.inq.smoke < INQ_CAP.smoke, () => F.inq.smoke++)) return;
  if (F.built.pie && near(P, ...S.pieIn) && drop(k => (k === 'apple' && F.inq.pieA < 10) || (k === 'flour' && F.inq.pieF < 10), k => { if (k === 'apple') F.inq.pieA++; else F.inq.pieF++; })) return;
  if (F.cart && !F.cart.leaving && F.cart.x <= S.cart[0] + 1 && near(P, ...S.cartDrop) && drop(k => k === F.cart.k, () => { F.cart.got++; })) {
    if (F.cart.got >= F.cart.n) { F.carts++; ev.push({ t: 'cart', k: F.cart.k, n: F.cart.n, crate: F.carts % 5 === 0, tome: F.carts % 12 === 0 }); F.cart.leaving = true; }
    return;
  }
  if (F.pile > 0 && near(P, ...S.cash)) { const n = Math.min(F.pile, Math.max(1, Math.ceil(F.pile / 6))); F.pile -= n; F.coins += n; ev.push({ t: 'coins', n }); return; }
  for (const p of FARM.PADS) if (FARM.padOpen(F, p) && near(P, p.at[0], p.at[1], 24) && F.coins > 0) {
    const need = p.cost - (F.paid[p.id] || 0), n = Math.min(need, F.coins, Math.max(1, Math.ceil(p.cost / 14)));
    F.coins -= n; F.paid[p.id] = (F.paid[p.id] || 0) + n; ev.push({ t: 'pay', n, x: p.at[0], y: p.at[1] });
    if (F.paid[p.id] >= p.cost) { F.built[p.id] = 1; FARM.fix(F); ev.push({ t: 'built', id: p.id, name: p.name, x: p.at[0], y: p.at[1] }); }
    return;
  }
  if (F.wlock && !FARM.SUPPLY.some(s => s.id === F.wlock && near(P, s.at[0], s.at[1], 30))) F.wlock = null; // step off to buy again
  if (FARM.wagonOpen(F)) for (const s of FARM.SUPPLY) if (near(P, s.at[0], s.at[1], 24) && F.coins > 0 && F.wlock !== s.id) {
    const cost = FARM.supplyCost(F, s), n = Math.min(cost - (F.spaid[s.id] || 0), F.coins, Math.max(1, Math.ceil(cost / 14)));
    F.coins -= n; F.spaid[s.id] = (F.spaid[s.id] || 0) + n; ev.push({ t: 'pay', n, x: s.at[0], y: s.at[1] });
    if (F.spaid[s.id] >= cost) { F.spaid[s.id] = 0; F.sent[s.id] = (F.sent[s.id] || 0) + 1; F.wlock = s.id; ev.push({ t: 'supply', id: s.id, name: s.name, x: s.at[0], y: s.at[1] }); }
    return;
  }
};
// Away from the farm things keep laying and milling (up to half an hour's worth); a night at the keep fills everything.
FARM.catchUp = function (F, secs) { const ev = []; secs = Math.min(1800, Math.max(0, secs)); for (let i = 0; i < secs; i++) FARM.step(F, 1, ev, false); F.t = now(); };
FARM.night = function (S) { if (S.farm && S.farm.v === 2) { FARM.fix(S.farm); FARM.catchUp(S.farm, 1800); } };
// for the keep button: something worth going for
FARM.waiting = function (S) { const F = S.farm; if (!F || F.v !== 2) return 0; FARM.fix(F); FARM.catchUp(F, (now() - F.t) / 1000); return (F.tray.egg >= 12 ? 1 : 0) + (F.tray.flour >= 8 ? 1 : 0) + (F.tray.bread >= 6 ? 1 : 0) + (F.tray.milk >= 8 ? 1 : 0) + (F.tray.pie >= 4 ? 1 : 0) + (F.pots.length ? 1 : 0) + (FARM.PADS.some(p => FARM.padOpen(F, p) && F.coins + F.pile >= p.cost - (F.paid[p.id] || 0)) ? 1 : 0); };

if (typeof module !== 'undefined') module.exports = FARM;
root.FARM = FARM;
if (typeof document === 'undefined' || !root.MINI) return;

// =====================================================================================
// Drawing
// =====================================================================================
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// one good, about 14 units across, centred
function item(g, k, x, y, z) {
  g.save(); g.translate(x, y); if (z) g.scale(z, z);
  if (k.startsWith('pot:')) { const id = k.slice(4);
    if (id === 'feather') { g.rotate(-.5); g.fillStyle = '#ff9a3a'; g.beginPath(); g.ellipse(0, 0, 3.5, 8, 0, 0, 7); g.fill(); g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(0, -1, 1.6, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#8a3a10'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -7); g.stroke(); }
    else { const col = { potion: '#e03a3a', ether: '#3a7ae0', antidote: '#4ac05a', hi_potion: '#ffb020' }[id] || '#e03a3a';
      g.fillStyle = 'rgba(220,235,255,.6)'; g.beginPath(); g.arc(0, 2, 6, 0, 7); g.fill(); g.fillRect(-2, -7, 4, 5); g.fillStyle = col; g.beginPath(); g.arc(0, 2, 4.8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-1.5, .5, 1.4, 0, 7); g.fill(); g.fillStyle = '#8a5a2a'; g.fillRect(-2.5, -9, 5, 2.5);
      if (id === 'hi_potion') { g.strokeStyle = '#fff3b0'; g.lineWidth = 1; g.beginPath(); g.arc(0, 2, 6.5, 0, 7); g.stroke(); } }
    g.restore(); return; }
  switch (k) {
    case 'goldbag': g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(0, 2, 7, 6, 0, 0, 7); g.fill(); g.fillRect(-3, -6, 6, 4); g.fillStyle = '#ffd34a'; g.font = 'bold 8px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('G', 0, 2.5); break;
    case 'ore': g.fillStyle = '#6a6a72'; g.beginPath(); g.moveTo(-7, 4); g.lineTo(-5, -4); g.lineTo(1, -7); g.lineTo(7, -2); g.lineTo(6, 5); g.closePath(); g.fill(); g.fillStyle = '#e8803a'; g.fillRect(-2, -3, 3, 2); g.fillRect(2, 1, 2, 2); g.fillStyle = '#9a9aa2'; g.fillRect(-4, -2, 2, 2); break;
    case 'crate': g.fillStyle = '#a8743a'; g.fillRect(-7, -6, 14, 12); g.strokeStyle = '#6a4220'; g.lineWidth = 1.5; g.strokeRect(-7, -6, 14, 12); g.beginPath(); g.moveTo(-7, -6); g.lineTo(7, 6); g.stroke(); g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill(); break;
    case 'tome': g.fillStyle = '#6a3a8a'; rr(g, -6, -7, 12, 14, 2); g.fill(); g.fillStyle = '#efe4cc'; g.fillRect(4, -6, 2, 12); g.fillStyle = '#ffd34a'; g.beginPath(); g.moveTo(0, -4); g.lineTo(2, 0); g.lineTo(0, 4); g.lineTo(-2, 0); g.closePath(); g.fill(); break;
    case 'boot': g.fillStyle = '#7a4a22'; g.beginPath(); g.moveTo(-4, -8); g.lineTo(2, -8); g.lineTo(2, 2); g.lineTo(8, 3); g.lineTo(8, 7); g.lineTo(-4, 7); g.closePath(); g.fill(); g.fillStyle = '#c8a050'; g.fillRect(-4, -8, 6, 2); break;
    case 'wool': g.fillStyle = '#f4f0e8'; for (const [a, b] of [[-4, 0], [0, -3], [4, 0], [0, 2], [-2, -1], [2, -1]]) { g.beginPath(); g.arc(a, b, 3.6, 0, 7); g.fill(); } g.strokeStyle = 'rgba(120,100,80,.3)'; g.lineWidth = .6; g.beginPath(); g.arc(0, 0, 6.5, 0, 7); g.stroke(); break;
    case 'cloth': g.fillStyle = '#3a6ac8'; rr(g, -7, -5, 14, 10, 2); g.fill(); g.fillStyle = '#5a8ae8'; g.fillRect(-7, -5, 14, 3); g.strokeStyle = '#ffd34a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-7, 1); g.lineTo(7, 1); g.stroke(); break;
    case 'fish': case 'smoked': g.fillStyle = k === 'fish' ? '#7aa8c8' : '#a8642a'; g.beginPath(); g.ellipse(-1, 0, 6, 3.6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(4, 0); g.lineTo(8, -3.5); g.lineTo(8, 3.5); g.closePath(); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(-4.5, -1, .9, 0, 7); g.fill(); if (k === 'smoked') { g.strokeStyle = '#6a3a14'; g.lineWidth = .8; for (const a of [-2, 0, 2]) { g.beginPath(); g.moveTo(a, -3); g.lineTo(a, 3); g.stroke(); } } break;
    case 'honey': g.fillStyle = '#e8a020'; rr(g, -5, -4, 10, 11, 3); g.fill(); g.fillStyle = '#f4d0a0'; g.fillRect(-6, -7, 12, 3); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-3, -2, 2, 6); break;
    case 'apple': g.fillStyle = '#d8342a'; g.beginPath(); g.arc(-2, 1, 4.8, 0, 7); g.arc(2, 1, 4.8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(-3, -1, 1.5, 0, 7); g.fill(); g.fillStyle = '#5a3418'; g.fillRect(-.7, -6, 1.4, 4); g.fillStyle = '#5aa83a'; g.beginPath(); g.ellipse(2.5, -5, 2.6, 1.3, -.4, 0, 7); g.fill(); break;
    case 'pie': g.fillStyle = '#c8c0b0'; g.beginPath(); g.ellipse(0, 2, 9, 4, 0, 0, 7); g.fill(); g.fillStyle = '#d8984a'; g.beginPath(); g.ellipse(0, 0, 8, 3.8, 0, 0, 7); g.fill(); g.strokeStyle = '#a8642a'; g.lineWidth = 1; for (const a of [-4, 0, 4]) { g.beginPath(); g.moveTo(a - 1, -2); g.lineTo(a + 1, 2); g.stroke(); } g.fillStyle = '#b8282a'; g.beginPath(); g.arc(0, 0, 1.4, 0, 7); g.fill(); break;
    case 'egg': g.fillStyle = '#fbf3e0'; g.beginPath(); g.ellipse(0, 0, 5.5, 7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(-2, -2.5, 1.5, 2.3, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,90,50,.35)'; g.lineWidth = .8; g.beginPath(); g.ellipse(0, 0, 5.5, 7, 0, 0, 7); g.stroke(); break;
    case 'wheat': g.fillStyle = '#d8a32c'; rr(g, -7, -4, 14, 8, 3); g.fill(); g.fillStyle = '#f2c54b'; for (let i = -6; i <= 6; i += 3) { g.beginPath(); g.ellipse(i, -4, 1.8, 3.5, 0, 0, 7); g.fill(); } g.fillStyle = '#8a5a1a'; g.fillRect(-1.5, -4, 3, 8); break;
    case 'flour': g.fillStyle = '#efe4cc'; rr(g, -6.5, -7, 13, 14, 4); g.fill(); g.fillStyle = '#c8a86a'; g.fillRect(-4, -8.5, 8, 2.5); g.fillStyle = '#b08a4a'; g.font = 'bold 7px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 0, 1.5); break;
    case 'bread': g.fillStyle = '#a8622a'; g.beginPath(); g.ellipse(0, 1, 8, 5, 0, 0, 7); g.fill(); g.fillStyle = '#d8944a'; g.beginPath(); g.ellipse(0, -.5, 7, 4, 0, 0, 7); g.fill(); g.strokeStyle = '#8a4a1a'; g.lineWidth = 1; for (const a of [-3, 0, 3]) { g.beginPath(); g.moveTo(a - 1.5, -3); g.lineTo(a + 1.5, 1.5); g.stroke(); } break;
    case 'milk': g.fillStyle = '#f6f6f0'; rr(g, -4.5, -5, 9, 12, 2.5); g.fill(); g.fillRect(-2.5, -8, 5, 4); g.fillStyle = '#4a8ad8'; g.fillRect(-4.5, -1, 9, 3.5); g.fillStyle = '#d33'; g.fillRect(-3, -9.5, 6, 2); break;
    case 'leaf': g.fillStyle = '#e0562a'; g.beginPath(); g.moveTo(0, 7); g.quadraticCurveTo(8, -1, 0, -8); g.quadraticCurveTo(-8, -1, 0, 7); g.fill(); g.strokeStyle = '#ffcf8a'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -6); g.stroke(); break;
    case 'potion': g.fillStyle = 'rgba(220,235,255,.6)'; g.beginPath(); g.arc(0, 2, 6, 0, 7); g.fill(); g.fillRect(-2, -7, 4, 5); g.fillStyle = '#e03a3a'; g.beginPath(); g.arc(0, 2, 4.8, 0, 7); g.fill(); g.fillStyle = '#8a5a2a'; g.fillRect(-2.5, -9, 5, 2.5); break;
    case 'coin': g.fillStyle = '#b8860b'; g.beginPath(); g.ellipse(0, 1.5, 7, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(0, 0, 7, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#e8b030'; g.beginPath(); g.ellipse(0, 0, 4, 2, 0, 0, 7); g.fill(); break;
    case 'basket': g.fillStyle = '#a8742a'; g.beginPath(); g.moveTo(-8, -2); g.lineTo(8, -2); g.lineTo(6, 7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.strokeStyle = '#a8742a'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, -2, 6, Math.PI, 0); g.stroke(); break;
    case 'cart': g.fillStyle = '#8a5a2a'; g.fillRect(-9, -5, 18, 8); g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(-5, 4, 3, 0, 7); g.arc(5, 4, 3, 0, 7); g.fill(); break;
    case 'hand': g.fillStyle = '#e8b88a'; g.beginPath(); g.arc(0, -3, 4.5, 0, 7); g.fill(); g.fillStyle = '#5a8a3a'; rr(g, -5, 1, 10, 7, 2); g.fill(); g.fillStyle = '#c8a050'; g.fillRect(-6, -8, 12, 2.5); break;
  }
  g.restore();
}
const LOOK = [['#c8463a', '#3a2414', '#f0c8a0'], ['#3a7ac8', '#e8c060', '#f4d0b0'], ['#6a9a3a', '#7a3a1a', '#d8a07a'], ['#a85ac8', '#1a1a1a', '#8a5a3a'], ['#e0902a', '#8a2a1a', '#f0c8a0'], ['#4aa8a0', '#d8d0c0', '#e8b898']];
// a little person with feet at x,y; their stack piles up above the head
function person(g, x, y, look, face, walk, t, stack, hat) {
  const [shirt, hair, skin] = look, bob = walk ? Math.abs(Math.sin(t * 12)) * 1.5 : 0, lg = walk ? Math.sin(t * 12) * 3 : 0;
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 0, 8, 3, 0, 0, 7); g.fill();
  g.strokeStyle = '#3a3040'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2.5, -9); g.lineTo(-2.5 + lg, -1); g.moveTo(2.5, -9); g.lineTo(2.5 - lg, -1); g.stroke();
  g.translate(0, -bob);
  g.fillStyle = shirt; rr(g, -6, -21, 12, 13, 4); g.fill();
  g.fillStyle = skin; g.beginPath(); g.arc(0, -27, 6, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath(); g.arc(0, -29, 6.2, Math.PI * 1.05, Math.PI * 1.95); g.fill(); g.fillRect(face < 0 ? 2 : -6, -30, 4, 5);
  g.fillStyle = '#2a1a10'; g.fillRect(face < 0 ? -3.5 : 1.5, -28, 1.6, 1.6);
  if (hat) { g.fillStyle = '#d8b060'; g.beginPath(); g.ellipse(0, -32, 9, 2.6, 0, 0, 7); g.fill(); g.fillRect(-4.5, -37, 9, 5); }
  if (stack && stack.length) for (let i = 0; i < stack.length; i++) item(g, stack[i], Math.sin(t * 6 + i * .6) * (walk ? .8 : .2) * i * .15, -40 - i * 8.5, 1);
  g.restore();
}
function building(g, b, wall, roof, label, t, glow) {
  const x = b.x - b.w / 2, y = b.y - b.h / 2;
  g.fillStyle = 'rgba(0,0,0,.2)'; rr(g, x + 4, y + 8, b.w, b.h, 6); g.fill();
  g.fillStyle = wall; rr(g, x, y + b.h * 0.35, b.w, b.h * 0.65, 4); g.fill();
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + b.h * 0.35, b.w, 4);
  g.fillStyle = roof; g.beginPath(); g.moveTo(x - 6, y + b.h * 0.4); g.lineTo(x + b.w * 0.18, y); g.lineTo(x + b.w * 0.82, y); g.lineTo(x + b.w + 6, y + b.h * 0.4); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + b.w * 0.1 * i, y + b.h * 0.1 * (4 - i)); g.lineTo(x + b.w - b.w * 0.1 * i, y + b.h * 0.1 * (4 - i)); g.stroke(); }
  g.fillStyle = '#4a2a14'; rr(g, b.x - 9, y + b.h * 0.55, 18, b.h * 0.45, 3); g.fill();
  if (glow) { g.fillStyle = `rgba(255,200,90,${0.5 + 0.3 * Math.sin(t * 5)})`; g.fillRect(x + 8, y + b.h * 0.5, 10, 8); g.fillRect(x + b.w - 18, y + b.h * 0.5, 10, 8); }
  if (label) { g.font = '700 9px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, b.x - 30, y - 12, 60, 12, 5); g.fill(); g.fillStyle = '#fff3d6'; g.fillText(label, b.x, y - 6); }
}
function tray(g, x, y, k, n, max) {
  g.fillStyle = '#7a4a22'; rr(g, x - 20, y - 12, 40, 24, 4); g.fill(); g.fillStyle = '#5a3414'; rr(g, x - 17, y - 9, 34, 18, 3); g.fill();
  const show = Math.min(n, max || 12); for (let i = 0; i < show; i++) item(g, k, x - 12 + (i % 4) * 8, y + 2 - Math.floor(i / 4) * 6, 0.75);
  if (n > 0) { g.font = '700 8px Alegreya, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(n, x + 16, y - 14); }
}
function potTray(g, x, y, pots, max) {
  g.fillStyle = '#7a4a22'; rr(g, x - 20, y - 12, 40, 24, 4); g.fill(); g.fillStyle = '#5a3414'; rr(g, x - 17, y - 9, 34, 18, 3); g.fill();
  pots.slice(0, max).forEach((id, i) => item(g, 'pot:' + id, x - 12 + (i % 4) * 8, y + 2 - Math.floor(i / 4) * 6, 0.7));
  if (pots.length) { g.font = '700 8px Alegreya, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(pots.length, x + 16, y - 14); }
}
function bubble(g, x, y, k, txt, bad) {
  g.fillStyle = bad ? '#ffd0c8' : '#fff'; rr(g, x - 16, y - 12, 32, 18, 7); g.fill(); g.beginPath(); g.moveTo(x - 3, y + 6); g.lineTo(x, y + 10); g.lineTo(x + 3, y + 6); g.fill();
  item(g, k, x - 7, y - 3, 0.8); g.font = '800 9px Alegreya, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1a10'; g.fillText(txt, x + 8, y - 2);
}

const TILLY = {
  hello: ['Oh good, hands. The hens have been plotting again.', 'Morning! Walk about, pick things up, sell them. That\'s farming. Mostly.', 'Bram tried to help yesterday. We don\'t talk about the scarecrow.'],
  intro: ['Eggs first. Walk over to the coop and they\'ll hop in your basket.', 'Now take them to the stall. Just stand by it.', 'Customers! Grab the coins off the pile by the stall.', 'See the pad by the old mill? Stand on it and pay. Go on, it doesn\'t bite.'],
  built: ['Look at that! Built it with my own hands. Well. Your coins.', 'Lovely! Nan would be so proud. She hated farming.', 'We\'re practically gentry now.'],
  full: ['Your basket\'s full. Go and drop it somewhere.', 'You can\'t carry the whole farm. Stall\'s that way.'],
  cross: ['Oh, they left. Keep the stall stocked or they wander off.', 'Lost a customer. Tiny gets grumpy when he\'s peckish.'],
  cart: ['Cart\'s off! That\'s real gold, that is.', 'Paid in full! I bit the coins. Habit.'],
  sale: ['Ka-ching!', 'Another happy customer.', 'Sold!'],
  wagon: ['Off it goes up the hill. Bram had better say thank you.', 'The keep\'s eating well tonight. Well, fighting well.', 'There! That\'s what all the eggs were for.'],
  swap: ['They\'ll settle for something else. Keep it varied.', 'Not what they wanted, but they\'ll take it.'],
  rare: ['Ooh, that one\'s special. Mind you don\'t drop it.', 'The still\'s getting clever. Cleverer than Bram, anyway.'],
};

FARM.show = function (S, o) {
  const F = FARM.ensure(S), MINI = root.MINI;
  if (F.t) FARM.catchUp(F, (now() - F.t) / 1000);
  const st = MINI.stage('farm', { face: o.face }), g = st.g;
  let sayCool = 0;
  const say = (k, force) => { const L = TILLY[k]; if (!L) return; if (!force && (sayCool > 0 || Math.random() < 0.6)) return; st.say('Tilly', L[Math.floor(Math.random() * L.length)]); sayCool = 5; };
  const bz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* iPhone */ } };
  const intro = () => { const i = F.intro || 0; if (i < 4) st.say('Tilly', TILLY.intro[i]); };
  if (F.intro < 4) intro(); else say('hello', true);
  st.title('The farm', '');
  // joystick: put a thumb down anywhere and drag
  let joy = null; const mv = [0, 0];
  st.o.addEventListener('pointerdown', e => { if (e.target.closest('button,.mini-card')) return; joy = { x: e.clientX, y: e.clientY, kx: e.clientX, ky: e.clientY, id: e.pointerId }; });
  st.o.addEventListener('pointermove', e => { if (!joy || e.pointerId !== joy.id) return; let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const d = Math.hypot(dx, dy), m = 44; if (d > m) { joy.x += dx - dx / d * m; joy.y += dy - dy / d * m; dx = e.clientX - joy.x; dy = e.clientY - joy.y; } joy.kx = e.clientX; joy.ky = e.clientY; const dd = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, dd / m); mv[0] = dd > 4 ? dx / dd * k : 0; mv[1] = dd > 4 ? dy / dd * k : 0; });
  const up = e => { if (joy && (!e || e.pointerId === joy.id)) { joy = null; mv[0] = mv[1] = 0; } };
  st.o.addEventListener('pointerup', up); st.o.addEventListener('pointercancel', up);
  let saveT = 0, upT = 0, fullT = 0;
  const flies = [];
  st.onLeave = () => { F.t = now(); o.save(); st.end(); o.onDone(); };
  const cam = [F.pos[0], F.pos[1]];
  st.loop((dt, t) => {
    const W = st.W, H = st.H, sc = Math.min(W / (FARM.WW - 12), H / 600), ev = [];
    sayCool -= dt;
    FARM.step(F, dt, ev, true);
    FARM.player(F, dt, (mv[0] || mv[1]) ? mv : null, ev);
    F.t = now(); saveT += dt; if (saveT > 5) { saveT = 0; o.save(); }
    // the camera follows, kept inside the farm
    const vw = W / sc, vh = H / sc;
    cam[0] += (F.pos[0] - cam[0]) * Math.min(1, dt * 6); cam[1] += (F.pos[1] - 30 - cam[1]) * Math.min(1, dt * 6);
    const cx = vw >= FARM.WW ? FARM.WW / 2 : Math.max(vw / 2, Math.min(FARM.WW - vw / 2, cam[0])), cy = Math.max(vh / 2 - 70, Math.min(FARM.WH - vh / 2 + 190, cam[1]));
    const ox = W / 2 - cx * sc, oy = H / 2 - cy * sc;
    const toScreen = (x, y) => [ox + x * sc, oy + y * sc];
    for (const e of ev) {
      if (e.t === 'up' || e.t === 'cut') { upT++; if (upT % 2 === 0) bz(6); if (e.t === 'cut') { const [sx, sy] = toScreen(e.x, e.y); st.burst(sx, sy, 6, { col: e.k === 'leaf' ? '255,120,60' : '240,200,80', v0: 40, v1: 140, grav: 400, l0: .3, l1: .6 }); } }
      if (e.t === 'down' && F.intro === 1 && Object.values(F.shelf).some(n => n > 0)) { F.intro = 2; intro(); }
      if (e.t === 'sale') { const [sx, sy] = toScreen(e.x, e.y); st.pop('+' + e.n, '255,215,90', sx, sy - 50 * sc, 20); say('sale'); flies.push({ x0: e.x, y0: e.y - 20, x1: FARM.SPOT.cash[0], y1: FARM.SPOT.cash[1], t: 0 }); }
      if (e.t === 'coins') { if (Math.random() < .3) bz(5); if (F.intro === 2) { F.intro = 3; intro(); } }
      if (e.t === 'pay') { bz(4); flies.push({ x0: F.pos[0], y0: F.pos[1] - 20, x1: e.x, y1: e.y, t: 0 }); }
      if (e.t === 'built') { const [sx, sy] = toScreen(e.x, e.y); st.burst(sx, sy, 70, { v0: 150, v1: 600 }); st.flash = .35; st.flashCol = '255,235,170'; st.shake = 6; st.pop(e.name.toUpperCase() + '!', '255,225,130', W / 2, H * 0.3, 26); bz([30, 30, 80]); say('built', true); if (F.intro === 3) F.intro = 4; o.save(); }
      if (e.t === 'cross') say('cross');
      if (e.t === 'swap') say('swap');
      if (e.t === 'supply') { const [sx, sy] = toScreen(e.x, e.y); st.burst(sx, sy, 60, { col: '255,215,90', v0: 150, v1: 500 }); st.flash = .3; st.flashCol = '255,235,170'; st.shake = 5; bz([30, 30, 60]); say('wagon', true);
        const txt = o.supply ? o.supply(e.id) : ''; o.save(); st.pop('SENT TO THE KEEP!', '255,225,130', W / 2, H * 0.3, 24);
        if (txt) { const c = st.card(`<p>${txt}</p><button class="big gold">Lovely</button>`); c.querySelector('button').onclick = () => { c.hidden = true; }; } }
      if (e.t === 'potion') { S.bag[e.id] = (S.bag[e.id] || 0) + 1; const rare = e.id === 'hi_potion' || e.id === 'feather'; st.pop('+1 ' + (FARM.POT_NAME[e.id] || 'Potion').toUpperCase(), rare ? '255,210,90' : '255,140,140', W / 2, H * 0.35, rare ? 24 : 20); bz(rare ? [20, 20, 40] : 15); if (rare) { st.burst(W / 2, H * 0.35, 30, { col: '255,210,90', v0: 80, v1: 300 }); say('rare', true); } }
      if (e.t === 'cart') {
        const L = o.partyLvl(), gold = Math.round(FARM.PRICE[e.k] * e.n * 3 * (1 + L / 12)); S.gold += gold;
        const extra = o.pay(e); st.pop('+' + gold + ' GOLD', '255,215,90', W / 2, H * 0.3, 30); st.burst(W / 2, H * 0.3, 60, { col: '255,215,90', v0: 200, v1: 600 }); bz([30, 30, 60]); say('cart', true); o.save();
        if (extra) { const c = st.card(`<p>${extra}</p><button class="big gold">Lovely</button>`); c.querySelector('button').onclick = () => { c.hidden = true; }; }
      }
    }
    if (F.intro === 0 && F.stack.includes('egg')) { F.intro = 1; intro(); }
    if (F.stack.length >= FARM.cap(F)) { fullT += dt; if (fullT > 4) { fullT = -8; say('full', true); } } else fullT = 0;
    // ---------- the world ----------
    st.pre(dt);
    g.save(); g.translate(ox, oy); g.scale(sc, sc);
    g.fillStyle = '#5f9e3e'; g.fillRect(-300, -300, FARM.WW + 600, FARM.WH + 600);
    g.fillStyle = '#6aab47'; for (let i = 0; i < 60; i++) { const x = (i * 97) % FARM.WW, y = (i * 211) % FARM.WH; g.beginPath(); g.ellipse(x, y, 22, 9, 0, 0, 7); g.fill(); }
    const orch = F.built.orchard;
    const south = F.built.pasture;
    if (!south) { g.fillStyle = '#4a7e30'; g.fillRect(-300, 1140, FARM.WW + 600, 900); g.fillStyle = '#3e6e28'; for (let i = 0; i < 40; i++) { const x = (i * 67) % FARM.WW, y = 1160 + (i * 61) % 520; g.beginPath(); g.arc(x, y, 12 + i % 3 * 4, 0, 7); g.arc(x + 10, y + 4, 9, 0, 7); g.fill(); } }
    if (!orch) { g.fillStyle = '#4a7e30'; g.fillRect(-300, 890, FARM.WW + 600, 250); g.fillStyle = '#3e6e28'; for (let i = 0; i < 26; i++) { const x = (i * 71) % FARM.WW, y = 910 + (i * 53) % 230; g.beginPath(); g.arc(x, y, 12 + i % 3 * 4, 0, 7); g.arc(x + 10, y + 4, 9, 0, 7); g.fill(); } }
    const wag = FARM.wagonOpen(F);
    if (wag && !orch) { g.fillStyle = '#5f9e3e'; g.fillRect(0, 1050, FARM.WW, 90); }
    g.fillStyle = '#d8a76a'; rr(g, 180, 110, 60, south ? FARM.WH - 160 : orch || wag ? 1010 : 760, 26); g.fill(); if (south) { rr(g, 30, 1330, 360, 36, 18); g.fill(); rr(g, 30, 1520, 360, 36, 18); g.fill(); } if (wag) { rr(g, 30, 1076, 360, 38, 19); g.fill(); } if (orch) { rr(g, 30, 870, 360, 36, 18); g.fill(); } rr(g, 30, 430, 360, 40, 20); g.fill(); rr(g, 30, 620, 360, 36, 18); g.fill(); rr(g, 40, 175, 340, 70, 30); g.fill();
    g.fillStyle = '#6a6a72'; g.fillRect(-300, 30, FARM.WW + 600, 56); g.fillStyle = '#e8e0c8'; for (let x = -300; x < FARM.WW + 300; x += 40) g.fillRect(x, 56, 20, 3);
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; const fence = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const n = Math.hypot(x2 - x1, y2 - y1) / 16; g.fillStyle = '#7a4a1a'; for (let i = 0; i <= n; i++) g.fillRect(x1 + (x2 - x1) * i / n - 1.5, y1 + (y2 - y1) * i / n - 7, 3, 8); };
    fence(0, 95, 160, 95); fence(260, 95, FARM.WW, 95); fence(4, 95, 4, FARM.WH); fence(FARM.WW - 4, 95, FARM.WW - 4, FARM.WH);
    if (!south) { fence(4, 1140, 176, 1140); fence(244, 1140, FARM.WW - 4, 1140); g.font = '700 9px Cinzel, serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,240,210,.7)'; g.fillText('Wild meadow', 300, 1190); }
    if (!orch) { fence(4, 886, 176, 886); fence(244, 886, FARM.WW - 4, 886); g.font = '700 9px Cinzel, serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,240,210,.7)'; g.fillText('Overgrown', 300, 930); }
    // wheat field
    const fd = FARM.SPOT.field; g.fillStyle = '#7a4a24'; rr(g, fd.x - 4, fd.y - 4, fd.cols * fd.s + 8, Math.ceil(F.patches.length / fd.cols) * fd.s + 8, 6); g.fill();
    for (let i = 0; i < F.patches.length; i++) { const x = fd.x + (i % fd.cols) * fd.s, y = fd.y + Math.floor(i / fd.cols) * fd.s, k = 1 - F.patches[i] / 7;
      g.fillStyle = '#8a5a2e'; rr(g, x + 2, y + 2, fd.s - 4, fd.s - 4, 4); g.fill();
      if (F.patches[i] <= 0) { for (let j = 0; j < 9; j++) { const sx = x + 8 + (j % 3) * 12, sy = y + 12 + Math.floor(j / 3) * 11, sw = Math.sin(t * 2 + j + i) * 1.5; g.strokeStyle = '#b8902e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, sy + 6); g.lineTo(sx + sw, sy - 4); g.stroke(); g.fillStyle = '#f2c54b'; g.beginPath(); g.ellipse(sx + sw, sy - 6, 2.4, 4.5, 0, 0, 7); g.fill(); } }
      else { g.fillStyle = '#7ac24a'; for (let j = 0; j < 9; j++) { const sx = x + 8 + (j % 3) * 12, sy = y + 12 + Math.floor(j / 3) * 11; g.fillRect(sx - 1, sy + 4 - 8 * k, 2, 8 * k + 1); } } }
    // the stall
    const sl0 = FARM.SPOT.stall, sl = { x: sl0.x, y: sl0.y, w: sl0.w + 24 * FARM.stallLv(F), h: sl0.h };
    g.fillStyle = 'rgba(0,0,0,.2)'; rr(g, sl.x - sl.w / 2 + 3, sl.y - sl.h / 2 + 6, sl.w, sl.h, 5); g.fill();
    g.fillStyle = '#b8322a'; rr(g, sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, sl.h, 5); g.fill(); g.fillStyle = '#d8483a'; g.fillRect(sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, 8);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#e8e0d0' : '#c83a2a'; g.fillRect(sl.x - sl.w / 2 + i * sl.w / 6, sl.y - sl.h / 2 - 16, sl.w / 6, 8); }
    { const ks = FARM.sells(F), cw = (sl.w - 8) / ks.length, capN = FARM.shelfCap(F);   // one shelf per kind
      ks.forEach((k, j) => { const cx = sl.x - sl.w / 2 + 4 + cw * (j + .5), n = F.shelf[k] || 0;
        g.fillStyle = 'rgba(60,10,10,.35)'; rr(g, cx - cw / 2 + 1, sl.y - 6, cw - 2, 18, 3); g.fill();
        for (let i = 0; i < Math.min(n, 6); i++) item(g, k, cx + (i % 2 ? 3 : -3), sl.y + 4 - Math.floor(i / 2) * 5, 0.55);
        g.font = '800 7px Alegreya, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = n >= capN ? '#ffd34a' : n ? '#fff' : 'rgba(255,255,255,.45)'; g.fillText(n + '/' + capN, cx, sl.y + 12); }); }
    g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; rr(g, FARM.SPOT.counterDrop[0] - 26, FARM.SPOT.counterDrop[1] - 12, 52, 24, 6); g.stroke(); g.setLineDash([]);
    // the takings
    const cs = FARM.SPOT.cash; g.fillStyle = 'rgba(120,200,120,.35)'; rr(g, cs[0] - 22, cs[1] - 14, 44, 28, 6); g.fill();
    for (let i = 0; i < Math.min(14, Math.ceil(F.pile / 4)); i++) item(g, 'coin', cs[0] - 10 + (i % 3) * 10, cs[1] + 4 - Math.floor(i / 3) * 3.5, 0.9);
    if (F.pile) { g.font = '800 10px Alegreya, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(F.pile, cs[0], cs[1] - 22); }
    // pads
    for (const p of FARM.PADS) if (FARM.padOpen(F, p)) {
      const [x, y] = p.at, paid = (F.paid[p.id] || 0) / p.cost, left = p.cost - (F.paid[p.id] || 0), can = F.coins >= left;
      g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x - 24, y - 18, 48, 36, 8); g.fill();
      if (paid > 0) { g.fillStyle = 'rgba(255,215,90,.55)'; rr(g, x - 24, y + 18 - 36 * paid, 48, 36 * paid, 8); g.fill(); }
      g.setLineDash([6, 4]); g.lineDashOffset = -t * 20; g.strokeStyle = can ? `rgba(255,225,120,${.7 + .3 * Math.sin(t * 5)})` : 'rgba(255,255,255,.75)'; g.lineWidth = 2.2; rr(g, x - 24, y - 18, 48, 36, 8); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
      item(g, p.icon, x, y - 5, 1.2); g.font = '800 9px Alegreya, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2.5;
      g.strokeText(left, x + 4, y + 11); g.fillText(left, x + 4, y + 11); item(g, 'coin', x - 9, y + 11, 0.55);
      g.font = '700 7.5px Cinzel, serif'; g.strokeText(p.name, x, y - 24); g.fillText(p.name, x, y - 24);
    }
    if (wag) {
      g.font = '700 9px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(40,20,10,.55)'; rr(g, 150, 1040, 120, 16, 6); g.fill(); g.fillStyle = '#ffe9b0'; g.fillText('The keep wagon', 210, 1048);
      for (const sp of FARM.SUPPLY) { const [x, y] = sp.at, cost = FARM.supplyCost(F, sp), paid = (F.spaid[sp.id] || 0) / cost, left = cost - (F.spaid[sp.id] || 0);
        g.fillStyle = 'rgba(255,230,160,.22)'; rr(g, x - 24, y - 18, 48, 36, 8); g.fill();
        if (paid > 0) { g.fillStyle = 'rgba(255,215,90,.6)'; rr(g, x - 24, y + 18 - 36 * paid, 48, 36 * paid, 8); g.fill(); }
        g.strokeStyle = 'rgba(255,215,90,.9)'; g.lineWidth = 2.2; rr(g, x - 24, y - 18, 48, 36, 8); g.stroke();
        item(g, sp.icon, x, y - 5, 1.3); g.font = '800 9px Alegreya, serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2.5;
        g.strokeText(left, x + 4, y + 11); g.fillText(left, x + 4, y + 11); item(g, 'coin', x - 11, y + 11, 0.55);
        g.font = '700 7px Cinzel, serif'; g.strokeText(sp.name, x, y - 24); g.fillText(sp.name, x, y - 24);
        if (F.sent[sp.id]) { g.font = '700 7px Alegreya, serif'; g.strokeText('sent ' + F.sent[sp.id], x, y + 26); g.fillText('sent ' + F.sent[sp.id], x, y + 26); } } }
    // things sorted by depth so people pass in front of and behind each other
    const draws = [], SP = FARM.SPOT;
    draws.push([SP.coop.y + 30, () => { building(g, SP.coop, '#b8483a', '#7a2a1e', 'Hen coop', t); tray(g, SP.eggTray[0], SP.eggTray[1], 'egg', F.tray.egg, 16);
      const n = F.built.hens2 ? 5 : 3; for (let i = 0; i < n; i++) { const hx = 22 + ((i * 37 + t * 8 * (i % 2 ? 1 : -1)) % 140 + 140) % 140, hy = 262 + (i * 7) % 14 + Math.sin(t * 3 + i) * 1.5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx, hy, 5, 4, 0, 0, 7); g.fill(); g.beginPath(); g.arc(hx + 4, hy - 3, 2.5, 0, 7); g.fill(); g.fillStyle = '#d33'; g.fillRect(hx + 3.5, hy - 6.5, 2, 2); g.fillStyle = '#e8a020'; g.fillRect(hx + 6, hy - 3, 2, 1.2); } }]);
    if (F.built.mill) draws.push([SP.mill.y + 33, () => { building(g, SP.mill, '#c8b48a', '#6a4a2a', 'Mill', t, F.inq.mill > 0);
      g.save(); g.translate(SP.mill.x + 34, SP.mill.y - 14); g.rotate(t * (F.inq.mill > 0 ? 2 : .3)); g.fillStyle = '#e8dcc0'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-2, 0, 4, 22); } g.restore();
      tray(g, SP.millIn[0], SP.millIn[1], 'wheat', F.inq.mill, 12); tray(g, SP.millOut[0], SP.millOut[1], 'flour', F.tray.flour, 12); }]);
    if (F.built.bakery) draws.push([SP.bakery.y + 33, () => { const on = F.inq.bakeF && F.inq.bakeE; building(g, SP.bakery, '#e8c89a', '#a83a2a', 'Bakery', t, on);
      if (on && Math.random() < .2) { const [sx, sy] = toScreen(SP.bakery.x + 30, SP.bakery.y - 30); st.burst(sx, sy, 1, { col: '220,220,220', ang: -Math.PI / 2, spread: .3, v0: 20, v1: 50, grav: -20, l0: 1, l1: 2 }); }
      const bi = SP.bakeIn; g.fillStyle = '#7a4a22'; rr(g, bi[0] - 20, bi[1] - 12, 40, 24, 4); g.fill(); for (let i = 0; i < Math.min(F.inq.bakeF, 5); i++) item(g, 'flour', bi[0] - 12 + i * 6, bi[1] - 3, .55); for (let i = 0; i < Math.min(F.inq.bakeE, 5); i++) item(g, 'egg', bi[0] - 12 + i * 6, bi[1] + 6, .5);
      tray(g, SP.bakeOut[0], SP.bakeOut[1], 'bread', F.tray.bread, 12); }]);
    if (F.built.cows) draws.push([SP.cows.y + 30, () => { const c = SP.cows; g.strokeStyle = '#8a5a2a'; g.lineWidth = 2.5; g.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      for (let i = 0; i < 2; i++) { const x = c.x - 25 + i * 45 + Math.sin(t * .5 + i * 3) * 8, y = c.y - 6 + i * 10; g.fillStyle = '#fff'; rr(g, x - 13, y - 7, 26, 14, 6); g.fill(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.ellipse(x - 3, y - 2, 4, 3, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 6, y + 2, 3, 2.5, 0, 0, 7); g.fill(); g.fillStyle = '#f0b0a0'; rr(g, x + 11, y - 8, 7, 7, 2); g.fill(); g.fillStyle = '#2a2a2a'; g.fillRect(x - 10, y + 6, 3, 5); g.fillRect(x + 7, y + 6, 3, 5); }
      tray(g, SP.milkTray[0], SP.milkTray[1], 'milk', F.tray.milk, 12); }]);
    if (F.built.still) draws.push([SP.still.y + 28, () => { const hb = SP.herbs; g.fillStyle = '#5a3418'; rr(g, hb.x - 3, hb.y - 3, hb.cols * hb.s + 6, hb.rows * hb.s + 6, 5); g.fill();
      for (let i = 0; i < F.herbs.length; i++) { const x = hb.x + (i % hb.cols) * hb.s + hb.s / 2, y = hb.y + Math.floor(i / hb.cols) * hb.s + hb.s / 2; if (F.herbs[i] <= 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,120,50,${.25 + .1 * Math.sin(t * 4 + i)})`; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; for (let j = 0; j < 4; j++) item(g, 'leaf', x + (j % 2 ? 5 : -5), y + (j > 1 ? 4 : -4), .8); } else { g.fillStyle = '#7ac24a'; g.fillRect(x - 1, y - 3, 2, 6 * (1 - F.herbs[i] / 12) + 1); } }
      building(g, SP.still, '#6a7a5a', '#3a4a3a', 'Herb still ' + ['', 'I', 'II', 'III', 'IV'][FARM.stillLv(F)], t, F.inq.still >= FARM.LEAF); tray(g, SP.stillIn[0], SP.stillIn[1], 'leaf', F.inq.still, 12); potTray(g, SP.stillOut[0], SP.stillOut[1], F.pots, 12); }]);
    if (orch) { const o = SP.orchard; draws.push([o.y + o.rows * o.s, () => { g.fillStyle = '#5a8a34'; rr(g, o.x - 4, o.y - 4, o.cols * o.s + 8, o.rows * o.s + 8, 8); g.fill();
      for (let i = 0; i < F.trees.length; i++) { const [x, y] = FARM.treePos(i), k = 1 - F.trees[i] / 9;
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 12, 14, 4, 0, 0, 7); g.fill(); g.fillStyle = '#6a4220'; g.fillRect(x - 3, y - 2, 6, 14);
        g.fillStyle = '#3e8a30'; g.beginPath(); g.arc(x, y - 10, 15, 0, 7); g.arc(x - 9, y - 4, 10, 0, 7); g.arc(x + 9, y - 4, 10, 0, 7); g.fill();
        if (F.trees[i] <= 0) for (let j = 0; j < 4; j++) item(g, 'apple', x + [-8, 6, -2, 9][j], y + [-12, -14, -4, -4][j] + Math.sin(t * 2 + i + j) * .5, .6);
        else { g.fillStyle = `rgba(200,240,150,${.3 + .5 * k})`; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + [-7, 6, 0][j], y + [-11, -9, -2][j], 1.6 + k * 1.5, 0, 7); g.fill(); } } } }]); }
    if (F.built.pasture) draws.push([SP.pasture.y + 30, () => { const c = SP.pasture; g.strokeStyle = '#8a5a2a'; g.lineWidth = 2.5; g.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      for (let i = 0; i < 3; i++) { const x = c.x - 34 + i * 32 + Math.sin(t * .6 + i * 2) * 6, y = c.y - 8 + (i % 2) * 14; g.fillStyle = '#f4f0e8'; for (const [a, b] of [[-5, 0], [0, -3], [5, 0], [0, 3]]) { g.beginPath(); g.arc(x + a, y + b, 5, 0, 7); g.fill(); } g.fillStyle = '#3a3030'; g.beginPath(); g.arc(x + 9, y - 2, 3.4, 0, 7); g.fill(); g.fillRect(x - 5, y + 5, 2, 5); g.fillRect(x + 3, y + 5, 2, 5); }
      tray(g, SP.woolTray[0], SP.woolTray[1], 'wool', F.tray.wool, 12); }]);
    if (F.built.loom) draws.push([SP.loom.y + 33, () => { building(g, SP.loom, '#d8c8e8', '#4a3a7a', 'Loom', t, F.inq.loom > 0); tray(g, SP.loomIn[0], SP.loomIn[1], 'wool', F.inq.loom, 12); tray(g, SP.loomOut[0], SP.loomOut[1], 'cloth', F.tray.cloth, 12); }]);
    if (F.built.pond) draws.push([SP.pond.y + 30, () => { const c = SP.pond; g.fillStyle = '#7a5a34'; g.beginPath(); g.ellipse(c.x, c.y, c.w / 2 + 4, c.h / 2 + 4, 0, 0, 7); g.fill(); g.fillStyle = '#3a7ab8'; g.beginPath(); g.ellipse(c.x, c.y, c.w / 2, c.h / 2, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const r0 = ((t * 8 + i * 12) % 30); g.globalAlpha = 1 - r0 / 30; g.beginPath(); g.ellipse(c.x - 20 + i * 20, c.y + (i - 1) * 8, r0, r0 * .5, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
      tray(g, SP.fishTray[0], SP.fishTray[1], 'fish', F.tray.fish, 12); }]);
    if (F.built.smoke) draws.push([SP.smoke.y + 33, () => { building(g, SP.smoke, '#6a5a4a', '#2a2a2a', 'Smokehouse', t, F.inq.smoke > 0);
      if (F.inq.smoke > 0 && Math.random() < .25) { const [sx, sy] = toScreen(SP.smoke.x - 20, SP.smoke.y - 34); st.burst(sx, sy, 1, { col: '160,160,160', ang: -Math.PI / 2, spread: .3, v0: 20, v1: 50, grav: -20, l0: 1, l1: 2 }); }
      tray(g, SP.smokeIn[0], SP.smokeIn[1], 'fish', F.inq.smoke, 12); tray(g, SP.smokeOut[0], SP.smokeOut[1], 'smoked', F.tray.smoked, 12); }]);
    if (F.built.hives) draws.push([SP.hives.y + 26, () => { const c = SP.hives; for (let i = 0; i < 3; i++) { const x = c.x - 36 + i * 36, y = c.y; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 14, 12, 4, 0, 0, 7); g.fill(); g.fillStyle = '#e8c070'; rr(g, x - 10, y - 12, 20, 24, 4); g.fill(); g.fillStyle = '#c89a40'; for (let j = 0; j < 3; j++) g.fillRect(x - 10, y - 8 + j * 7, 20, 2); g.fillStyle = '#4a2a14'; g.fillRect(x - 3, y + 6, 6, 4); }
      g.fillStyle = '#2a1a10'; for (let i = 0; i < 8; i++) { const a = t * 2 + i * .8; g.beginPath(); g.arc(c.x + Math.cos(a) * (30 + i * 3), c.y - 16 + Math.sin(a * 1.7) * 10, 1.4, 0, 7); g.fill(); }
      tray(g, SP.honeyTray[0], SP.honeyTray[1], 'honey', F.tray.honey, 12); }]);
    if (F.built.pie) draws.push([SP.pieHouse.y + 33, () => { const on = F.inq.pieA && F.inq.pieF; building(g, SP.pieHouse, '#f0dcb8', '#7a4a8a', 'Pie house', t, on);
      const pi = SP.pieIn; g.fillStyle = '#7a4a22'; rr(g, pi[0] - 20, pi[1] - 12, 40, 24, 4); g.fill(); for (let i = 0; i < Math.min(F.inq.pieA, 5); i++) item(g, 'apple', pi[0] - 12 + i * 6, pi[1] - 3, .5); for (let i = 0; i < Math.min(F.inq.pieF, 5); i++) item(g, 'flour', pi[0] - 12 + i * 6, pi[1] + 6, .45);
      tray(g, SP.pieOut[0], SP.pieOut[1], 'pie', F.tray.pie, 10); }]);
    if (F.cart) draws.push([90, () => { const x = F.cart.x, y = SP.cart[1]; g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + 10, y + 14, 40, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#7a4a1e'; rr(g, x - 30, y - 12, 50, 22, 3); g.fill(); g.fillStyle = '#a86a2e'; g.fillRect(x - 30, y - 12, 50, 4);
      for (let i = 0; i < Math.min(F.cart.got, 10); i++) item(g, F.cart.k, x - 24 + (i % 5) * 9, y - 14 - Math.floor(i / 5) * 6, .7);
      g.fillStyle = '#3a2410'; for (const wx of [-20, 10]) { g.beginPath(); g.arc(x + wx, y + 10, 7, 0, 7); g.fill(); }
      g.fillStyle = '#8a6a4a'; rr(g, x + 26, y - 10, 26, 14, 6); g.fill(); g.beginPath(); g.ellipse(x + 54, y - 14, 7, 5, -.5, 0, 7); g.fill(); g.fillStyle = '#4a3020'; g.fillRect(x + 30, y + 3, 3, 9); g.fillRect(x + 46, y + 3, 3, 9);
      if (!F.cart.leaving) bubble(g, x - 6, y - 34, F.cart.k, F.cart.got + '/' + F.cart.n);
      if (!F.cart.leaving && F.cart.x <= SP.cart[0] + 1) { const cd = SP.cartDrop; g.setLineDash([5, 4]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; rr(g, cd[0] - 28, cd[1] - 12, 56, 24, 6); g.stroke(); g.setLineDash([]); } }]);
    const front = (F.cust || []).find(x => !x.out);
    for (const c of F.cust || []) draws.push([c.y, () => { person(g, c.x, c.y, LOOK[c.look], c.face || -1, c.walk, t + c.look);
      if (!c.out) bubble(g, c.x, c.y - 48, c.k, '×' + c.n, front === c && c.wait > 14);
      else { g.font = '13px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.out === 'cross' ? '😠' : '💛', c.x, c.y - 46); } }]);
    const HL = [['#5a8a3a', '#c8783a', '#f0c8a0'], ['#3a6aa8', '#2a1a10', '#c8946a'], ['#a8783a', '#e8d8b0', '#f0c8a0'], ['#a83a5a', '#1a1a1a', '#8a5a3a'], ['#4aa8a0', '#e8c060', '#f4d0b0']];
    F.hands.forEach((H, i) => draws.push([H.y, () => person(g, H.x, H.y, HL[i % 5], H.face || 1, H.walk, t * .9 + i, H.stack, true)]));
    draws.push([F.pos[1], () => person(g, F.pos[0], F.pos[1], ['#7a2a1e', '#2a1a14', '#e8b890'], F.face || 1, !!(mv[0] || mv[1]), t, F.stack)]);
    draws.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
    for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; f.t += dt * 2.4; if (f.t >= 1) { flies.splice(i, 1); continue; } const e = f.t; item(g, 'coin', f.x0 + (f.x1 - f.x0) * e, f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 40, 1); }
    // the guide arrow while learning, then over any pad you can afford
    let gx = null; if (F.intro === 0) gx = SP.eggTray; else if (F.intro === 1) gx = SP.counterDrop; else if (F.intro === 2) gx = F.pile ? SP.cash : null; else if (F.intro === 3) gx = FARM.PADS[0].at;
    else { const p = FARM.PADS.find(p => FARM.padOpen(F, p) && F.coins >= p.cost - (F.paid[p.id] || 0)); if (p && !near(F.pos, p.at[0], p.at[1], 60)) gx = p.at;
      else if (!p && FARM.wagonOpen(F) && !FARM.PADS.some(q => FARM.padOpen(F, q))) { const w = FARM.SUPPLY.find(w => F.coins >= FARM.supplyCost(F, w) - (F.spaid[w.id] || 0)); if (w && !near(F.pos, w.at[0], w.at[1], 60)) gx = w.at; } }
    if (gx) { const by = gx[1] - 34 - Math.abs(Math.sin(t * 4)) * 8; g.fillStyle = '#ffd34a'; g.strokeStyle = '#7a4a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(gx[0], by + 14); g.lineTo(gx[0] - 10, by); g.lineTo(gx[0] - 4, by); g.lineTo(gx[0] - 4, by - 12); g.lineTo(gx[0] + 4, by - 12); g.lineTo(gx[0] + 4, by); g.lineTo(gx[0] + 10, by); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
    // ---------- HUD ----------
    g.fillStyle = 'rgba(14,9,6,.7)'; rr(g, 12, 58, 120, 30, 15); g.fill(); g.save(); g.translate(30, 73); item(g, 'coin', 0, 0, 1.4); g.restore();
    g.font = '800 17px Alegreya, serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffd98a'; g.fillText(F.coins, 46, 74);
    g.fillStyle = 'rgba(14,9,6,.7)'; rr(g, 140, 58, 112, 30, 15); g.fill(); g.save(); g.translate(158, 73); item(g, 'basket', 0, 0, 1.3); g.restore();
    g.fillStyle = F.stack.length >= FARM.cap(F) ? '#ff8a7a' : '#f2e6d0'; g.fillText(F.stack.length + ' / ' + FARM.cap(F), 174, 74);
    g.font = '600 11px Alegreya, serif'; g.fillStyle = 'rgba(255,240,210,.85)'; g.textAlign = 'right'; g.fillText(S.gold + ' gold', W - 14, 74);
    if (joy) { g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(joy.x, joy.y, 44, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.stroke(); const kx = Math.max(-44, Math.min(44, joy.kx - joy.x)), ky = Math.max(-44, Math.min(44, joy.ky - joy.y)); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(joy.x + kx, joy.y + ky, 20, 0, 7); g.fill(); }
    else if ((F.intro || 0) < 2) { const hx = W / 2 + Math.sin(t * 2) * 40; g.globalAlpha = .85; g.font = '40px serif'; g.textAlign = 'center'; g.fillText('👆', hx, H * 0.62); g.font = '600 13px Alegreya, serif'; g.fillStyle = '#fff'; g.fillText('Hold anywhere and drag to walk', W / 2, H * 0.62 + 34); g.globalAlpha = 1; }
    st.drawParts(dt); st.drawPops(dt);
    st.post(dt);
  });
};
})(typeof window !== 'undefined' ? window : globalThis);
