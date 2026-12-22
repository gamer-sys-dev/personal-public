// Barrow to Mayor: the Crustco plant. Once Crustco is yours, their frozen pastry plant outside town can be turned into
// a proper bakery, line by line. Lines feed your units (B.plantBoost) and your branches, wholesale contracts pay weekly
// and old Crustco machines break down. Runs in node too (require('./plant.js') loads everything).
(function (root) {
'use strict';
const B = typeof module !== 'undefined' ? require('./snap.js') : root.B;
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = v => Math.round(v * 100) / 100;

B.PW = 420; B.PH = 1100;
B.PLANT_EXIT = [210, 1060];
B.PLANT_DOOR = { id: 'plantdoor', at: [270, 1540] };   // in the High Street car park
B.BOARD = [210, 150];                                   // the contracts board in the old office
B.LINES = [
  { id: 'pies', name: 'The pie line', short: 'Pies', y: 300, boosts: ['pies'], col: '#c0703a' },
  { id: 'bread', name: 'The bread line', short: 'Bread', y: 470, boosts: ['bakery', 'butty'], col: '#d0a050' },
  { id: 'pastry', name: 'The pastry line', short: 'Pastry', y: 640, boosts: ['cafe', 'bakery'], col: '#e0b070' },
  { id: 'fill', name: 'The fillings kitchen', short: 'Fillings', y: 810, boosts: ['pies', 'butty'], col: '#9a3a2a' },
];
B.LINE = {}; for (const l of B.LINES) B.LINE[l.id] = l;
B.LINE_COST = [12000, 22000, 38000];
B.LINE_LV = ['Rip out the freezers', 'Proper ovens', 'Best in the north'];
B.LINE_CAP = 300;            // a week, per level
B.LINE_RUN = 400;            // running cost a week, per level
B.fixAt = l => [350, l.y];
B.lineAt = l => [70, l.y + 50];
B.PPADS = [
  { id: 'pmgr', name: 'A plant manager', desc: 'Runs the lines when you\u2019re not here', cost: 1500, at: [210, 990], icon: 'hand', kind: 'pmgr' },
  { id: 'canteen', name: 'A staff canteen', desc: 'Every line makes 10% more', cost: 6000, at: [80, 990], icon: 'cup' },
  { id: 'maint', name: 'A maintenance crew', desc: 'Half the breakdowns', cost: 8000, at: [340, 990], icon: 'board' },
  { id: 'shop', name: 'A factory shop', desc: 'Seconds at half price: a pile of cash every day', cost: 5000, at: [80, 150], icon: 'shop' },
  { id: 'solar', name: 'Solar on the roof', desc: 'Half the running costs', cost: 15000, at: [340, 150], icon: 'bell', after: ['canteen'] },
  { id: 'apprent', name: 'An apprentice scheme', desc: 'Good name +5, approval +5', cost: 10000, at: [80, 1060], icon: 'civic' },
  { id: 'evans', name: 'Electric vans', desc: 'Every branch +4% share', cost: 20000, at: [340, 1060], icon: 'shop', after: ['maint'] },
];
B.PPAD = {}; for (const p of B.PPADS) B.PPAD[p.id] = p;

B.newPlant = () => ({ lines: { pies: 0, bread: 0, pastry: 0, fill: 0 }, broke: {}, built: {}, paid: {}, pos: [210, 1020], mgr: null, deals: [], offers: [], done: 0, pile: 0, t: 0 });
B.plantOn = S => !!S.crustSold;
B.fixPlant = S => { if (S.crustSold && !S.plant) S.plant = B.newPlant(); const P = S.plant; if (!P) return; P.broke = P.broke || {}; P.built = P.built || {}; P.paid = P.paid || {}; P.deals = P.deals || []; P.offers = P.offers || []; };
B.lineLv = S => S.plant ? Object.values(S.plant.lines).reduce((a, n) => a + n, 0) : 0;
// what each line makes a week
B.lineCap = (S, id) => {
  const P = S.plant, lv = P.lines[id]; if (!lv) return 0;
  const m = P.mgr ? (P.mgr.mgr === 'driver' ? 1.25 : P.mgr.mgr === 'sharp' ? 1.15 : 1.05) : 0.7;
  return Math.round(B.LINE_CAP * lv * m * (P.built.canteen ? 1.1 : 1) * (P.broke[id] ? 0.5 : 1));
};
B.lineUsed = (S, id) => S.plant.deals.filter(d => d.line === id).reduce((a, d) => a + d.qty, 0);
// the street: units of the right kind sell more for every level of a line that feeds them (not while it's broken)
B.plantBoost = (S, type) => {
  const P = S.plant; if (!P || !type) return 1;
  let k = 1; for (const l of B.LINES) if (l.boosts.includes(type) && P.lines[l.id] && !P.broke[l.id]) k += 0.06 * P.lines[l.id];
  return k;
};
B.plantRegion = S => S.plant ? 1 + 0.03 * B.lineLv(S) : 1;
B.plantCosts = S => { const P = S.plant; if (!P) return 0; return Math.round(B.lineLv(S) * B.LINE_RUN * (P.built.solar ? 0.5 : 1) + (P.mgr ? P.mgr.base * B.REGION_GRADE * 1.5 : 0)); };

// contracts: three on the board each week, take as many as the lines can make
B.BUYERS = [
  ['Kettlewick schools', 'pies', 0.8], ['The hospital canteen', 'bread', 0.9], ['FreshWay supermarkets', 'pastry', 1.2], ['The football club', 'pies', 1.1],
  ['Hebburn Bridge care homes', 'fill', 0.9], ['The motorway services', 'pastry', 1.3], ['Mossgate Co-op', 'bread', 1], ['The university', 'fill', 1.1],
  ['A posh deli in York', 'pastry', 1.5], ['Castleton Moor races', 'pies', 1.4], ['The council offices', 'bread', 0.8], ['A sandwich chain', 'fill', 1.2],
];
B.dealOffers = (S, r) => {
  const out = [], pool = B.BUYERS.slice();
  for (let i = 0; i < 3; i++) { const b = pool.splice(Math.floor(r() * pool.length), 1)[0], qty = 100 * (1 + Math.floor(r() * 4));
    out.push({ id: 'd' + Math.floor(r() * 1e9), name: b[0], line: b[1], qty, pay: Math.round(qty * 2.6 * b[2] / 10) * 10, weeks: 3 + Math.floor(r() * 4) }); }
  return out;
};
B.canTake = (S, d) => S.plant.lines[d.line] > 0 && B.lineCap(S, d.line) + (S.plant.broke[d.line] ? B.lineCap(S, d.line) : 0) - B.lineUsed(S, d.line) >= d.qty;
B.takeDeal = (S, d) => { const P = S.plant; P.offers = P.offers.filter(x => x.id !== d.id); P.deals.push(Object.assign({}, d, { left: d.weeks })); };

// a day: old machines break, the factory shop sells seconds
B.plantDay = (S, r, out) => {
  const P = S.plant; if (!P) return;
  const brk = [];
  for (const l of B.LINES) {
    if (!P.lines[l.id] || P.broke[l.id]) continue;
    const chance = (P.built.maint ? 0.05 : 0.1) * (P.mgr && P.mgr.mgr === 'driver' ? 1.3 : 1) * (P.mgr && P.mgr.mgr === 'sharp' ? 0.7 : 1);
    if (r() < chance) { P.broke[l.id] = 1; brk.push(l.name); }
  }
  if (P.built.shop) P.pile = r2(P.pile + 80 + 25 * B.lineLv(S));
  if (brk.length) out.plant = { broke: brk };
};
// a week: contracts deliver (or don't), new offers go up
B.plantWeek = (S, r, w) => {
  const P = S.plant; if (!P) return;
  let pay = 0, short = [];
  const used = {};
  for (const d of P.deals) {
    used[d.line] = (used[d.line] || 0) + d.qty;
    if (used[d.line] <= B.lineCap(S, d.line)) { pay += d.pay; d.left--; if (d.left <= 0) { P.done++; } }
    else { short.push(d.name); S.rep = clamp(S.rep - 2, 0, 100); d.left--; }
  }
  P.deals = P.deals.filter(d => d.left > 0);
  S.bank = r2(S.bank + pay); S.week.take += pay;
  P.offers = B.dealOffers(S, r);
  w.plant = { pay, short, deals: P.deals.length };
};
// the van in the car park takes you there; the exit brings you back
B.plantDoor = (S, ev, wait) => {
  if (!B.plantOn(S) || !near(S.street.pos, ...B.PLANT_DOOR.at, 24)) return false;
  if (!wait('plant', 0.8, ...B.PLANT_DOOR.at)) return true;
  S.dwell = null; ev.push({ t: 'drive', to: 'plant' }); return true;
};
B.pPadShown = (S, p) => { const P = S.plant; if (p.after && !p.after.every(a => P.built[a])) return false; if (p.kind === 'pmgr') return !P.mgr; return !P.built[p.id]; };
// the pads for each line: convert it, then upgrade it
B.linePads = S => B.LINES.filter(l => S.plant.lines[l.id] < 3).map(l => ({ id: 'line:' + l.id, line: l.id, name: B.LINE_LV[S.plant.lines[l.id]], cost: B.LINE_COST[S.plant.lines[l.id]], at: B.lineAt(l), icon: 'board', kind: 'line' }));
B.allPPads = S => B.linePads(S).concat(B.PPADS.filter(p => B.pPadShown(S, p)));
B.plantPlayer = (S, dt, mv, ev) => {
  const P = S.plant, pos = P.pos, sp = B.speed(S);
  if (mv) { pos[0] = clamp(pos[0] + mv[0] * sp * dt, 14, B.PW - 14); pos[1] = clamp(pos[1] + mv[1] * sp * dt, 110, B.PH - 14); if (Math.abs(mv[0]) > 0.1) S.face = mv[0] < 0 ? -1 : 1; }
  S.tick = (S.tick || 0) + dt; if (S.tick < 0.09) return; const tk = S.tick; S.tick = 0;
  const prev = S.dwell; S.dwell = null;
  const wait = (id, need, x, y) => { const d = prev && prev.id === id ? prev : { id, t: 0, need, x, y }; d.t += tk; S.dwell = d; return d.t >= need; };
  if (near(pos, ...B.PLANT_EXIT, 24)) { if (!wait('exit', 0.8, ...B.PLANT_EXIT)) return; S.dwell = null; ev.push({ t: 'drive', to: 'street', from: 'plant' }); return; }
  // the contracts board
  if (P.boardLock && !near(pos, ...B.BOARD, 34)) P.boardLock = 0;
  if (near(pos, ...B.BOARD, 24) && !P.boardLock) { if (!wait('board', 0.8, ...B.BOARD)) return; S.dwell = null; P.boardLock = 1; ev.push({ t: 'deals' }); return; }
  // the factory shop's takings
  if (P.built.shop && P.pile > 0 && near(pos, B.PPAD.shop.at[0], B.PPAD.shop.at[1] + 34, 22)) { const n = Math.min(P.pile, Math.max(1, Math.ceil(P.pile / 5))); P.pile = r2(P.pile - n); S.bank = r2(S.bank + n); ev.push({ t: 'coins', n }); return; }
  // a broken machine
  for (const l of B.LINES) if (P.broke[l.id] && near(pos, ...B.fixAt(l), 26)) {
    const cost = 300 * P.lines[l.id];
    if (S.bank < cost) { ev.push({ t: 'broke', x: B.fixAt(l)[0], y: B.fixAt(l)[1] }); return; }
    if (!wait('fix:' + l.id, 1.2, ...B.fixAt(l))) return;
    S.dwell = null; S.bank = r2(S.bank - cost); P.broke[l.id] = 0; ev.push({ t: 'pfixed', name: l.name, cost, x: B.fixAt(l)[0], y: B.fixAt(l)[1] }); return;
  }
  if (P.padLock) { const lp = B.allPPads(S).find(p => p.id === P.padLock); if (!lp || !near(pos, ...lp.at, 30)) P.padLock = null; }
  for (const p of B.allPPads(S)) if (near(pos, ...p.at, 24) && P.padLock !== p.id) {
    if (S.bank < 0.01) { ev.push({ t: 'broke', x: p.at[0], y: p.at[1] }); return; }
    if (!wait('p:' + p.id, B.DWELL.pad, ...p.at)) return;
    const need = p.cost - (P.paid[p.id] || 0), n = Math.min(need, S.bank, Math.max(1, Math.ceil(p.cost / 16)));
    S.bank = r2(S.bank - n); P.paid[p.id] = (P.paid[p.id] || 0) + n; ev.push({ t: 'pay', n, x: p.at[0], y: p.at[1] });
    if (P.paid[p.id] >= p.cost - 0.001) {
      P.paid[p.id] = 0; P.padLock = p.id;
      if (p.kind === 'line') { P.lines[p.line]++; P.broke[p.line] = 0; ev.push({ t: 'pbuilt', id: p.id, line: p.line, lv: P.lines[p.line], name: B.LINE[p.line].name, x: p.at[0], y: p.at[1] }); }
      else if (p.kind === 'pmgr') ev.push({ t: 'pmgr' });
      else {
        P.built[p.id] = 1;
        if (p.id === 'apprent') { S.rep = clamp(S.rep + 5, 0, 100); if (S.town) S.town.approval = clamp(S.town.approval + 5, 0, 100); }
        ev.push({ t: 'pbuilt', id: p.id, name: p.name, x: p.at[0], y: p.at[1] });
      }
    }
    return;
  }
};
// the award: every line at its best and a run of contracts delivered
B.awardReady = S => S.plant && B.LINES.every(l => S.plant.lines[l.id] >= 3) && S.plant.done >= 12;

if (typeof module !== 'undefined') module.exports = B;
})(this);
