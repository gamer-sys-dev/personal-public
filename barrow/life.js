// Barrow to Mayor: Kettlewick life, for a mayor. Town jobs on the walkabout (litter, potholes, a lost dog), Saturday
// market day in the hall, Nan's contests (pie-eating, the bake-off), council scandals that can come back to bite, and
// Pryce's comeback campaign. Runs in node too (require('./life.js') loads everything).
(function (root) {
'use strict';
const B = typeof module !== 'undefined' ? require('./plant.js') : root.B;
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const near = (p, x, y, r) => d2(p[0], p[1], x, y) < r * r;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ap = (S, n) => { S.town.approval = clamp(S.town.approval + n, 0, 100); };
const pw = (S, n) => { const P = S.town.pryce; if (P && P.on) P.power = clamp(P.power + n, 0, 40); };

B.isSat = S => (S.day - 1) % 7 === 5;
B.isMarketDay = S => B.isSat(S) && !!(S.town && S.town.hall && S.town.hall.built.roof && B.isMayor(S));
B.fixLife = S => { const T = S.town; if (!T) return; T.jobs = T.jobs || []; T.later = T.later || []; T.scand = T.scand || {}; T.pryce = T.pryce || { on: 0, power: 0, done: 0 }; S.trophies = S.trophies || 0; };

// ---------- town jobs: the mayor's walkabout ----------
B.JOBK = {
  litter: { name: 'Litter', cost: 0, appr: 0.2, t: 1.2, col: '#c9c0a0' },
  graffiti: { name: 'Graffiti', cost: 60, appr: 0.3, t: 1.6, col: '#d04a8a' },
  pothole: { name: 'A pothole', cost: 120, appr: 0.4, t: 1.6, col: '#3a3a3a' },
  dog: { name: 'A lost dog', cost: 0, appr: 0.4, rep: 1, t: 1.2, col: '#b08a5a' },
  flytip: { name: 'Fly-tipping', cost: 80, appr: 0.3, t: 1.6, col: '#7a6a5a' },
  bin: { name: 'An overflowing bin', cost: 30, appr: 0.2, t: 1.2, col: '#3a7a4a' },
  hand: { name: 'Someone needs a hand', cost: 0, appr: 0.3, t: 1.2, col: '#8f4f7f' },
  busker: { name: 'A busker with no licence', cost: 0, appr: 0.2, t: 1.2, col: '#c9a227' },
  // market day, in the hall
  spill: { name: 'A spilt tray of tea', cost: 0, appr: 0.2, t: 1.2, col: '#a07a4a' },
  child: { name: 'A lost child', cost: 0, appr: 0.5, rep: 1, t: 1.4, col: '#4a8ac0' },
  row: { name: 'Two traders arguing', cost: 0, appr: 0.3, t: 1.6, col: '#c0392b' },
  queue: { name: 'A queue blocking the door', cost: 0, appr: 0.2, t: 1.2, col: '#5a5a8a' },
};
B.JOB_SPOTS = {
  square: { at: [[120, 420], [300, 420], [210, 500], [30, 590], [390, 590]], k: ['litter', 'graffiti', 'hand', 'busker', 'bin'] },
  pave: { at: [[150, 800], [270, 800], [150, 1000], [270, 1000], [150, 1200], [270, 1200]], k: ['litter', 'dog', 'bin', 'hand', 'graffiti'] },
  road: { at: [[210, 650], [210, 850], [210, 1050], [210, 1250]], k: ['pothole'] },
  park: { at: [[150, 1440], [390, 1430]], k: ['flytip', 'litter', 'dog'] },
  hall: { at: [[210, 300], [210, 700], [120, 600], [300, 600], [210, 760]], k: ['spill', 'child', 'row', 'queue', 'litter'] },
};
B.spawnJob = (S, r, area) => {
  const A = B.JOB_SPOTS[area], T = S.town, free = A.at.filter(a => !T.jobs.some(j => j.at[0] === a[0] && j.at[1] === a[1]));
  if (!free.length) return null;
  const j = { k: A.k[Math.floor(r() * A.k.length)], at: free[Math.floor(r() * free.length)].slice(), where: area === 'hall' ? 'hall' : 'street', age: 0 };
  T.jobs.push(j); return j;
};
B.lifeDay = (S, r, out) => {
  const T = S.town; if (!T || !B.isMayor(S)) return;
  B.fixLife(S);
  // jobs left lying cost a little; two days and they're gone
  let left = 0;
  for (const j of T.jobs) { j.age++; left++; }
  if (left) { ap(S, -0.01 * left); pw(S, 0.03 * left); }
  T.jobs = T.jobs.filter(j => j.age < 2 && j.where === 'street');
  const n = 2 + (r() < 0.5 ? 1 : 0);
  for (let i = 0; i < n && T.jobs.length < 5; i++) B.spawnJob(S, r, ['square', 'pave', 'pave', 'road', 'park'][Math.floor(r() * 5)]);
  // tomorrow is market day: the hall fills up
  if (S.day % 7 === 5 && T.hall && T.hall.built.roof) for (let i = 0; i < 3; i++) B.spawnJob(S, r, 'hall');
  // market day: every trader pays a stall fee on top of the rent
  if (B.isMarketDay(S)) { const fee = 25 * B.hallLet(S); T.budget += fee; T.wkFees = (T.wkFees || 0) + fee; }
  out.life = { left };
};
// stand on a job to sort it
B.jobHere = (S, where, P, ev, wait) => {
  const T = S.town; if (!T || !T.jobs || !B.isMayor(S)) return false;
  for (const j of T.jobs) if (j.where === where && near(P, ...j.at, 22)) {
    const K = B.JOBK[j.k];
    if (K.cost && T.budget < K.cost) { ev.push({ t: 'broke', town: 1, x: j.at[0], y: j.at[1] }); return true; }
    if (!wait('job:' + j.at.join(','), K.t, ...j.at)) return true;
    S.dwell = null; T.budget -= K.cost; T.wkJobs = (T.wkJobs || 0) + K.cost; ap(S, K.appr); pw(S, -0.2); if (K.rep) S.rep = clamp(S.rep + K.rep, 0, 100);
    T.jobs = T.jobs.filter(x => x !== j); T.sorted = (T.sorted || 0) + 1;
    ev.push({ t: 'tjob', k: j.k, name: K.name, appr: K.appr, cost: K.cost, x: j.at[0], y: j.at[1] }); return true;
  }
  return false;
};

// ---------- contests: Saturdays and festival days ----------
B.JUDGES = [
  { name: 'Mrs Pemberton', likes: 'apple', tech: 'butter', hint: 'Mrs Pemberton is judging. She has a terrible sweet tooth and says shop pastry is \u201cmean with the butter\u201d.' },
  { name: 'Chef Ronnie Blake', likes: 'steak', tech: 'gravy', hint: 'Chef Ronnie Blake is judging. He wants meat, and he says nothing is worse than a dry pie.' },
  { name: 'The vicar', likes: 'cheese', tech: 'blind', hint: 'The vicar is judging. He doesn\u2019t eat meat, and he calls a soggy bottom \u201ca sin\u201d.' },
  { name: 'Big Dave', likes: 'potato', tech: 'gravy', hint: 'Big Dave from the fish stall is judging. He wants something that fills him up, swimming in gravy.' },
  { name: 'Councillor Asha Begum', likes: 'chicken', tech: 'blind', hint: 'Asha is judging. She loves a chicken pie, and she\u2019s fussy about a crisp base.' },
];
B.TECHS = { butter: 'Extra butter in the pastry', blind: 'Blind bake the base', gravy: 'Grandad\u2019s gravy' };
B.judgeOf = S => B.JUDGES[Math.floor(S.day / 7) % B.JUDGES.length];
B.CPADS = [
  { id: 'pieeat', name: 'The pie-eating contest', at: [120, 460], icon: 'hand' },
  { id: 'bakeoff', name: 'The bake-off', at: [300, 460], icon: 'oven' },
];
B.contestsToday = S => {
  const H = S.town && S.town.hall; if (!H || !H.built.roof) return [];
  const fest = H.fest === S.day, sat = B.isMarketDay(S);
  if (!fest && !sat) return [];
  const out = fest ? ['pieeat', 'bakeoff'] : [Math.floor(S.day / 7) % 2 ? 'bakeoff' : 'pieeat'];
  return out.filter(id => !(H.cdone && H.cdone[id] === S.day));
};
B.contestHere = (S, P, ev, wait) => {
  const H = S.town.hall;
  if (H.clock && !B.CPADS.some(c => c.id === H.clock && near(P, ...c.at, 34))) H.clock = null;
  for (const id of B.contestsToday(S)) { const c = B.CPADS.find(x => x.id === id);
    if (near(P, ...c.at, 24) && H.clock !== id) { if (!wait('c:' + id, 1, ...c.at)) return true; S.dwell = null; H.clock = id; ev.push({ t: 'contest', id }); return true; } }
  return false;
};
B.contestDone = (S, id) => { const H = S.town.hall; H.cdone = H.cdone || {}; H.cdone[id] = S.day; };
B.pieRival = S => S.town.pryce && S.town.pryce.on ? 'Mr Pryce' : 'Big Dave';
B.pieTarget = S => Math.min(62, 34 + 3 * (S.town.hall.pieWins || 0));
B.pieResult = (S, taps) => {
  const H = S.town.hall, win = taps > B.pieTarget(S);
  if (win) { H.pieWins = (H.pieWins || 0) + 1; ap(S, 3); S.rep = clamp(S.rep + 2, 0, 100); pw(S, -3); S.trophies++; }
  else ap(S, 1);
  B.contestDone(S, 'pieeat'); return win;
};
B.bakeScore = (S, r, pie, tech) => {
  const J = B.judgeOf(S);
  const you = Math.round(30 + S.skills.baking * 6 + S.skills.luck * 2 + r() * 25 + (pie === J.likes ? 25 : 0) + (tech === J.tech ? 15 : 0));
  const field = [['You', you], ['Gloria (flowers)', Math.round(58 + r() * 20)], ['Mrs Kowalski (deli)', Math.round(52 + r() * 26)]].sort((a, b) => b[1] - a[1]);
  const place = field.findIndex(f => f[0] === 'You') + 1;
  if (place === 1) { ap(S, 3); S.rep = clamp(S.rep + 4, 0, 100); B.addMod(S, 'street', 1.15, 3, 'Bake-off winners'); pw(S, -3); S.trophies++; }
  else if (place === 2) ap(S, 1);
  B.contestDone(S, 'bakeoff');
  return { field, place, judge: J, liked: pie === J.likes, tech: tech === J.tech };
};

// ---------- council scandals ----------
// each: what happened, two choices, and for some a chance it comes back later (bite)
B.SCANDALS = [
  { id: 'hottub', t: 'Councillor Hobbs has been claiming for a hot tub on expenses.', opts: [
    { t: 'Sack him in public', fx: S => ap(S, 3), say: ['frankie', 'HOT TUB HOBBS GETS THE PUSH. My best headline in years.'] },
    { t: 'Have a quiet word', fx: S => {}, later: 0.5, say: ['asha', 'Quiet words have a way of getting loud.'] },
  ], bite: { t: 'The Gazette found out about the hot tub. And that you knew.', fx: S => ap(S, -8) } },
  { id: 'cousin', t: 'The new bin contract went to a firm run by your cousin Darren. People have noticed.', opts: [
    { t: 'Put it out to tender again', fx: S => { S.town.budget -= 800; ap(S, 2); }, say: ['nan', 'Darren will sulk. Darren always sulks.'] },
    { t: 'He\u2019s the cheapest, it stays', fx: S => {}, later: 0.4, say: ['frankie', 'I\u2019ll be keeping an eye on Darren\u2019s bins.'] },
  ], bite: { t: 'Darren\u2019s firm missed the bins for a fortnight. Everyone knows whose cousin he is.', fx: S => ap(S, -6) } },
  { id: 'pigeons', t: 'Pigeons have got into the Town Hall. The council chamber is not a nice place to be.', opts: [
    { t: 'Hire a hawk (\u00a3400)', fx: S => { S.town.budget -= 400; ap(S, 2); }, say: ['asha', 'The hawk is called Kevin. Kevin is now the most popular person in the building.'] },
    { t: 'Open a window and hope', fx: S => ap(S, -2), say: ['nan', 'Mind your head in there, love.'] },
  ] },
  { id: 'flood', t: 'The river\u2019s rising and there\u2019s heavy rain on the way.', opts: [
    { t: 'Sandbags on every street (\u00a31,200)', fx: S => { S.town.budget -= 1200; ap(S, 4); }, say: ['asha', 'Kettlewick stayed dry. Hebburn Bridge didn\u2019t.'] },
    { t: 'It\u2019ll miss us', fx: S => {}, later: 0.5, say: ['nan', 'Your grandad said that in 1976.'] },
  ], bite: { t: 'The river came up over the high street. Shops shut for days.', fx: S => { ap(S, -8); B.addMod(S, 'street', 0.7, 3, 'The flood'); } } },
  { id: 'warden', t: 'A traffic warden has ticketed the vicar\u2019s car outside his own church. During a funeral.', opts: [
    { t: 'Cancel it and apologise', fx: S => ap(S, 2), say: ['frankie', 'The vicar says he forgives you. He forgives everyone, to be fair.'] },
    { t: 'Rules are rules', fx: S => { S.town.budget += 300; ap(S, -3); }, say: ['nan', 'You\u2019ll be wanting your own funeral round here, then.'] },
  ] },
  { id: 'leak', t: 'Pryce has leaked the council accounts. He says you spent \u00a3900 on \u201cpies for meetings\u201d.', opts: [
    { t: 'Publish every receipt', fx: S => ap(S, 2), say: ['frankie', 'It was \u00a39. Pryce can\u2019t read a spreadsheet.'] },
    { t: 'Say nothing', fx: S => ap(S, -3), say: ['asha', 'Silence looks like guilt, Mayor.'] },
  ] },
  { id: 'interview', t: 'Frankie wants a long interview about your first year as mayor.', opts: [
    { t: 'Do it, honestly', fx: S => ap(S, S.rep >= 70 ? 4 : -2), say: ['frankie', 'Good copy, that. People like you more than they let on.'] },
    { t: 'No comment', fx: S => ap(S, -1), say: ['frankie', 'Suit yourself. I\u2019ll write it anyway.'] },
  ] },
  { id: 'festlate', t: 'The fair booked for the summer has pulled out. It\u2019s that or nothing for the kids.', opts: [
    { t: 'Pay for a new one (\u00a31,000)', fx: S => { S.town.budget -= 1000; ap(S, 4); }, say: ['nan', 'I went on the waltzers. Never again.'] },
    { t: 'Not this year', fx: S => ap(S, -3), say: ['frankie', 'The kids have made a banner. It\u2019s ruder than last time.'] },
  ] },
  { id: 'chain', t: 'The mayor\u2019s chain has gone missing from the Town Hall.', opts: [
    { t: 'Call the police', fx: S => {}, later: 0.6, say: ['asha', 'They\u2019re on it. Well, one of them is. Part time.'] },
    { t: 'Ask Nan', fx: S => ap(S, 1), say: ['nan', 'I took it to be polished, you daft thing. It\u2019s on the sideboard.'] },
  ], bite: { t: 'The chain turned up in Pryce\u2019s garage. He says he \u201cfound it\u201d.', fx: S => { ap(S, 3); pw(S, -6); } } },
];
B.SCAND = {}; for (const c of B.SCANDALS) B.SCAND[c.id] = c;
B.scandal = (S, id, i) => {
  const c = B.SCAND[id], o = c.opts[i] || c.opts[0], T = S.town;
  o.fx(S); T.scand[id] = i + 1;
  if (o.later && c.bite) T.later.push({ id, wk: T.weeks + 1 + (S.day % 2), p: o.later });
  T.hist.unshift({ d: S.day, t: 'Scandal: ' + o.t });
  return o;
};

// ---------- Pryce's comeback ----------
B.PRYCE_MOVES = [
  [3, S => { pw(S, 3); return { t: 'Pryce held a rally on the Town Hall steps.', fx: 'Kettlewick First had more people than you\u2019d like.' }; }],
  [2, S => { pw(S, 2); return { t: 'Pryce has leafleted every house in Kettlewick.', fx: '\u201cBring back common sense.\u201d Whatever that means.' }; }],
  [2, S => { ap(S, -2); return { t: 'Pryce has been telling the Gazette the town\u2019s going to the dogs.', fx: 'Approval down 2.' }; }],
  [1.5, S => { ap(S, -1); pw(S, 2); return { t: 'Pryce started a petition against \u201cthe mayor\u2019s pie empire\u201d.', fx: 'It\u2019s got 400 names. Some of them are real.' }; }],
];
// the week, after townWeek: late bites, a scandal, Pryce
B.lifeWeek = (S, r, w) => {
  const T = S.town; if (!T) return; B.fixLife(S);
  if (!B.isMayor(S)) return;
  // people get used to a good mayor: high approval drifts back a little
  if (T.approval > 70) ap(S, -(T.approval - 70) * 0.15);
  // things that come back to bite
  const due = T.later.filter(l => l.wk <= T.weeks); T.later = T.later.filter(l => l.wk > T.weeks);
  for (const l of due) if (r() < l.p) { const b = B.SCAND[l.id].bite; b.fx(S); (w.bites = w.bites || []).push(b.t); }
  // Pryce starts his comeback once you've had a term, or nine weeks in
  const P = T.pryce;
  if (!P.on && T.weeks >= (P.next || 9) && !w.reelect) { P.on = 1; P.power = 8; P.runs = (P.runs || 0) + 1; w.pryceStart = P.runs; }
  else if (P.on) {
    const tot = B.PRYCE_MOVES.reduce((a, m) => a + m[0], 0); let x = r() * tot;
    for (const m of B.PRYCE_MOVES) { x -= m[0]; if (x < 0) { w.pryce = m[1](S); break; } }
    if (T.weeks % B.TERM === B.TERM - 1) w.debate = 1;
  }
  // a scandal, most weeks that aren't election weeks
  if (!w.reelect && r() < 0.25) { const left = B.SCANDALS.filter(c => !T.scand[c.id]); if (left.length) w.scandal = left[Math.floor(r() * left.length)].id; }
};
B.pryceDrag = S => S.town && S.town.pryce && S.town.pryce.on ? Math.round(S.town.pryce.power * 0.5) : 0;
B.DEBATE = [
  { t: 'Talk about what\u2019s been done: the market hall, the jobs, the bins', fx: S => pw(S, -6), then: [['asha', 'Facts. Pryce hates facts.']] },
  { t: 'Go after Pryce: the market hall for a pound', fx: S => { pw(S, -3); ap(S, -1); }, then: [['frankie', 'Low blow. It landed, mind.']] },
  { t: 'Promise free parking for ever', fx: S => { pw(S, 4); }, then: [['mayor', 'And who pays for that, Mayor? Pies?'], ['nan', 'He got you there, love.']] },
];

if (typeof module !== 'undefined') module.exports = B;
})(this);
