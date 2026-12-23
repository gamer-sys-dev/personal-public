// Barrow to Mayor: the High Street. Eight units either side of the road, the Town Hall square at the top, the car park
// at the bottom. You buy units, choose what each sells and put a manager in. They trade on their own; you walk the
// street scooping takings, sorting problems and spending on fit-outs. Crustco want every unit. Then the election.
// Runs in node too (require('./street.js') gives B with the street added).
(function (root) {
'use strict';
const B = typeof module !== 'undefined' ? require('./rules.js') : root.B;
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = v => Math.round(v * 100) / 100;

// ---------- the map ----------
B.SW = 420; B.SH = 1560;
B.BAND = [600, 1400];          // the units: here you walk the pavements and the road only
B.WALK_X = [136, 284];
// side -1 left, 1 right. door: where you stand to scoop the takings or sort a problem
B.UNITS = [
  { id: 'u1', name: 'The old bank', side: -1, y: 1300, cost: 2500, rent: 280, foot: 0.85, start: 'empty' },
  { id: 'u2', name: 'Crustco Express', side: 1, y: 1300, cost: 3500, rent: 320, foot: 0.9, start: 'crustco' },
  { id: 'u3', name: 'Okafor\u2019s barbers', side: -1, y: 1100, cost: 3600, rent: 340, foot: 1, start: 'local' },
  { id: 'u4', name: 'The old shoe shop', side: 1, y: 1100, cost: 3200, rent: 320, foot: 1, start: 'empty' },
  { id: 'u5', name: 'The corner unit', side: -1, y: 900, cost: 4000, rent: 400, foot: 1.2, start: 'empty' },
  { id: 'u6', name: 'Crustco flagship', side: 1, y: 900, cost: 6500, rent: 520, foot: 1.3, start: 'crustco' },
  { id: 'u7', name: 'By the Town Hall', side: -1, y: 700, cost: 5500, rent: 480, foot: 1.35, start: 'empty' },
  { id: 'u8', name: 'The charity shop', side: 1, y: 700, cost: 4500, rent: 450, foot: 1.25, start: 'local' },
];
B.UNIT = {}; for (const u of B.UNITS) B.UNIT[u.id] = u;
B.door = u => [u.side < 0 ? 150 : 270, u.y];
B.VAN_AT = [210, 1500];        // on the street: back to Kettlewick
B.VAN_HOME = [210, 40];        // in Kettlewick, once the van's bought: off to the street

// what a unit can be
B.UTYPES = {
  pies: { name: 'Pie shop', desc: 'The family trade. Best when it\u2019s cold or wet', spend: 3.4, base: 0.8, wx: { cold: 1.3, snow: 1.3, rain: 1.15, sun: 0.85 }, lunch: 1.4 },
  bakery: { name: 'Bakery', desc: 'Bread and buns. Busy every morning', spend: 2.2, base: 1.15, wx: {}, morning: 1.6 },
  cafe: { name: 'Caf\u00e9', desc: 'Slower, but people spend more, and it does your name good', spend: 4.2, base: 0.68, wx: { rain: 1.4, snow: 1.4, cold: 1.2 }, rep: 1 },
  butty: { name: 'Sandwich bar', desc: 'Mad at lunchtime, quiet otherwise. Loves the sun', spend: 3, base: 0.85, wx: { sun: 1.35, rain: 0.8, snow: 0.7 }, lunch: 2.2 },
};
B.FIT = [{ name: 'Fit it out', cost: 1200, k: 1.35 }, { name: 'Big refit', cost: 2800, k: 1.7 }];
B.STREET_GRADE = 2;            // street pay, against the barrow's 1
B.CREW_BASE = 70; B.CREW_MAX = 2; B.CREW_COST = 400;

// one-off things to pay for. at: where the pad sits.
B.SPADS = [
  { id: 'jobs', name: 'Job centre', desc: 'Hire a manager', cost: 600, at: [80, 1470], icon: 'hand', kind: 'mgr', repeat: 1 },
  { id: 'bikes', name: 'Delivery bikes', desc: 'Every unit 10% busier', cost: 3500, at: [340, 1470], icon: 'van' },
  { id: 'bakehouse', name: 'A central bakehouse', desc: 'Every unit\u2019s ingredients a third cheaper', cost: 9000, at: [340, 1530], icon: 'oven', after: ['bikes'] },
  { id: 'busstop', name: 'A new bus shelter', desc: 'Good name +3, the town notices', cost: 800, at: [70, 540], icon: 'civic', civic: 3 },
  { id: 'benches2', name: 'Planters and benches', desc: 'Good name +4, the town notices', cost: 1200, at: [350, 540], icon: 'civic', civic: 4 },
  { id: 'lights', name: 'Christmas lights', desc: 'Good name +6, the street gets busier', cost: 2000, at: [70, 450], icon: 'civic', civic: 6 },
  { id: 'foodbank', name: 'Fund the food bank', desc: 'Good name +7', cost: 3000, at: [350, 450], icon: 'civic', civic: 7 },
  { id: 'football', name: 'Sponsor Kettlewick Town', desc: 'Good name +9, your name on the shirts', cost: 5000, at: [210, 560], icon: 'civic', civic: 9, after: ['lights'] },
  { id: 'stand', name: 'Stand for mayor', desc: 'The deposit. A seven-day campaign', cost: 3000, at: [210, 430], icon: 'civic', kind: 'stand', chain: 60 },
  { id: 'leaflets', name: 'Leaflet the town', desc: 'Polls +3. Once a day', cost: 300, at: [140, 490], icon: 'board', kind: 'camp', poll: 3 },
  { id: 'rally', name: 'A rally on the steps', desc: 'Polls +6. Once', cost: 1200, at: [280, 490], icon: 'bell', kind: 'camp', poll: 6 },
];
B.SPAD = {}; for (const p of B.SPADS) B.SPAD[p.id] = p;

// ---------- a new street ----------
B.newStreet = () => {
  const units = {};
  for (const u of B.UNITS) units[u.id] = { owner: u.start, type: u.start === 'crustco' ? 'pies' : null, fit: 0, crew: 0, pile: 0, mgr: null, prob: null, bid: 0, price: u.cost, t: 0, sick: 0, take: 0 };
  return { units, built: {}, paid: {}, pos: [210, 1440], civic: 0, camp: null, mayor: false, next: 0, bought: [], leaf: 0, idle: {} };
};
B.fixStreet = S => {
  if (!S.street) return;
  const T = S.street; T.built = T.built || {}; T.paid = T.paid || {}; T.bought = T.bought || []; T.idle = T.idle || {};
  for (const u of B.UNITS) if (!T.units[u.id]) T.units[u.id] = B.newStreet().units[u.id];
  if (!S.where) S.where = 'town';
};
B.mine = S => S.street ? B.UNITS.filter(u => S.street.units[u.id].owner === 'you') : [];
B.crustUnits = S => S.street ? B.UNITS.filter(u => S.street.units[u.id].owner === 'crustco') : [];

// ---------- money ----------
B.mgrWage = m => Math.round(m.base * B.STREET_GRADE * (B.MGR_PAY || 1.5));
B.crewWage = () => Math.round(B.CREW_BASE * B.STREET_GRADE);
B.streetWages = S => B.mine(S).reduce((a, u) => { const U = S.street.units[u.id]; return a + (U.mgr ? B.mgrWage(U.mgr) : 0) + U.crew * B.crewWage(); }, 0);
B.streetRent = S => Math.round(B.mine(S).reduce((a, u) => a + u.rent, 0) * (S.street.mayor ? 0.5 : 1));
B.streetChain = S => S.street ? 5 + B.mine(S).length * 4 + S.street.civic : 0;

// how busy a unit is: customers a second
B.unitRate = (S, u) => {
  const U = S.street.units[u.id]; if (U.owner !== 'you' || !U.mgr || U.sick || !U.type) return 0;
  const ty = B.UTYPES[U.type], w = B.WEATHER[S.forecast], h = B.hour(S), m = U.mgr;
  const time = h < 11 ? (ty.morning || 1) : h >= 11.5 && h < 14 ? (ty.lunch || 1) : h >= 16.5 ? 0.8 : 1;
  const foot = u.foot * B.DAY_FOOT[(S.day - 1) % 7] * (0.7 + S.rep / 100 * 0.5) * (ty.wx[S.forecast] || 1) * time * B.mod(S, 'street') * (w.wet ? 0.95 : 1);
  const style = m.mgr === 'sharp' ? 1.15 : m.mgr === 'driver' ? 1.25 : 1;
  const traits = (m.traits.includes('speedy') ? 1.05 : 1) * (m.traits.includes('lazy') && m.mgr !== 'kind' ? 0.9 : 1) * (m.traits.includes('clumsy') ? 0.95 : 1);
  const crust = U.type === 'pies' ? 1 - 0.05 * B.crustUnits(S).length : 1;
  const boss = S.where === 'street' && near(S.street.pos, ...B.door(u), 70) ? 1.25 : 1;
  return ty.base * foot * (U.fit ? B.FIT[U.fit - 1].k : 1) * Math.pow(1.3, U.crew) * style * traits * crust * (U.prob ? 0.5 : 1) * boss
    * (S.street.built.bikes ? 1.1 : 1) * (S.street.built.lights ? 1.05 : 1) * (B.townFoot ? B.townFoot(S) : 1) * (B.snapFoot ? B.snapFoot(S) : 1) * (B.plantBoost ? B.plantBoost(S, U.type) : 1);
};
B.costShare = S => S.street && S.street.built.bakehouse ? 0.24 : 0.35;

// ---------- the street ticks ----------
B.stepStreet = (S, dt, ev) => {
  const T = S.street; if (!T) return;
  for (const u of B.mine(S)) {
    const U = T.units[u.id], rate = B.unitRate(S, u); if (!rate) continue;
    U.t += rate * dt;
    while (U.t >= 1) {
      U.t -= 1;
      const ty = B.UTYPES[U.type], spend = ty.spend * (0.8 + Math.random() * 0.5) * (1 + 0.02 * S.skills.baking), net = r2(spend * (1 - B.costShare(S)));
      U.pile = r2(U.pile + net); U.take += spend;
      S.today.take += spend; S.week.take += spend; S.week.spent += spend - net; S.today.sold++; S.week.sold++; S.sold++; S.total += spend;
      S.xp += 1; if (ty.rep) S.rep = clamp(S.rep + 0.03, 0, 100);
      while (S.xp >= B.levelXP(S.level)) { S.xp -= B.levelXP(S.level); S.level++; S.sp++; ev.push({ t: 'level', lv: S.level }); }
      ev.push({ t: 'usale', u: u.id, n: net });
    }
  }
};
// a manager banks the day's takings at closing (a share to the bills tin)
B.bankUnit = (S, U) => {
  if (U.pile <= 0) return 0;
  const tin = Math.min(B.tinShort(S), r2(U.pile * S.aside)), n = U.pile;
  S.pot = r2(S.pot + tin); S.bank = r2(S.bank + n - tin); U.pile = 0; return n;
};
const PROBS = {
  leak: { name: 'A leak in the roof', cost: 180 },
  oven: { name: 'The oven\u2019s packed in', cost: 250 },
  row: { name: 'The crew have fallen out', cost: 60 },
  inspector: { name: 'The food inspector\u2019s in', cost: 120 },
  window: { name: 'Someone\u2019s put the window in', cost: 200 },
};
B.PROBS = PROBS;
B.streetDay = (S, r, out) => {
  const T = S.street; if (!T) return;
  out.street = { banked: 0, probs: [], took: [], fresh: [] };
  for (const u of B.UNITS) {
    const U = T.units[u.id];
    // Crustco's bids: when the days run out, it's theirs
    if (U.owner === 'empty' && U.bid > 0 && --U.bid <= 0) { U.owner = 'crustco'; U.type = 'pies'; U.bid = 0; out.street.took.push(u.name); }
    if (U.owner !== 'you') continue;
    if (U.mgr) out.street.banked += B.bankUnit(S, U);
    U.sick = 0;
    if (U.mgr && U.mgr.traits.includes('sickly') && !U.mgr.traits.includes('hardy') && r() < 0.12) U.sick = 1;
    if (U.mgr) U.mgr.days = (U.mgr.days || 0) + 1;
    // a problem left two days costs you your good name
    if (U.prob && ++U.prob.days >= 2) { S.rep = clamp(S.rep - 2, 0, 100); }
    if (!U.prob && U.mgr && r() < (U.mgr.mgr === 'sharp' ? 0.05 : 0.1)) {
      const ks = Object.keys(PROBS).filter(k => !(k === 'row' && (U.mgr.mgr === 'kind' || !U.crew)));
      U.prob = { k: ks[Math.floor(r() * ks.length)], days: 0 }; out.street.probs.push(u.name + ': ' + PROBS[U.prob.k].name.toLowerCase());
    }
    if (!U.mgr) T.idle[u.id] = (T.idle[u.id] || 0) + 1;
  }
  if (T.camp) B.campDay(S, r, out);
  T.leaf = 0;
};
// Crustco on the street, once a week (instead of their Kettlewick tricks)
B.streetRival = (S, r) => {
  const T = S.street, mine = B.mine(S), crust = B.crustUnits(S), empty = B.UNITS.filter(u => T.units[u.id].owner === 'empty' && !T.units[u.id].bid && !T.units[u.id].held);
  if (T.mayor) {
    if (crust.length && r() < 0.6) { const u = crust[Math.floor(r() * crust.length)], U = T.units[u.id]; U.owner = 'empty'; U.type = null; U.price = u.cost; return { t: 'Crustco shut ' + u.name + '.', fx: 'Head office are \u201creviewing Kettlewick\u201d. It\u2019s up for grabs.', out: 1 }; }
    return null;
  }
  // losing: they pull out of a unit
  if (mine.length >= 4 && crust.length && r() < 0.3 + 0.05 * mine.length) {
    const u = crust[Math.floor(r() * crust.length)], U = T.units[u.id]; U.owner = 'empty'; U.type = null; U.price = Math.round(u.cost * 1.2);
    return { t: 'Crustco have pulled out of ' + u.name + '.', fx: 'It\u2019s on the market. Get it before they change their minds.', out: 1 };
  }
  const moves = [];
  if (empty.length) moves.push([4 + (T.angry ? 3 : 0), () => { const u = empty[Math.floor(r() * empty.length)]; T.units[u.id].bid = 3; return { t: 'Crustco have put in for ' + u.name + '.', fx: 'Buy it within three days or it\u2019s theirs.', bid: u.id }; }]);
  const mgrs = mine.filter(u => T.units[u.id].mgr && !T.units[u.id].mgr.traits.includes('honest') && T.units[u.id].mgr.mgr !== 'kind');
  if (mgrs.length) moves.push([2, () => { const u = mgrs[Math.floor(r() * mgrs.length)], U = T.units[u.id], n = U.mgr.name; if (r() < 0.08 * S.skills.luck) return { t: 'Crustco tried to poach ' + n + '.', fx: n + ' told them where to go.' }; U.mgr = null; return { t: 'Crustco offered ' + n + ' double to run one of theirs.', fx: n + ' took it. ' + u.name + ' needs a new manager.' }; }]);
  moves.push([2, () => { B.addMod(S, 'street', 0.8, 3, 'Crustco price war'); return { t: 'Crustco are giving pies away up and down the street.', fx: 'Your units are quieter for 3 days.' }; }]);
  moves.push([1.5, () => { S.rep = clamp(S.rep - 4, 0, 100); return { t: 'Crustco ran a full page in the Gazette about \u201cproper standards\u201d.', fx: 'Your name takes a knock.' }; }]);
  if (!moves.length) return null;
  const tot = moves.reduce((a, m) => a + m[0], 0); let x = r() * tot;
  for (const m of moves) { x -= m[0]; if (x < 0) return m[1](); }
  return moves[0][1]();
};

// ---------- the election ----------
B.poll = S => {
  const T = S.street; if (!T) return 0;
  return clamp(Math.round(10 + B.chain(S) * 0.4 + B.mine(S).length * 2 - B.crustUnits(S).length * 3 + (S.rep - 50) * 0.15 + (T.camp ? T.camp.boost : 0)), 5, 85);
};
B.CAMP_DAYS = 7;
B.campDay = (S, r, out) => {
  const C = S.street.camp; C.day++;
  out.camp = { day: C.day, poll: B.poll(S) };
  if (C.day >= B.CAMP_DAYS) {
    const share = clamp(B.poll(S) + Math.round((r() - 0.5) * 8 + S.skills.luck * 0.4), 5, 95);
    out.camp.vote = { share, won: share > 50 };
    if (share > 50) { S.street.mayor = true; S.street.camp = null; if (B.newTown) { if (!S.town) S.town = B.newTown(); S.town.termStart = S.day; S.town.weeks = 0; S.town.approval = Math.max(S.town.approval, 55); } }
    else { S.street.camp = null; S.street.retry = S.day + 14; }
  }
};
B.chainFull = S => S.street && S.street.mayor;

// ---------- standing on things ----------
B.sPadShown = (S, p) => {
  const T = S.street, mine = B.mine(S);
  if (p.after && !p.after.every(a => T.built[a])) return false;
  if (p.kind === 'mgr') return mine.some(u => !T.units[u.id].mgr);
  if (p.kind === 'stand') return !!S.story.scandal && !T.mayor && !T.camp && !(T.retry && S.day < T.retry);
  if (p.kind === 'app') return B.snapOn && B.snapOn(S) && !T.built.app;
  if (p.kind === 'office') return !!S.story.holt2 && !(S.town && S.town.region);
  if (p.kind === 'camp') return !!T.camp && (p.id === 'leaflets' ? !T.leaf : !T.camp.rally);
  return !T.built[p.id];
};
B.sPadLock = (S, p) => p.chain && B.chain(S) < p.chain ? 'Chain ' + p.chain + '%' : '';
// the pads that belong to each unit: buy it, fit it out, take on crew
B.unitPads = S => {
  const out = [], T = S.street;
  for (const u of B.UNITS) {
    const U = T.units[u.id], [dx, dy] = B.door(u);
    if (U.owner === 'empty') out.push({ id: 'buy:' + u.id, u: u.id, name: U.bid ? 'Crustco: ' + U.bid + ' day' + (U.bid > 1 ? 's' : '') : 'Buy the lease', cost: U.price, at: [dx, dy], icon: 'shop', kind: 'buy' });
    if (U.owner === 'you' && U.type && U.fit < 2) out.push({ id: 'fit:' + u.id, u: u.id, name: B.FIT[U.fit].name, cost: B.FIT[U.fit].cost, at: [dx, dy - 60], icon: 'board', kind: 'fit' });
    if (U.owner === 'you' && U.mgr && U.crew < B.CREW_MAX) out.push({ id: 'crew:' + u.id, u: u.id, name: 'Take on crew', cost: B.CREW_COST, at: [dx, dy + 60], icon: 'hand', kind: 'crew' });
  }
  return out;
};
B.allSPads = S => B.unitPads(S).concat(B.SPADS.filter(p => B.sPadShown(S, p)));
B.sBuild = (S, p, ev) => {
  const T = S.street; T.paid[p.id] = 0; T.padLock = p.id;
  if (p.kind === 'buy') { const U = T.units[p.u]; U.owner = 'you'; U.bid = 0; U.held = 0; T.bought.push(p.u); ev.push({ t: 'ubought', u: p.u }); return; }
  if (p.kind === 'fit') { T.units[p.u].fit++; ev.push({ t: 'sbuilt', name: p.name, x: p.at[0], y: p.at[1] }); return; }
  if (p.kind === 'crew') { T.units[p.u].crew++; ev.push({ t: 'sbuilt', name: 'Crew taken on', x: p.at[0], y: p.at[1] }); return; }
  if (p.kind === 'mgr') { ev.push({ t: 'mgrhire' }); return; }
  if (p.kind === 'stand') { T.camp = { day: 0, boost: 0, rally: 0 }; ev.push({ t: 'stand' }); return; }
  if (p.kind === 'office') { S.town.region = B.newRegion(); T.regLock = 1; ev.push({ t: 'sbuilt', name: p.name, x: p.at[0], y: p.at[1] }); ev.push({ t: 'region' }); return; }
  if (p.kind === 'camp') { T.camp.boost += p.poll; if (p.id === 'leaflets') T.leaf = 1; else T.camp.rally = 1; ev.push({ t: 'sbuilt', name: p.name, x: p.at[0], y: p.at[1] }); return; }
  T.built[p.id] = 1;
  if (p.civic) { T.civic += p.civic; S.rep = clamp(S.rep + p.civic, 0, 100); }
  ev.push({ t: 'sbuilt', name: p.name, x: p.at[0], y: p.at[1], civic: p.civic });
};
// managers from the job centre: three stars already, a style of their own
B.mgrCandidates = (S, r) => {
  const out = [], styles = Object.keys(B.MGR);
  for (const c of B.candidates(S, r, 0)) out.push(Object.assign(c, { days: 9, role: 'all', mgr: styles[Math.floor(r() * styles.length)], base: Math.round(c.base * 1.1) }));
  return out;
};
// put a manager in a unit. w comes out of the Kettlewick staff if it's one of yours.
B.placeMgr = (S, w, uid) => {
  const U = S.street.units[uid]; if (!U || U.owner !== 'you' || U.mgr) return false;
  if (!w.mgr) w.mgr = 'sharp';
  const i = S.staff.indexOf(w); if (i >= 0) S.staff.splice(i, 1);
  w.stack = []; w.task = null; delete w.site; U.mgr = w; return true;
};

B.streetPlayer = (S, dt, mv, ev) => {
  const T = S.street, P = T.pos, sp = B.speed(S);
  if (mv) {
    P[0] = clamp(P[0] + mv[0] * sp * dt, 14, B.SW - 14);
    P[1] = clamp(P[1] + mv[1] * sp * dt, 400, B.SH - 14);
    if (P[1] > B.BAND[0] && P[1] < B.BAND[1]) P[0] = clamp(P[0], B.WALK_X[0], B.WALK_X[1]);
    if (Math.abs(mv[0]) > 0.1) S.face = mv[0] < 0 ? -1 : 1;
  }
  S.tick = (S.tick || 0) + dt; if (S.tick < 0.09) return; const tk = S.tick; S.tick = 0;
  const prev = S.dwell; S.dwell = null;
  const wait = (id, need, x, y) => { const d = prev && prev.id === id ? prev : { id, t: 0, need, x, y }; d.t += tk; S.dwell = d; return d.t >= need; };
  // the hall, the mayor's office, the regional office (mayor.js)
  if (T.offLock && !near(P, ...(B.OFFICE || [0, 0]), 34)) T.offLock = 0;
  if (T.regLock && !near(P, ...(B.OFFICE_PAD ? B.OFFICE_PAD.at : [0, 0]), 34)) T.regLock = 0;
  if (B.hallDoor && (B.hallDoor(S, ev, wait) || B.officeDoor(S, ev, wait) || B.regionDoor(S, ev, wait) || (B.plantDoor && B.plantDoor(S, ev, wait)))) return;
  if (B.jobHere && B.jobHere(S, 'street', P, ev, wait)) return;
  // the van home
  if (near(P, ...B.VAN_AT, 26)) { if (!wait('van', 1, ...B.VAN_AT)) return; S.dwell = null; ev.push({ t: 'drive', to: 'town' }); return; }
  // at a door: sort the problem, then scoop the pile
  for (const u of B.mine(S)) {
    const U = T.units[u.id], d = B.door(u); if (!near(P, ...d, 24)) continue;
    if (U.prob) {
      const cost = PROBS[U.prob.k].cost * (1 + 0.5 * (u.foot - 1));
      if (S.bank < cost) { ev.push({ t: 'broke', x: d[0], y: d[1] }); return; }
      if (!wait('fix:' + u.id, 1.2, ...d)) return;
      S.bank = r2(S.bank - cost); S.week.spent += cost; ev.push({ t: 'fixed', u: u.id, name: PROBS[U.prob.k].name, cost, x: d[0], y: d[1] }); U.prob = null; return;
    }
    if (U.pile > 0) { const n = Math.min(U.pile, Math.max(1, Math.ceil(U.pile / 5))); U.pile = r2(U.pile - n); const tin = Math.min(B.tinShort(S), r2(n * S.aside)); S.pot = r2(S.pot + tin); S.bank = r2(S.bank + n - tin); ev.push({ t: 'coins', n, tin }); return; }
  }
  // the tin lives by the van
  const tin = B.STIN;
  if (near(P, ...tin, 24)) {
    const short = B.tinShort(S);
    if (short > 0 && S.bank >= 0.01) { if (!wait('tin', B.DWELL.crate, ...tin)) return; const n = Math.min(short, S.bank, Math.max(1, Math.ceil(B.due(S) / 16))); S.bank = r2(S.bank - n); S.pot = r2(S.pot + n); ev.push({ t: 'tin', n, x: tin[0], y: tin[1] }); return; }
  }
  // pads
  if (T.padLock) { const lp = B.allSPads(S).find(p => p.id === T.padLock); if (!lp || !near(P, ...lp.at, 30)) T.padLock = null; }
  for (const p of B.allSPads(S)) if (near(P, ...p.at, 24) && T.padLock !== p.id) {
    const lock = B.sPadLock(S, p); if (lock) { ev.push({ t: 'slocked', lock, x: p.at[0], y: p.at[1] }); return; }
    if (S.bank >= 0.01 && !wait('s:' + p.id, B.DWELL.pad, ...p.at)) return;
    if (S.bank < 0.01) { ev.push({ t: 'broke', x: p.at[0], y: p.at[1] }); return; }
    const need = p.cost - (T.paid[p.id] || 0), n = Math.min(need, S.bank, Math.max(1, Math.ceil(p.cost / 16)));
    if (S.warned !== p.id && B.wouldShort(S, need)) { S.warned = p.id; T.padLock = p.id; ev.push({ t: 'shortwarn', id: p.id, short: r2(B.due(S) - (S.bank - need + S.pot)), x: p.at[0], y: p.at[1] }); return; }
    S.bank = r2(S.bank - n); T.paid[p.id] = (T.paid[p.id] || 0) + n; ev.push({ t: 'pay', n, x: p.at[0], y: p.at[1] });
    if (T.paid[p.id] >= p.cost - 0.001) B.sBuild(S, p, ev);
    return;
  }
};
B.STIN = [270, 1470];
// in Kettlewick, the van at the top of Cobbler's Lane
B.townVan = (S, ev, wait) => {
  if (!S.street || !near(S.pos, ...B.VAN_HOME, 26)) return false;
  if (!wait('van', 1, ...B.VAN_HOME)) return true;
  S.dwell = null; ev.push({ t: 'drive', to: 'street' }); return true;
};

if (typeof module !== 'undefined') module.exports = B;
})(this);
