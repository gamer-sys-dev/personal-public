// Barrow to Mayor: the second rival. Snapbite, a delivery app with dark kitchens and investors' money, turns up two
// weeks after you buy Crustco. They don't build shops: they burn cash to take share in every town, then hope to own it.
// You win by making them burn through it (their runway) before the investors lose patience. Runs in node too.
(function (root) {
'use strict';
const B = typeof module !== 'undefined' ? require('./mayor.js') : root.B;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

B.SNAP_START = 14;          // days after buying Crustco
B.SNAP_RUNWAY = 220000;     // their money at the start
B.SNAP_TOPUP = 140000;       // one more round from the investors, if they're winning
B.newSnap = S => ({ on: 1, runway: B.SNAP_RUNWAY, ket: 0, weeks: 0, burn: 0, topup: 0, gone: 0, ban: 0, last: null });
B.snapOn = S => !!(S.snap && S.snap.on && !S.snap.gone);
B.fixSnap = S => {
  if (S.crustSold && S.crustDay == null) S.crustDay = S.day;
  if (S.town && S.town.region) for (const t of B.TOWNS) { const b = S.town.region.towns[t.id]; if (b.snap == null) b.snap = 0; }
};
// their towns: share in each region town; Kettlewick's share hits the high street
B.snapTowns = S => S.town && S.town.region ? B.TOWNS.filter(t => S.town.region.towns[t.id].snap > 0) : [];
B.snapFoot = S => {
  if (!B.snapOn(S)) return 1;
  return 1 - S.snap.ket * (S.street && S.street.built.app ? 0.002 : 0.005);
};
// your own app: once built, it holds off Snapbite on the street and helps every branch
B.SNAP_PAD = { id: 'app', name: 'Your own delivery app', desc: 'Halves Snapbite\u2019s hit on the street, +5% share in every town', cost: 8000, at: [150, 1535], icon: 'bell', kind: 'app' };
B.SPADS.push(B.SNAP_PAD); B.SPAD.app = B.SNAP_PAD;

// the council has a say in Kettlewick
B.COUNCIL.push(
  { id: 'dark', t: 'Dark kitchens', q: 'Snapbite want a licence for a dark kitchen behind the bus station. \u00a33,000 a year in fees to the town, and their riders everywhere.', need: S => B.snapOn(S), opts: [
    { t: 'Refuse the licence', fx: S => { S.snap.ban = 1; S.snap.ket = Math.max(0, S.snap.ket - 15); S.town.approval = clamp(S.town.approval + 2, 0, 100); }, say: ['vale', 'Cute. We\u2019ll just deliver from Baxby. It\u2019s only a bit colder.'] },
    { t: 'Take the fees', fx: S => { S.town.budget += 3000; S.snap.ket += 8; }, say: ['nan', 'That\u2019s letting the fox in to count the chickens, love.'] },
  ] },
  { id: 'riders', t: 'Riders on the pavements', q: 'Snapbite\u2019s riders are parking on the pavements and cutting across the square. People are complaining.', need: S => B.snapOn(S), opts: [
    { t: 'Fine them', fx: S => { S.town.budget += 800; S.town.approval = clamp(S.town.approval + 4, 0, 100); S.snap.runway -= 6000; }, say: ['asha', 'The fines paid for new benches. Poetry.'] },
    { t: 'They\u2019re only working', fx: S => { S.town.approval = clamp(S.town.approval - 3, 0, 100); }, say: ['frankie', 'Letters page: \u201cI was nearly flattened by a burrito\u201d.'] },
  ] },
);

for (const c of B.COUNCIL) B.CDEC[c.id] = c;

// the week: they burn money, take share, make a move. Returns a rival line for the week sheet.
B.snapWeek = (S, r, w) => {
  if (!S.snap && S.crustSold && S.day >= (S.crustDay || 0) + B.SNAP_START) { S.snap = B.newSnap(S); w.snapStart = 1;
    // they land in the two towns where you're weakest
    if (S.town && S.town.region) B.TOWNS.slice().sort((a, b) => (S.town.region.towns[a.id].you || 0) - (S.town.region.towns[b.id].you || 0)).slice(0, 2).forEach(t => { S.town.region.towns[t.id].snap = 15; });
    return null; }
  const N = S.snap; if (!B.snapOn(S)) return null;
  N.weeks++;
  const R = S.town && S.town.region, app = S.street && S.street.built.app;
  // share: they grow where they are, faster where you're weak
  let lead = 0, theirs = 0;
  if (R) for (const t of B.TOWNS) {
    const b = R.towns[t.id]; if (!b.snap) continue;
    theirs++;
    const tgt = clamp(50 + t.size * 8 - (b.you || 0) * 0.45 - (b.push || 0) * 0.6 - (app ? 5 : 0), 5, 75);
    b.snap = clamp(b.snap + (tgt - b.snap) * 0.45, 0, 80);
    if ((b.you || 0) > b.snap) lead++;
  }
  N.ket = clamp(N.ket + (N.ban ? -3 : 4), 0, N.ban ? 15 : 40);
  // the burn: a base, each town they're in, and more again where you're beating them
  N.burn = 4000 + theirs * 2000 + lead * 3000 + (app ? 2000 : 0);
  N.runway -= N.burn;
  w.snap = { burn: N.burn, runway: N.runway, lead, theirs, ket: Math.round(N.ket) };
  // out of money: the investors walk
  if (N.runway <= 0) {
    if (!N.topup && theirs - lead >= 2) { N.topup = 1; N.runway += B.SNAP_TOPUP; w.snapTopup = 1; }
    else { N.gone = 1; N.ket = 0; if (R) for (const t of B.TOWNS) R.towns[t.id].snap = 0; w.snapGone = 1; return { who: 'vale', t: 'Snapbite have gone bust.', fx: 'The riders have vanished and the dark kitchens are dark for good.' }; }
  }
  // one move a week
  if (S.craneKept && r() < 0.35) return { who: 'crane', t: 'Crane heard Snapbite were planning something.', fx: 'He made a few calls. It came to nothing. He looked very pleased with himself.' };
  const moves = [];
  const empty = R ? B.TOWNS.filter(t => !R.towns[t.id].snap) : [];
  if (empty.length) moves.push([5, () => { const t = empty.sort((a, b) => (R.towns[a.id].you || 0) - (R.towns[b.id].you || 0))[0]; R.towns[t.id].snap = 12; N.runway -= 8000; return { t: 'Snapbite opened a dark kitchen in ' + t.name + '.', fx: 'Free delivery for a month. Your share there will feel it.' }; }]);
  const mgrs = [];
  if (S.street) for (const u of B.mine(S)) { const m = S.street.units[u.id].mgr; if (m && m.mgr !== 'kind' && !m.traits.includes('honest')) mgrs.push(['u', u.id, m]); }
  if (R) for (const t of B.TOWNS) { const m = R.towns[t.id].mgr; if (m && m.mgr !== 'kind' && !m.traits.includes('honest')) mgrs.push(['t', t.id, m]); }
  if (mgrs.length) moves.push([2.5, () => { const [k, id, m] = mgrs[Math.floor(r() * mgrs.length)]; N.runway -= 4000;
    if (r() < 0.08 * S.skills.luck) return { t: 'Snapbite offered ' + m.name + ' share options.', fx: m.name + ' asked what a share option was, then said no.' };
    if (k === 'u') S.street.units[id].mgr = null; else R.towns[id].mgr = null;
    return { t: 'Snapbite offered ' + m.name + ' share options to run a dark kitchen.', fx: m.name + ' took them. ' + (k === 'u' ? B.UNIT[id].name : B.TOWN[id].name) + ' needs a new manager.', mgr: 1 }; }]);
  moves.push([2.5, () => { B.addMod(S, 'street', 0.8, 4, 'Snapbite: half price'); N.runway -= 10000; return { t: 'Snapbite are doing half price on everything for a week.', fx: 'The street\u2019s quieter for 4 days. It cost them a fortune.' }; }]);
  moves.push([1.5, () => { S.rep = clamp(S.rep - 4, 0, 100); return { t: 'A wave of one-star reviews for your shops, all from accounts made yesterday.', fx: 'Your name takes a knock.' }; }]);
  if (B.isMayor(S)) moves.push([1.5, () => { S.town.approval = clamp(S.town.approval - 4, 0, 100); return { t: 'Snapbite are paying for adverts: \u201cKettlewick deserves better than a pie man\u201d.', fx: 'Approval down 4.' }; }]);
  const tot = moves.reduce((a, m) => a + m[0], 0); let x = r() * tot;
  for (const m of moves) { x -= m[0]; if (x < 0) return Object.assign({ who: 'vale' }, m[1]()); }
  return null;
};
// after they fold: their app for a song
B.SNAP_APP = 10000;
B.buySnapApp = S => { S.bank -= B.SNAP_APP; if (S.street) S.street.built.app = 1; S.snap.bought = 1; };

if (typeof module !== 'undefined') module.exports = B;
})(this);
