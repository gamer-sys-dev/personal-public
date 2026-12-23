// Barrow to Mayor: after the election. The mayor's term (council decisions, the town budget, approval, re-election
// every six weeks), the Market Hall (mend it with council money, let pitches to traders, Nan's old pitch, the food
// festival) and the region (a regional office, six towns, branches with managers, Crustco's share) up to buying Crustco.
// Runs in node too (require('./mayor.js') gives B with everything added).
(function (root) {
'use strict';
const B = typeof module !== 'undefined' ? require('./street.js') : root.B;
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = v => Math.round(v * 100) / 100;

// ---------- the town ----------
B.newTown = () => ({ budget: 5000, approval: 60, termStart: 0, weeks: 0, decided: {}, flags: {}, hall: null, region: null, hist: [], terms: 1 });
B.fixTown = S => {
  if (S.street && S.street.mayor && !S.town) { S.town = B.newTown(); S.town.termStart = S.day; }
  if (B.fixSnap) B.fixSnap(S);
  const T = S.town; if (!T) return;
  T.decided = T.decided || {}; T.flags = T.flags || {}; T.hist = T.hist || [];
  if (T.hall) { T.hall.built = T.hall.built || {}; T.hall.paid = T.hall.paid || {}; T.hall.pos = T.hall.pos || [210, 900]; }
  if (T.region) for (const t of B.TOWNS) if (!T.region.towns[t.id]) T.region.towns[t.id] = B.newBranch(t);
};
B.isMayor = S => !!(S.street && S.street.mayor);
// what the town's choices do to the street's footfall
B.townFoot = S => {
  const T = S.town; if (!T) return 1;
  const sat = (S.day - 1) % 7 === 5;
  let f = 1 + (T.flags.bus ? 0.08 : 0) + (T.flags.parking && sat ? 0.15 : 0) - (T.flags.potholes ? 0.05 : 0);
  if (T.hall) f += 0.015 * B.hallLet(S) + 0.02 * T.hall.pitches.filter(p => p && p.quirk === 'crowd').length + (T.hall.built.hlights ? 0.04 : 0);
  if (T.hall && T.hall.fest === S.day) f += 0.6;
  if (S.forecast === 'snow' && !T.flags.grit) f -= 0.1;
  return f;
};

// ---------- the council: one decision a week ----------
// each option: t (what you say), fx (what it does), say ([who, line]). The first one is always the market hall.
const ap = (S, n) => { S.town.approval = clamp(S.town.approval + n, 0, 100); };
const bud = (S, n) => { S.town.budget = r2(S.town.budget + n); };
B.COUNCIL = [
  { id: 'market', t: 'The market hall', q: 'Pryce signed the market hall over to Crustco for a pound. The lease can be torn up, but Crustco will kick off.', opts: [
    { t: 'Give it back to the traders', fx: S => { ap(S, 10); bud(S, 3000); S.town.hall = B.newHall(); }, say: ['asha', 'The roof\u2019s shot and the floor\u2019s worse, but it\u2019s ours again, and there\u2019s a \u00a33,000 heritage grant to mend it. The door\u2019s off the Town Hall square.'] },
    { t: 'Let Crustco keep it, take their rent', fx: S => { ap(S, -15); bud(S, 5000); S.rep = clamp(S.rep - 10, 0, 100); }, say: ['nan', 'Your grandad\u2019s pitch was in that hall. I hope the money was worth it.'] },
  ] },
  { id: 'potholes', t: 'Potholes on the high street', q: 'The road\u2019s like the surface of the moon. Patching it properly costs \u00a31,500.', opts: [
    { t: 'Fix them properly', fx: S => { bud(S, -1500); ap(S, 5); }, say: ['asha', 'First time in ten years. People will notice.'] },
    { t: 'They\u2019ll do another year', fx: S => { ap(S, -4); S.town.flags.potholes = 1; }, say: ['frankie', 'Front page: MAYOR\u2019S POTHOLE SHAME. Sorry.'] },
  ] },
  { id: 'parking', t: 'Free parking on Saturdays', q: 'The traders want free parking on Saturdays. The car parks bring in \u00a3800 a month.', opts: [
    { t: 'Free on Saturdays', fx: S => { bud(S, -800); ap(S, 4); S.town.flags.parking = 1; }, say: ['asha', 'Saturdays will be heaving.'] },
    { t: 'Keep charging', fx: S => { bud(S, 800); ap(S, -2); }, say: ['nan', 'Sensible. Boring, but sensible.'] },
  ] },
  { id: 'bins', t: 'The bins', q: 'Weekly bin collections cost the town \u00a3600 more than fortnightly ones.', opts: [
    { t: 'Keep them weekly', fx: S => { bud(S, -600); ap(S, 3); }, say: ['nan', 'Good. Nobody likes a fox in the bins.'] },
    { t: 'Go fortnightly', fx: S => { bud(S, 600); ap(S, -5); }, say: ['frankie', 'Bin-gate. The letters page is on fire.'] },
  ] },
  { id: 'depot', t: 'A Crustco depot', q: 'Crustco want to build a distribution depot on the edge of town. Forty jobs, and they\u2019d pay well for the land.', opts: [
    { t: 'Take the money and the jobs', fx: S => { bud(S, 4000); ap(S, 2); S.town.flags.depot = 1; }, say: ['crane', 'A pleasure doing business, Mayor. Truly.'] },
    { t: 'Not in Kettlewick', fx: S => { ap(S, 3); S.rep = clamp(S.rep + 3, 0, 100); }, say: ['crane', 'You\u2019ll regret that. Nothing personal.'] },
  ] },
  { id: 'festival', t: 'A food festival', q: 'The traders want a Kettlewick food festival in the market hall. Setting it up costs \u00a32,000.', need: S => !!S.town.hall, opts: [
    { t: 'Back it', fx: S => { bud(S, -2000); ap(S, 3); S.town.flags.festival = 1; }, say: ['asha', 'There\u2019s a pad for it in the hall now. Hold one whenever the budget allows.'] },
    { t: 'Not this year', fx: S => { ap(S, -2); }, say: ['nan', 'Shame. I\u2019d have done a pie-eating contest.'] },
  ] },
  { id: 'library', t: 'The library', q: 'The library\u2019s roof needs \u00a32,500 or it shuts.', opts: [
    { t: 'Save the library', fx: S => { bud(S, -2500); ap(S, 8); }, say: ['nan', 'Your grandad taught himself to read in there. Proper job.'] },
    { t: 'Close it', fx: S => { bud(S, 1000); ap(S, -8); }, say: ['frankie', 'A town without a library. Bold.'] },
  ] },
  { id: 'bus', t: 'The bus into town', q: 'The bus company wants \u00a31,500 a year to keep the Sunday and evening buses running.', opts: [
    { t: 'Pay for the buses', fx: S => { bud(S, -1500); ap(S, 4); S.town.flags.bus = 1; }, say: ['asha', 'More people in town every day. The shops will feel it.'] },
    { t: 'Let them cut it', fx: S => { bud(S, 800); ap(S, -6); }, say: ['nan', 'How are the old folk meant to get in now?'] },
  ] },
  { id: 'statue', t: 'A statue of your grandad', q: 'The Gazette started a petition: a bronze of your grandad and his barrow, by the clock.', opts: [
    { t: 'Put it up', fx: S => { bud(S, -1500); ap(S, -1); S.rep = clamp(S.rep + 5, 0, 100); S.town.flags.statue = 1; }, say: ['nan', 'Oh, love. He\u2019d have hated it. I love it.'] },
    { t: 'A bench with a plaque instead', fx: S => { bud(S, -300); ap(S, 3); }, say: ['nan', 'That\u2019s more him. Somewhere to sit and eat a pie.'] },
  ] },
  { id: 'youth', t: 'The youth club', q: 'The youth club roof leaks. \u00a31,000 to fix it.', opts: [
    { t: 'Fix it', fx: S => { bud(S, -1000); ap(S, 5); }, say: ['asha', 'Kids off the street and out of the rain.'] },
    { t: 'Next year', fx: S => { ap(S, -3); }, say: ['frankie', 'The kids made a banner. It\u2019s quite rude.'] },
  ] },
  { id: 'grit', t: 'Gritting the roads', q: 'Grit for the winter costs \u00a3700. Without it, snow days empty the street.', opts: [
    { t: 'Buy the grit', fx: S => { bud(S, -700); ap(S, 2); S.town.flags.grit = 1; }, say: ['nan', 'Nobody broke a hip on my watch.'] },
    { t: 'Risk it', fx: S => { ap(S, -1); }, say: ['asha', 'Let\u2019s hope it\u2019s a mild one.'] },
  ] },
  { id: 'rates', t: 'Business rates', q: 'The small shops want their business rates cut. It costs the town \u00a3300 a week.', opts: [
    { t: 'Cut them', fx: S => { ap(S, 5); S.town.flags.rates = 1; }, say: ['asha', 'Every trader in town just raised a glass to you.'] },
    { t: 'Keep them', fx: S => { ap(S, -2); }, say: ['nan', 'Fair\u2019s fair, I suppose.'] },
  ] },
  { id: 'twin', t: 'Twinning', q: 'A town in France wants to twin with Kettlewick. The visit costs \u00a3900.', opts: [
    { t: 'Bonjour', fx: S => { bud(S, -900); ap(S, 2); B.addMod(S, 'street', 1.2, 4, 'French visitors'); }, say: ['nan', 'They loved the pies. One of them proposed to me.'] },
    { t: 'Non', fx: S => { }, say: ['frankie', 'Diplomatic incident narrowly avoided.'] },
  ] },
];
B.CDEC = {}; for (const c of B.COUNCIL) B.CDEC[c.id] = c;
B.nextDecision = (S, r) => {
  const T = S.town; if (!T.decided.market) return 'market';
  const left = B.COUNCIL.filter(c => !T.decided[c.id] && (!c.need || c.need(S)));
  const urgent = left.find(c => c.id === 'dark' || c.id === 'riders'); if (urgent) return urgent.id;
  return left.length ? left[Math.floor(r() * left.length)].id : null;
};
B.decide = (S, id, i) => { const c = B.CDEC[id], o = c.opts[i] || c.opts[0]; o.fx(S); S.town.decided[id] = i + 1; S.town.hist.unshift({ d: S.day, t: c.t + ': ' + o.t }); return o; };

// the week, for the town: rates in, upkeep out, approval drifts, the vote every six weeks, a decision, the region
B.RATE = 120; B.UPKEEP = 500; B.TERM = 6;
B.townWeek = (S, r, w) => {
  const T = S.town, mayor = B.isMayor(S);
  if (mayor) {
    const occupied = S.street ? B.UNITS.filter(u => S.street.units[u.id].owner !== 'empty').length : 0;
    const hallRent = T.hall ? T.hall.pitches.reduce((a, p) => a + (p && !(p.quirk === 'late' && r() < 0.3) ? p.rent : 0), 0) : 0;
    const rates = B.RATE * occupied - (T.flags.rates ? 300 : 0);
    T.budget = r2(T.budget + rates + hallRent - B.UPKEEP);
    w.town = { rates, hallRent, upkeep: B.UPKEEP, budget: T.budget, fees: T.wkFees || 0, jobs: T.wkJobs || 0, cut: T.flags.rates ? 300 : 0 }; T.wkFees = 0; T.wkJobs = 0;
    T.approval = clamp(T.approval + (50 - T.approval) * 0.12 + (T.hall ? B.hallLet(S) * 0.15 : 0) + (T.budget < 0 ? -3 : 0) + (r() - 0.55) * 4, 0, 100);
    T.weeks++;
    if (T.weeks % B.TERM === 0) {
      const drag = B.pryceDrag ? B.pryceDrag(S) : 0;
      const share = clamp(Math.round(T.approval + (r() - 0.5) * 10 + S.skills.luck * 0.4 - drag), 5, 95);
      w.reelect = { share, won: share > 50, drag };
      // Pryce's comeback ends at the vote either way; he tries again later
      if (T.pryce && T.pryce.on) { T.pryce.on = 0; T.pryce.next = T.weeks + 12; if (share > 50) w.pryceBeat = 1; }
      if (share > 50) T.terms++;
      else { S.street.mayor = false; S.street.retry = S.day + 14; T.out = S.day; }
    }
    if (B.isMayor(S)) w.council = B.nextDecision(S, r);
  }
};

// ---------- the Market Hall ----------
B.HW = 420; B.HH = 1000;
B.HALL_DOOR = [26, 410];           // on the Town Hall square
B.HALL_EXIT = [210, 950];
B.PITCHES = [];
for (const y of [240, 380, 520, 660, 800]) { B.PITCHES.push([90, y]); B.PITCHES.push([330, y]); }
B.NAN_PITCH = [210, 160];
B.newHall = () => ({ built: {}, paid: {}, pitches: B.PITCHES.map(() => null), pos: [210, 900], nan: 0, pile: 0, fest: 0, festNext: 0, t: 0 });
B.hallLet = S => S.town && S.town.hall ? S.town.hall.pitches.filter(Boolean).length : 0;
B.HPADS = [
  { id: 'roof', name: 'Mend the roof', desc: 'Nobody will trade under a leaking roof', cost: 3000, at: [210, 860], icon: 'shop', town: 1 },
  { id: 'hlights', name: 'Lights and heating', desc: 'Busier hall, busier street', cost: 2000, at: [100, 900], icon: 'bell', town: 1, after: ['roof'] },
  { id: 'floor', name: 'A new floor', desc: 'Approval +4', cost: 2500, at: [320, 900], icon: 'board', town: 1, after: ['roof'], approval: 4 },
  { id: 'tables', name: 'Tables down the middle', desc: 'Approval +3, people stay longer', cost: 1500, at: [210, 600], icon: 'cup', town: 1, after: ['floor'], approval: 3 },
  { id: 'nanpitch', name: 'Nan\u2019s old pitch', desc: 'Nan comes out of retirement. Pies, your money', cost: 800, at: [210, 220], icon: 'stall', after: ['roof'] },
  { id: 'fest', name: 'Hold the food festival', desc: 'Tomorrow: the street 60% busier, approval +5', cost: 1500, at: [210, 420], icon: 'civic', town: 1, kind: 'fest' },
];
B.TRADERS = [
  ['Gloria\u2019s Flowers', 'Flowers', '#d86aa0'], ['Big Dave\u2019s Fish', 'Fishmonger', '#3a7ab0'], ['Patel\u2019s Spices', 'Spices', '#d0702a'], ['The Cheese Board', 'Cheese', '#e0b040'],
  ['Bert\u2019s Bikes', 'Bike repairs', '#4a8a4a'], ['Vinyl Vic', 'Records', '#3a3a4a'], ['Hot Doughnuts', 'Doughnuts', '#c05a3a'], ['Kettlewick Honey', 'Honey', '#d8a020'],
  ['The Veg Box', 'Fruit and veg', '#5aa03a'], ['Second Chance Books', 'Books', '#7a5a3a'], ['Sole Man', 'Shoe repairs', '#5a4a6a'], ['Sweet Memories', 'Sweets', '#e06a8a'],
  ['Mrs Kowalski\u2019s Deli', 'Deli', '#9a3a2a'], ['The Plant Pot', 'Plants', '#2e7d5a'], ['Kev\u2019s Keys', 'Keys cut', '#8a8a8a'], ['The Toy Box', 'Toys', '#4a6ad0'],
];
B.QUIRKS = { crowd: 'Draws a crowd: the street\u2019s a bit busier', late: 'Pays late now and then', local: 'Local favourite: approval +2 when they move in' };
B.traderOffers = (S, r) => {
  const used = new Set(S.town.hall.pitches.filter(Boolean).map(p => p.name)), pool = B.TRADERS.filter(t => !used.has(t[0])), out = [];
  for (let i = 0; i < 3 && pool.length; i++) { const t = pool.splice(Math.floor(r() * pool.length), 1)[0], q = ['crowd', 'late', 'local'][Math.floor(r() * 3)];
    out.push({ name: t[0], kind: t[1], col: t[2], quirk: q, rent: Math.round((60 + r() * 70) * (q === 'late' ? 1.3 : q === 'crowd' ? 0.85 : 1)) }); }
  return out;
};
B.letPitch = (S, i, t) => { S.town.hall.pitches[i] = t; if (t.quirk === 'local') ap(S, 2); ap(S, 1); };
B.hPadShown = (S, p) => { const H = S.town.hall; if (p.after && !p.after.every(a => H.built[a])) return false; if (p.id === 'nanpitch') return !H.nan; if (p.kind === 'fest') return !!S.town.flags.festival && H.built.roof && S.day >= (H.festNext || 0) && H.fest !== S.day + 1 && B.isMayor(S); return !H.built[p.id]; };
// town pads pay from the council budget, not your bank (only while you're mayor)
B.hPadLock = (S, p) => p.town && !B.isMayor(S) ? 'Mayor only' : '';
B.stepHall = (S, dt, ev) => {
  const H = S.town && S.town.hall; if (!H || !H.nan) return;
  const h = B.hour(S); const rate = 0.3 * (h >= 11.5 && h < 14 ? 1.5 : 1) * (H.fest === S.day ? 2 : 1) * (B.isMarketDay && B.isMarketDay(S) ? 2 : 1) * (1 + 0.015 * B.hallLet(S));
  H.t += rate * dt; while (H.t >= 1) { H.t -= 1; const n = r2(3 * (0.9 + Math.random() * 0.4)); H.pile = r2(H.pile + n); S.today.take += n; S.week.take += n; S.today.sold++; S.week.sold++; S.total += n; S.sold++; ev.push({ t: 'nansale', n }); }
};
B.hallPlayer = (S, dt, mv, ev) => {
  const H = S.town.hall, P = H.pos, sp = B.speed(S);
  if (mv) { P[0] = clamp(P[0] + mv[0] * sp * dt, 14, B.HW - 14); P[1] = clamp(P[1] + mv[1] * sp * dt, 110, B.HH - 14); if (Math.abs(mv[0]) > 0.1) S.face = mv[0] < 0 ? -1 : 1; }
  S.tick = (S.tick || 0) + dt; if (S.tick < 0.09) return; const tk = S.tick; S.tick = 0;
  const prev = S.dwell; S.dwell = null;
  const wait = (id, need, x, y) => { const d = prev && prev.id === id ? prev : { id, t: 0, need, x, y }; d.t += tk; S.dwell = d; return d.t >= need; };
  if (near(P, ...B.HALL_EXIT, 26)) { if (!wait('exit', 0.8, ...B.HALL_EXIT)) return; S.dwell = null; ev.push({ t: 'drive', to: 'street', from: 'hall' }); return; }
  if (H.nan && H.pile > 0 && near(P, B.NAN_PITCH[0], B.NAN_PITCH[1] + 30, 24)) { const n = Math.min(H.pile, Math.max(1, Math.ceil(H.pile / 5))); H.pile = r2(H.pile - n); const tin = Math.min(B.tinShort(S), r2(n * S.aside)); S.pot = r2(S.pot + tin); S.bank = r2(S.bank + n - tin); ev.push({ t: 'coins', n, tin }); return; }
  if (H.built.roof && B.isMayor(S)) for (let i = 0; i < B.PITCHES.length; i++) if (!H.pitches[i] && near(P, ...B.PITCHES[i], 26)) { if (!wait('pitch' + i, 1, ...B.PITCHES[i])) return; S.dwell = null; H.lock = i; ev.push({ t: 'pitch', i }); return; }
  if (B.jobHere && (B.jobHere(S, 'hall', P, ev, wait) || B.contestHere(S, P, ev, wait))) return;
  if (H.lock != null && !near(P, ...B.PITCHES[H.lock], 34)) H.lock = null;
  if (H.padLock) { const lp = B.HPADS.find(p => p.id === H.padLock); if (!lp || !near(P, ...lp.at, 30)) H.padLock = null; }
  for (const p of B.HPADS) if (B.hPadShown(S, p) && near(P, ...p.at, 24) && H.padLock !== p.id) {
    const lock = B.hPadLock(S, p); if (lock) { ev.push({ t: 'slocked', lock, x: p.at[0], y: p.at[1] }); return; }
    const purse = p.town ? S.town.budget : S.bank;
    if (purse < 0.01) { ev.push({ t: 'broke', x: p.at[0], y: p.at[1], town: p.town }); return; }
    if (!wait('h:' + p.id, B.DWELL.pad, ...p.at)) return;
    const need = p.cost - (H.paid[p.id] || 0), n = Math.min(need, purse, Math.max(1, Math.ceil(p.cost / 16)));
    if (p.town) S.town.budget = r2(S.town.budget - n); else S.bank = r2(S.bank - n);
    H.paid[p.id] = (H.paid[p.id] || 0) + n; ev.push({ t: 'pay', n, x: p.at[0], y: p.at[1] });
    if (H.paid[p.id] >= p.cost - 0.001) {
      H.paid[p.id] = 0; H.padLock = p.id;
      if (p.kind === 'fest') { H.fest = S.day + 1; H.festNext = S.day + 14; ap(S, 5); }
      else if (p.id === 'nanpitch') H.nan = 1;
      else H.built[p.id] = 1;
      if (p.approval) ap(S, p.approval);
      ev.push({ t: 'hbuilt', id: p.id, name: p.name, x: p.at[0], y: p.at[1] });
    }
    return;
  }
};
B.hallDoor = (S, ev, wait) => {
  if (!S.town || !S.town.hall || !near(S.street.pos, ...B.HALL_DOOR, 26)) return false;
  if (!wait('hall', 0.8, ...B.HALL_DOOR)) return true;
  S.dwell = null; ev.push({ t: 'drive', to: 'hall' }); return true;
};
// the mayor's office: the Town Hall steps
B.OFFICE = [210, 405];
B.officeDoor = (S, ev, wait) => {
  if (!B.isMayor(S) || !near(S.street.pos, ...B.OFFICE, 22)) return false;
  if (S.street.offLock) return true;
  if (!wait('office', 0.8, ...B.OFFICE)) return true;
  S.dwell = null; S.street.offLock = 1; ev.push({ t: 'office' }); return true;
};

// ---------- the region ----------
B.TOWNS = [
  { id: 'baxby', name: 'Baxby', size: 0.8, x: 70, y: 70, crust: 55, cost: 9000 },
  { id: 'mossgate', name: 'Mossgate', size: 0.9, x: 250, y: 50, crust: 60, cost: 10000 },
  { id: 'swale', name: 'Lower Swale', size: 0.7, x: 300, y: 170, crust: 50, cost: 8000 },
  { id: 'thornley', name: 'Thornley', size: 1.2, x: 60, y: 230, crust: 65, cost: 13000 },
  { id: 'hebburn', name: 'Hebburn Bridge', size: 1.4, x: 290, y: 290, crust: 70, cost: 16000 },
  { id: 'castle', name: 'Castleton Moor', size: 1.7, x: 150, y: 340, crust: 75, cost: 20000 },
];
B.HOME = { x: 170, y: 170 };
B.TOWN = {}; for (const t of B.TOWNS) B.TOWN[t.id] = t;
B.newBranch = t => ({ lv: 0, you: 0, crust: t.crust, push: 0, mgr: null, take: 0 });
B.newRegion = () => { const towns = {}; for (const t of B.TOWNS) towns[t.id] = B.newBranch(t); return { towns }; };
B.BRANCH = ['Open a branch', 'A bigger shop', 'A flagship'];
B.branchCost = (t, lv) => Math.round(t.cost * 0.7 * [1, 1.3, 2][lv] / 100) * 100;
B.branchRent = (t, lv) => Math.round(250 * t.size * lv);
B.PUSH_COST = 2000;
B.REGION_GRADE = 2.6;
B.regionCosts = S => S.town && S.town.region ? Object.values(S.town.region.towns).reduce((a, b) => a + (b.mgr ? Math.round(b.mgr.base * B.REGION_GRADE * 1.5) : 0), 0) : 0;
// how far your share can climb in a town: branch size, marketing, manager, your name
B.shareTarget = (S, t, b) => {
  if (!b.lv || !b.mgr) return 0;
  const style = b.mgr.mgr === 'driver' ? 6 : b.mgr.mgr === 'sharp' ? 4 : 2;
  return clamp(12 + b.lv * 14 + b.push + style + (S.rep - 50) * 0.2 - t.size * 4 - (b.snap || 0) * 0.4 + (S.street && S.street.built.app ? 5 : 0) + (S.plant && S.plant.built.evans ? 4 : 0), 0, 90);
};
B.regionWeek = (S, r, w) => {
  const R = S.town.region, out = { income: 0, rent: 0, towns: [] };
  for (const t of B.TOWNS) {
    const b = R.towns[t.id];
    if (b.lv && b.mgr) {
      const tgt = B.shareTarget(S, t, b);
      b.you = clamp(b.you + (tgt - b.you) * 0.5, 0, 95);
      const take = Math.round(t.size * b.you * 90 * (B.plantRegion ? B.plantRegion(S) : 1)), rent = B.branchRent(t, b.lv);
      b.take = take; out.income += take; out.rent += rent;
      if (b.you > b.crust && !b.ahead) { b.ahead = 1; out.towns.push(t.name); }
    } else if (b.lv && !b.mgr) b.you = Math.max(0, b.you - 3);
    b.push = Math.round(b.push * 0.75);
    // Crustco lose what you win, and fight back for a while where you're close
    if (b.lv && Math.abs(b.you - b.crust) < 10 && r() < 0.3 && !S.crustSold) { b.fight = (b.fight || 0) + 8; out.fight = t.name; }
    b.fight = Math.round((b.fight || 0) * 0.6);
    b.crust = S.crustSold ? 0 : clamp(t.crust - b.you * 0.9 + b.fight, 4, 90);
    if (b.you <= b.crust) b.ahead = 0;
  }
  const net = out.income - out.rent;
  S.bank = r2(S.bank + net); S.week.take += out.income;
  w.region = out;
};
B.ahead = S => S.town && S.town.region ? B.TOWNS.filter(t => { const b = S.town.region.towns[t.id]; return b.lv && b.you > b.crust; }).length : 0;
B.CRUSTCO_PRICE = 60000;
// buying Crustco: their street units come to you empty and cheap, their towns are yours
B.buyCrustco = S => {
  if (B.newPlant && !S.plant) S.plant = B.newPlant();
  S.bank = r2(S.bank - B.CRUSTCO_PRICE); S.crustSold = 1; S.crustDay = S.day;
  if (S.street) for (const u of B.UNITS) { const U = S.street.units[u.id]; if (U.owner === 'crustco') { U.owner = 'empty'; U.price = Math.round(u.cost * 0.4); U.bid = 0; } }
  if (S.town.region) for (const t of B.TOWNS) { const b = S.town.region.towns[t.id]; b.crust = 0; }
};
// the regional office: a pad in the car park, then a door to the map
B.OFFICE_PAD = { id: 'office', name: 'A regional office', desc: 'Branches in the towns around', cost: 12000, at: [80, 1535], icon: 'shop', kind: 'office' };
B.SPADS.push(B.OFFICE_PAD); B.SPAD.office = B.OFFICE_PAD;
B.regionDoor = (S, ev, wait) => {
  if (!S.town || !S.town.region || !near(S.street.pos, ...B.OFFICE_PAD.at, 24)) return false;
  if (S.street.regLock) return true;
  if (!wait('region', 0.8, ...B.OFFICE_PAD.at)) return true;
  S.dwell = null; S.street.regLock = 1; ev.push({ t: 'region' }); return true;
};

if (typeof module !== 'undefined') module.exports = B;
})(this);
