// Barrow to Mayor: the rules. Walk-about tycoon: steer the lad, buy ingredients at the crates, feed the ovens,
// carry pies to the counter, scoop up the takings and stand on pads to build. No drawing here, so node can test it.
(function (root) {
'use strict';
const B = {};
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickW = (r, items, w) => { const tot = items.reduce((s, it) => s + w(it), 0); let x = r() * tot; for (const it of items) { x -= w(it); if (x < 0) return it; } return items[items.length - 1]; };
B.near = near; B.clamp = clamp;
B.money = v => (v < 0 ? '-' : '') + '\u00a3' + (Math.abs(v) >= 1000 ? Math.round(Math.abs(v)).toLocaleString('en-GB') : Math.abs(v).toFixed(2).replace(/\.00$/, ''));
B.rng = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; };

// ---------- the town (world units) ----------
// One map, bottom to top: Clock Square (the barrow), the market hall (the stall), the high street (the shop).
B.WW = 420; B.WH = 1440;
B.ZONE_TOP = [940, 480, 0];       // the furthest north you can walk at each stage
B.ZONES = [
  { name: 'Clock Square', y0: 940, y1: 1440 },
  { name: 'Kettlewick Market', y0: 480, y1: 940 },
  { name: 'Cobbler\u2019s Lane', y0: 0, y1: 480 },
];
B.STAGES = [
  { id: 'barrow', name: "Nan's barrow", title: 'Stall boy', bill: 30, billName: 'Street licence', staff: 1, gap: 4.2, queue: 4, price: 1, chain: 1 },
  { id: 'stall', name: 'The market stall', title: 'Market trader', bill: 160, billName: 'Pitch fee', staff: 2, gap: 2.6, queue: 5, price: 1.15, chain: 6 },
  { id: 'shop', name: 'The pie shop', title: 'Shop owner', bill: 900, billName: 'Rent', staff: 6, gap: 1.7, queue: 7, price: 1.3, chain: 15 },
];
// a counter per stage: where pies go, where the cash lands, where the queue stands
const Q = (x0, y) => [[x0, y], [x0 + 40, y - 8], [x0 + 80, y - 14], [x0 + 120, y - 18], [x0 + 160, y - 22], [x0 + 196, y - 24], [x0 + 230, y - 26], [x0 + 260, y - 28]];
B.COUNTERS = [
  { x: 200, y: 1120, w: 110, h: 34, drop: [200, 1156, 34], cash: [96, 1128, 26], q: Q(200, 1078), enter: [480, 1040], exit: [-60, 1040] },
  { x: 200, y: 640, w: 170, h: 34, drop: [200, 676, 40], cash: [70, 650, 26], q: Q(200, 598), enter: [480, 560], exit: [-60, 560] },
  { x: 210, y: 170, w: 200, h: 36, drop: [210, 208, 44], cash: [70, 180, 26], q: Q(210, 126), enter: [480, 90], exit: [-60, 90] },
];

// ---------- pies and what goes in them ----------
B.PIES = {
  steak:   { name: 'Steak', fill: 'meat', price: 3, meat: 1 },
  cheese:  { name: 'Cheese & onion', fill: 'dairy', price: 2.6 },
  chicken: { name: 'Chicken', fill: 'poultry', price: 3.2, meat: 1, need: 'chicken' },
  apple:   { name: 'Apple', fill: 'apples', price: 2.8, sweet: 1, need: 'apple' },
  potato:  { name: 'Meat & potato', fill: 'spuds', price: 3.6, meat: 1, need: 'potato' },
};
B.PIE_IDS = Object.keys(B.PIES);
B.FILL_PIE = {}; for (const k of B.PIE_IDS) B.FILL_PIE[B.PIES[k].fill] = k;
B.ITEM_NAME = { flour: 'Flour', meat: 'Steak', dairy: 'Cheese', poultry: 'Chicken', apples: 'Apples', spuds: 'Potatoes' };
B.COST = { flour: 0.3, meat: 0.9, dairy: 0.6, poultry: 0.8, apples: 0.5, spuds: 0.7 };
B.isPie = k => !!B.PIES[k];
// a bin in each place: stand on it to throw away the top of the stack
B.BINS = [[376, 1180], [384, 730], [384, 250]];
B.pieOpen = (S, k) => !B.PIES[k].need || !!S.built[B.PIES[k].need];
B.piesOpen = S => B.PIE_IDS.filter(k => B.pieOpen(S, k));

// crates: walk past and an item goes on your stack, paid for from the bank
B.CRATES = [
  { id: 'meat', item: 'meat', zone: 0, at: [64, 1240], name: 'Butcher' },
  { id: 'flour', item: 'flour', zone: 0, at: [64, 1330], name: 'Flour' },
  { id: 'cheese', item: 'dairy', zone: 0, at: [140, 1390], name: 'Dairy' },
  { id: 'chicken', item: 'poultry', zone: 1, at: [60, 790], name: 'Poulterer', need: 'chicken' },
  { id: 'apple', item: 'apples', zone: 1, at: [60, 870], name: 'Greengrocer', need: 'apple' },
  { id: 'flour2', item: 'flour', zone: 1, at: [140, 880], name: 'Flour' },
  { id: 'meat2', item: 'meat', zone: 1, at: [140, 800], name: 'Butcher' },
  { id: 'cheese2', item: 'dairy', zone: 1, at: [56, 708], name: 'Dairy' },
  { id: 'potato', item: 'spuds', zone: 2, at: [60, 300], name: 'Potatoes', need: 'potato' },
  { id: 'cheese3', item: 'dairy', zone: 2, at: [140, 300], name: 'Dairy' },
  { id: 'flour3', item: 'flour', zone: 2, at: [60, 370], name: 'Flour' },
  { id: 'meat3', item: 'meat', zone: 2, at: [140, 370], name: 'Butcher' },
  { id: 'chicken3', item: 'poultry', zone: 2, at: [60, 440], name: 'Poulterer', need: 'chicken' },
  { id: 'apple3', item: 'apples', zone: 2, at: [140, 440], name: 'Greengrocer', need: 'apple' },
];
B.crateOpen = (S, c) => S.stage >= c.zone && (!c.need || S.built[c.need]);
// every pie needs flour, so the flour sacks hold twice as much and come three times as fast as a filling
B.crateCap = (S, c) => (8 + (S.built.deal2 ? 6 : 0) + S.stage * 2) * (c && c.item === 'flour' ? 2 : 1);
B.costOf = (S, item) => B.COST[item] * (1 - 0.04 * S.skills.nous) * (item === 'meat' && S.built.deal ? 0.75 : 1) * B.mod(S, 'cost');

// ovens: one flour and one filling bake into two pies
B.OVENS = [
  { id: 'nan', zone: 0, at: [330, 1270], in: [284, 1318], out: [376, 1318], name: "Nan's oven" },
  { id: 'nan2', zone: 0, at: [330, 1390], in: [284, 1418], out: [376, 1418], name: 'Second oven', need: 'oven2' },
  { id: 'mk', zone: 1, at: [330, 800], in: [284, 848], out: [376, 848], name: 'Market oven' },
  { id: 'mk2', zone: 1, at: [330, 900], in: [284, 930], out: [376, 930], name: 'Big oven', need: 'mkoven2' },
  { id: 'sh', zone: 2, at: [330, 320], in: [284, 368], out: [376, 368], name: 'Bakehouse oven' },
  { id: 'sh2', zone: 2, at: [330, 420], in: [284, 456], out: [376, 456], name: 'Second bakehouse oven', need: 'shoven2' },
];
B.ovenOpen = (S, o) => S.stage >= o.zone && (!o.need || S.built[o.need]);
B.OVEN_IN = 8;
B.ovenOutCap = S => 10 + S.stage * 4;
B.bakeTime = (S, o) => 6.5 * (1 - 0.05 * S.skills.baking) * (S.built.fast ? 0.7 : 1) * (o.zone === 2 ? 0.8 : 1) * (B.mgrAt(S, o.zone) === 'sharp' ? 0.8 : 1);

// ---------- skills ----------
B.SKILLS = {
  luck:   { name: 'Luck', desc: 'What happens while you\u2019re away, big orders, Crustco\u2019s schemes going wrong.' },
  charm:  { name: 'Charm', desc: 'People wait longer and tip more.' },
  hustle: { name: 'Hustle', desc: 'Walk faster. Every two points carry one more.' },
  baking: { name: 'Baking', desc: 'Faster ovens, dearer pies, word gets round.' },
  nous:   { name: 'Nous', desc: 'Cheaper ingredients, bills and wages. Better people want to work for you.' },
};
B.SKILL_MAX = 10;
B.levelXP = L => Math.round(24 * Math.pow(L, 1.5));

// ---------- pads: stand on one and the bank pours in ----------
// zone: where it sits. after: built first. lv/rep: needed before it takes money. kind: what happens when built.
B.PADS = [
  // Clock Square
  { id: 'tray', name: 'A bigger tray', desc: 'Carry 10', cost: 40, zone: 0, at: [200, 1260], icon: 'tray' },
  { id: 'board', name: 'Chalkboard', desc: 'People wait 20% longer', cost: 30, zone: 0, at: [300, 1180], icon: 'board' },
  { id: 'bell', name: 'Hand bell', desc: '15% more people stop', cost: 70, zone: 0, at: [200, 1340], after: ['tray'], icon: 'bell' },
  { id: 'umbrella', name: 'Big umbrella', desc: 'Rain keeps fewer away', cost: 60, zone: 0, at: [300, 1180], after: ['board'], icon: 'umbrella' },
  { id: 'oven2', name: 'A second oven', desc: 'Two ovens on the go', cost: 120, zone: 0, at: [200, 1410], after: ['bell'], icon: 'oven' },
  { id: 'deal', name: 'Butcher\u2019s deal', desc: 'Steak 25% cheaper', cost: 90, zone: 0, at: [120, 1200], after: ['tray'], icon: 'meat' },
  { id: 'hire1', name: 'Hire a helper', desc: 'Someone to fetch and carry', cost: 220, zone: 0, at: [120, 1280], after: ['oven2'], icon: 'hand', kind: 'hire' },
  { id: 'move1', name: 'Take a market pitch', desc: 'The stall. Pitch fee \u00a3160 a week', cost: 600, zone: 0, at: [200, 990], lv: 5, rep: 30, icon: 'stall', kind: 'move' },
  // the market
  { id: 'chicken', name: 'Chicken pies', desc: 'A new recipe from Nan', cost: 140, zone: 1, at: [200, 780], icon: 'chicken' },
  { id: 'rack', name: 'Bakery rack', desc: 'Carry 16', cost: 180, zone: 1, at: [200, 860], icon: 'tray' },
  { id: 'awning', name: 'Striped awning', desc: 'Weather hardly matters', cost: 160, zone: 1, at: [330, 690], icon: 'umbrella' },
  { id: 'warmer', name: 'Pie warmer', desc: 'Shelves hold 4 more of each', cost: 200, zone: 1, at: [150, 730], after: ['chicken'], icon: 'tray' },
  { id: 'apple', name: 'Apple pies', desc: 'Sell well in the sun', cost: 240, zone: 1, at: [200, 780], after: ['chicken'], icon: 'apple' },
  { id: 'fast', name: 'Hotter ovens', desc: 'Every oven 30% quicker', cost: 260, zone: 1, at: [200, 860], after: ['rack'], icon: 'oven' },
  { id: 'mkoven2', name: 'A big oven', desc: 'Another oven at the market', cost: 300, zone: 1, at: [330, 920], after: ['fast'], icon: 'oven' },
  { id: 'hire2', name: 'Hire a helper', desc: 'Room for two at the stall', cost: 380, zone: 1, at: [150, 730], after: ['warmer'], icon: 'hand', kind: 'hire' },
  { id: 'sign', name: 'Painted sign', desc: '20% more people stop', cost: 320, zone: 1, at: [330, 690], after: ['awning'], icon: 'board' },
  { id: 'barrowlad', name: 'A lad on Nan\u2019s barrow', desc: 'Someone runs the barrow with its own float', cost: 300, zone: 0, at: [56, 1010], after: ['move1'], icon: 'hand', kind: 'site' },
  { id: 'deal2', name: 'Bigger deliveries', desc: 'Crates hold 6 more', cost: 280, zone: 1, at: [120, 940], after: ['rack'], icon: 'crate' },
  { id: 'band', name: 'Sponsor the brass band', desc: 'Good name +5, the mayor notices', cost: 350, zone: 1, at: [330, 690], after: ['sign'], icon: 'civic', civic: 4 },
  { id: 'move2', name: 'Lease the old cobbler\u2019s', desc: 'A shop. Rent \u00a3900 a week', cost: 2600, zone: 1, at: [200, 530], lv: 9, rep: 55, icon: 'shop', kind: 'move' },
  // the high street
  { id: 'potato', name: 'Meat & potato pies', desc: 'The dearest pie', cost: 500, zone: 2, at: [210, 300], icon: 'potato' },
  { id: 'trolley', name: 'Shelving trolley', desc: 'Carry 24', cost: 700, zone: 2, at: [210, 380], icon: 'tray' },
  { id: 'shoven2', name: 'Second bakehouse oven', desc: 'Two in the bakehouse', cost: 800, zone: 2, at: [330, 230], after: ['potato'], icon: 'oven' },
  { id: 'window', name: 'Shop window', desc: '25% more people come in', cost: 900, zone: 2, at: [210, 250], after: ['trolley'], icon: 'board' },
  { id: 'hire3', name: 'Hire a helper', desc: 'A third pair of hands', cost: 800, zone: 2, at: [120, 250], after: ['potato'], icon: 'hand', kind: 'hire' },
  { id: 'hire4', name: 'Hire a helper', desc: 'A full team', cost: 1200, zone: 2, at: [120, 250], after: ['hire3', 'window'], icon: 'hand', kind: 'hire' },
  { id: 'cafe', name: 'Caf\u00e9 tables', desc: 'A cuppa with the pie, more patience', cost: 1100, zone: 2, at: [330, 230], after: ['shoven2'], icon: 'cup' },
  { id: 'till', name: 'A proper till', desc: 'Takings bank themselves', cost: 1500, zone: 2, at: [50, 250], after: ['window'], icon: 'coin' },
  { id: 'stalllad', name: 'Keep the stall going', desc: 'Someone runs the stall with its own float', cost: 1000, zone: 1, at: [50, 540], after: ['move2'], icon: 'hand', kind: 'site' },
  { id: 'park', name: 'Mend the park benches', desc: 'Good name +8, the mayor notices', cost: 1800, zone: 2, at: [370, 40], after: ['cafe'], icon: 'civic', civic: 6 },
  { id: 'pieweek', name: 'Pie of the week board', desc: 'Shop prices 10% higher', cost: 1000, zone: 2, at: [210, 250], after: ['window'], icon: 'board' },
  { id: 'hire5', name: 'Hire a helper', desc: 'Five behind the counter', cost: 1600, zone: 2, at: [120, 250], after: ['hire4', 'till'], icon: 'hand', kind: 'hire' },
  { id: 'catering', name: 'Catering orders', desc: 'Big orders three times as often', cost: 1400, zone: 2, at: [330, 230], after: ['cafe'], icon: 'cup' },
  { id: 'deliv', name: 'A delivery bike', desc: '15% more people at the shop', cost: 2000, zone: 2, at: [210, 380], after: ['trolley', 'till'], icon: 'van' },
  { id: 'hire6', name: 'Hire a helper', desc: 'A team of six', cost: 2200, zone: 2, at: [120, 250], after: ['hire5', 'catering'], icon: 'hand', kind: 'hire' },
  { id: 'van', name: 'The old van', desc: 'The high street is next', cost: 4000, zone: 2, at: [210, 40], after: ['till', 'cafe'], lv: 12, rep: 65, icon: 'van', kind: 'end' },
];
// job adverts: these come back whenever a job's empty (someone poached, quit or let go). ad0 to ad2 fill your crew where
// you are, up to the jobs you've built hire pads for. adsite0/1 put someone back on the barrow or the stall.
B.PADS.push(
  { id: 'ad0', name: 'Hire someone', desc: 'Fill an empty job', cost: 40, zone: 0, at: [56, 1010], icon: 'hand', kind: 'hire', repeat: 'crew' },
  { id: 'ad1', name: 'Hire someone', desc: 'Fill an empty job', cost: 100, zone: 1, at: [50, 540], icon: 'hand', kind: 'hire', repeat: 'crew' },
  { id: 'ad2', name: 'Hire someone', desc: 'Fill an empty job', cost: 250, zone: 2, at: [250, 455], icon: 'hand', kind: 'hire', repeat: 'crew' },
  { id: 'adsite0', name: 'Hire for the barrow', desc: 'Up to 3 can work it', cost: 60, zone: 0, at: [56, 1010], icon: 'hand', kind: 'site', repeat: 'site' },
  { id: 'adsite1', name: 'Hire for the stall', desc: 'Up to 4 can work it', cost: 200, zone: 1, at: [50, 540], icon: 'hand', kind: 'site', repeat: 'site' },
);
B.PAD = {}; for (const p of B.PADS) B.PAD[p.id] = p;
// jobs you've paid for where you are: one per hire pad built up to here, capped by the place
B.slots = S => Math.min(B.STAGES[S.stage].staff, B.PADS.filter(p => p.kind === 'hire' && !p.repeat && S.built[p.id] && p.zone <= S.stage).length);
B.vacancies = S => Math.max(0, B.slots(S) - S.staff.filter(w => w.site == null).length);
const adShown = (S, p) => p.repeat === 'crew' ? p.zone === S.stage && B.vacancies(S) > 0
  : p.zone < S.stage && S.built[B.SITE_PAD[p.zone]] && S.staff.filter(w => w.site === p.zone).length < B.OLD_CAP[p.zone];
B.padShown = (S, p) => p.repeat ? adShown(S, p) : !S.built[p.id] && S.stage >= p.zone && (p.after || []).every(a => S.built[a]) && !(p.kind === 'move' && p.zone !== S.stage);
B.padLock = (S, p) => p.lv && S.level < p.lv ? 'Level ' + p.lv : p.rep && S.rep < p.rep ? 'Name ' + p.rep : p.kind === 'hire' && S.staff.filter(w => w.site == null).length >= B.STAGES[S.stage].staff ? 'No room' : '';
B.carry = S => (S.built.trolley ? 24 : S.built.rack ? 16 : S.built.tray ? 10 : 6) + Math.floor(S.skills.hustle / 2);
B.speed = S => 130 * (1 + 0.06 * S.skills.hustle);
B.shelfCap = (S, z) => 6 + (z == null ? S.stage : z) * 2 + (S.built.warmer ? 4 : 0);
B.chain = S => S.street && S.street.mayor ? 100 : clamp(B.STAGES[S.stage].chain + B.PADS.filter(p => p.civic && S.built[p.id]).reduce((a, p) => a + p.civic, 0) + Math.floor(S.rep / 20) + (S.street && B.streetChain ? B.streetChain(S) : 0), 0, 99);

// ---------- staff ----------
B.NAMES = ['Kez', 'Bev', 'Dougie', 'Shaz', 'Tommo', 'Jackie', 'Raj', 'Lou', 'Mags', 'Big Al', 'Priya', 'Gaz', 'Wendy', 'Col', 'Nadia', 'Stu', 'Yvonne', 'Deano', 'Fran', 'Ade'];
B.TRAITS = {
  speedy: { name: 'Speedy', desc: 'Quick on their feet', good: 1 },
  steady: { name: 'Steady', desc: 'Carries more', good: 1 },
  honest: { name: 'Honest', desc: 'Crustco can\u2019t buy them', good: 1 },
  hardy: { name: 'Hardy', desc: 'Never ill', good: 1 },
  clumsy: { name: 'Clumsy', desc: 'Drops the odd pie' },
  sticky: { name: 'Light-fingered', desc: 'Takings come up short' },
  sickly: { name: 'Sickly', desc: 'Catches everything' },
  lazy: { name: 'Idle', desc: 'Slow, stops for a sit down' },
};
B.candidates = (S, r, z) => {
  if (z == null) z = S.stage;
  const out = [], good = ['speedy', 'steady', 'honest', 'hardy'], bad = ['clumsy', 'sticky', 'sickly', 'lazy'];
  for (let i = 0; i < 3; i++) {
    const t = [good[Math.floor(r() * good.length)]];
    if (r() > 0.25 + 0.06 * S.skills.nous) t.push(bad[Math.floor(r() * bad.length)]);
    const base = Math.round((55 + r() * 30 + (t.length === 1 ? 20 : 0)) * (1 - 0.03 * S.skills.nous));
    out.push({ id: 's' + Math.floor(r() * 1e9), name: B.NAMES[Math.floor(r() * B.NAMES.length)], traits: t, base, wage: Math.round(base * B.GRADE[z]), sick: 0 });
  }
  return out;
};
B.hire = (S, w, z) => { if (z == null) z = S.stage; const c = B.COUNTERS[z]; S.staff.push(Object.assign(w, { x: c.drop[0] + 20, y: c.drop[1] + 30, stack: [], task: null, days: 0, role: 'all' }, z !== S.stage ? { site: z } : {})); };
// pay goes with the place: the barrow pays least, the shop most. Managers get half as much again.
B.GRADE = [1, 1.4, 1.8];
B.MGR_PAY = 1.5;
B.wageOf = (S, w) => Math.round(w.base * B.GRADE[B.zoneOf(S, w)] * (w.mgr ? B.MGR_PAY : 1));
B.wages = S => S.staff.reduce((a, w) => a + B.wageOf(S, w), 0) + (S.street && B.streetWages ? B.streetWages(S) : 0) + (S.town && B.regionCosts ? B.regionCosts(S) : 0) + (S.plant && B.plantCosts ? B.plantCosts(S) : 0);
// a star for days worked; three stars and they can be made a manager
B.STAR_DAYS = [2, 5, 9];
B.stars = w => B.STAR_DAYS.filter(d => (w.days || 0) >= d).length;
B.ROLES = {
  all: { name: 'All-rounder', desc: 'Does whatever needs doing' },
  baker: { name: 'Baker', desc: 'Only keeps the ovens fed' },
  runner: { name: 'Runner', desc: 'Only takes pies from the ovens to the counter' },
};
B.MGR = {
  sharp: { name: 'Sharp', desc: 'Ovens 20% quicker and people wait longer' },
  kind: { name: 'Kind', desc: 'Nobody under them quits or gets poached, and idlers pull their weight' },
  driver: { name: 'Driver', desc: 'Their team moves 25% faster, but someone may walk out on a Sunday' },
};
// the manager running a place (if they're not off sick)
B.mgrOf = (S, z) => S.staff.find(w => w.mgr && B.zoneOf(S, w) === z);
B.mgrAt = (S, z) => { const m = B.mgrOf(S, z); return m && !m.sick ? m.mgr : null; };
// how many can work each place: where you are, the hire pads you've built; an old place once someone's minding it
B.OLD_CAP = [3, 4];
B.placeCap = (S, z) => z === S.stage ? B.slots(S) : z < S.stage && S.built[B.SITE_PAD[z]] ? B.OLD_CAP[z] : 0;
B.atPlace = (S, z) => S.staff.filter(w => B.zoneOf(S, w) === z);
B.moveTo = (S, w, z) => {
  const from = B.zoneOf(S, w);
  if (z === from) return 'Already there';
  if (B.atPlace(S, z).length >= B.placeCap(S, z)) return 'No room there';
  if (w.mgr && B.mgrOf(S, z)) return 'It has a manager';
  if (z === S.stage) delete w.site; else w.site = z;
  w.stack = []; w.task = null; const C = B.COUNTERS[z]; w.x = C.drop[0] + 20; w.y = C.drop[1] + 30;
  // a place left empty hands its float back; the first one on an old place gets the usual float
  if (from !== S.stage && !B.atPlace(S, from).length) B.setFloat(S, from, 0);
  if (z !== S.stage && !S.sites[z].target) B.setFloat(S, z, B.FLOAT[z]);
  return '';
};
B.promote = (S, w, style) => { if (B.stars(w) < 3 || B.mgrOf(S, B.zoneOf(S, w)) || !B.MGR[style]) return false; w.mgr = style; w.role = 'all'; return true; };
B.demote = (S, w) => { delete w.mgr; };
B.billOf = S => Math.round(B.STAGES[S.stage].bill * (1 - 0.02 * S.skills.nous)) + (S.street && B.streetRent ? B.streetRent(S) : 0);

// ---------- weather, days ----------
B.WEATHER = {
  sun:   { name: 'Sunny', foot: 1.1, meat: 0.85, sweet: 1.4 },
  cloud: { name: 'Grey', foot: 1, meat: 1, sweet: 1 },
  rain:  { name: 'Raining', foot: 0.7, meat: 1.2, sweet: 0.9, wet: 1 },
  cold:  { name: 'Bitter cold', foot: 0.9, meat: 1.45, sweet: 0.8 },
  snow:  { name: 'Snow', foot: 0.6, meat: 1.6, sweet: 0.9, wet: 1 },
};
B.weatherRoll = r => pickW(r, ['sun', 'cloud', 'rain', 'cold', 'snow'], k => ({ sun: 3, cloud: 4, rain: 4, cold: 2.5, snow: 0.8 })[k]);
B.DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
B.DAY_FOOT = [0.9, 0.9, 0.95, 1, 1.15, 1.45, 0.75];
B.dayName = d => B.DAYS[(d - 1) % 7];
B.DAY = 120;                                  // seconds of play from 8am to 6pm
B.daysToBills = S => 7 - ((S.day - 1) % 7);
B.hour = S => 8 + S.clock / B.DAY * 10;
B.mod = (S, k) => S.mods.filter(m => m.k === k).reduce((p, m) => p * m.v, 1);
B.addMod = (S, k, v, days, label) => { S.mods = S.mods.filter(m => m.k !== k); S.mods.push({ k, v, days, label }); };

// ---------- a new game ----------
// Each place (barrow, stall, shop) keeps its own counter: shelf, queue, cash pile and, once someone runs it for you, a float.
const newSite = () => ({ shelf: {}, cust: [], pile: 0, float: 0, target: 0, t: 0 });
B.newSave = () => ({
  v: 3, name: '', bank: 30, day: 1, clock: 0, stage: 0, rep: 10, xp: 0, level: 1, sp: 0,
  skills: { luck: 0, charm: 0, hustle: 0, baking: 0, nous: 0 },
  built: {}, paid: {}, staff: [], stack: [], pos: [200, 1200], face: 1,
  crates: {}, ovens: {}, sites: [newSite(), newSite(), newSite()], strikes: 0, mods: [], forecast: 'cloud',
  week: { take: 0, spent: 0, sold: 0, lost: 0 }, today: { take: 0, sold: 0, lost: 0 },
  pot: 0, aside: 0.25, story: {}, diary: [], intro: 0, lastSeen: Date.now(), sound: true, total: 0, sold: 0, hire: null, nanLoans: 0,
});

// ---------- places ----------
B.SITE_PAD = ['barrowlad', 'stalllad'];   // the pad that puts someone on an old place
B.FLOAT = [40, 150];                      // what that place's float starts at
B.FLOAT_STEPS = [[0, 20, 40, 80, 150], [0, 50, 150, 300, 600]];
B.site = (S, z) => S.sites[z == null ? S.stage : z];
B.zoneOf = (S, w) => w.site != null ? w.site : S.stage;
B.siteOpen = (S, z) => z === S.stage || (z < S.stage && S.staff.some(w => w.site === z));
// what a place can sell: only pies whose filling its own crates have. Drop back a stage and the stall's pies go with it.
B.siteKinds = (S, z) => B.piesOpen(S).filter(k => B.CRATES.some(c => c.item === B.PIES[k].fill && B.crateOpen(S, c) && c.zone === z));
// ---------- the bills tin ----------
// Money in the tin only goes on Sunday's bills. Stand on the tin to put money in; a share of every pile you scoop goes in too.
B.DWELL = { crate: 1, pad: 2 };   // seconds stood still before money moves
B.TINS = [[322, 1112], [342, 628], [356, 196]];
B.ASIDE = [0, 0.25, 0.5];
B.due = S => (S.grace ? 0 : B.billOf(S)) + B.wages(S);
B.tinShort = S => Math.max(0, r2(B.due(S) - S.pot));          // still to find for Sunday
B.wouldShort = (S, spend) => B.daysToBills(S) <= 3 && S.bank - spend + S.pot < B.due(S);
B.purse = (S, z) => z === S.stage ? S.bank : S.sites[z].float;
const r2 = v => Math.round(v * 100) / 100;
function spend(S, z, v) { if (z === S.stage) S.bank = r2(S.bank - v); else S.sites[z].float = r2(S.sites[z].float - v); S.week.spent += v; }
// set what an old place keeps in its float: tops it up from the bank, or hands the extra back
B.setFloat = (S, z, target) => {
  const T = S.sites[z]; T.target = target;
  if (T.float < target) { const n = Math.min(target - T.float, S.bank); S.bank = r2(S.bank - n); T.float = r2(T.float + n); }
  else { S.bank = r2(S.bank + T.float - target); T.float = target; }
};
const OLD_FILL = { cheese: 'dairy', chicken: 'poultry', apple: 'apples', potato: 'spuds' };
B.fix = S => {
  for (const c of B.CRATES) if (S.crates[c.id] == null) S.crates[c.id] = B.crateCap(S, c);
  for (const o of B.OVENS) if (!S.ovens[o.id]) S.ovens[o.id] = { flour: 0, fill: [], t: 0, out: [] };
  // older saves used the pie's name for its filling too
  for (const id in S.ovens) S.ovens[id].fill = S.ovens[id].fill.map(f => OLD_FILL[f] || f);
  if (!S.sites) S.sites = [newSite(), newSite(), newSite()];
  // saves from before places had their own counters: what was on the counter goes to where you are
  if (S.shelf || S.pile) { const T = S.sites[S.stage]; T.shelf = S.shelf || T.shelf; T.pile = r2(T.pile + (S.pile || 0)); }
  delete S.shelf; delete S.cust; delete S.pile;
  if (S.pot == null) S.pot = 0; if (S.aside == null) S.aside = 0.25;
  // saves that bought the van before the High Street existed never got one
  if (S.built.van && !S.street && B.newStreet) S.street = B.newStreet();
  if (!S.where) S.where = 'town'; if (S.street && B.fixStreet) B.fixStreet(S); if (B.fixTown) B.fixTown(S); if (B.fixPlant) B.fixPlant(S);
  for (const w of S.staff) { if (w.base == null) w.base = Math.round((w.wage || 70) / (1 + 0.6 * B.zoneOf(S, w))); if (w.days == null) w.days = 0; if (!w.role) w.role = 'all'; }
  // one manager a place (dropping back a stage can bring two together)
  for (let z = 0; z < 3; z++) B.atPlace(S, z).filter(w => w.mgr).slice(1).forEach(w => { delete w.mgr; });
  for (const w of S.staff) { w.stack = w.stack || []; if (w.x == null) { const c = B.COUNTERS[B.zoneOf(S, w)]; w.x = c.drop[0]; w.y = c.drop[1] + 30; } }
  // older saves had the barrow and stall lads as a number: give them a real person and a float
  for (let z = 0; z < 2; z++) if (S.built[B.SITE_PAD[z]] && z < S.stage && !S.staff.some(w => w.site === z)) { B.hire(S, B.candidates(S, Math.random, z)[0], z); B.setFloat(S, z, B.FLOAT[z]); }
  return S;
};

// ---------- the world ticks ----------
function patience(S) { return 20 * (1 + 0.06 * S.skills.charm) * (S.built.board ? 1.2 : 1) * (S.built.cafe ? 1.2 : 1) * B.mod(S, 'patience'); }
B.patience = patience;
// how often someone joins a queue, in seconds. An old place run by staff gets a bit less trade than where you are.
B.gap = (S, z) => {
  if (z == null) z = S.stage;
  const st = B.STAGES[z], w = B.WEATHER[S.forecast];
  const shelter = z === 2 ? 1 : (z === 1 && S.built.awning) ? 0.85 : (w.wet && S.built.umbrella) ? 0.5 : 0;
  const wf = w.foot < 1 ? 1 - (1 - w.foot) * (1 - shelter) : w.foot;
  const h = B.hour(S), lunch = h >= 11.5 && h < 14 ? 1.35 : h >= 16.5 ? 0.8 : 1;
  const foot = wf * B.DAY_FOOT[(S.day - 1) % 7] * (0.7 + S.rep / 100 * 0.5) * lunch * (S.built.bell ? 1.1 : 1) * (S.built.sign ? 1.15 : 1) * (S.built.window ? 1.2 : 1) * (z === 2 && S.built.deliv ? 1.15 : 1) * B.mod(S, 'foot');
  return st.gap / foot * (z === S.stage ? 1 : B.mgrAt(S, z) ? 1.1 : 1.3);
};
B.priceOf = (S, k, z) => { if (z == null) z = S.stage; return Math.round(B.PIES[k].price * B.STAGES[z].price * (1 + 0.02 * S.skills.baking) * (z === 2 && S.built.pieweek ? 1.1 : 1) * 10) / 10; };

function sell(S, z, c, n, ev) {
  const T = S.sites[z];
  T.shelf[c.k] -= n;
  const price = B.priceOf(S, c.k, z) * n, tip = Math.round(price * (c.order ? 0.25 : 0.05 + 0.015 * S.skills.charm) * 10) / 10;
  const tea = z === 2 && S.built.cafe && Math.random() < 0.35 ? 1.2 : 0, pay = Math.round((price + tip + tea) * 10) / 10;
  // where you are, it lands on the pile. At an old place the float fills first, the rest waits on the pile for you.
  if (z === S.stage) T.pile = r2(T.pile + pay);
  else { const f = Math.min(Math.max(0, T.target - T.float), pay); T.float = r2(T.float + f); T.pile = r2(T.pile + pay - f); }
  if (B.mgrAt(S, z)) bankPile(S, z, z === S.stage ? ev : null);
  S.today.take += pay; S.week.take += pay; S.today.sold += n; S.week.sold += n; S.sold += n; S.total += pay;
  S.xp += n + (c.order ? 3 : 0);
  S.rep = clamp(S.rep + (0.2 + 0.03 * S.skills.baking) * (S.rep > 70 ? 0.5 : 1), 0, 100);
  c.out = 'happy';
  ev.push({ t: 'sale', n: pay, x: c.x, y: c.y, k: c.k, order: c.order, z });
  while (S.xp >= B.levelXP(S.level)) { S.xp -= B.levelXP(S.level); S.level++; S.sp++; ev.push({ t: 'level', lv: S.level }); }
}
// a manager banks the takings for you (a share still goes in the bills tin)
function bankPile(S, z, ev) {
  const T = S.sites[z]; if (T.pile <= 0) return;
  const tin = S.intro >= 6 ? Math.min(B.tinShort(S), r2(T.pile * S.aside)) : 0;
  S.pot = r2(S.pot + tin); S.bank = r2(S.bank + T.pile - tin); if (ev) ev.push({ t: 'coins', n: T.pile, tin, till: true }); T.pile = 0;
}
function crossOut(S, z, c, ev) {
  c.out = 'cross'; S.today.lost++; S.week.lost++;
  S.rep = clamp(S.rep - 0.6 * (1 - 0.04 * S.skills.luck) * (z === S.stage ? 1 : 0.5), 0, 100);
  ev.push({ t: 'cross', x: c.x, y: c.y, z });
}
// an oven: in goes flour and fillings, out come pies two at a time
function stepOven(S, o, st, dt, ev) {
  if (!B.ovenOpen(S, o)) return;
  const cap = B.ovenOutCap(S);
  if (st.flour > 0 && st.fill.length && st.out.length <= cap - 2) {
    st.t += dt;
    if (st.t >= B.bakeTime(S, o)) { st.t = 0; st.flour--; const k = B.FILL_PIE[st.fill.shift()]; if (k) { st.out.push(k, k); ev.push({ t: 'baked', o: o.id, k }); } }
  } else st.t = 0;
}
// staff: fetch what the queue wants, top the shelves up, keep the ovens fed. Each works one place.
const idle = (S, w) => w.traits.includes('lazy') && B.mgrAt(S, B.zoneOf(S, w)) !== 'kind';
const STAFF_SP = (S, w) => 82 * (w.traits.includes('speedy') ? 1.4 : idle(S, w) ? 0.7 : 1) * (B.mgrAt(S, B.zoneOf(S, w)) === 'driver' ? 1.25 : 1);
const STAFF_CARRY = w => w.traits.includes('steady') ? 6 : 4;
function ovensNow(S) { return B.OVENS.filter(o => B.ovenOpen(S, o)); }
function cratesNow(S) { return B.CRATES.filter(c => B.crateOpen(S, c)); }
function nearest(list, x, y, at) { let b = null, bd = 1e12; for (const it of list) { const p = at(it), d = d2(p[0], p[1], x, y); if (d < bd) { bd = d; b = it; } } return b; }
const ovensAt = (S, z) => ovensNow(S).filter(o => o.zone === z);
// every place has its own crates for every pie it sells, so nobody walks back to an old place for stock
const cratesFor = (S, z) => cratesNow(S).filter(c => c.zone === z);
const roomFor = (S, o, k) => k === 'flour' ? S.ovens[o.id].flour < B.OVEN_IN : S.ovens[o.id].fill.length < B.OVEN_IN;
function think(S, w) {
  const z = B.zoneOf(S, w), T = S.sites[z], cap = B.shelfCap(S, z), kinds = B.siteKinds(S, z), ovs0 = ovensAt(S, z);
  if (w.stack.length) {
    const top = w.stack[w.stack.length - 1];
    if (B.isPie(top)) { w.task = { ph: 'put', k: top, to: 'counter' }; return; }
    const o = nearest(ovs0.filter(o => roomFor(S, o, top)), w.x, w.y, o => o.in);
    // no oven can take it: take it back rather than stand there holding it
    w.task = o ? { ph: 'put', k: top, to: 'oven', o: o.id } : { ph: 'back', k: top };
    return;
  }
  const same = S.staff.filter(o => o !== w && B.zoneOf(S, o) === z), role = w.role || 'all';
  // what's already on its way, so two people never chase the same tray
  const coming = {}, claimed = {};
  for (const o of same) {
    for (const k of o.stack) if (B.isPie(k)) coming[k] = (coming[k] || 0) + 1;
    const K = o.task; if (!K || K.ph !== 'get' || K.from !== 'oven') continue;
    const left = Math.max(0, K.n - o.stack.length);
    coming[K.k] = (coming[K.k] || 0) + left; claimed[K.o + ':' + K.k] = (claimed[K.o + ':' + K.k] || 0) + left;
  }
  // where you are, they leave alone an oven you're standing at: those are yours
  const yours = pt => z === S.stage && d2(pt[0], pt[1], S.pos[0], S.pos[1]) < 55 * 55;
  const free = (o, k) => S.ovens[o.id].out.filter(x => x === k).length - (claimed[o.id + ':' + k] || 0);
  // 1 what the queue wants  2 any shelf under half
  if (role !== 'baker') {
    const want = T.cust.filter(c => !c.out).map(c => c.k);
    for (const k of want.concat(kinds.filter(k => (T.shelf[k] || 0) + (coming[k] || 0) < cap / 2))) {
      const need = cap - (T.shelf[k] || 0) - (coming[k] || 0); if (need <= 0) continue;
      const o = nearest(ovs0.filter(o => !yours(o.out) && free(o, k) > 0), w.x, w.y, o => o.out);
      if (o) { w.task = { ph: 'get', from: 'oven', o: o.id, k, n: Math.min(STAFF_CARRY(w), need, free(o, k)) }; return; }
    }
  }
  // 3 feed the emptiest oven, if there's money for it. Flour whenever it's behind the fillings.
  if (role !== 'runner') {
    const ovs = ovs0.filter(o => S.ovens[o.id].out.length < B.ovenOutCap(S) - 2);
    for (const o of ovs.sort((a, b) => S.ovens[a.id].fill.length - S.ovens[b.id].fill.length)) {
      const st = S.ovens[o.id];
      if (yours(o.in) || same.some(x => x.task && x.task.o === o.id && x.task.from !== 'oven')) continue;
      let item = st.flour <= st.fill.length && st.flour < B.OVEN_IN ? 'flour' : null;
      if (!item && st.fill.length < 4) {
        const stockOf = k => (T.shelf[k] || 0) + ovs.reduce((a, oo) => a + S.ovens[oo.id].out.filter(x => x === k).length + S.ovens[oo.id].fill.filter(f => B.FILL_PIE[f] === k).length * 2, 0);
        const k = kinds.slice().sort((a, b) => stockOf(a) - stockOf(b))[0]; item = k && B.PIES[k].fill;
      }
      if (!item || B.purse(S, z) < B.costOf(S, item) * 3) continue;
      const cr = nearest(cratesFor(S, z).filter(c => c.item === item && S.crates[c.id] > 0), w.x, w.y, c => c.at);
      if (cr) { w.task = { ph: 'get', from: 'crate', c: cr.id, k: item, n: 3, o: o.id }; return; }
    }
  }
  w.task = null;
}
// nothing to do: bakers wait by an oven, everyone else in a line by the counter, not in a heap
function idleSpot(S, w, z) {
  const C = B.COUNTERS[z], i = B.atPlace(S, z).indexOf(w), ovs = ovensAt(S, z);
  if (w.role === 'baker' && ovs.length) { const o = ovs[i % ovs.length]; return [o.in[0] - 26, o.in[1] + 20 + (i >= ovs.length ? 18 : 0)]; }
  return [C.drop[0] - 70 + (i % 4) * 42, C.drop[1] + 46 + Math.floor(i / 4) * 22];
}
function stepStaff(S, w, dt, ev) {
  const z = B.zoneOf(S, w), T = S.sites[z], C = B.COUNTERS[z];
  if (w.y < B.ZONE_TOP[S.stage]) { w.y = B.ZONE_TOP[S.stage] + 40; w.task = null; }
  if (w.sick > 0) { w.x += (20 - w.x) * dt; return; }
  if (!w.task) { w.th = (w.th || 0) - dt; if (w.th > 0) return; w.th = idle(S, w) ? 1.5 : 0.4; think(S, w); }
  const K = w.task;
  let tg;
  if (!K) tg = idleSpot(S, w, z);
  else if (K.ph === 'get') tg = K.from === 'oven' ? B.OVENS.find(o => o.id === K.o).out : B.CRATES.find(c => c.id === K.c).at;
  else if (K.ph === 'back') {
    const cr = K.c ? B.CRATES.find(c => c.id === K.c) : nearest(cratesFor(S, z).filter(c => c.item === K.k), w.x, w.y, c => c.at);
    if (!cr) { w.stack = w.stack.filter(x => x !== K.k); w.task = null; return; }
    K.c = cr.id; tg = cr.at;
  }
  else if (K.ph === 'stash') tg = B.OVENS.find(o => o.id === K.o).out;
  else if (K.to === 'counter') tg = C.drop;
  else { const o = B.OVENS.find(o => o.id === K.o) || nearest(ovensAt(S, z), w.x, w.y, o => o.in); if (!o) { w.task = { ph: 'back', k: K.k }; return; } K.o = o.id; tg = o.in; }
  const dx = tg[0] - w.x, dy = tg[1] - w.y, dist = Math.hypot(dx, dy), sp = STAFF_SP(S, w) * dt;
  w.walk = dist > 6;
  if (dist > 6) { const s = Math.min(sp, dist); w.x += dx / dist * s; w.y += dy / dist * s; w.face = dx < 0 ? -1 : 1; return; }
  if (!K) return;
  w.tk = (w.tk || 0) + dt; if (w.tk < 0.18) return; w.tk = 0;
  if (K.ph === 'get') {
    if (K.from === 'oven') { const st = S.ovens[K.o], i = st.out.indexOf(K.k); if (i >= 0 && w.stack.length < K.n) { st.out.splice(i, 1); w.stack.push(K.k); return; } }
    else { const cost = B.costOf(S, K.k); if (S.crates[K.c] > 0 && B.purse(S, z) >= cost && w.stack.length < K.n) { S.crates[K.c]--; spend(S, z, cost); w.stack.push(K.k); return; } }
    w.task = null; return;
  }
  if (K.ph === 'stash') {
    const st = S.ovens[K.o], k = w.stack[w.stack.length - 1];
    if (B.isPie(k) && st.out.length < B.ovenOutCap(S)) { st.out.push(w.stack.pop()); return; }
    w.task = null; w.th = 2; return;
  }
  if (K.ph === 'back') {
    // back in the crate, money back in the tin
    const k = w.stack[w.stack.length - 1];
    if (k === K.k) { w.stack.pop(); S.crates[K.c]++; spend(S, z, -B.costOf(S, k)); return; }
    w.task = null; return;
  }
  const k = w.stack[w.stack.length - 1];
  if (k == null) { w.task = null; return; }
  if (K.to === 'counter') {
    if (!B.isPie(k)) { w.task = null; return; }
    if ((T.shelf[k] || 0) < B.shelfCap(S, z)) {
      w.stack.pop();
      if (w.traits.includes('clumsy') && Math.random() < 0.06) ev.push({ t: 'drop', x: w.x, y: w.y, who: w.name });
      else T.shelf[k] = (T.shelf[k] || 0) + 1;
      if (!w.stack.length) w.task = null;
    } else if ((K.wait = (K.wait || 0) + 0.18) > 1.5) {
      // shelf's full: put the spares back on an oven tray rather than stand there holding them
      const o = nearest(ovensAt(S, z).filter(o => S.ovens[o.id].out.length < B.ovenOutCap(S)), w.x, w.y, o => o.out);
      w.task = o ? { ph: 'stash', o: o.id } : null;
    }
    return;
  }
  const st = S.ovens[K.o];
  if (B.isPie(k)) { w.task = null; return; }
  if (k === 'flour' && st.flour < B.OVEN_IN) { st.flour++; w.stack.pop(); }
  else if (k !== 'flour' && st.fill.length < B.OVEN_IN) { st.fill.push(k); w.stack.pop(); }
  else w.task = null;   // full: think again, which means another oven or back to the crate
  if (!w.stack.length) w.task = null;
}
function stepCustomers(S, z, dt, ev) {
  const T = S.sites[z], C = B.COUNTERS[z], st = B.STAGES[z], open = B.siteOpen(S, z), main = z === S.stage;
  if (!open) for (const c of T.cust) if (!c.out) c.out = 'gone';
  T.t = (T.t || 0) - dt;
  const queue = T.cust.filter(c => !c.out);
  if (open && T.t <= 0 && queue.length < st.queue + (z === 2 && S.built.cafe ? 1 : 0)) {
    T.t = B.gap(S, z) * (0.6 + Math.random() * 0.8);
    const kinds = B.siteKinds(S, z), w = B.WEATHER[S.forecast];
    const stocked = kinds.filter(k => (T.shelf[k] || 0) > 0);
    const wt = k => (B.PIES[k].meat ? w.meat : 1) * (B.PIES[k].sweet ? w.sweet : 1);
    let k = stocked.length && Math.random() < 0.7 ? pickW(Math.random, stocked, wt) : pickW(Math.random, kinds, wt);
    if (main && S.intro < 6) k = 'steak';
    const order = main && S.day > 2 && Math.random() < (0.03 + 0.01 * S.skills.luck) * (z === 2 && S.built.catering ? 3 : 1);
    T.cust.push({ x: C.enter[0], y: C.enter[1], k, n: order ? 4 + Math.floor(Math.random() * (3 + z * 2)) : 1 + (Math.random() < 0.3 ? 1 : 0), wait: 0, order, look: Math.floor(Math.random() * 1e6), pat: patience(S) * (order ? 1.6 : 1) * (B.mgrAt(S, z) === 'sharp' ? 1.15 : 1) });
  }
  let qi = 0;
  for (const c of T.cust) {
    const slot = c.out ? -1 : qi++; c.slot = slot; const tgt = c.out ? C.exit : C.q[Math.min(slot, C.q.length - 1)];
    const dx = tgt[0] - c.x, dy = tgt[1] - c.y, dist = Math.hypot(dx, dy), sp = 95 * dt;
    c.walk = dist > 1; if (dist > sp) { c.x += dx / dist * sp; c.y += dy / dist * sp; c.face = dx < 0 ? -1 : 1; } else { c.x = tgt[0]; c.y = tgt[1]; }
    if (c.out) continue;
    if (dist < 30) c.wait += dt;
    if (slot === 0 && dist < 2) {
      const have = T.shelf[c.k] || 0;
      if (have >= c.n && c.wait > 0.3) sell(S, z, c, c.n, ev);
      else if (have > 0 && c.wait > c.pat * 0.35) sell(S, z, c, have, ev);
      else if (!have && c.wait > c.pat * 0.45 && !c.swapped) {
        const ok = B.siteKinds(S, z).filter(k => (T.shelf[k] || 0) > 0);
        if (ok.length) { c.k = ok[Math.floor(Math.random() * ok.length)]; c.n = Math.min(c.n, T.shelf[c.k]); c.swapped = true; ev.push({ t: 'swap', x: c.x, y: c.y }); }
      }
    }
    if (c.wait > c.pat) crossOut(S, z, c, ev);
  }
  T.cust = T.cust.filter(c => !(c.out && (c.x < -40 || c.x > 470)));
}

// One tick. ev collects what happened. live: customers and staff move, the clock runs (catch-up runs it with clock false).
B.step = (S, dt, ev, live, clock) => {
  // deliveries top up the crates
  S.tm = S.tm || {}; S.tm.crate = (S.tm.crate || 0) + dt;

  while (S.tm.crate >= 2.5) { S.tm.crate -= 2.5; for (const c of B.CRATES) { const cc = B.crateCap(S, c); if (S.crates[c.id] < cc) S.crates[c.id] = Math.min(cc, S.crates[c.id] + (c.item === 'flour' ? 3 : 1)); } }
  for (const o of B.OVENS) stepOven(S, o, S.ovens[o.id], dt, ev);
  if (!live) return;
  // the clock
  if (clock !== false) {
    S.clock += dt;
    if (S.clock >= B.DAY) { S.clock = 0; B.endDay(S, Math.random, ev); }
  }
  for (let z = 0; z <= S.stage; z++) stepCustomers(S, z, dt, ev);
  for (const w of S.staff) stepStaff(S, w, dt, ev);
  const M = B.site(S);
  // flat broke with nothing to sell: Nan won't see you stuck
  S.tm.nan = (S.tm.nan || 0) + dt;
  if (S.tm.nan > 5) { S.tm.nan = 0;
    const stock = Object.values(M.shelf).reduce((a, n) => a + n, 0) + B.OVENS.reduce((a, o) => a + S.ovens[o.id].out.length + Math.min(S.ovens[o.id].flour, S.ovens[o.id].fill.length), 0) + S.stack.filter(B.isPie).length;
    if (S.bank + M.pile < 2 && !stock) { S.bank += 10; S.nanLoans++; ev.push({ t: 'nan' }); } }
  if (S.street && B.stepStreet) B.stepStreet(S, dt, ev);
  if (S.town && B.stepHall) B.stepHall(S, dt, ev);
  if (S.built.till && M.pile > 0) { S.tm.till = (S.tm.till || 0) + dt; if (S.tm.till > 1) { S.tm.till = 0; S.bank = r2(S.bank + M.pile); ev.push({ t: 'coins', n: M.pile, till: true }); M.pile = 0; } }
};

// The lad: walk, then whatever is underfoot happens, one thing a tick.
B.player = (S, dt, mv, ev) => {
  const P = S.pos, sp = B.speed(S);
  if (mv) {
    P[0] = clamp(P[0] + mv[0] * sp * dt, 14, B.WW - 14);
    P[1] = clamp(P[1] + mv[1] * sp * dt, B.ZONE_TOP[S.stage] + 20, B.WH - 14);
    if (Math.abs(mv[0]) > 0.1) S.face = mv[0] < 0 ? -1 : 1;
  }
  S.tick = (S.tick || 0) + dt; if (S.tick < 0.09) return; const tk = S.tick; S.tick = 0;
  // anything that spends or throws away waits for you to stand still on it first (B.DWELL), so walking past costs nothing
  const prev = S.dwell; S.dwell = null;
  const wait = (id, need, x, y) => { const d = prev && prev.id === id ? prev : { id, t: 0, need, x, y }; d.t += tk; S.dwell = d; return d.t >= need; };
  const st = S.stack, cap = B.carry(S);
  const drop = (pred, to) => { for (let i = st.length - 1; i >= 0; i--) if (pred(st[i])) { const k = st.splice(i, 1)[0]; to(k); ev.push({ t: 'down', k }); return true; } return false; };
  // put things down first, so a full stack can always be emptied
  for (let z = 0; z <= S.stage; z++) { const T = S.sites[z], kinds = B.siteKinds(S, z);
    if (B.siteOpen(S, z) && near(P, ...B.COUNTERS[z].drop) && drop(k => kinds.includes(k) && (T.shelf[k] || 0) < B.shelfCap(S, z), k => { T.shelf[k] = (T.shelf[k] || 0) + 1; })) { if (S.intro === 4) S.intro = 5; return; } }
  for (const o of ovensNow(S)) if (near(P, ...o.in, 26)) {
    const ov = S.ovens[o.id];
    if (drop(k => (k === 'flour' && ov.flour < B.OVEN_IN) || (!B.isPie(k) && k !== 'flour' && ov.fill.length < B.OVEN_IN), k => { if (k === 'flour') ov.flour++; else ov.fill.push(k); })) { if (S.intro === 2 && ov.flour && ov.fill.length) S.intro = 3; return; }
  }
  // pick up
  for (const o of ovensNow(S)) if (near(P, ...o.out, 26) && S.ovens[o.id].out.length && st.length < cap) { st.push(S.ovens[o.id].out.shift()); ev.push({ t: 'up' }); if (S.intro === 3) S.intro = 4; return; }
  for (const c of cratesNow(S)) if (near(P, ...c.at, 24)) {
    if (st.length < cap && S.crates[c.id] > 0 && !wait('c:' + c.id, B.DWELL.crate, ...c.at)) return;
    if (st.length >= cap) { ev.push({ t: 'full' }); break; }
    const cost = B.costOf(S, c.item);
    if (S.crates[c.id] <= 0) { ev.push({ t: 'empty', x: c.at[0], y: c.at[1] }); break; }
    if (S.bank < cost) { ev.push({ t: 'broke', x: c.at[0], y: c.at[1] }); break; }
    // don't pile up more than the ovens can take of one thing
    const same = st.filter(k => k === c.item).length; if (same >= Math.max(2, Math.min(6, Math.floor(cap / 2)))) break;
    S.crates[c.id]--; S.bank -= cost; S.week.spent += cost; st.push(c.item); ev.push({ t: 'buy', n: cost, x: c.at[0], y: c.at[1] });
    if (S.intro < 2 && st.includes('flour') && st.some(k => !B.isPie(k) && k !== 'flour')) S.intro = 2; else if (S.intro === 0) S.intro = 1;
    return;
  }
  if (st.length && near(P, ...B.BINS[S.stage], 22)) { if (!wait('bin', B.DWELL.crate, ...B.BINS[S.stage])) return; st.pop(); ev.push({ t: 'bin' }); return; }
  for (let z = 0; z <= S.stage; z++) { const T = S.sites[z];
    if (T.pile > 0 && near(P, ...B.COUNTERS[z].cash)) { const n = Math.min(T.pile, Math.max(1, Math.ceil(T.pile / 5))); T.pile = r2(T.pile - n);
      const tin = S.intro >= 6 ? Math.min(B.tinShort(S), r2(n * S.aside)) : 0; S.pot = r2(S.pot + tin); S.bank = r2(S.bank + n - tin); ev.push({ t: 'coins', n, tin }); if (S.intro === 5) S.intro = 6; return; } }
  // the bills tin: pour in until Sunday is covered
  const tin = B.TINS[S.stage];
  if (near(P, ...tin, 24)) {
    const short = B.tinShort(S);
    if (short <= 0) { if (!S.tinFull) { S.tinFull = 1; ev.push({ t: 'tinfull' }); } return; }
    S.tinFull = 0;
    if (S.bank >= 0.01 && !wait('tin', B.DWELL.crate, ...tin)) return;
    if (S.bank < 0.01) { ev.push({ t: 'broke', x: tin[0], y: tin[1] }); return; }
    const n = Math.min(short, S.bank, Math.max(1, Math.ceil(B.due(S) / 16)));
    S.bank = r2(S.bank - n); S.pot = r2(S.pot + n); ev.push({ t: 'tin', n, x: tin[0], y: tin[1] });
    return;
  } else S.tinFull = 0;
  if (B.townVan && B.townVan(S, ev, wait)) return;
  // pads
  if (S.padLock && !near(P, ...B.PAD[S.padLock].at, 30)) { S.padLock = null; }
  for (const p of B.PADS) if (B.padShown(S, p) && near(P, ...p.at, 24) && S.padLock !== p.id) {
    if (B.padLock(S, p)) { ev.push({ t: 'locked', id: p.id }); return; }
    if (S.bank >= 0.01 && !wait('p:' + p.id, B.DWELL.pad, ...p.at)) return;
    if (S.bank < 0.01) { ev.push({ t: 'broke', x: p.at[0], y: p.at[1] }); return; }
    const need = p.cost - (S.paid[p.id] || 0), n = Math.min(need, S.bank, Math.max(1, Math.ceil(p.cost / 16)));
    // about to leave Sunday's bills short: stop once and say so. Step off and on again to spend anyway.
    if (S.warned !== p.id && B.wouldShort(S, need)) { S.warned = p.id; S.padLock = p.id; ev.push({ t: 'shortwarn', id: p.id, short: r2(B.due(S) - (S.bank - need + S.pot)), x: p.at[0], y: p.at[1] }); return; }
    S.bank -= n; S.paid[p.id] = (S.paid[p.id] || 0) + n; ev.push({ t: 'pay', n, x: p.at[0], y: p.at[1] });
    if (S.paid[p.id] >= p.cost - 0.001) B.build(S, p, ev);
    return;
  }
};
B.build = (S, p, ev) => {
  if (!p.repeat) S.built[p.id] = 1;
  S.paid[p.id] = 0; S.padLock = p.id;
  if (p.civic) S.rep = clamp(S.rep + p.civic + 1, 0, 100);
  if (!p.repeat) { S.xp += Math.round(p.cost / 8); while (S.xp >= B.levelXP(S.level)) { S.xp -= B.levelXP(S.level); S.level++; S.sp++; ev.push({ t: 'level', lv: S.level }); } }
  if (p.kind === 'move') { S.stage++; S.strikes = 0; S.grace = 1; B.fix(S); }
  if (p.kind === 'end' && B.newStreet && !S.street) S.street = B.newStreet();
  if (p.kind === 'hire') { S.hire = B.candidates(S, Math.random); S.hireSite = null; }
  if (p.kind === 'site') { S.hire = B.candidates(S, Math.random, p.zone); S.hireSite = p.zone; }
  ev.push({ t: 'built', id: p.id, name: p.name, kind: p.kind, x: p.at[0], y: p.at[1] });
};

// ---------- days and weeks ----------
B.endDay = (S, r, ev) => {
  const out = { t: 'day', day: S.day, take: S.today.take, sold: S.today.sold, lost: S.today.lost };
  S.mods.forEach(m => m.days--); S.mods = S.mods.filter(m => m.days > 0);
  S.staff.forEach(w => { if (w.sick > 0) { w.sick--; return; } const s0 = B.stars(w); w.days = (w.days || 0) + 1; if (B.stars(w) === 3 && s0 < 3 && !w.mgr) (out.ready = out.ready || []).push(w.name); });
  if (S.street && B.streetDay) B.streetDay(S, r, out);
  if (S.plant && B.plantDay) B.plantDay(S, r, out);
  if (S.town && B.lifeDay) B.lifeDay(S, r, out);
  S.today = { take: 0, sold: 0, lost: 0 };
  if (S.day % 7 === 0) out.week = B.endWeek(S, r);
  S.day++; S.forecast = B.weatherRoll(r);
  ev.push(out);
  return out;
};
B.endWeek = (S, r) => {
  const w = { grace: !!S.grace, bill: S.grace ? 0 : B.billOf(S), wages: B.wages(S), take: S.week.take, spent: S.week.spent, sold: S.week.sold, lost: false, warned: false, stage: S.stage, rival: null, skim: 0 };
  // branch takings land before the bills
  if (S.town && S.town.region && B.regionWeek) { B.regionWeek(S, r, w); w.take = S.week.take; }
  if (S.plant && B.plantWeek) { B.plantWeek(S, r, w); w.take = S.week.take; }
  // light fingers
  for (const s of S.staff) if (s.traits.includes('sticky')) w.skim += Math.round(S.week.take * 0.06);
  const due = w.bill + w.wages + w.skim;
  // the tin pays first, then the bank
  w.fromTin = Math.min(S.pot, due); w.fromBank = Math.min(S.bank, due - w.fromTin); w.due = due;
  S.pot = r2(S.pot - w.fromTin); S.warned = null;
  if (S.bank + w.fromTin >= due - 0.001) { S.bank = r2(S.bank - w.fromBank); S.strikes = 0; }
  else {
    w.short = r2(due - w.fromTin - S.bank); S.bank = 0; S.strikes++; w.strikes = S.strikes;
    const lastUnit = S.street && S.street.bought.filter(id => S.street.units[id].owner === 'you').pop();
    if (S.strikes >= 2 && lastUnit) {
      // with units on the street, the newest one goes first (and Crustco snap it up)
      const U = S.street.units[lastUnit]; w.lost = B.UNIT[lastUnit].name; w.lostUnit = 1;
      U.owner = 'crustco'; U.type = 'pies'; U.mgr = null; U.crew = 0; U.fit = 0; U.pile = 0; U.prob = null;
      S.strikes = 0; S.rep = clamp(S.rep - 10, 0, 100);
    } else if (S.strikes >= 2 && S.stage > 0) {
      w.lost = B.STAGES[S.stage].name;
      S.built[S.stage === 1 ? 'move1' : 'move2'] = 0;
      S.sites[S.stage] = newSite(); S.stage--; S.strikes = 0;
      // whoever was minding the place you fall back to rejoins your crew, and its float comes home
      const T0 = S.sites[S.stage]; S.bank = r2(S.bank + T0.float); T0.float = 0; T0.target = 0; S.built[B.SITE_PAD[S.stage]] = 0;
      S.staff.forEach(x => { if (x.site === S.stage) delete x.site; });
      const cap = B.STAGES[S.stage].staff, crew = S.staff.filter(x => x.site == null);
      w.left = crew.slice(cap).map(x => x.name); S.staff = S.staff.filter(x => x.site != null || crew.indexOf(x) < cap);
      S.rep = clamp(S.rep - 15, 0, 100);
      const C = B.COUNTERS[S.stage]; S.pos = [C.drop[0], C.drop[1] + 40]; S.staff.forEach(x => { if (x.site != null) return; x.x = C.drop[0]; x.y = C.drop[1] + 40; x.task = null; x.stack = []; });
    } else w.warned = S.stage > 0;
  }
  S.grace = 0;
  if (S.pot == null) S.pot = 0;
  if (S.stage === 0 && S.bank < 5) { S.bank += 20; S.nanLoans++; w.nan = true; }
  // a Driver works people hard: now and then someone under them walks out
  for (let z = 0; z <= S.stage; z++) if (B.mgrAt(S, z) === 'driver' && r() < 0.15) {
    const team = B.atPlace(S, z).filter(x => !x.mgr); if (!team.length) continue;
    const q = team[Math.floor(r() * team.length)]; S.staff = S.staff.filter(x => x !== q); (w.quit = w.quit || []).push(q.name);
  }
  w.rival = S.crustSold ? null : S.street && B.streetRival ? B.streetRival(S, r) : B.rivalMove(S, r);
  if (S.crustSold && B.snapWeek) w.rival = B.snapWeek(S, r, w);
  if (S.town && B.townWeek) B.townWeek(S, r, w);
  if (S.town && B.lifeWeek) B.lifeWeek(S, r, w);
  S.week = { take: 0, spent: 0, sold: 0, lost: 0 };
  return w;
};

// ---------- Crustco ----------
B.RIVAL = [
  { t: 'Crustco open a kiosk across the square.', fx: 'Fewer people stop for 3 days.', apply: S => B.addMod(S, 'foot', 0.8, 3, 'Crustco kiosk') },
  { t: 'Crustco knock their pies down to 99p.', fx: 'People are less patient for 3 days.', apply: S => B.addMod(S, 'patience', 0.75, 3, 'Crustco 99p pies') },
  { t: 'Crustco buy up the butcher\u2019s stock.', fx: 'Ingredients cost 30% more for 4 days.', apply: S => B.addMod(S, 'cost', 1.3, 4, 'Butcher bought out') },
  { t: 'Crustco leaflet the town about \u201cdodgy street food\u201d.', fx: 'Your name takes a knock.', apply: S => { S.rep = clamp(S.rep - 5, 0, 100); } },
  { t: 'Crustco offer one of your staff more money.', fx: '', need: S => S.staff.length > 0, apply: (S, r) => {
    const w = S.staff[Math.floor(r() * S.staff.length)];
    if (w.traits.includes('honest') || B.mgrAt(S, B.zoneOf(S, w)) === 'kind' || r() < 0.08 * S.skills.luck) return w.name + ' told them where to go.';
    S.staff = S.staff.filter(x => x !== w); return w.name + ' took the job. You\u2019re a pair of hands down.';
  } },
  { t: 'Someone tipped off the food inspector.', fx: '', apply: (S, r) => {
    if (S.skills.baking >= 3 || r() < 0.15 + 0.06 * S.skills.luck) { S.rep = clamp(S.rep + 3, 0, 100); return 'Spotless. Five stars on the door.'; }
    const fine = 25 + 60 * S.stage; S.bank = Math.max(0, S.bank - fine); return 'A few marks off. Fined ' + B.money(fine) + '.';
  } },
];
B.rivalMove = (S, r) => {
  if (S.day < 7) return null;
  if (S.stage === 0 && r() > 0.5) return null;
  const opts = B.RIVAL.filter(m => !m.need || m.need(S)), m = opts[Math.floor(r() * opts.length)];
  if (r() < 0.05 * S.skills.luck) return { t: m.t, fx: 'It came to nothing. Lucky.' };
  return { t: m.t, fx: m.apply(S, r) || m.fx };
};

// ---------- while you were away ----------
B.AWAY = {
  good: [
    { w: 3, f: (S, r) => { const v = 5 + Math.round(r() * 10 * (1 + S.stage)); S.bank += v; return 'A regular popped a note through Nan\u2019s door for you. +' + B.money(v); } },
    { w: 2, f: S => { B.addMod(S, 'foot', 1.25, 2, 'In the Gazette'); S.rep = clamp(S.rep + 3, 0, 100); return 'The Kettlewick Gazette wrote you up. More people will stop for 2 days.'; } },
    { w: 2, f: (S, r) => { const v = 2 + Math.round(r() * 8); S.bank += v; return 'Found ' + B.money(v) + ' down the side of the barrow.'; } },
    { w: 2, f: S => { B.addMod(S, 'cost', 0.75, 3, 'Butcher\u2019s favour'); return 'The butcher owes Nan a favour. Ingredients 25% cheaper for 3 days.'; } },
    { w: 2, f: S => { B.addMod(S, 'foot', 1.2, 1, 'Busker'); return 'A busker\u2019s set up by your pitch. Busy day tomorrow.'; } },
    { w: 1.5, f: (S, r) => { const v = (20 + Math.round(r() * 20)) * (1 + S.stage); S.bank += v; return 'The bowls club rang Nan for a party order. Paid up front: +' + B.money(v); } },
    { w: 1, need: S => S.stage === 0, f: S => { B.addMod(S, 'patience', 1.2, 2, 'Nan\u2019s gossip'); return 'Nan\u2019s been talking you up at bingo. People will wait longer for 2 days.'; } },
  ],
  bad: [
    { w: 3, need: S => S.stage === 0, f: (S, r) => { const v = 15 + Math.round(r() * 15); S.bank = Math.max(0, S.bank - v); return 'Someone pinched a wheel off the barrow. New one: \u2212' + B.money(v); } },
    { w: 2, need: S => S.stage === 1, f: (S, r) => { const v = 40 + Math.round(r() * 40); S.bank = Math.max(0, S.bank - v); return 'The wind took the stall roof off in the night. Repairs: \u2212' + B.money(v); } },
    { w: 2, need: S => S.stage === 2, f: (S, r) => { const v = 120 + Math.round(r() * 160); S.bank = Math.max(0, S.bank - v); return 'A pipe burst in the shop. Plumber: \u2212' + B.money(v); } },
    { w: 2, need: S => Object.values(B.site(S).shelf).some(n => n > 0), f: S => { const sh = B.site(S).shelf; let n = 0; for (const k in sh) { const x = Math.ceil(sh[k] / 2); sh[k] -= x; n += x; } return 'Damp got into the counter. ' + n + ' pies binned.'; } },
    { w: 2, need: S => S.staff.length > 0, f: (S, r) => {
      const ill = S.staff.filter(w => !w.traits.includes('hardy') && (w.traits.includes('sickly') || r() < 0.6)); ill.forEach(w => { w.sick = 2; });
      return ill.length ? 'Flu\u2019s going round. ' + ill.map(w => w.name).join(' and ') + (ill.length > 1 ? ' are' : ' is') + ' off for 2 days.' : 'Flu\u2019s going round, but your lot shrugged it off.';
    } },
    { w: 2, f: S => { B.addMod(S, 'foot', 0.85, 1, 'Roadworks'); return 'Roadworks outside. Fewer people tomorrow.'; } },
    { w: 2, f: (S, r) => { const v = 5 + Math.round(r() * 10 * (1 + S.stage)); S.bank = Math.max(0, S.bank - v); return 'Pigeons got into the pastry. \u2212' + B.money(v); } },
    { w: 2, need: S => S.staff.some(w => w.traits.includes('sticky')), f: (S, r) => { const v = 10 + Math.round(r() * 25 * (1 + S.stage)); S.bank = Math.max(0, S.bank - v); return 'The takings tin is lighter than it should be. \u2212' + B.money(v); } },
    { w: 1.5, f: S => { S.rep = clamp(S.rep - 3, 0, 100); return 'Someone swears they got a bad pie off you. Your name takes a knock.'; } },
    { w: 1, need: S => S.staff.some(w => idle(S, w)), f: S => { const w = S.staff.find(x => idle(S, x)); S.staff = S.staff.filter(x => x !== w); return w.name + ' didn\u2019t turn up and won\u2019t be back.'; } },
  ],
};
B.goodChance = S => clamp(0.32 + 0.055 * S.skills.luck, 0, 0.88);
// hours away: staff keep trading (up to two trading days, the clock stands still), then luck rolls once every 4 hours
B.away = (S, hours, r) => {
  const out = { hours, events: [], take: 0, sold: 0 };
  if (hours < 1) return out;
  if (S.staff.some(w => !w.sick)) {
    const worth = () => S.bank + S.sites.reduce((a, T) => a + T.pile + T.float, 0), b0 = worth(), s0 = S.sold, ev = [];
    const secs = Math.min(240, hours * 60); // staff cover about two trading days at most, the clock stays put
    for (let t = 0; t < secs; t += 0.5) B.step(S, 0.5, ev, true, false);
    const M = B.site(S); S.bank = r2(S.bank + M.pile); M.pile = 0; S.sites.forEach(T => { T.cust = []; });
    if (S.street) for (const id in S.street.units) { const U = S.street.units[id]; if (U.owner === 'you' && U.mgr) B.bankUnit(S, U); }
    out.take = Math.max(0, worth() - b0); out.sold = S.sold - s0;
  }
  let rolls = Math.min(5, Math.floor(hours / 4)); if (!rolls && r() < hours / 4) rolls = 1;
  for (let i = 0; i < rolls; i++) {
    const good = r() < B.goodChance(S), list = B.AWAY[good ? 'good' : 'bad'].filter(e => !e.need || e.need(S));
    out.events.push({ good, t: pickW(r, list, x => x.w).f(S, r) });
  }
  return out;
};
B.train = (S, k) => { if (S.sp < 1 || S.skills[k] >= B.SKILL_MAX) return false; S.sp--; S.skills[k]++; return true; };

if (typeof module !== 'undefined') module.exports = B; else root.B = B;
})(this);
