// The farm behind the keep, played like the walk-about farm adverts: steer with your thumb, scoop goods into a stack
// on your back, fill the stall, hoover up the takings, stand on price pads to build the next thing.
// FARM.* rules have no DOM (node can run them); FARM.show draws it on a MINI.stage canvas.
(function (root) {
'use strict';
const FARM = {};
const now = () => Date.now();
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;

// ---------- the map (world units; about 360 across fills a phone) ----------
FARM.WW = 420; FARM.WH = 880;
FARM.SPOT = {
  stall: { x: 210, y: 190, w: 100, h: 28 }, counterDrop: [210, 222, 30],
  cash: [96, 200, 28],
  coop: { x: 92, y: 318, w: 104, h: 62 }, eggTray: [92, 372, 26],
  field: { x: 258, y: 286, cols: 3, rows: 2, s: 40 },
  mill: { x: 92, y: 500, w: 96, h: 66 }, millIn: [58, 552, 22], millOut: [128, 552, 22],
  bakery: { x: 322, y: 500, w: 96, h: 66 }, bakeIn: [288, 552, 22], bakeOut: [358, 552, 22],
  cows: { x: 92, y: 690, w: 110, h: 62 }, milkTray: [128, 742, 24],
  herbs: { x: 266, y: 650, cols: 2, rows: 2, s: 34 }, still: { x: 330, y: 760, w: 84, h: 54 }, stillIn: [300, 806, 22], stillOut: [362, 806, 22],
  cart: [318, 58], cartDrop: [318, 104, 32],
  shopQ: [[210, 150], [250, 140], [290, 130], [330, 120]], enter: [470, 110], exit: [-50, 110],
};
// Pads: stand on one and the coins pour in. after: what has to be built first.
FARM.PADS = [
  { id: 'mill', name: 'The mill', cost: 30, at: [92, 500], after: [], icon: 'flour' },
  { id: 'hens2', name: 'More hens', cost: 45, at: [30, 430], after: [], icon: 'egg' },
  { id: 'basket1', name: 'Bigger basket', cost: 60, at: [210, 430], after: [], icon: 'basket' },
  { id: 'cart', name: 'The cart yard', cost: 80, at: [318, 104], after: ['mill'], icon: 'cart' },
  { id: 'bakery', name: 'The bakery', cost: 120, at: [322, 500], after: ['mill'], icon: 'bread' },
  { id: 'cows', name: 'The cow pen', cost: 220, at: [92, 690], after: ['bakery'], icon: 'milk' },
  { id: 'hand', name: 'A farmhand', cost: 300, at: [210, 600], after: ['bakery'], icon: 'hand' },
  { id: 'basket2', name: 'Biggest basket', cost: 260, at: [210, 430], after: ['basket1', 'cows'], icon: 'basket' },
  { id: 'still', name: 'The herb still', cost: 380, at: [330, 720], after: ['cows'], icon: 'potion' },
  { id: 'stall2', name: 'A longer stall', cost: 500, at: [340, 232], after: ['still'], icon: 'coin' },
];
FARM.PRICE = { egg: 3, wheat: 2, flour: 6, bread: 14, milk: 9 };
FARM.open = S => !!(S.areas && S.areas.millroad && S.areas.millroad.cleared);
FARM.cap = F => 5 + (F.built.basket1 ? 4 : 0) + (F.built.basket2 ? 6 : 0);
FARM.sells = F => ['egg', 'wheat'].concat(F.built.mill ? ['flour'] : [], F.built.bakery ? ['bread'] : [], F.built.cows ? ['milk'] : []);
FARM.padOpen = (F, p) => !F.built[p.id] && p.after.every(a => F.built[a]);
FARM.stallCap = F => F.built.stall2 ? 32 : 20;

FARM.ensure = function (S) {
  if (!S.farm || S.farm.v !== 2) {
    const old = S.farm; // the first farm (v115) is replaced; its level turns into starting coins
    S.farm = { v: 2, coins: old ? Math.min(300, old.xp || 0) : 0, pos: [210, 300], stack: [], built: {}, paid: {},
      tray: { egg: 4, flour: 0, bread: 0, milk: 0, potion: 0 }, inq: { mill: 0, bakeF: 0, bakeE: 0, still: 0 },
      tm: {}, patches: Array(6).fill(0), herbs: Array(4).fill(0), counter: [], pile: 0, cart: null, cartT: 4, carts: 0, sold: 0, t: now(), intro: 0 };
  }
  return S.farm;
};

// One tick of the world. ev collects what happened for the screen. live: customers, carts and the farmhand move.
FARM.step = function (F, dt, ev, live) {
  const T = F.tm, add = (k, cap, n) => { const c = Math.min(cap - F.tray[k], n); F.tray[k] += Math.max(0, c); };
  T.hen = (T.hen || 0) + dt; const henT = F.built.hens2 ? 3.2 : 6;
  while (T.hen >= henT) { T.hen -= henT; add('egg', 18, 1); }
  for (let i = 0; i < F.patches.length; i++) F.patches[i] = Math.max(0, F.patches[i] - dt);
  for (let i = 0; i < F.herbs.length; i++) F.herbs[i] = Math.max(0, F.herbs[i] - dt);
  const work = (key, t, can, doIt) => { if (!can()) { T[key] = 0; return; } T[key] = (T[key] || 0) + dt; while (T[key] >= t && can()) { T[key] -= t; doIt(); } };
  if (F.built.mill) work('mill', 2.4, () => F.inq.mill > 0 && F.tray.flour < 14, () => { F.inq.mill--; F.tray.flour++; });
  if (F.built.bakery) work('bake', 3.4, () => F.inq.bakeF > 0 && F.inq.bakeE > 0 && F.tray.bread < 12, () => { F.inq.bakeF--; F.inq.bakeE--; F.tray.bread++; });
  if (F.built.cows) { T.cow = (T.cow || 0) + dt; while (T.cow >= 5) { T.cow -= 5; add('milk', 12, 1); } }
  if (F.built.still) work('still', 6, () => F.inq.still >= 2 && F.tray.potion < 6, () => { F.inq.still -= 2; F.tray.potion++; });
  if (!live) return;
  // the cart yard: a cart rolls in wanting a load of one thing
  if (F.built.cart && !F.cart) { F.cartT -= dt; if (F.cartT <= 0) { const ks = FARM.sells(F), k = ks[Math.floor(Math.random() * ks.length)]; F.cart = { k, n: 4 + Math.floor(Math.random() * (k === 'bread' ? 3 : 6)), got: 0, x: 470 }; } }
  if (F.cart && !F.cart.leaving && F.cart.x > FARM.SPOT.cart[0]) F.cart.x = Math.max(FARM.SPOT.cart[0], F.cart.x - 160 * dt);
  if (F.cart && F.cart.leaving) { F.cart.x -= 200 * dt; if (F.cart.x < -80) { F.cart = null; F.cartT = 14; } }
  // customers queue at the stall, each wanting a few of one thing
  F.cust = F.cust || []; T.cust = (T.cust || 0) - dt;
  const queue = F.cust.filter(c => !c.out);
  if (T.cust <= 0 && queue.length < (F.built.stall2 ? 4 : 3)) {
    T.cust = 2 + Math.random() * 3;
    const ks = FARM.sells(F), w = ks.map(k => FARM.PRICE[k] > 5 ? 2 : 1), tot = w.reduce((a, b) => a + b, 0); let r = Math.random() * tot, k = ks[0];
    for (let i = 0; i < ks.length; i++) { r -= w[i]; if (r <= 0) { k = ks[i]; break; } }
    if (F.counter.length && Math.random() < 0.75) k = F.counter[Math.floor(Math.random() * F.counter.length)];
    if ((F.intro || 0) < 3) k = 'egg';
    F.cust.push({ x: FARM.SPOT.enter[0], y: FARM.SPOT.enter[1], k, n: 1 + Math.floor(Math.random() * 3), wait: 0, look: Math.floor(Math.random() * 6) });
  }
  let qi = 0;
  for (const c of F.cust) {
    const slot = c.out ? -1 : qi++, tgt = c.out ? FARM.SPOT.exit : FARM.SPOT.shopQ[Math.min(slot, 3)];
    const dx = tgt[0] - c.x, dy = tgt[1] - c.y, dist = Math.hypot(dx, dy), sp = 90 * dt;
    c.walk = dist > 1; if (dist > sp) { c.x += dx / dist * sp; c.y += dy / dist * sp; c.face = dx < 0 ? -1 : 1; } else { c.x = tgt[0]; c.y = tgt[1]; }
    if (slot === 0 && dist < 2) {
      c.wait += dt;
      const have = F.counter.filter(x => x === c.k).length;
      if (have >= c.n && c.wait > 0.5) { for (let i = 0; i < c.n; i++) F.counter.splice(F.counter.lastIndexOf(c.k), 1); const pay = FARM.PRICE[c.k] * c.n; F.pile += pay; F.sold += c.n; c.out = 'happy'; ev.push({ t: 'sale', n: pay, x: c.x, y: c.y }); }
      else if (c.wait > 15) { c.out = 'cross'; ev.push({ t: 'cross', x: c.x, y: c.y }); }
    }
  }
  F.cust = F.cust.filter(c => !(c.out && c.x < -40));
  // the farmhand ferries whatever's piled up to the stall
  if (F.built.hand) {
    const H = F.hand = F.hand || { x: 210, y: 600, stack: [], go: null }, S = FARM.SPOT;
    if (!H.go) {
      if (H.stack.length) H.go = 'stall';
      else { const opts = [['egg', S.eggTray], ['flour', S.millOut], ['bread', S.bakeOut], ['milk', S.milkTray]].filter(([k]) => F.tray[k] > 0 && FARM.sells(F).includes(k)); if (opts.length && F.counter.length < FARM.stallCap(F)) { opts.sort((a, b) => F.tray[b[0]] - F.tray[a[0]]); H.go = opts[0][0]; } }
    }
    const tg = H.go === 'stall' ? S.counterDrop : H.go === 'egg' ? S.eggTray : H.go === 'flour' ? S.millOut : H.go === 'bread' ? S.bakeOut : H.go === 'milk' ? S.milkTray : [210, 600];
    const dx = tg[0] - H.x, dy = tg[1] - H.y, dist = Math.hypot(dx, dy), sp = 70 * dt;
    H.walk = dist > 6; if (dist > 6) { H.x += dx / dist * Math.min(sp, dist); H.y += dy / dist * Math.min(sp, dist); H.face = dx < 0 ? -1 : 1; }
    else if (H.go === 'stall') { H.tk = (H.tk || 0) + dt; if (H.tk > 0.15) { H.tk = 0; if (H.stack.length && F.counter.length < FARM.stallCap(F)) F.counter.push(H.stack.pop()); else H.go = null; } }
    else if (H.go) { H.tk = (H.tk || 0) + dt; if (H.tk > 0.15) { H.tk = 0; if (F.tray[H.go] > 0 && H.stack.length < 4) { F.tray[H.go]--; H.stack.push(H.go); } else H.go = H.stack.length ? 'stall' : null; } }
  }
};
// The player: move, then whatever is underfoot happens, one item a tick.
FARM.player = function (F, dt, mv, ev) {
  const P = F.pos, sp = 150;
  if (mv) { P[0] = Math.max(14, Math.min(FARM.WW - 14, P[0] + mv[0] * sp * dt)); P[1] = Math.max(80, Math.min(FARM.WH - 14, P[1] + mv[1] * sp * dt)); if (Math.abs(mv[0]) > 0.1) F.face = mv[0] < 0 ? -1 : 1; }
  F.tick = (F.tick || 0) + dt; if (F.tick < 0.085) return; F.tick = 0;
  const st = F.stack, cap = FARM.cap(F), S = FARM.SPOT;
  const take = k => { if (st.length >= cap || F.tray[k] <= 0) return false; F.tray[k]--; st.push(k); ev.push({ t: 'up', k }); return true; };
  const drop = (pred, to) => { for (let i = st.length - 1; i >= 0; i--) if (pred(st[i])) { const k = st.splice(i, 1)[0]; to(k); ev.push({ t: 'down', k }); return true; } return false; };
  if (near(P, ...S.eggTray) && take('egg')) return;
  if (F.built.mill && near(P, ...S.millOut) && take('flour')) return;
  if (F.built.bakery && near(P, ...S.bakeOut) && take('bread')) return;
  if (F.built.cows && near(P, ...S.milkTray) && take('milk')) return;
  if (F.built.still && near(P, ...S.stillOut) && F.tray.potion > 0) { F.tray.potion--; ev.push({ t: 'potion' }); return; }
  const fd = S.field; for (let i = 0; i < F.patches.length; i++) { const x = fd.x + (i % fd.cols) * fd.s + fd.s / 2, y = fd.y + Math.floor(i / fd.cols) * fd.s + fd.s / 2; if (F.patches[i] <= 0 && near(P, x, y, 22) && st.length < cap) { F.patches[i] = 7; st.push('wheat'); ev.push({ t: 'cut', k: 'wheat', x, y }); return; } }
  if (F.built.still) { const hb = S.herbs; for (let i = 0; i < F.herbs.length; i++) { const x = hb.x + (i % hb.cols) * hb.s + hb.s / 2, y = hb.y + Math.floor(i / hb.cols) * hb.s + hb.s / 2; if (F.herbs[i] <= 0 && near(P, x, y, 20) && st.length < cap) { F.herbs[i] = 12; st.push('leaf'); ev.push({ t: 'cut', k: 'leaf', x, y }); return; } } }
  if (near(P, ...S.counterDrop) && F.counter.length < FARM.stallCap(F) && drop(k => FARM.PRICE[k] != null, k => F.counter.push(k))) return;
  if (F.built.mill && near(P, ...S.millIn) && F.inq.mill < 14 && drop(k => k === 'wheat', () => F.inq.mill++)) return;
  if (F.built.bakery && near(P, ...S.bakeIn) && drop(k => (k === 'flour' && F.inq.bakeF < 10) || (k === 'egg' && F.inq.bakeE < 10), k => { if (k === 'flour') F.inq.bakeF++; else F.inq.bakeE++; })) return;
  if (F.built.still && near(P, ...S.stillIn) && F.inq.still < 12 && drop(k => k === 'leaf', () => F.inq.still++)) return;
  if (F.cart && !F.cart.leaving && F.cart.x <= S.cart[0] + 1 && near(P, ...S.cartDrop) && drop(k => k === F.cart.k, () => { F.cart.got++; })) {
    if (F.cart.got >= F.cart.n) { F.carts++; ev.push({ t: 'cart', k: F.cart.k, n: F.cart.n, crate: F.carts % 5 === 0, tome: F.carts % 12 === 0 }); F.cart.leaving = true; }
    return;
  }
  if (F.pile > 0 && near(P, ...S.cash)) { const n = Math.min(F.pile, Math.max(1, Math.ceil(F.pile / 6))); F.pile -= n; F.coins += n; ev.push({ t: 'coins', n }); return; }
  for (const p of FARM.PADS) if (FARM.padOpen(F, p) && near(P, p.at[0], p.at[1], 24) && F.coins > 0) {
    const need = p.cost - (F.paid[p.id] || 0), n = Math.min(need, F.coins, Math.max(1, Math.ceil(p.cost / 14)));
    F.coins -= n; F.paid[p.id] = (F.paid[p.id] || 0) + n; ev.push({ t: 'pay', n, x: p.at[0], y: p.at[1] });
    if (F.paid[p.id] >= p.cost) { F.built[p.id] = 1; ev.push({ t: 'built', id: p.id, name: p.name, x: p.at[0], y: p.at[1] }); }
    return;
  }
};
// Away from the farm things keep laying and milling (up to half an hour's worth); a night at the keep fills everything.
FARM.catchUp = function (F, secs) { const ev = []; secs = Math.min(1800, Math.max(0, secs)); for (let i = 0; i < secs; i++) FARM.step(F, 1, ev, false); F.t = now(); };
FARM.night = function (S) { if (S.farm && S.farm.v === 2) FARM.catchUp(S.farm, 1800); };
// for the keep button: something worth going for
FARM.waiting = function (S) { const F = S.farm; if (!F || F.v !== 2) return 0; FARM.catchUp(F, (now() - F.t) / 1000); return (F.tray.egg >= 12 ? 1 : 0) + (F.tray.flour >= 8 ? 1 : 0) + (F.tray.bread >= 6 ? 1 : 0) + (F.tray.milk >= 8 ? 1 : 0) + (F.tray.potion ? 1 : 0) + (FARM.PADS.some(p => FARM.padOpen(F, p) && F.coins + F.pile >= p.cost - (F.paid[p.id] || 0)) ? 1 : 0); };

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
  switch (k) {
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
    const cx = vw >= FARM.WW ? FARM.WW / 2 : Math.max(vw / 2, Math.min(FARM.WW - vw / 2, cam[0])), cy = Math.max(vh / 2 - 70, Math.min(FARM.WH - vh / 2 + 80, cam[1]));
    const ox = W / 2 - cx * sc, oy = H / 2 - cy * sc;
    const toScreen = (x, y) => [ox + x * sc, oy + y * sc];
    for (const e of ev) {
      if (e.t === 'up' || e.t === 'cut') { upT++; if (upT % 2 === 0) bz(6); if (e.t === 'cut') { const [sx, sy] = toScreen(e.x, e.y); st.burst(sx, sy, 6, { col: e.k === 'leaf' ? '255,120,60' : '240,200,80', v0: 40, v1: 140, grav: 400, l0: .3, l1: .6 }); } }
      if (e.t === 'down' && F.intro === 1 && F.counter.length) { F.intro = 2; intro(); }
      if (e.t === 'sale') { const [sx, sy] = toScreen(e.x, e.y); st.pop('+' + e.n, '255,215,90', sx, sy - 50 * sc, 20); say('sale'); flies.push({ x0: e.x, y0: e.y - 20, x1: FARM.SPOT.cash[0], y1: FARM.SPOT.cash[1], t: 0 }); }
      if (e.t === 'coins') { if (Math.random() < .3) bz(5); if (F.intro === 2) { F.intro = 3; intro(); } }
      if (e.t === 'pay') { bz(4); flies.push({ x0: F.pos[0], y0: F.pos[1] - 20, x1: e.x, y1: e.y, t: 0 }); }
      if (e.t === 'built') { const [sx, sy] = toScreen(e.x, e.y); st.burst(sx, sy, 70, { v0: 150, v1: 600 }); st.flash = .35; st.flashCol = '255,235,170'; st.shake = 6; st.pop(e.name.toUpperCase() + '!', '255,225,130', W / 2, H * 0.3, 26); bz([30, 30, 80]); say('built', true); if (F.intro === 3) F.intro = 4; o.save(); }
      if (e.t === 'cross') say('cross');
      if (e.t === 'potion') { S.bag.potion = (S.bag.potion || 0) + 1; st.pop('+1 POTION', '255,120,120', W / 2, H * 0.35, 20); bz(15); }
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
    g.fillStyle = '#d8a76a'; rr(g, 180, 110, 60, 760, 26); g.fill(); rr(g, 30, 430, 360, 40, 20); g.fill(); rr(g, 30, 620, 360, 36, 18); g.fill(); rr(g, 40, 175, 340, 70, 30); g.fill();
    g.fillStyle = '#6a6a72'; g.fillRect(-300, 30, FARM.WW + 600, 56); g.fillStyle = '#e8e0c8'; for (let x = -300; x < FARM.WW + 300; x += 40) g.fillRect(x, 56, 20, 3);
    g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; const fence = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const n = Math.hypot(x2 - x1, y2 - y1) / 16; g.fillStyle = '#7a4a1a'; for (let i = 0; i <= n; i++) g.fillRect(x1 + (x2 - x1) * i / n - 1.5, y1 + (y2 - y1) * i / n - 7, 3, 8); };
    fence(0, 95, 160, 95); fence(260, 95, FARM.WW, 95); fence(4, 95, 4, FARM.WH); fence(FARM.WW - 4, 95, FARM.WW - 4, FARM.WH);
    // wheat field
    const fd = FARM.SPOT.field; g.fillStyle = '#7a4a24'; rr(g, fd.x - 4, fd.y - 4, fd.cols * fd.s + 8, fd.rows * fd.s + 8, 6); g.fill();
    for (let i = 0; i < F.patches.length; i++) { const x = fd.x + (i % fd.cols) * fd.s, y = fd.y + Math.floor(i / fd.cols) * fd.s, k = 1 - F.patches[i] / 7;
      g.fillStyle = '#8a5a2e'; rr(g, x + 2, y + 2, fd.s - 4, fd.s - 4, 4); g.fill();
      if (F.patches[i] <= 0) { for (let j = 0; j < 9; j++) { const sx = x + 8 + (j % 3) * 12, sy = y + 12 + Math.floor(j / 3) * 11, sw = Math.sin(t * 2 + j + i) * 1.5; g.strokeStyle = '#b8902e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, sy + 6); g.lineTo(sx + sw, sy - 4); g.stroke(); g.fillStyle = '#f2c54b'; g.beginPath(); g.ellipse(sx + sw, sy - 6, 2.4, 4.5, 0, 0, 7); g.fill(); } }
      else { g.fillStyle = '#7ac24a'; for (let j = 0; j < 9; j++) { const sx = x + 8 + (j % 3) * 12, sy = y + 12 + Math.floor(j / 3) * 11; g.fillRect(sx - 1, sy + 4 - 8 * k, 2, 8 * k + 1); } } }
    // the stall
    const sl = FARM.SPOT.stall; g.fillStyle = 'rgba(0,0,0,.2)'; rr(g, sl.x - sl.w / 2 + 3, sl.y - sl.h / 2 + 6, sl.w, sl.h, 5); g.fill();
    g.fillStyle = '#b8322a'; rr(g, sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, sl.h, 5); g.fill(); g.fillStyle = '#d8483a'; g.fillRect(sl.x - sl.w / 2, sl.y - sl.h / 2, sl.w, 8);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#e8e0d0' : '#c83a2a'; g.fillRect(sl.x - sl.w / 2 + i * sl.w / 6, sl.y - sl.h / 2 - 16, sl.w / 6, 8); }
    g.fillStyle = '#3a6ac8'; rr(g, sl.x + 30, sl.y - 18, 14, 10, 2); g.fill();
    F.counter.slice(0, 32).forEach((k, i) => item(g, k, sl.x - 40 + (i % 8) * 9, sl.y - 4 - Math.floor(i / 8) * 6, 0.7));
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
      building(g, SP.still, '#6a7a5a', '#3a4a3a', 'Herb still', t, F.inq.still >= 2); tray(g, SP.stillIn[0], SP.stillIn[1], 'leaf', F.inq.still, 12); tray(g, SP.stillOut[0], SP.stillOut[1], 'potion', F.tray.potion, 6); }]);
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
    if (F.built.hand && F.hand) draws.push([F.hand.y, () => person(g, F.hand.x, F.hand.y, ['#5a8a3a', '#c8783a', '#f0c8a0'], F.hand.face || 1, F.hand.walk, t * .9, F.hand.stack, true)]);
    draws.push([F.pos[1], () => person(g, F.pos[0], F.pos[1], ['#7a2a1e', '#2a1a14', '#e8b890'], F.face || 1, !!(mv[0] || mv[1]), t, F.stack)]);
    draws.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
    for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; f.t += dt * 2.4; if (f.t >= 1) { flies.splice(i, 1); continue; } const e = f.t; item(g, 'coin', f.x0 + (f.x1 - f.x0) * e, f.y0 + (f.y1 - f.y0) * e - Math.sin(e * Math.PI) * 40, 1); }
    // the guide arrow while learning, then over any pad you can afford
    let gx = null; if (F.intro === 0) gx = SP.eggTray; else if (F.intro === 1) gx = SP.counterDrop; else if (F.intro === 2) gx = F.pile ? SP.cash : null; else if (F.intro === 3) gx = FARM.PADS[0].at;
    else { const p = FARM.PADS.find(p => FARM.padOpen(F, p) && F.coins >= p.cost - (F.paid[p.id] || 0)); if (p && !near(F.pos, p.at[0], p.at[1], 60)) gx = p.at; }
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
