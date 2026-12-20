// Barrow to Mayor: the rules. No drawing in here, so it can be tested in node.
(function (root) {
'use strict';
const B = {};

// ---------- small helpers ----------
B.rng = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickW = (r, items, w) => { const tot = items.reduce((s, it) => s + w(it), 0); let x = r() * tot; for (const it of items) { x -= w(it); if (x < 0) return it; } return items[items.length - 1]; };
B.clamp = clamp; B.pickW = pickW;
B.money = v => (v < 0 ? '-' : '') + '\u00a3' + Math.abs(v).toFixed(2).replace(/\.00$/, '');

// ---------- pies ----------
// price is the fair price; cost is ingredients. meat pies sell better in the cold.
B.PIES = {
  steak:   { name: 'Steak', price: 3.2, cost: 1.15, meat: 1, buy: 0, stage: 0 },
  cheese:  { name: 'Cheese & onion', price: 2.6, cost: 0.8, meat: 0, buy: 0, stage: 0 },
  chicken: { name: 'Chicken', price: 3.0, cost: 1.0, meat: 1, buy: 45, stage: 0 },
  mince:   { name: 'Mince & onion', price: 2.9, cost: 0.95, meat: 1, buy: 90, stage: 0 },
  pork:    { name: 'Pork pie', price: 2.4, cost: 0.7, meat: 1, buy: 160, stage: 1 },
  pasty:   { name: 'Pasty', price: 3.4, cost: 1.1, meat: 1, buy: 260, stage: 1 },
  apple:   { name: 'Apple pie', price: 2.8, cost: 0.85, meat: 0, sweet: 1, buy: 380, stage: 1 },
  potato:  { name: 'Meat & potato', price: 3.1, cost: 0.95, meat: 1, buy: 600, stage: 2 },
};
B.PIE_IDS = Object.keys(B.PIES);

// ---------- where you trade ----------
B.STAGES = [
  { id: 'barrow', name: "Nan's barrow", queue: 3, oven: 18, bill: 0, billName: '', spawn: 0.42, staff: 0 },
  { id: 'stall', name: 'The market stall', queue: 4, oven: 30, bill: 55, billName: 'Pitch fee', spawn: 0.62, staff: 1 },
  { id: 'shop', name: 'Pie shop', queue: 5, oven: 50, bill: 260, billName: 'Rent', spawn: 0.85, staff: 3 },
];
// what it takes to move up
B.NEXT = [
  { money: 450, rep: 30, level: 4, text: 'Take a pitch on the market' },
  { money: 2600, rep: 55, level: 9, text: 'Take the lease on the old cobbler\u2019s' },
];

// ---------- weather ----------
B.WEATHER = {
  sun:   { name: 'Sunny', foot: 1.1, meat: 0.85, sweet: 1.3, icon: 'sun' },
  cloud: { name: 'Grey', foot: 1.0, meat: 1.0, sweet: 1, icon: 'cloud' },
  rain:  { name: 'Raining', foot: 0.75, meat: 1.2, sweet: 0.9, wet: 1, icon: 'rain' },
  cold:  { name: 'Bitter cold', foot: 0.9, meat: 1.45, sweet: 0.8, icon: 'cold' },
  snow:  { name: 'Snow', foot: 0.65, meat: 1.6, sweet: 0.9, wet: 1, icon: 'snow' },
  heat:  { name: 'Heatwave', foot: 0.8, meat: 0.6, sweet: 1.5, icon: 'heat' },
};
B.weatherRoll = r => pickW(r, ['sun', 'cloud', 'rain', 'cold', 'snow', 'heat'], k => ({ sun: 3, cloud: 4, rain: 4, cold: 2.5, snow: 0.8, heat: 0.8 })[k]);
B.DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
B.DAY_FOOT = [0.9, 0.9, 0.95, 1, 1.15, 1.4, 0.7];   // Saturday is market day
B.dayName = d => B.DAYS[(d - 1) % 7];

// ---------- prices ----------
B.PRICES = [
  { name: 'Bargain', m: 0.8 },
  { name: 'Fair', m: 1 },
  { name: 'Dear', m: 1.2 },
  { name: 'Cheeky', m: 1.4 },
];

// ---------- the lad's skills ----------
B.SKILLS = {
  luck:   { name: 'Luck', desc: 'Tips the odds. What happens while you\u2019re away, big orders, how bad the bad days are.' },
  charm:  { name: 'Charm', desc: 'People wait longer and tip more.' },
  speed:  { name: 'Hustle', desc: 'Serve faster.' },
  baking: { name: 'Baking', desc: 'Better pies: people pay dearer prices, more fit in the oven, word gets round.' },
  nous:   { name: 'Nous', desc: 'Cheaper ingredients and bills, better people to hire.' },
};
B.SKILL_MAX = 10;
B.levelXP = L => Math.round(30 * Math.pow(L, 1.45));   // xp to go from L to L+1

// ---------- upgrades ----------
B.UPGRADES = {
  board:   { name: 'Chalkboard', desc: 'People wait 15% longer', cost: 30, stage: 0 },
  umbrella:{ name: 'Big umbrella', desc: 'Rain and snow keep fewer away', cost: 45, stage: 0 },
  bell:    { name: 'Hand bell', desc: '15% more people stop', cost: 70, stage: 0 },
  oven1:   { name: 'Nan\u2019s second oven', desc: '+8 pies a day', cost: 90, stage: 0 },
  flask:   { name: 'Tea flask', desc: 'Some buy a tea with their pie (80p)', cost: 60, stage: 0 },
  warmer:  { name: 'Pie warmer', desc: 'Leftovers keep for tomorrow', cost: 140, stage: 1 },
  awning:  { name: 'Striped awning', desc: 'Weather hardly matters', cost: 120, stage: 1 },
  sign:    { name: 'Painted sign', desc: '20% more people stop', cost: 220, stage: 1 },
  oven2:   { name: 'Proper oven', desc: '+15 pies a day', cost: 280, stage: 1 },
  radio:   { name: 'Radio', desc: 'People wait 15% longer', cost: 90, stage: 1 },
  window:  { name: 'Shop window', desc: '25% more people come in', cost: 500, stage: 2 },
  shelf:   { name: 'Grab-and-go shelf', desc: 'People serve themselves when you\u2019re busy', cost: 700, stage: 2 },
  cafe:    { name: 'Caf\u00e9 corner', desc: 'Sit-in teas (\u00a31.50) and more patience', cost: 900, stage: 2 },
  ovens:   { name: 'Bakehouse ovens', desc: '+30 pies a day', cost: 1200, stage: 2 },
  van:     { name: 'The old van', desc: 'Deliveries. The street is next.', cost: 2500, stage: 2 },
};

// ---------- staff ----------
B.NAMES = ['Kez', 'Bev', 'Dougie', 'Shaz', 'Tommo', 'Jackie', 'Raj', 'Lou', 'Mags', 'Big Al', 'Priya', 'Gaz', 'Wendy', 'Col', 'Nadia', 'Stu', 'Yvonne', 'Deano', 'Fran', 'Ade'];
B.TRAITS = {
  speedy: { name: 'Speedy', desc: 'serves fast' },
  steady: { name: 'Steady', desc: 'never flustered' },
  charmer: { name: 'Charmer', desc: 'gets tips' },
  clumsy: { name: 'Clumsy', desc: 'drops the odd pie' },
  honest: { name: 'Honest', desc: 'guards the takings' },
  sticky: { name: 'Light-fingered', desc: 'the till comes up short' },
  sickly: { name: 'Sickly', desc: 'catches everything' },
  hardy: { name: 'Hardy', desc: 'never ill' },
  lazy: { name: 'Idle', desc: 'slow' },
};
B.candidates = (save, r) => {
  const nous = save.skills.nous, out = [];
  for (let i = 0; i < 3; i++) {
    const good = ['speedy', 'steady', 'charmer', 'honest', 'hardy'], bad = ['clumsy', 'sticky', 'sickly', 'lazy'];
    const traits = [good[Math.floor(r() * good.length)]];
    if (r() > 0.25 + 0.06 * nous) traits.push(bad[Math.floor(r() * bad.length)]);
    const t0 = traits[0];
    const wage = Math.round((60 + r() * 40 + (traits.length === 1 ? 25 : 0)) * (1 - 0.03 * nous));
    out.push({ id: 's' + Math.floor(r() * 1e9), name: B.NAMES[Math.floor(r() * B.NAMES.length)], traits: t0 === traits[1] ? [t0] : traits, wage, sick: 0 });
  }
  return out;
};
B.serveTimeOf = w => (w.traits.includes('speedy') ? 1.5 : w.traits.includes('lazy') ? 3.2 : 2.2);

// ---------- a new game ----------
B.newSave = () => ({
  v: 1, name: '', money: 25, day: 1, stage: 0, rep: 10, xp: 0, level: 1, sp: 0,
  skills: { luck: 0, charm: 0, speed: 0, baking: 0, nous: 0 },
  pies: ['steak', 'cheese'], stock: {}, bake: { steak: 8, cheese: 8 }, price: 1,
  ups: {}, staff: [], hire: null, mods: [], strikes: 0, nanLoan: 0,
  forecast: 'cloud', lastSeen: Date.now(), story: {}, diary: [], inDay: null, best: 0, total: 0, sold: 0,
  sound: true, seed: Math.floor(Math.random() * 1e9),
});

// active effects that last a few days (from events)
B.mod = (save, k) => save.mods.filter(m => m.k === k).reduce((p, m) => p * m.v, 1);
B.hasMod = (save, k) => save.mods.some(m => m.k === k);
B.addMod = (save, k, v, days, label) => { save.mods = save.mods.filter(m => m.k !== k); save.mods.push({ k, v, days, label }); };

// ---------- the numbers for a day ----------
B.oven = save => {
  const s = save, st = B.STAGES[s.stage];
  return st.oven + (s.ups.oven1 ? 8 : 0) + (s.ups.oven2 ? 15 : 0) + (s.ups.ovens ? 30 : 0) + 2 * s.skills.baking;
};
B.costOf = (save, id) => B.PIES[id].cost * (1 - 0.04 * save.skills.nous) * B.mod(save, 'cost');
B.priceOf = (save, id) => Math.round(B.PIES[id].price * B.PRICES[save.price].m * 10) / 10;
B.billOf = save => Math.round(B.STAGES[save.stage].bill * (1 - 0.03 * save.skills.nous));
B.wages = save => save.staff.reduce((s, w) => s + w.wage, 0);
B.params = save => {
  const s = save, st = B.STAGES[s.stage], w = B.WEATHER[s.forecast], sk = s.skills, pm = B.PRICES[s.price].m;
  // shelter softens bad weather: a shop is indoors, an awning is nearly as good, an umbrella helps in the wet
  const shelter = s.stage === 2 ? 1 : s.ups.awning ? 0.85 : (w.wet && s.ups.umbrella) ? 0.5 : 0;
  const weatherFoot = w.foot < 1 ? 1 - (1 - w.foot) * (1 - shelter) : w.foot;
  // price: dearer means fewer buy, softened by baking skill
  const priceFoot = Math.pow(1 / pm, 2.2 - 0.09 * sk.baking);
  let foot = st.spawn * weatherFoot * B.DAY_FOOT[(s.day - 1) % 7] * (0.65 + s.rep / 100 * 0.85) * priceFoot;
  foot *= (s.ups.bell ? 1.15 : 1) * (s.ups.sign ? 1.2 : 1) * (s.ups.window ? 1.25 : 1) * B.mod(s, 'foot');
  let patience = 7.5 * (1 + 0.06 * sk.charm) * Math.pow(1 / pm, 0.6) * (s.ups.board ? 1.15 : 1) * (s.ups.radio ? 1.15 : 1) * (s.ups.cafe ? 1.2 : 1) * B.mod(s, 'patience');
  const serve = 1.25 * (1 - 0.05 * sk.speed) * B.mod(s, 'serve');
  const wants = {};
  for (const id of s.pies) { const p = B.PIES[id]; wants[id] = (p.meat ? w.meat : 1) * (p.sweet ? w.sweet : 1) * (B.mod(s, 'want_' + id) || 1); }
  return {
    foot, patience, serve, wants, len: 75,
    tip: 0.08 * (1 + 0.1 * sk.charm), gold: 0.03 + 0.012 * sk.luck,
    queue: st.queue + (s.ups.cafe ? 1 : 0),
  };
};

// a customer: what they want and how they behave
B.customer = (save, P, r) => {
  const ids = save.pies, want = pickW(r, ids, id => P.wants[id]);
  const k = r();
  if (k < P.gold && save.day > 2) return { kind: 'order', want, n: 3 + Math.floor(r() * (3 + save.stage * 2)), pat: P.patience * 1.6, tip: 0.3 };
  if (k < P.gold + 0.12) return { kind: 'rush', want, n: 1, pat: P.patience * 0.6, tip: P.tip * 2 };
  if (save.rep > 35 && k < P.gold + 0.24) return { kind: 'regular', want, n: 1, pat: P.patience * 1.4, tip: P.tip * 1.5 };
  return { kind: 'walkin', want, n: 1, pat: P.patience, tip: P.tip };
};

// ---------- starting a day ----------
// bake what was planned, as far as money and the oven allow
B.planCost = save => save.pies.reduce((s, id) => s + (save.bake[id] || 0) * B.costOf(save, id), 0);
B.planCount = save => save.pies.reduce((s, id) => s + (save.bake[id] || 0), 0);
B.startDay = save => {
  const s = save, cost = B.planCost(s);
  if (cost > s.money + 0.001) return { ok: false, why: 'money' };
  if (B.planCount(s) > B.oven(s)) return { ok: false, why: 'oven' };
  s.money -= cost;
  for (const id of s.pies) s.stock[id] = (s.stock[id] || 0) + (s.bake[id] || 0);
  s.inDay = { sold: 0, missed: 0, wrong: 0, takings: 0, tips: 0, teas: 0, spent: cost, xp: 0, orders: 0, served: 0, byPie: {} };
  return { ok: true };
};

// a pie (or an order) handed over: returns money taken
B.sell = (save, c, quick, by) => {
  const s = save, d = s.inDay, n = Math.min(c.n, s.stock[c.want] || 0);
  if (n <= 0) return 0;
  s.stock[c.want] -= n;
  const price = B.priceOf(s, c.want) * n;
  let tip = price * c.tip * (quick ? 1.6 : 1) * (by && by.traits.includes('charmer') ? 1.6 : 1);
  if (c.kind === 'order') tip = price * c.tip * (1 + 0.05 * s.skills.luck);
  tip = Math.round(tip * 10) / 10;
  let tea = 0;
  if (s.ups.flask && Math.random() < 0.35) tea += 0.8;
  if (s.ups.cafe && Math.random() < 0.3) tea += 1.5;
  let take = price + tip + tea;
  if (by && by.traits.includes('sticky') && Math.random() < 0.25) take *= 0.7;
  s.money += take; d.takings += price; d.tips += tip; d.teas += tea; d.sold += n; d.served++;
  d.byPie[c.want] = (d.byPie[c.want] || 0) + n;
  if (c.kind === 'order') d.orders++;
  const xp = n + (c.kind === 'order' ? 4 : 0) + (quick ? 0.5 : 0);
  d.xp += xp;
  s.rep = clamp(s.rep + (0.22 + 0.03 * s.skills.baking) * (quick ? 1.3 : 1) * (s.rep > 70 ? 0.5 : 1), 0, 100);
  return take;
};
B.miss = (save, why) => {
  const s = save, d = s.inDay;
  d.missed++;
  s.rep = clamp(s.rep - (why === 'out' ? 0.25 : 0.45) * (1 - 0.04 * s.skills.luck), 0, 100);
};
B.wrong = save => { save.inDay.wrong++; save.rep = clamp(save.rep - 0.15, 0, 100); };

// ---------- end of a day ----------
B.endDay = (save, r) => {
  const s = save, d = s.inDay, out = { day: s.day, d, lines: [], events: [], week: null, level: 0 };
  // leftovers
  const left = s.pies.reduce((n, id) => n + (s.stock[id] || 0), 0);
  if (left) {
    if (s.ups.warmer || s.stage === 2) out.lines.push(left + ' left over, kept warm for tomorrow');
    else { out.lines.push(left + ' left over went to the birds'); for (const id of s.pies) s.stock[id] = 0; }
  }
  // xp and levels
  s.xp += d.xp;
  while (s.xp >= B.levelXP(s.level)) { s.xp -= B.levelXP(s.level); s.level++; s.sp++; out.level++; }
  s.total += d.takings + d.tips + d.teas; s.sold += d.sold;
  out.profit = d.takings + d.tips + d.teas - d.spent;
  s.best = Math.max(s.best, out.profit);
  // tick down effects
  s.mods.forEach(m => m.days--); s.mods = s.mods.filter(m => m.days > 0);
  s.staff.forEach(w => { if (w.sick > 0) w.sick--; });
  // end of the week: bills, then the rival moves
  if (s.day % 7 === 0) out.week = B.endWeek(s, r);
  s.day++;
  s.forecast = B.weatherRoll(r);
  s.inDay = null;
  s.hire = null;
  return out;
};

// bills. Two weeks in a row you can't pay and you lose the place.
B.endWeek = (save, r) => {
  const s = save, w = { bill: B.billOf(s), wages: B.wages(s), lost: false, warned: false, rival: null };
  s.money -= w.bill + w.wages;
  if (s.money < 0) {
    s.strikes++;
    if (s.strikes >= 2 && s.stage > 0) {
      w.lost = B.STAGES[s.stage].name;
      s.stage--; s.strikes = 0; s.money = 0;
      const cap = B.STAGES[s.stage].staff;
      w.left = s.staff.slice(cap).map(x => x.name); s.staff = s.staff.slice(0, cap);
      s.rep = clamp(s.rep - 15, 0, 100);
    } else w.warned = true;
  } else s.strikes = 0;
  // Nan won't see you go without ingredients at the barrow
  if (s.stage === 0 && s.money < 5) { s.money += 20; s.nanLoan++; w.nan = true; }
  w.rival = B.rivalMove(s, r);
  return w;
};

// ---------- the rival ----------
// Crustco moves once a week. Luck softens it, but never stops it.
B.RIVAL = [
  { id: 'kiosk', t: 'Crustco open a kiosk across the square.', fx: 'Fewer people stop for 4 days.', apply: s => B.addMod(s, 'foot', 0.8, 4, 'Crustco kiosk') },
  { id: 'undercut', t: 'Crustco knock their pies down to 99p.', fx: 'People wait less for 3 days.', apply: s => B.addMod(s, 'patience', 0.8, 3, 'Crustco 99p pies') },
  { id: 'supplier', t: 'Crustco buy up the butcher\u2019s stock.', fx: 'Ingredients cost 30% more for 4 days.', apply: s => B.addMod(s, 'cost', 1.3, 4, 'Butcher bought out') },
  { id: 'flyers', t: 'Crustco leaflet the whole town about \u201cdodgy street food\u201d.', fx: 'Your name takes a knock.', apply: s => { s.rep = clamp(s.rep - 4, 0, 100); } },
  { id: 'poach', t: 'Crustco offer one of your staff more money.', fx: '', need: s => s.staff.length > 0, apply: (s, r) => {
    const w = s.staff[Math.floor(r() * s.staff.length)];
    if (w.traits.includes('honest') || r() < 0.08 * s.skills.luck) return w.name + ' told them where to go.';
    s.staff = s.staff.filter(x => x !== w); return w.name + ' took the job. You\u2019re a pair of hands down.';
  } },
  { id: 'inspector', t: 'Someone tipped off the food inspector.', fx: '', apply: (s, r) => {
    if (s.skills.baking >= 3 || r() < 0.15 + 0.06 * s.skills.luck) { s.rep = clamp(s.rep + 3, 0, 100); return 'Spotless. Five stars on the door.'; }
    const fine = 20 + 30 * s.stage; s.money -= fine; return 'A few marks off. Fined ' + B.money(fine) + '.';
  } },
];
B.rivalMove = (save, r) => {
  const s = save;
  if (s.day < 7) return null;
  // early on Crustco barely notice a barrow
  if (s.stage === 0 && r() > 0.5) return null;
  const opts = B.RIVAL.filter(m => !m.need || m.need(s));
  const m = opts[Math.floor(r() * opts.length)];
  // good luck sometimes turns it aside
  if (r() < 0.05 * s.skills.luck) return { t: m.t, fx: 'It came to nothing. Lucky.' };
  const res = m.apply(s, r);
  return { t: m.t, fx: res || m.fx };
};

// ---------- while you were away ----------
// Every few hours away, something happens. Luck decides whether it's good or bad.
B.AWAY = {
  good: [
    { id: 'tip', w: 3, f: (s, r) => { const v = 5 + Math.round(r() * 10 * (1 + s.stage)); s.money += v; return 'A regular popped a note through Nan\u2019s door for you. +' + B.money(v); } },
    { id: 'paper', w: 2, f: s => { B.addMod(s, 'foot', 1.25, 2, 'In the Gazette'); s.rep = clamp(s.rep + 3, 0, 100); return 'The Kettlewick Gazette wrote you up. More people will stop for 2 days.'; } },
    { id: 'found', w: 2, f: (s, r) => { const v = 2 + Math.round(r() * 8); s.money += v; return 'Found ' + B.money(v) + ' down the side of the barrow.'; } },
    { id: 'deal', w: 2, f: s => { B.addMod(s, 'cost', 0.75, 3, 'Butcher\u2019s deal'); return 'The butcher owes Nan a favour. Ingredients 25% cheaper for 3 days.'; } },
    { id: 'busker', w: 2, f: s => { B.addMod(s, 'foot', 1.2, 1, 'Busker'); return 'A busker\u2019s set up by your pitch. Busy day tomorrow.'; } },
    { id: 'order', w: 1.5, f: (s, r) => { const v = 20 + Math.round(r() * 20) * (1 + s.stage); s.money += v; return 'The bowls club rang Nan for a party order. Paid up front: +' + B.money(v); } },
    { id: 'nan', w: 1, need: s => s.stage === 0, f: s => { B.addMod(s, 'patience', 1.2, 2, 'Nan\u2019s gossip'); return 'Nan\u2019s been talking you up at bingo. People will wait longer for 2 days.'; } },
  ],
  bad: [
    { id: 'cart', w: 3, need: s => s.stage === 0, f: (s, r) => { const v = 15 + Math.round(r() * 15); s.money -= v; return 'Someone pinched a wheel off the barrow. New one: \u2212' + B.money(v); } },
    { id: 'stall', w: 2, need: s => s.stage === 1, f: (s, r) => { const v = 30 + Math.round(r() * 30); s.money -= v; return 'The wind took the stall roof off in the night. Repairs: \u2212' + B.money(v); } },
    { id: 'leak', w: 2, need: s => s.stage === 2, f: (s, r) => { const v = 60 + Math.round(r() * 80); s.money -= v; return 'A pipe burst in the shop. Plumber: \u2212' + B.money(v); } },
    { id: 'mould', w: 2, need: s => s.pies.some(id => s.stock[id] > 0), f: s => { let n = 0; for (const id of s.pies) { const k = Math.ceil((s.stock[id] || 0) / 2); s.stock[id] -= k; n += k; } return 'Damp got into the stock. ' + n + ' pies binned.'; } },
    { id: 'flu', w: 2, need: s => s.staff.length > 0, f: (s, r) => {
      const ill = s.staff.filter(w => !w.traits.includes('hardy') && (w.traits.includes('sickly') || r() < 0.6));
      ill.forEach(w => w.sick = 2);
      return ill.length ? 'Flu\u2019s going round. ' + ill.map(w => w.name).join(' and ') + (ill.length > 1 ? ' are' : ' is') + ' off for 2 days.' : 'Flu\u2019s going round, but your lot shrugged it off.';
    } },
    { id: 'cold', w: 2, f: s => { B.addMod(s, 'serve', 1.3, 1, 'Streaming cold'); return 'You\u2019ve caught a stinking cold. Slower serving tomorrow.'; } },
    { id: 'pigeons', w: 2, f: (s, r) => { const v = 5 + Math.round(r() * 10); s.money -= v; return 'Pigeons got into the pastry. \u2212' + B.money(v); } },
    { id: 'till', w: 2, need: s => s.staff.some(w => w.traits.includes('sticky')), f: (s, r) => { const v = 10 + Math.round(r() * 25); s.money -= v; return 'The takings tin is lighter than it should be. \u2212' + B.money(v); } },
    { id: 'gossip', w: 1.5, f: s => { s.rep = clamp(s.rep - 3, 0, 100); return 'Someone swears they got a bad pie off you. Your name takes a knock.'; } },
    { id: 'quit', w: 1, need: s => s.staff.some(w => w.traits.includes('lazy')), f: s => { const w = s.staff.find(x => x.traits.includes('lazy')); s.staff = s.staff.filter(x => x !== w); return w.name + ' didn\u2019t turn up and won\u2019t be back.'; } },
  ],
};
B.goodChance = save => clamp(0.32 + 0.055 * save.skills.luck, 0, 0.88);
// hours away -> a list of what happened. Staff keep trading while you're gone.
B.away = (save, hours, r) => {
  const s = save, out = { hours, events: [], sold: 0, took: 0 };
  if (hours < 1) return out;
  // a helper keeps the stall open for up to 4 hours of what's in stock
  const working = s.staff.filter(w => !w.sick);
  if (s.stage > 0 && working.length) {
    let cap = Math.floor(Math.min(4, hours) * 6 * working.length);
    for (const id of s.pies) {
      const n = Math.min(cap, s.stock[id] || 0); if (!n) continue;
      cap -= n; s.stock[id] -= n; const v = n * B.priceOf(s, id); out.sold += n; out.took += v;
    }
    s.money += out.took;
  }
  let rolls = Math.min(5, Math.floor(hours / 4));
  if (!rolls && r() < hours / 4) rolls = 1;
  for (let i = 0; i < rolls; i++) {
    const good = r() < B.goodChance(s), list = B.AWAY[good ? 'good' : 'bad'].filter(e => !e.need || e.need(s));
    const e = pickW(r, list, x => x.w);
    out.events.push({ good, id: e.id, t: e.f(s, r) });
  }
  return out;
};

// ---------- moving up ----------
B.canMove = save => {
  const n = B.NEXT[save.stage]; if (!n) return null;
  return { ...n, ok: save.money >= n.money && save.rep >= n.rep && save.level >= n.level };
};
B.moveUp = save => {
  const c = B.canMove(save); if (!c || !c.ok) return false;
  save.money -= c.money; save.stage++; save.strikes = 0;
  return true;
};
B.buyUp = (save, id) => {
  const u = B.UPGRADES[id];
  if (save.ups[id] || u.stage > save.stage || save.money < u.cost) return false;
  save.money -= u.cost; save.ups[id] = 1; return true;
};
B.buyPie = (save, id) => {
  const p = B.PIES[id];
  if (save.pies.includes(id) || p.stage > save.stage || save.money < p.buy) return false;
  save.money -= p.buy; save.pies.push(id); save.bake[id] = 4; return true;
};
B.train = (save, k) => {
  if (save.sp < 1 || save.skills[k] >= B.SKILL_MAX) return false;
  save.sp--; save.skills[k]++; return true;
};

if (typeof module !== 'undefined') module.exports = B; else root.B = B;
})(this);
