// Emberwake engine: game rules with no DOM, so it also runs in node for balance tests.
(function (root) {
'use strict';
const D = root.DATA || require('./data.js');
const W = root.WORLD || require('./world.js');
const E = {};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
E.clamp = clamp;
E.xpNext = L => Math.round(20 * Math.pow(L, 1.85) + 10);
E.MASTERY = [6, 20, 45, 90];
E.masteryLevel = uses => E.MASTERY.filter(n => (uses || 0) >= n).length;
E.masteryMult = uses => 1 + 0.1 * E.masteryLevel(uses);

// ---------- New game and save helpers ----------
E.newGame = function () {
  const S = {
    v: 2, gold: 120, bag: { potion: 4, antidote: 2, ether: 1 }, mats: {}, gear: [], nextUid: 1, nextCid: 1,
    heroes: {}, roster: [], party: [], creatures: [], companion: null,
    areas: {}, maps: {}, unlocked: 1, shopTier: 1, buildings: { yard: 0, kennels: 0 },
    surge: 0, surgeTier: 0, spar: {},
    flags: { seen: {}, got: {} }, stats: { battles: 0, wins: 0, steps: 0 },
    opts: { speed: 1 },
  };
  for (const id of D.PARTY) E.recruit(S, id, 1);
  for (const a of D.AREAS) S.areas[a.id] = { cleared: false };
  E.ensure(S);
  E.restParty(S);
  return S;
};
// ---------- The lead: stages and trust ----------
// Each stage the power wakes further; he is stronger, and older (see art.js for the looks).
E.STAGE_MULT = [1, 1.12, 1.26, 1.42];
E.STAGE_AGE = [18, 23, 28, 35];
E.TRUST_START = { bram: 25, wren: -30, isolde: 10, hesk: 0, dace: 5, aldric: -10, morwen: 0 };
E.trust = (S, id) => (S.trust && S.trust[id] != null) ? S.trust[id] : (E.TRUST_START[id] || 0);
E.addTrust = function (S, delta) {
  S.trust = S.trust || {};
  // people who love Bram give the man Bram calls brother the benefit of the doubt
  const warm = E.bond(S, 'bram') === 'kin' ? 1.2 : 1;
  for (const id in delta) S.trust[id] = Math.max(-100, Math.min(100, E.trust(S, id) + (delta[id] > 0 && id !== 'bram' ? Math.round(delta[id] * warm) : delta[id])));
};
// Bonds (phase two): what a relationship becomes at Trusting. kin takes a killing blow for him once a fight,
// love (one only) makes them both stronger side by side, rival sharpens them both. S.bonds[id] = kind.
E.bond = (S, id) => (S.bonds || {})[id] || null;
E.partner = S => Object.keys(S.bonds || {}).find(id => S.bonds[id] === 'love') || null;
E.ROMANCE = ['isolde', 'wren', 'hesk', 'morwen'];
E.SPARK_LOVE = 5;
E.canLove = (S, id) => E.ROMANCE.includes(id) && ((S.spark || {})[id] || 0) >= E.SPARK_LOVE && (!E.partner(S) || E.partner(S) === id);
// Sets a bond. Choosing love hurts anyone else who'd hoped; returns who.
E.setBond = function (S, id, kind) {
  S.bonds = S.bonds || {};
  const hurt = [];
  // leaving someone for someone else: that bond ends, and it hurts
  const was = E.partner(S);
  if (kind === 'love' && was && was !== id) { delete S.bonds[was]; E.addTrust(S, { [was]: -20 }); hurt.push(was); E.endLove(S, was, 'left', id); }
  if (kind === 'love' && S.exes) delete S.exes[id];
  S.bonds[id] = kind;
  if (S.strikes) delete S.strikes[id];
  if (kind === 'love') for (const o of E.ROMANCE) if (o !== id && !hurt.includes(o) && S.roster.includes(o) && ((S.spark || {})[o] || 0) >= 3) { E.addTrust(S, { [o]: -12 }); hurt.push(o); }
  return hurt;
};
// A bond can turn. Every choice leans it (S.lean[id] = {kin, love, rival}): warm towards family, charm towards love,
// blunt or cold towards rivals. Once another kind leads the current one clearly, a turning point is offered at camp.
E.LEAN_TONE = { warm: 'kin', awkward: 'kin', charm: 'love', blunt: 'rival', cold: 'rival', crude: 'rival' };
E.TURN_AT = 6; E.TURN_GAP = 3;
E.lean = (S, id) => Object.assign({ kin: 0, love: 0, rival: 0 }, (S.lean || {})[id]);
E.addLean = function (S, id, kind, n) {
  if (!kind || id === 'hero') return;
  S.lean = S.lean || {}; const l = E.lean(S, id); l[kind] = Math.max(0, Math.min(12, l[kind] + n)); S.lean[id] = l;
};
E.canSwitchLove = (S, id) => E.ROMANCE.includes(id) && ((S.spark || {})[id] || 0) >= E.SPARK_LOVE;
E.turnReady = function (S, id) {
  const b = E.bond(S, id); if (!b) return null;
  const l = E.lean(S, id);
  let best = null;
  for (const k of ['kin', 'love', 'rival']) {
    if (k === b || l[k] < E.TURN_AT || l[k] < l[b] + E.TURN_GAP) continue;
    if (k === 'love' && !E.canSwitchLove(S, id)) continue;
    if (!best || l[k] > l[best]) best = k;
  }
  return best;
};
// A bond that turns starts its lean afresh, so turning it again takes as much as the first time.
E.turnBond = function (S, id, kind) {
  const prev = E.bond(S, id);
  const hurt = E.setBond(S, id, kind);
  if (prev === 'love' && kind !== 'love') E.endLove(S, id, kind === 'kin' ? 'cooled' : 'soured', null, true);
  S.lean = S.lean || {}; S.lean[id] = { kin: 0, love: 0, rival: 0 };
  return hurt;
};
// Family and love need trust under them: below this they break. Rivals don't need liking.
E.BREAK_TRUST = 30;
E.breakCheck = function (S) {
  const out = [];
  for (const id in (S.bonds || {})) if ((S.bonds[id] === 'kin' || S.bonds[id] === 'love') && E.trust(S, id) < E.BREAK_TRUST) {
    out.push([id, S.bonds[id]]); if (S.bonds[id] === 'love') E.endLove(S, id, 'trust'); delete S.bonds[id];
  }
  return out;
};
// A romance that ends is remembered (S.exes): she says so (S.breakNew queues the scene) and he can try to win her back.
E.endLove = function (S, id, cause, other, said) {
  S.exes = S.exes || {}; S.exes[id] = { cause, other: other || null };
  if (!said) { S.breakNew = S.breakNew || []; if (!S.breakNew.includes(id)) S.breakNew.push(id); }
};
E.canWinBack = (S, id) => E.trust(S, id) >= 60 && ((S.spark || {})[id] || 0) >= E.SPARK_LOVE;
// Flirting where the one he's with can see: the third time, she ends it.
E.STRIKES = 3;
E.strike = function (S, pt) {
  S.strikes = S.strikes || {}; S.strikes[pt] = (S.strikes[pt] || 0) + 1;
  if (S.strikes[pt] >= E.STRIKES) { delete S.bonds[pt]; S.strikes[pt] = 0; E.addTrust(S, { [pt]: -10 }); E.endLove(S, pt, 'strikes'); return true; }
  return false;
};
// Below this, a hero won't fight beside him until he makes it right (E.mend).
E.REFUSE = -50;
E.refuses = (S, id) => id !== 'hero' && S.roster.includes(id) && E.trust(S, id) <= E.REFUSE && S.mending !== id;
// Takes anyone who refuses out of the party and fills the gap from the bench. Returns who left.
E.enforceRefusals = function (S) {
  const out = S.party.filter(id => E.refuses(S, id));
  if (!out.length) return out;
  S.party = S.party.filter(id => !out.includes(id));
  for (const id of S.roster) if (S.party.length < 3 && !S.party.includes(id) && !E.refuses(S, id) && !(S.flags.gone || []).includes(id)) S.party.push(id);
  return out;
};
E.mend = function (S, id) { S.trust[id] = Math.max(E.trust(S, id), 10); S.mended = S.mended || {}; S.mended[id] = (S.mended[id] || 0) + 1; S.mending = null; };
E.BOND_TRUST = 60;
// Camp talks (talks.js): the next unheard talk for a hero, if it's open. They wait for trust and the story, and never expire.
E.talkNeedMet = (S, n) => {
  if (!n) return true;
  if (n.trust != null && E.trust(S, n._id) < n.trust) return false;
  if (n.area && !(S.areas[n.area] && S.areas[n.area].cleared)) return false;
  if (n.flag && ![].concat(n.flag).some(f => S.flags[f])) return false;  // a list means any of them
  if (n.noflag && S.flags[n.noflag]) return false;
  if (n.has && !S.roster.includes(n.has)) return false;
  if (n.war && !(S.war && S.war.on)) return false;
  return true;
};
E.nextTalk = (S, id) => {
  const T = (typeof TALKS !== 'undefined' ? TALKS : (root.TALKS || {}))[id];
  if (!T) return null;
  // in order; a bond moment that isn't ready yet doesn't hold up the talks after it
  let first = null;
  for (const t of T) {
    if ((S.flags.seen || {})['talk_' + t.id]) continue;
    // a talk about someone who has left for good can never happen: skip it rather than block the rest
    if (t.need && t.need.has && (S.flags.gone || []).includes(t.need.has)) continue;
    // a talk for a moment that has already passed (the night before a fight that's been fought) is skipped
    if (t.need && t.need.skip && S.flags[t.need.skip]) continue;
    // a talk about a story moment this save never had (an area cleared before the scene existed) is skipped, not a dead end
    if (t.need && t.need.skipUnless) { const a = S.areas[t.need.skipArea || t.need.area]; if (a && a.cleared && ![].concat(t.need.skipUnless).some(f => S.flags[f])) continue; }
    const ok = E.talkNeedMet(S, Object.assign({ _id: id }, t.need));
    if (ok) return t;
    if (!first) first = t;
    if (!t.bondMoment) break;
  }
  return first ? { locked: true, talk: first } : null;
};
E.canTalk = (S, id) => { const t = E.nextTalk(S, id); return !!(t && !t.locked) && !(S.talked || {})[id]; };
E.BOUND_TRUST = 85;
E.TRUST_LEVELS = [[-40, 'Hostile'], [0, 'Wary'], [30, 'Neutral'], [60, 'Trusting'], [85, 'Loyal'], [999, 'Bound']];
// Each level starts at its number: below -40 Hostile, -40 Wary, 30 Neutral, 60 Trusting, 85 Loyal, 100 Bound.
E.trustLevel = (S, id) => { const t = E.trust(S, id); return t >= 100 ? 'Bound' : t >= 85 ? 'Loyal' : t >= 60 ? 'Trusting' : t >= 30 ? 'Neutral' : t >= -40 ? 'Wary' : 'Hostile'; };
E.trustBonus = (S, id) => { const t = E.trust(S, id); return t >= 85 ? 0.12 : t >= 60 ? 0.08 : t >= 30 ? 0.04 : 0; };
// Bond effects when both are fighting: love +8% strength and magic for both, rival +8 critical for both.
E.bondWith = (S, id) => { const lead = S.party && S.party.includes('hero'); if (!lead) return null; if (id === 'hero') return null; return S.party.includes(id) ? E.bond(S, id) : null; };
// Fighting side by side wears suspicion down, slowly, up to a point. The rest has to be earned.
E.battleTrust = function (S) {
  if (!S.party.includes('hero')) return;
  S.trust = S.trust || {};
  for (const id of S.party) if (id !== 'hero' && E.trust(S, id) < 55) S.trust[id] = E.trust(S, id) + 1;
};
E.stageUp = function (S) {
  if ((S.heroStage || 1) >= 4) return false;
  const before = E.heroStats(S, 'hero');
  S.heroStage = (S.heroStage || 1) + 1;
  const after = E.heroStats(S, 'hero'), h = S.heroes.hero;
  h.hp += Math.max(0, after.maxHp - before.maxHp); h.mp += Math.max(0, after.maxMp - before.maxMp);
  return true;
};

// Fills in anything a save from an older layer is missing.
E.ensure = function (S) {
  if (S.roster && S.roster.includes('hero') && !S.heroStage) S.heroStage = 1;
  for (const c of (S.creatures || [])) if (c.final && !c.mythic && c.lvl >= W.EVO3_LVL) c.mythic = true;
  S.areas = S.areas || {};
  for (const a of D.AREAS) if (!S.areas[a.id]) S.areas[a.id] = { cleared: false };
  if (S.areas && S.areas.tower && S.areas.tower.cleared) S.shopTier = Math.max(S.shopTier || 1, 4);
  S.buildings = Object.assign({ yard: 0, kennels: 0, barracks: 0, walls: 0 }, S.buildings || {});
  S.siege = S.siege || { best: 0, stars: {} };
  S.arena = S.arena || { won: {} };
  if (!S.dex) { S.dex = {}; for (const c of (S.creatures || [])) S.dex[c.sp] = true; }
  S.flags = S.flags || { seen: {}, got: {} };
  if (S.areas && S.areas.millroad && S.areas.millroad.cleared) { S.flags.raid = true; S.flags.market = true; }
  // Saves from before the last three areas were hand built: move them onto the new maps.
  for (const id of ['barrows', 'fenmire', 'tower']) {
    const st = S.maps && S.maps[id];
    if (!st || E.map(id).nodes.some(n => n.id === st.at)) continue;
    const old = W.genMap(E.area(id));
    const tomeFound = old.nodes.some(n => n.reward && n.reward.tome && st.done[n.id]);
    delete S.maps[id];
    const ns = E.mapState(S, id);
    let tomeMarked = false;
    for (const n of E.map(id).nodes) {
      if (!n.reward) continue;
      if (n.reward.tome && tomeFound && !tomeMarked) { ns.done[n.id] = true; tomeMarked = true; }
      if (n.reward.gear && S.flags.got[n.reward.gear] && !n.reward.tome) ns.done[n.id] = true;
    }
  }
  return S;
};

E.recruit = function (S, id, lvl) {
  if (S.roster.includes(id)) return;
  const def = D.HEROES[id];
  if (lvl == null) lvl = Math.max(1, Math.round(S.party.reduce((s, p) => s + S.heroes[p].lvl, 0) / Math.max(1, S.party.length)));
  const h = { lvl, xp: 0, hp: 0, mp: 0, talents: Object.assign({}, def.start.talents), points: 1 + 2 * (lvl - 1), equip: { weapon: null, armour: null, charm: null }, mastery: {} };
  S.heroes[id] = h;
  for (const slot in def.start.equip) h.equip[slot] = E.addGear(S, def.start.equip[slot]).uid;
  S.roster.push(id);
  if (S.party.length < 3) S.party.push(id);
  const st = E.heroStats(S, id);
  h.hp = st.maxHp; h.mp = st.maxMp;
};

E.addGear = function (S, id, plus) {
  const g = { uid: S.nextUid++, id, plus: plus || 0 };
  S.gear.push(g);
  return g;
};
E.gearOf = (S, uid) => S.gear.find(g => g.uid === uid) || null;
E.gearStats = function (g) {
  const def = D.GEAR[g.id], out = {}, rm = (D.RARITY[g.rar || 0] || D.RARITY[0]).mult;
  for (const k in (def.stats || {})) {
    const b = def.stats[k] < 0 ? def.stats[k] : Math.round(def.stats[k] * rm);
    out[k] = b < 0 ? b : b + Math.ceil(b * 0.15 * g.plus);
    // tempered by your own hand at the forge: +5% a time, up to three
    if (g.temper && out[k] > 0) out[k] = Math.round(out[k] * (1 + 0.05 * g.temper));
  }
  const af = g.aff && D.AFFIXES[g.aff];
  if (af) for (const k in (af.stats || {})) out[k] = (out[k] || 0) + af.stats[k];
  return out;
};
E.gearFlags = g => { const f = Object.assign({}, D.GEAR[g.id].flags || {}), af = g.aff && D.AFFIXES[g.aff];
  if (af) for (const k in (af.flags || {})) f[k] = (f[k] || 0) + af.flags[k]; return f; };
E.gearRarity = g => D.GEAR[g.id].legendary ? 4 : (g.rar || 0);
E.gearName = g => { const af = g.aff && D.AFFIXES[g.aff];
  return (af && af.pre ? af.pre + ' ' : '') + D.GEAR[g.id].name + (af && af.suf ? ' ' + af.suf : '') + (g.plus ? ' +' + g.plus : ''); };
// A random piece of shop gear near this level, with a rolled rarity and affix. luck shifts the odds up.
E.rollLoot = function (S, lvl, luck, rng) {
  rng = rng || Math.random;
  if (E.c4(S)) return E.rollLoot4(S, lvl, luck, rng);
  const tier = lvl < 5 ? 1 : lvl < 9 ? 2 : lvl < 14 ? 3 : lvl < 20 ? 4 : lvl < 30 ? 5 : 6;
  const pool = Object.keys(D.GEAR).filter(k => { const d = D.GEAR[k]; return !d.unique && d.tier && Math.abs(d.tier - tier) <= (d.tier > tier ? 0 : 1) && d.slot !== 'beast'; });
  if (!pool.length) return null;
  const id = pool[Math.floor(rng() * pool.length)];
  const r = rng() + (luck || 0);
  const rar = r > 1.18 ? 4 : r > 1.0 ? 3 : r > 0.8 ? 2 : r > 0.45 ? 1 : 0;
  const keys = Object.keys(D.AFFIXES);
  const aff = rar >= 1 ? keys[Math.floor(rng() * keys.length)] : null;
  const g = E.addGear(S, id); g.rar = rar; if (aff) g.aff = aff;
  return g;
};
// Chapter four loot: only what someone here can use, and less of it. Affixes from Rare up only.
E.rollLoot4 = function (S, lvl, luck, rng) {
  const kinds = new Set();
  for (const h of S.roster) { kinds.add(E.WEAPON[h]); kinds.add(E.ARMOUR[h]); }
  const hi = lvl >= 43 || (luck || 0) >= 0.3;
  const pool = Object.keys(D.GEAR).filter(k => { const d = D.GEAR[k]; if (d.unique || d.slot === 'beast') return false;
    if (d.kind) return kinds.has(d.kind) && (d.tier === 7 || (hi && d.tier === 8));
    return d.slot === 'charm' && d.tier >= 6; });
  if (!pool.length) return null;
  // a weapon about two times in five, armour a third, a charm the rest
  const x = rng(), want = x < 0.4 ? 'weapon' : x < 0.73 ? 'armour' : 'charm', fit = pool.filter(k => D.GEAR[k].slot === want), from = fit.length ? fit : pool;
  const id = from[Math.floor(rng() * from.length)];
  const r = rng() + (luck || 0);
  const rar = r > 1.25 ? 3 : r > 1.0 ? 2 : r > 0.6 ? 1 : 0;
  const keys = Object.keys(D.AFFIXES);
  const g = E.addGear(S, id); g.rar = rar; if (rar >= 2) g.aff = keys[Math.floor(rng() * keys.length)];
  return g;
};
// Legendary weapons: hero level, chapter one done, materials and gold, then a trial: three elites of that place at the party's average level +2 (bot on auto wins about 4 in 10).
E.ULTIMATE = {
  hero: { gear: 'unbroken', area: 'tower', foes: ['soldier', 'acolyte', 'hound'], mats: { shard: 4, moss: 4 } },
  bram: { gear: 'anvilheart', area: 'thornwood', foes: ['wolf', 'boarling', 'wolf'], mats: { ore: 6, pelt: 4 } },
  wren: { gear: 'wrens_answer', area: 'millroad', foes: ['cutthroat', 'archer', 'cutthroat'], mats: { pelt: 6, ore: 3 } },
  isolde: { gear: 'dawnbringer', area: 'tower', foes: ['acolyte', 'soldier', 'acolyte'], mats: { shard: 6 } },
  hesk: { gear: 'old_mother', area: 'thornwood', foes: ['wolf', 'wolf', 'boarling'], mats: { pelt: 8 } },
  dace: { gear: 'quietus', area: 'millroad', foes: ['cutthroat', 'cutthroat', 'archer'], mats: { ore: 6, shard: 2 } },
  aldric: { gear: 'oathkeeper', area: 'barrows', foes: ['wight', 'skeleton', 'skeleton'], mats: { bone: 6, ore: 4 } },
  morwen: { gear: 'drowned_lantern', area: 'fenmire', foes: ['hag', 'lurker', 'slime'], mats: { moss: 8 } },
};
E.ULT_LVL = 18; E.ULT_GOLD = 3000;
E.ultimateState = function (S, id) {
  const u = E.ULTIMATE[id]; if (!u) return null;
  if (S.flags['ult_' + id]) return { done: true };
  const h = S.heroes[id], cost = { gold: E.ULT_GOLD, mats: u.mats };
  return { lvlOk: h.lvl >= E.ULT_LVL, ch1: !!(S.areas.tower && S.areas.tower.cleared), afford: E.canAfford(S, cost), cost };
};
E.equippedBy = function (S, uid) {
  for (const id of S.roster) for (const s in S.heroes[id].equip) if (S.heroes[id].equip[s] === uid) return id;
  return null;
};

// ---------- Hero stats ----------
E.heroStats = function (S, id) {
  const h = S.heroes[id], def = D.HEROES[id], L = h.lvl;
  const st = {}, flags = { immune: [] }, skills = ['attack'].concat(def.innate || []);
  for (const k of D.STATS) st[k] = def.base[k] + def.growth[k] * (L - 1);
  const addFlags = f => {
    for (const k in f) {
      if (k === 'immune') flags.immune = flags.immune.concat(f.immune);
      else flags[k] = (flags[k] || 0) + f[k];
    }
  };
  for (const tree in h.talents) {
    const ranks = E.treeRanks(h, tree);
    for (let r = 0; r < Math.min(h.talents[tree], ranks.length); r++) {
      const rk = ranks[r];
      if (rk.skill) skills.push(rk.skill);
      if (rk.stats) for (const k in rk.stats) st[k] += rk.stats[k];
      if (rk.flags) addFlags(rk.flags);
    }
  }
  for (const c of E.combosOf(h, S)) skills.push(c.skill);
  for (const slot of ['weapon', 'armour', 'charm']) {
    const g = E.gearOf(S, h.equip[slot]);
    if (!g) continue;
    const gs = E.gearStats(g);
    for (const k in gs) st[k] += gs[k];
    addFlags(E.gearFlags(g));
  }
  if (h.awakened) { skills.push(D.AWAKEN[id]); for (const k of D.STATS) if (k !== 'crit') st[k] *= 1.1; }
  // Hard-won: scars from fights on Hard teach an art and harden the hero
  const sc = E.scars(S, id);
  if (sc >= D.SCARS.art && D.HARD_ART[id]) skills.push(D.HARD_ART[id]);
  if (sc >= D.SCARS.hardened) for (const k of D.STATS) if (k !== 'crit') st[k] *= sc >= D.SCARS.legend ? 1.12 : 1.06;
  if (sc >= D.SCARS.legend) st.crit += 5;
  // The lead grows with the power in him, stage by stage
  if (def.lead) { const m = (E.STAGE_MULT[(S.heroStage || 1) - 1] || 1) * (S.flags.c4_paid ? 0.9 : 1); for (const k of D.STATS) if (k !== 'crit') st[k] *= m; }
  if (def.lead) for (const p of S.party || []) if (D.BONDS[p] && E.trust(S, p) >= E.BOND_TRUST) skills.push(D.BONDS[p]);
  // Fighting beside him: heroes who trust him hit harder
  else if (S.party && S.party.includes('hero') && S.party.includes(id)) { const b = E.trustBonus(S, id); if (b) { st.str *= 1 + b; st.mag *= 1 + b; } }
  // Bonds in the party: love and rivalry work both ways
  if (S.party && S.party.includes('hero') && S.party.includes(id)) {
    const kinds = def.lead ? S.party.filter(p => p !== 'hero').map(p => E.bond(S, p)) : [E.bond(S, id)];
    if (kinds.includes('love')) { st.str *= 1.08; st.mag *= 1.08; }
    if (kinds.includes('rival')) st.crit += 8;
  }
  // War: forts held raise every hero's stats
  const wm = E.warMods ? E.warMods(S) : null;
  if (wm && wm.stat) for (const k of D.STATS) if (k !== 'crit') st[k] *= 1 + wm.stat;
  for (const k of D.STATS) st[k] = Math.max(k === 'hp' ? 1 : 0, Math.floor(st[k]));
  { const g = E.grandOpen(S) && E.grandArt(h, st); if (g) skills.push(g); }
  // Grandmastery: trees taken all the way
  const treeMult = {};
  for (const tree of Object.keys(h.talents)) {
    const r = h.talents[tree] || 0; if (r < D.ADEPT_RANK || !D.TREES[tree]) continue;
    const gm = E.grandmasteries(h).includes(tree) && D.GRANDMASTERY[tree];
    if (gm) { if (gm.flags) addFlags(gm.flags); if (gm.stats) for (const k in gm.stats) st[k] += gm.stats[k]; }
    for (const rk of E.treeRanks(h, tree)) if (rk.skill) { const m = gm ? D.GM_MULT : D.ADEPT_MULT; treeMult[rk.skill] = Math.max(treeMult[rk.skill] || 1, m); const ev = h.evolved && h.evolved[rk.skill]; if (ev) treeMult[ev] = treeMult[rk.skill]; }
  }
  st.maxHp = st.hp; st.maxMp = st.mp; delete st.hp; delete st.mp;
  st.flags = flags; st.skills = skills.map(s => (h.evolved && h.evolved[s]) || s);
  if (sc >= D.SCARS.art2 && D.HARD_ART[id]) treeMult[D.HARD_ART[id]] = 1.4;
  st.treeMult = treeMult;
  return st;
};
E.scars = (S, id) => (S.scars && S.scars[id]) || 0;
// What the next scar milestone is for a hero, for the Stats card.
E.scarNext = (S, id) => { const sc = E.scars(S, id), m = D.SCARS;
  return sc < m.art ? { at: m.art, what: 'learns ' + D.SKILLS[D.HARD_ART[id]].name } : sc < m.hardened ? { at: m.hardened, what: 'battle-hardened, +6% every stat' }
    : sc < m.art2 ? { at: m.art2, what: D.SKILLS[D.HARD_ART[id]].name + ' grows, +40%' } : sc < m.legend ? { at: m.legend, what: 'a legend: +12% every stat and +5 critical' } : null; };

// ---------- Creatures ----------
E.creatureName = c => (c.alpha ? 'Alpha ' : '') + E.creatureBase(c);
E.creatureBase = c => c.mythic ? 'Elder ' + W.EVO2[c.sp][c.form] : c.final ? W.EVO2[c.sp][c.form] : c.form ? W.CREATURES[c.sp].evo[c.form] : W.CREATURES[c.sp].name;
E.creatureSprite = c => W.CREATURES[c.sp].sprite + (c.form ? '@' + c.form + (c.final ? '2' : '') : '');
E.creatureStats = function (c) {
  const sp = W.CREATURES[c.sp], L = c.lvl, m = Object.assign({}, sp.m);
  if (c.form) for (const k in W.EVO_MULT[c.form]) m[k] = (m[k] || 1) * W.EVO_MULT[c.form][k];
  if (c.final) for (const k in m) m[k] *= 1.25;
  if (c.alpha) for (const k in m) m[k] *= 1.2;
  if (c.mythic) for (const k in m) m[k] *= 1.25;
  // Training: points spent on Fangs, Hide, Instinct and the signature move
  const tr = c.train || {};
  m.str *= 1 + 0.1 * (tr.fang || 0);
  m.hp *= 1 + 0.1 * (tr.hide || 0); m.def *= 1 + 0.1 * (tr.hide || 0);
  for (const k of ['spd', 'mag', 'res']) m[k] *= 1 + 0.1 * (tr.instinct || 0);
  const skills = sp.attack.slice();
  if (c.form === 'attack') skills.push(c.final ? 'ravage' : 'rend');
  skills.push(c.form === 'support' ? (c.final ? 'greater_mend' : 'mend') : sp.support, 'guard_ally', 'howl');
  if (c.mythic) skills.push({ attack: 'cataclysm', guard: 'bulwark_roar', support: 'renewal' }[c.form]);
  const out = {
    maxHp: Math.round(m.hp * (36 + 19 * L) * 0.9), maxMp: 0,
    str: Math.floor(m.str * (8 + 2.9 * L) * 0.85), mag: Math.floor(m.mag * (8 + 2.9 * L) * 0.85),
    def: Math.floor(m.def * (4 + 2.2 * L)), res: Math.floor(m.res * (4 + 2.2 * L)),
    spd: Math.floor(m.spd * (8 + 0.8 * L)), crit: 5, skills, moveMult: 1 + 0.12 * (tr.sig || 0),
  };
  // Beast gear: its stats are cached on the creature when equipped or forged
  for (const k in (c.gearStats || {})) { const key = k === 'hp' ? 'maxHp' : k; if (out[key] != null) out[key] += c.gearStats[k]; }
  return out;
};
E.capacity = S => W.KENNEL_CAP[S.buildings.kennels || 0];
// Potential: how strong a creature ends up, not how strong it is now. Its final form at level 20,
// following the form it has (or the best one it could still take), with Alpha counted.
E.potential = function (c) {
  const score = f => { const st = E.creatureStats({ sp: c.sp, lvl: 20, form: f, final: true, alpha: c.alpha }); return Math.round(st.maxHp / 8 + st.str + st.mag + st.def + st.res + st.spd); };
  const forms = c.form ? [c.form] : ['attack', 'guard', 'support'];
  let best = forms[0], bs = -1;
  for (const f of forms) { const v = score(f); if (v > bs) { bs = v; best = f; } }
  const stars = bs >= 430 ? 5 : bs >= 395 ? 4 : bs >= 360 ? 3 : bs >= 330 ? 2 : 1;
  return { score: bs, stars, form: best, tops: (c.alpha ? 'Alpha ' : '') + W.EVO2[c.sp][best] };
};
// Which creatures to let go, and why: weaker copies of a kind first, then the lowest potential when the kennels are full.
E.releaseAdvice = function (S) {
  const out = {}, cap = E.capacity(S);
  const rank = (a, b) => E.potential(b).score - E.potential(a).score || b.lvl - a.lvl;
  const bySp = {};
  for (const c of S.creatures) (bySp[c.sp] = bySp[c.sp] || []).push(c);
  for (const sp in bySp) {
    const list = bySp[sp].slice().sort(rank);
    for (const c of list.slice(1)) if (c.cid !== S.companion) out[c.cid] = `You have ${list.length} of this kind. Your level ${list[0].lvl} ${E.creatureName(list[0])} has more in it.`;
  }
  if (S.creatures.length >= cap) {
    const pool = S.creatures.filter(c => c.cid !== S.companion && !out[c.cid]).sort(rank).reverse();
    const need = Math.max(1, S.creatures.length - cap) - Object.keys(out).length;
    for (const c of pool.slice(0, Math.max(0, need))) out[c.cid] = `Lowest potential in your kennels: a ${W.CREATURES[c.sp].name} tops out well below the rest.`;
  }
  return out;
};
E.addCreature = function (S, sp, lvl) {
  const c = { cid: S.nextCid++, sp, lvl: lvl || 1, xp: 0, hp: 0, stance: 'attack', tally: { attack: 0, guard: 0, support: 0 }, form: null };
  c.hp = E.creatureStats(c).maxHp;
  S.creatures.push(c);
  if (S.companion == null) S.companion = c.cid;
  S.dex = S.dex || {};
  if (!S.dex[sp]) {
    S.dex[sp] = true;
    const n = Object.keys(S.dex).length, r = W.DEX_REWARDS[n];
    if (r) { const got = E.applyReward(S, Object.assign({}, r)); S.dexNews = (S.dexNews || []).concat([`${n} kinds of beast tamed: ${got.join(', ')}`]); }
  }
  return c;
};
E.creatureOf = (S, cid) => S.creatures.find(c => c.cid === cid) || null;
E.creatureXp = function (S, c, n) {
  let ups = 0;
  const evolved = [];
  c.xp += n;
  while (c.xp >= E.xpNext(c.lvl)) {
    const before = E.creatureStats(c).maxHp;
    c.xp -= E.xpNext(c.lvl); c.lvl++; ups++;
    if (c.hp > 0) c.hp += E.creatureStats(c).maxHp - before;
    if (!c.form && c.lvl >= W.EVO_LVL) {
      const t = c.tally;
      const form = ['attack', 'guard', 'support'].sort((a, b) => t[b] - t[a])[0];
      const from = E.creatureName(c);
      c.form = form;
      c.hp = E.creatureStats(c).maxHp;
      evolved.push({ from, to: E.creatureName(c), form });
    }
    if (c.form && !c.final && c.lvl >= W.EVO2_LVL) {
      const from = E.creatureName(c);
      c.final = true;
      c.hp = E.creatureStats(c).maxHp;
      evolved.push({ from, to: E.creatureName(c), form: c.form, final: true });
    }
    if (c.final && !c.mythic && c.lvl >= W.EVO3_LVL) {
      const from = E.creatureName(c);
      c.mythic = true;
      c.hp = E.creatureStats(c).maxHp;
      evolved.push({ from, to: E.creatureName(c), form: c.form, final: true, mythic: true });
    }
  }
  return { ups, evolved };
};

E.restParty = function (S) {
  for (const id of S.roster) {
    const st = E.heroStats(S, id);
    S.heroes[id].hp = st.maxHp;
    S.heroes[id].mp = st.maxMp;
  }
  for (const c of S.creatures) c.hp = E.creatureStats(c).maxHp;
  for (const id in S.maps) S.maps[id].used = {};
  S.spar = {}; S.talked = {}; S.diced = {};
  S.hunt = null; S.apexDown = {};
};
// Heals everyone without touching foraging spots or sparring (used by the arena healers).
E.healParty = function (S) {
  for (const id of S.roster) { const st = E.heroStats(S, id); S.heroes[id].hp = st.maxHp; S.heroes[id].mp = st.maxMp; }
  for (const c of S.creatures) c.hp = E.creatureStats(c).maxHp;
};
E.clampParty = function (S) {
  for (const id of S.roster) {
    const st = E.heroStats(S, id), h = S.heroes[id];
    h.hp = clamp(h.hp, 0, st.maxHp); h.mp = clamp(h.mp, 0, st.maxMp);
  }
};
E.setParty = function (S, ids) {
  if (!ids.length || ids.length > 3) return false;
  if (ids.length < Math.min(3, S.roster.length)) return false;
  S.party = ids.slice();
  return true;
};

// ---------- Talents ----------
// A tree's ranks: the six base ranks, then the three of whichever path was chosen once it was mastered.
E.treeRanks = (h, tree) => {
  const t = D.TREES[tree], p = h.paths && h.paths[tree];
  return p == null ? t.ranks : t.ranks.concat(t.paths[p].ranks);
};
E.treeTitle = (h, tree) => { const p = h.paths && h.paths[tree]; return p == null ? null : D.TREES[tree].paths[p].name; };
// The hero's title: the path of their strongest tree, if they have one.
E.heroTitle = h => {
  let best = null, br = 0;
  for (const t in h.paths || {}) if ((h.talents[t] || 0) > br) { br = h.talents[t]; best = E.treeTitle(h, t); }
  return best;
};
// Trees with paths reach grandmastery at rank 9 with the path chosen; trees without paths (the Brand) at their last rank.
E.grandmasteries = h => Object.keys(h.talents).filter(t => D.TREES[t] && (D.TREES[t].paths ? (h.talents[t] || 0) >= D.GM_RANK && h.paths && h.paths[t] != null : (h.talents[t] || 0) >= D.TREES[t].ranks.length));
E.combosOf = (h, S) => D.COMBOS.filter(c => c.trees.every(t => (h.talents[t] || 0) >= D.COMBO_RANK) && (!S || E.comboOpen(S, c)));
// Trinity arts open in chapter two, the Fourfold Art in chapter three.
E.comboOpen = (S, c) => c.trees.length < 3 || E.ch1Done(S);
E.grandOpen = S => !!S.flags.c3_on;
// Any four trees at rank 4 teach the Fourfold Art.
E.grandArt = (h, st) => Object.keys(h.talents).filter(t => (h.talents[t] || 0) >= D.COMBO_RANK).length >= D.GRAND.trees ? (st && st.mag > st.str ? D.GRAND.spell : D.GRAND.steel) : null;
// A combo art grows: II with every tree at rank 6, III with every tree's path chosen.
E.comboTier = (h, skill) => {
  const c = D.COMBOS.find(x => x.skill === skill);
  if (!c) return 0;
  if (c.trees.every(t => h.paths && h.paths[t] != null)) return 3;
  if (c.trees.every(t => (h.talents[t] || 0) >= 6)) return 2;
  return 1;
};
E.canChoosePath = (S, id, tree) => { const h = S.heroes[id]; return !!D.TREES[tree].paths && (h.talents[tree] || 0) >= 6 && !(h.paths && h.paths[tree] != null); };
E.choosePath = function (S, id, tree, which) {
  if (!E.canChoosePath(S, id, tree) || !D.TREES[tree].paths[which]) return false;
  const h = S.heroes[id];
  h.paths = h.paths || {};
  h.paths[tree] = which;
  return true;
};
E.pathsReady = (S, id) => Object.keys(D.TREES).filter(t => E.canChoosePath(S, id, t));
E.talentNext = function (S, id, tree) {
  const h = S.heroes[id], r = h.talents[tree] || 0, T = D.TREES[tree];
  if (T.only && T.only !== id) return { max: true, done: true, notYours: true };
  if (!E.treeOpen(S, id, tree)) return { max: true, done: true, capped: true };
  if (T.stageReq && r < 6) {
    const sr = T.stageReq[r], ok = (S.heroStage || 1) >= sr;
    return { rank: r, cost: D.TALENT_COST[r], req: D.TALENT_REQ[r], stage: sr, stageOk: ok, ok: ok && h.lvl >= D.TALENT_REQ[r] && h.points >= D.TALENT_COST[r] };
  }
  if (T.stageReq) return { max: true, done: true };
  if (r >= 6) {
    if (h.paths == null || h.paths[tree] == null) return { max: true, path: true };
    if (r >= 9) return { max: true, done: true };
    const k = r - 6;
    return { rank: r, cost: D.PATH_COST[k], req: D.PATH_REQ[k], ok: h.lvl >= D.PATH_REQ[k] && h.points >= D.PATH_COST[k] };
  }
  return { rank: r, cost: D.TALENT_COST[r], req: D.TALENT_REQ[r], ok: h.lvl >= D.TALENT_REQ[r] && h.points >= D.TALENT_COST[r] };
};
E.learnTalent = function (S, id, tree) {
  const n = E.talentNext(S, id, tree);
  if (!n.ok) return false;
  const h = S.heroes[id], before = E.heroStats(S, id);
  h.points -= n.cost;
  h.talents[tree] = n.rank + 1;
  const after = E.heroStats(S, id);
  h.hp += Math.max(0, after.maxHp - before.maxHp);
  h.mp += Math.max(0, after.maxMp - before.maxMp);
  return true;
};

// ---------- Skill evolution ----------
E.canEvolve = (S, id, skill) => !!(D.SKILL_EVO[skill] && E.masteryLevel(S.heroes[id].mastery[skill]) >= 4 && !(S.heroes[id].evolved || {})[skill]);
E.evolveSkill = function (S, id, skill, which) {
  if (!E.canEvolve(S, id, skill)) return null;
  const opt = D.SKILL_EVO[skill][which];
  const h = S.heroes[id];
  h.evolved = h.evolved || {};
  h.evolved[skill] = opt.id;
  return opt;
};
E.readyToEvolve = (S, id) => E.heroStats(S, id).skills.filter(s => E.canEvolve(S, id, s));

// ---------- Equipment ----------
E.equip = function (S, id, slot, uid) {
  if (uid != null && E.gearOf(S, uid) && !E.canWear(S, id, E.gearOf(S, uid))) return false;
  const before = E.heroStats(S, id);
  if (uid != null) {
    const other = E.equippedBy(S, uid);
    if (other) for (const s in S.heroes[other].equip) if (S.heroes[other].equip[s] === uid) S.heroes[other].equip[s] = null;
  }
  S.heroes[id].equip[slot] = uid;
  const after = E.heroStats(S, id), h = S.heroes[id];
  h.hp += Math.max(0, after.maxHp - before.maxHp);
  h.mp += Math.max(0, after.maxMp - before.maxMp);
  E.clampParty(S);
};
// ---------- Chapter four rules ----------
// From chapter four every hero learns at most four trees: their own two and two you choose. Each carries one kind of weapon
// and one weight of armour; charms suit anyone. Being Kept stripped what they'd learned, so they come back respecced.
E.c4 = S => !!(S && S.flags && S.flags.c4_on);
E.NATIVE = { hero: ['brand', 'fire'], bram: ['blade', 'guard'], wren: ['hunt', 'frost'], isolde: ['fire', 'light'], hesk: ['wild', 'hunt'], dace: ['shadow', 'blade'], aldric: ['oath', 'guard'], morwen: ['hex', 'frost'] };
E.TREE_CAP = 4;
E.chosenTrees = (S, id) => Object.keys(S.heroes[id].talents).filter(t => (S.heroes[id].talents[t] || 0) > 0 && !(E.NATIVE[id] || []).includes(t));
E.treeOpen = (S, id, tree) => !E.c4(S) || (E.NATIVE[id] || []).includes(tree) || (S.heroes[id].talents[tree] || 0) > 0 || E.chosenTrees(S, id).length < E.TREE_CAP - 2;
E.WEAPON = { hero: 'chain', bram: 'great', wren: 'bow', isolde: 'staff', hesk: 'spear', dace: 'knives', aldric: 'sword', morwen: 'lantern' };
E.ARMOUR = { hero: 'medium', bram: 'heavy', wren: 'medium', isolde: 'light', hesk: 'medium', dace: 'medium', aldric: 'heavy', morwen: 'light' };
E.KIND_NAME = { chain: 'chains', great: 'two-handed weapons', bow: 'bows', staff: 'staves', spear: 'spears', knives: 'knives', sword: 'sword and shield', lantern: 'lantern staves', heavy: 'heavy armour', medium: 'medium armour', light: 'light armour' };
E.STARTER = { chain: 'north_chain', great: 'north_great', bow: 'north_bow', staff: 'north_staff', spear: 'north_spear', knives: 'north_knives', sword: 'north_sword', lantern: 'north_lantern', heavy: 'north_plate', medium: 'north_coat', light: 'north_robe' };
E.canWear = (S, id, g) => {
  if (!E.c4(S) || !g) return true;
  const d = D.GEAR[g.id];
  if (d.slot === 'weapon') return d.kind === E.WEAPON[id];
  if (d.slot === 'armour') return d.kind === E.ARMOUR[id];
  return true;
};
// Everything learned outside their own trees comes back as points. The Brand stays with him.
E.respec = function (S, id) {
  const h = S.heroes[id], keep = id === 'hero' ? ['brand'] : [], start = D.HEROES[id].start.talents || {};
  let refund = 0;
  for (const t in h.talents) {
    if (keep.includes(t)) continue;
    const r = h.talents[t] || 0;
    for (let i = 0; i < r; i++) refund += i < 6 ? D.TALENT_COST[i] : D.PATH_COST[i - 6];
    if (start[t]) refund -= D.TALENT_COST[0] * Math.min(r, start[t]);
  }
  const nt = {};
  for (const t of keep) if (h.talents[t]) nt[t] = h.talents[t];
  for (const t of E.NATIVE[id] || []) if (!nt[t]) nt[t] = 1;
  h.talents = nt; h.points += Math.max(0, refund);
  if (h.paths) for (const t in h.paths) if (!keep.includes(t)) delete h.paths[t];
  const st = E.heroStats(S, id); h.hp = st.maxHp; h.mp = st.maxMp;
  return refund;
};
// Takes off what a hero can't use now and fills an empty weapon or armour slot with plain northern stock.
E.c4Gear = function (S, id) {
  const h = S.heroes[id], got = [];
  for (const slot of ['weapon', 'armour']) {
    const g = E.gearOf(S, h.equip[slot]);
    if (g && !E.canWear(S, id, g)) h.equip[slot] = null;
    if (!h.equip[slot]) { const k = slot === 'weapon' ? E.WEAPON[id] : E.ARMOUR[id], ng = E.addGear(S, E.STARTER[k]); h.equip[slot] = ng.uid; got.push(ng); }
  }
  return got;
};
E.c4GearAll = S => { if (E.c4(S)) for (const id of S.roster) E.c4Gear(S, id); };
// Who comes onto the ice for him: the one he's with, else Isolde, else Bram.
E.c4Fetcher = S => {
  const here = id => S.roster.includes(id) && !(S.flags.gone || []).includes(id);
  const pt = E.partner(S);
  if (pt && here(pt)) return pt;
  return ['isolde', 'bram', 'wren', 'dace', 'hesk', 'morwen', 'aldric'].find(here) || null;
};
E.C4_KEEP_ORDER = ['bram', 'isolde', 'wren', 'dace', 'hesk', 'morwen', 'aldric'];
E.C4_HOLDS = ['white_road', 'tower_ice', 'court_ice'];
E.c4Start = function (S) {
  const f = S.flags, fetch = E.c4Fetcher(S);
  f.c4_on = true; f.fetch = fetch; if (fetch) f['fetch_' + fetch] = true;
  if (fetch && E.partner(S) === fetch) f.fetch_love = true;
  f.c3_light = !f.c3_end || f.c3_end === 'lighthouse';
  const kept = E.C4_KEEP_ORDER.filter(id => id !== fetch && S.roster.includes(id));
  for (const id of kept) E.removeHero(S, id);
  S.c4 = { kept, thawed: [] };
  S.party = ['hero', fetch].filter(id => id && S.roster.includes(id));
  for (const id of S.party) { E.respec(S, id); E.c4Gear(S, id); }
  for (const a of E.C4_HOLDS) if (E.keptIn(S, a).length) f['kept_' + a] = true;
  S.shopTier = Math.max(S.shopTier, 7);
};
// Two of the missing in each place; the last place takes any left over.
E.keptIn = (S, areaId) => {
  const k = (S.c4 && S.c4.kept) || [], i = E.C4_HOLDS.indexOf(areaId);
  return i < 0 ? [] : i === E.C4_HOLDS.length - 1 ? k.slice(2 * i) : k.slice(2 * i, 2 * i + 2);
};
E.c4Thaw = function (S, areaId) {
  const out = [];
  for (const id of E.keptIn(S, areaId)) {
    if (S.roster.includes(id) || (S.c4.thawed || []).includes(id)) continue;
    E.rejoinHero(S, id); E.respec(S, id); E.c4Gear(S, id);
    S.c4.thawed.push(id); out.push(id);
  }
  return out;
};
// The unmasking: whoever came for him was never there. The Hush wore them. They can't fight again.
E.c4Unmask = function (S) {
  const id = S.flags.fetch;
  S.flags.c4_unmasked = true;
  if (id && S.roster.includes(id)) E.removeHero(S, id);
  E.clampParty(S);
  for (const h of S.roster) if (S.party.length < 3 && !S.party.includes(h)) S.party.push(h);
};
E.forgeCost = g => (g.plus >= D.FORGE.length ? null : D.FORGE[g.plus]);
// ---------- Creature training and gear ----------
// One training point per level. Fangs, Hide and Instinct go to 5 (ranks 4 and 5 cost 2), the signature move to 3 (needs a first evolution).
E.TRAIN = {
  fang: { name: 'Fangs', max: 5, desc: '+10% Strength per rank' },
  hide: { name: 'Hide', max: 5, desc: '+10% HP and Defence per rank' },
  instinct: { name: 'Instinct', max: 5, desc: '+10% Speed, Magic and Resistance per rank' },
  sig: { name: 'Signature', max: 3, desc: '+12% to all its moves per rank', needForm: true },
};
E.trainCost = r => (r >= 3 ? 2 : 1);
E.trainSpent = c => { let n = 0; for (const k in (c.train || {})) for (let r = 0; r < c.train[k]; r++) n += E.trainCost(r); return n; };
E.trainPoints = c => c.lvl - E.trainSpent(c);
E.canTrain = (c, k) => { const r = (c.train || {})[k] || 0, d = E.TRAIN[k]; return r < d.max && (!d.needForm || c.form) && E.trainPoints(c) >= E.trainCost(r); };
E.trainCreature = function (c, k) {
  if (!E.canTrain(c, k)) return false;
  const before = E.creatureStats(c).maxHp;
  c.train = c.train || {}; c.train[k] = (c.train[k] || 0) + 1;
  c.hp += E.creatureStats(c).maxHp - before;
  return true;
};
E.beastGearOf = (S, c) => (c.gear != null ? E.gearOf(S, c.gear) : null);
E.equipBeast = function (S, cid, uid) {
  const c = S.creatures.find(x => x.cid === cid);
  if (!c) return false;
  for (const o of S.creatures) if (o !== c && o.gear === uid && uid != null) { o.gear = null; o.gearStats = null; }
  const before = E.creatureStats(c).maxHp;
  c.gear = uid;
  const g = uid != null ? E.gearOf(S, uid) : null;
  c.gearStats = g ? E.gearStats(g) : null;
  c.hp = Math.max(1, Math.min(E.creatureStats(c).maxHp, c.hp + E.creatureStats(c).maxHp - before));
  return true;
};
E.beastOwner = (S, uid) => S.creatures.find(c => c.gear === uid) || null;
// ---------- Awakening ----------
E.canAwaken = (S, id) => { const h = S.heroes[id]; return !h.awakened && h.lvl >= D.AWAKEN_LVL && E.canAfford(S, D.AWAKEN_COST); };
E.awaken = function (S, id) {
  if (!E.canAwaken(S, id)) return false;
  const before = E.heroStats(S, id);
  E.pay(S, D.AWAKEN_COST);
  S.heroes[id].awakened = true;
  const after = E.heroStats(S, id), h = S.heroes[id];
  h.hp += after.maxHp - before.maxHp; h.mp += after.maxMp - before.maxMp;
  return true;
};
E.canAfford = function (S, c) {
  if (!c || S.gold < c.gold) return false;
  for (const m in (c.mats || {})) if ((S.mats[m] || 0) < c.mats[m]) return false;
  return true;
};
E.pay = function (S, c) {
  S.gold -= c.gold;
  for (const m in (c.mats || {})) S.mats[m] -= c.mats[m];
};
E.canForge = (S, g) => E.canAfford(S, E.forgeCost(g));
E.forge = function (S, uid) {
  const g = E.gearOf(S, uid);
  if (!g || !E.canForge(S, g)) return false;
  E.pay(S, E.forgeCost(g));
  g.plus++;
  for (const c of S.creatures) if (c.gear === uid) c.gearStats = E.gearStats(g);
  E.clampParty(S);
  return true;
};
// Working the iron yourself (the forge mini game): it always takes, and good work pays.
// Masterwork tempers the piece (+5% its stats, up to three times); fine work hands back half the materials.
E.TEMPER_MAX = 3;
E.forgeWork = function (S, uid, grade) {
  const g = E.gearOf(S, uid), c = g && E.forgeCost(g);
  if (!c || !E.forge(S, uid)) return null;
  const out = { tempered: false, back: [] };
  if (grade === 'master' && (g.temper || 0) < E.TEMPER_MAX) { g.temper = (g.temper || 0) + 1; out.tempered = true; for (const x of S.creatures) if (x.gear === uid) x.gearStats = E.gearStats(g); }
  if (grade === 'master' || grade === 'fine') for (const m in (c.mats || {})) { const n = Math.floor(c.mats[m] / 2); if (n) { S.mats[m] = (S.mats[m] || 0) + n; out.back.push(n + ' ' + D.MATS[m].name); } }
  S.forgeBest = Math.max(S.forgeBest || 0, grade === 'master' ? 3 : grade === 'fine' ? 2 : grade === 'rough' ? 1 : 0);
  E.clampParty(S);
  return out;
};
// Locks (the lockpicking mini game): more pins further in. Strongboxes turn up after fights when Dace is with you.
E.lockPins = id => Math.min(5, 3 + E.tierOf(id));
E.strongboxChance = (S, id, ground) => (S.party.includes('dace') ? (ground ? 0.35 : 0.22) : 0);
E.openStrongbox = function (S, id, clean, rng) {
  rng = rng || Math.random;
  const L = E.partyLevel(S), a = E.area(id), out = [];
  const gold = Math.round((40 + 14 * L) * (clean ? 1.5 : 1));
  S.gold += gold; out.push(gold + ' gold');
  const m = (a && a.mat) || 'ore', n = 1 + (clean ? 1 : 0) + E.tierOf(id);
  S.mats[m] = (S.mats[m] || 0) + n; out.push(n + ' ' + D.MATS[m].name);
  let g = null;
  if (rng() < (clean ? 0.6 : 0.3)) { g = E.rollLoot(S, L, clean ? 0.3 : 0.15, rng); if (g) out.push(E.gearName(g)); }
  if (rng() < 0.25) { S.bag.hi_potion = (S.bag.hi_potion || 0) + 1; out.push('1 ' + D.ITEMS.hi_potion.name); }
  S.picked = (S.picked || 0) + 1;
  return { got: out, gearUid: g && g.uid };
};
// ---------- The Proving Stair: endless floors, a twist on each, a boon between ----------
// Opens after chapter one. Health carries from floor to floor; boons are the only healing. Gold is banked as you climb:
// leave and keep it all, fall and keep half. First time to each milestone floor pays extra.
E.TRIAL_TWISTS = {
  swift: { name: 'Quickened', desc: 'They move half again as fast.' },
  elite: { name: 'Champions', desc: 'Every one of them is an elite.' },
  horde: { name: 'The Crowd', desc: 'Two more of them than you\'d like.' },
  giant: { name: 'Giant', desc: 'One of them is enormous: twice the health and a harder hit.' },
  glass: { name: 'Glass', desc: 'They hit like hammers and break like glass.' },
  shield: { name: 'Shieldwall', desc: 'A shield-bearer guards the rest.' },
  weary: { name: 'Weary', desc: 'Your party starts this floor at most three quarters of their health.' },
  still: { name: 'The Still', desc: 'The cold goes for whoever heals.' },
  blood: { name: 'Blood Moon', desc: 'Everyone, both sides, hits a third harder.' },
};
E.TRIAL_BOONS = {
  mend: { name: 'Mend', desc: 'Everyone gets back 40% health and magic.' },
  raise: { name: 'Second Wind', desc: 'The fallen stand up at half health.' },
  fury: { name: 'Fury', desc: '+10% damage for the rest of the climb.' },
  ward: { name: 'Ward', desc: '8% less damage taken for the rest of the climb.' },
  purse: { name: 'Purse', desc: 'Half this floor\'s gold again, banked.' },
  surge: { name: 'Kindling', desc: 'Ember Surge +50.' },
  satchel: { name: 'Satchel', desc: 'Two Greater Potions.' },
};
E.TRIAL_MILES = [5, 10, 15, 20, 25, 30, 40, 50];
E.trialOpen = S => E.ch1Done(S);
E.trialState = S => (S.trial = S.trial || { best: 0, got: {}, runs: 0, run: null });
E.trialGold = (S, floor) => Math.round((20 + 4 * E.partyLevel(S)) * (1 + floor * 0.15));
E.trialLevel = (S, floor) => E.partyLevel(S) - 2 + Math.ceil(floor * 0.5);
E.trialPool = S => {
  const pool = [], bosses = [];
  for (const a of D.AREAS) if (S.areas[a.id] && S.areas[a.id].cleared) { pool.push(...a.pool); bosses.push(a.boss[0].t); }
  return { pool: pool.length ? pool : D.AREAS[0].pool, bosses };
};
E.trialStart = function (S) {
  const T = E.trialState(S);
  E.healParty(S);
  T.run = { floor: 0, bank: 0, fury: 1, ward: 1, party: S.party.slice(), hp: {}, twist: null, seed: Math.floor(Math.random() * 1e9) };
  T.runs = (T.runs || 0) + 1;
  for (const id of S.party) T.run.hp[id] = { hp: S.heroes[id].hp, mp: S.heroes[id].mp };
  E.trialNext(S);
  return T.run;
};
// Rolls the next floor: its foes and its twist (seeded per floor so leaving and coming back shows the same one).
E.trialNext = function (S, rng) {
  const R = E.trialState(S).run, f = R.floor + 1;
  let seed = (R.seed + f * 7919) % 2147483647;
  rng = rng || (() => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; });
  const keys = Object.keys(E.TRIAL_TWISTS), twist = f === 1 ? null : keys[Math.floor(rng() * keys.length)];
  const L = E.trialLevel(S, f), { pool, bosses } = E.trialPool(S), specs = [];
  if (f % 5 === 0 && bosses.length) {
    specs.push({ t: bosses[Math.floor(rng() * bosses.length)], lvl: L, boss: true, hpx: 0.85 });
    specs.push({ t: pool[Math.floor(rng() * pool.length)], lvl: L - 1 });
  } else {
    const n = 2 + (rng() < 0.5 ? 1 : 0) + (f >= 8 ? 1 : 0);
    for (let i = 0; i < n; i++) specs.push({ t: pool[Math.floor(rng() * pool.length)], lvl: L + (rng() < 0.3 ? 1 : 0) });
    if (f >= 4 && rng() < 0.3) specs[0].elite = Object.keys(D.ELITES)[Math.floor(rng() * Object.keys(D.ELITES).length)];
  }
  const ek = Object.keys(D.ELITES);
  if (twist === 'swift') for (const x of specs) x.spd = 1.5;
  if (twist === 'elite') for (const x of specs) if (!x.boss) x.elite = ek[Math.floor(rng() * ek.length)];
  if (twist === 'horde') for (let i = 0; i < 2 && specs.length < 5; i++) specs.push({ t: pool[Math.floor(rng() * pool.length)], lvl: L - 1 });
  if (twist === 'giant') { const x = specs.find(s => !s.boss) || specs[0]; x.hpx = (x.hpx || 1) * 2; x.pow = (x.pow || 1) * 1.2; x.name = 'Giant ' + D.ENEMIES[x.t].name; }
  if (twist === 'glass') for (const x of specs) { x.hpx = (x.hpx || 1) * 0.6; x.pow = (x.pow || 1) * 1.45; }
  if (twist === 'shield') { const x = specs.find(s => !s.boss && !s.elite); if (x) x.guard = true; else specs.push({ t: pool[0], lvl: L, guard: true }); }
  R.specs = specs; R.twist = twist;
  // a landing with a fire before every fifth floor: half your health back, once
  R.landing = f % 5 === 0 && R.landed !== f;
  if (R.landing) {
    R.landed = f;
    for (const id of R.party) { const st = E.heroStats(S, id), x = R.hp[id]; if (x) { x.hp = Math.min(st.maxHp, x.hp + Math.round(st.maxHp * 0.5)); x.mp = Math.min(st.maxMp, x.mp + Math.round(st.maxMp * 0.5)); } }
  }
  return R;
};
// Battle options for this floor: the run's fury and ward, and the twist's rules.
E.trialOpts = function (S) {
  const R = E.trialState(S).run, o = { dmgMult: R.fury, takeMult: R.ward, reads: true };
  if (R.twist === 'blood') { o.dmgMult *= 1.33; o.takeMult *= 1.33; }
  if (R.twist === 'still') o.tier = 2;
  return o;
};
// Before a floor: put the run's health back on the party (the world outside keeps its own).
E.trialEnter = function (S) {
  const R = E.trialState(S).run;
  S.party = R.party.filter(id => S.roster.includes(id) && !(S.flags.gone || []).includes(id));
  for (const id of S.party) {
    const st = E.heroStats(S, id), x = R.hp[id] || { hp: st.maxHp, mp: st.maxMp };
    S.heroes[id].hp = Math.min(st.maxHp, x.hp); S.heroes[id].mp = Math.min(st.maxMp, x.mp);
    if (R.twist === 'weary') S.heroes[id].hp = Math.min(S.heroes[id].hp, Math.round(st.maxHp * 0.75));
  }
};
// After a floor: record health, then heal the party for the world outside.
E.trialAfter = function (S, won) {
  const T = E.trialState(S), R = T.run, out = { floor: R.floor + 1, got: [] };
  if (!won) {
    const keep = Math.floor(R.bank / 2);
    S.gold += keep; out.kept = keep; out.lost = R.bank - keep; out.best = T.best;
    T.run = null; E.healParty(S);
    return out;
  }
  R.floor++;
  for (const id of S.party) R.hp[id] = { hp: S.heroes[id].hp, mp: S.heroes[id].mp };
  const gold = E.trialGold(S, R.floor); R.bank += gold; out.gold = gold;
  if (R.floor > T.best) { T.best = R.floor; out.newBest = true; }
  if (E.TRIAL_MILES.includes(R.floor) && !T.got[R.floor]) { T.got[R.floor] = true; out.got = E.trialMilestone(S, R.floor); }
  E.healParty(S);
  return out;
};
E.trialMilestone = function (S, f) {
  const got = [], L = E.partyLevel(S), tome = n => { for (const h of S.roster) S.heroes[h].points += n; got.push(n > 1 ? n + ' Tomes of Insight' : 'a Tome of Insight'); };
  const roll = luck => { const g = E.rollLoot(S, L + 2, luck); if (g) { got.push(E.gearName(g)); got.uid = g.uid; } };
  if (f === 5) tome(1);
  else if (f === 10) { roll(0.35); S.mats.shard = (S.mats.shard || 0) + 3; got.push('3 Ember Shards'); }
  else if (f === 15) { tome(1); S.mats.emberglass = (S.mats.emberglass || 0) + 3; got.push('3 Emberglass'); }
  else if (f === 20) roll(0.6);
  else if (f === 25) tome(2);
  else roll(0.9);
  return got;
};
E.trialLeave = function (S) {
  const T = E.trialState(S), R = T.run;
  if (!R) return 0;
  S.gold += R.bank; T.run = null;
  return R.bank;
};
// Three boons to choose from after a win. Second Wind only if someone is down.
E.trialBoonChoice = function (S, rng) {
  rng = rng || Math.random;
  const R = E.trialState(S).run;
  let keys = Object.keys(E.TRIAL_BOONS).filter(k => k !== 'raise' || R.party.some(id => R.hp[id] && R.hp[id].hp <= 0));
  if (!S.surgeTier) keys = keys.filter(k => k !== 'surge');
  const out = [];
  if (keys.includes('raise')) { out.push('raise'); keys = keys.filter(k => k !== 'raise'); }
  while (out.length < 3 && keys.length) out.push(keys.splice(Math.floor(rng() * keys.length), 1)[0]);
  return out;
};
E.trialBoon = function (S, k) {
  const R = E.trialState(S).run;
  if (!R) return;
  for (const id of R.party) {
    const st = E.heroStats(S, id), x = R.hp[id] || (R.hp[id] = { hp: st.maxHp, mp: st.maxMp });
    if (k === 'mend' && x.hp > 0) { x.hp = Math.min(st.maxHp, x.hp + Math.round(st.maxHp * 0.4)); x.mp = Math.min(st.maxMp, x.mp + Math.round(st.maxMp * 0.4)); }
    if (k === 'raise' && x.hp <= 0) x.hp = Math.round(st.maxHp * 0.5);
  }
  if (k === 'fury') R.fury = +(R.fury * 1.1).toFixed(3);
  if (k === 'ward') R.ward = Math.max(0.5, +(R.ward * 0.92).toFixed(3));
  if (k === 'purse') R.bank += Math.round(E.trialGold(S, R.floor) / 2);
  if (k === 'surge') S.surge = Math.min(100, (S.surge || 0) + 50);
  if (k === 'satchel') S.bag.hi_potion = (S.bag.hi_potion || 0) + 2;
  R.boons = (R.boons || []).concat(k);
};
// ---------- Ice fishing (chapter three places, one go of three casts per place per rest) ----------
E.FISH = {
  silver_char: { name: 'Silver Char', w: 40, kg: [0.4, 1.6], fight: 0.8, weight: 0.8, quick: 0.8 },
  ice_perch: { name: 'Ice Perch', w: 25, kg: [0.3, 1.1], fight: 0.9, weight: 0.7, quick: 0.75 },
  frost_pike: { name: 'Frost Pike', w: 14, kg: [3, 9], fight: 1.3, weight: 1.3, quick: 0.6 },
  glass_eel: { name: 'Glass Eel', w: 8, kg: [1, 3], fight: 1.6, weight: 1, quick: 0.5 },
  kept_carp: { name: 'Kept Carp', w: 4, kg: [8, 20], fight: 1.1, weight: 1.8, quick: 0.55 },
  boot: { name: 'Old Boot', w: 9, kg: [0.6, 0.9], fight: 0.3, weight: 0.6, quick: 0.9 },
};
E.fishOpen = (S, id) => { const a = E.area(id); return !!(a && a.cold); };
E.fishReady = (S, id) => E.fishOpen(S, id) && !E.mapState(S, id).used.fish;
E.rollFish = function (rng) {
  rng = rng || Math.random;
  const ks = Object.keys(E.FISH), tot = ks.reduce((t, k) => t + E.FISH[k].w, 0);
  let r = rng() * tot;
  for (const k of ks) { r -= E.FISH[k].w; if (r <= 0) return Object.assign({ id: k }, E.FISH[k]); }
  return Object.assign({ id: ks[0] }, E.FISH[ks[0]]);
};
// What a fish is worth, as text (before) and paid (on landing).
E.fishReward = function (S, k, pay) {
  const L = E.partyLevel(S);
  const r = { silver_char: { gold: 10 + 2 * L, items: { potion: 1 } }, ice_perch: { items: { ether: 1 } }, frost_pike: { gold: 60 + 6 * L },
    glass_eel: { mats: { emberglass: 2 } }, kept_carp: { tome: true }, boot: { gold: 1 } }[k];
  return pay ? E.applyReward(S, r) : r;
};
E.landFish = function (S, k, kg) {
  S.fishLog = S.fishLog || {};
  const f = S.fishLog[k] || (S.fishLog[k] = { n: 0, best: 0 });
  f.n++; const big = +kg > f.best; if (big) f.best = +kg;
  return { got: E.fishReward(S, k, true), big };
};

// ---------- Old puzzles in the cold places: ice crossings and rune stones, three each, paid the first time ----------
E.PUZZLES = {
  stillwater: { kind: 'ice', name: 'Ice crossing', list: [{ n: 6, par: 4 }, { n: 7, par: 6 }, { n: 8, par: 8 }] },
  hoarwood: { kind: 'runes', name: 'Rune stones', list: [{ n: 3, k: 3 }, { n: 4, k: 5 }, { n: 4, k: 7 }] },
  lantern_college: { kind: 'runes', name: 'Rune locks', list: [{ n: 4, k: 6 }, { n: 5, k: 7 }, { n: 5, k: 10 }] },
  still_heart: { kind: 'ice', name: 'The frozen sea', list: [{ n: 8, par: 7 }, { n: 9, par: 9 }, { n: 9, par: 11 }] },
};
E.puzzleDone = (S, id, i) => !!(S.puzzles && S.puzzles[id + '_' + i]);
E.puzzleReward = function (S, id, i, under) {
  const L = E.partyLevel(S), got = [];
  if (i === 0) { const gd = (60 + 8 * L) * (under ? 2 : 1); S.gold += gd; got.push(gd + ' gold'); S.mats.emberglass = (S.mats.emberglass || 0) + (under ? 2 : 1); got.push((under ? 2 : 1) + ' Emberglass'); }
  if (i === 1) { const g = E.rollLoot(S, L + 1, under ? 0.5 : 0.3); if (g) { got.push(E.gearName(g)); got.uid = g.uid; } }
  if (i === 2) { for (const h of S.roster) S.heroes[h].points += under ? 2 : 1; got.push(under ? 'two Tomes of Insight' : 'a Tome of Insight'); }
  return got;
};
E.solvePuzzle = function (S, id, i, moves, par) {
  S.puzzles = S.puzzles || {};
  const k = id + '_' + i, first = !S.puzzles[k];
  if (first || moves < S.puzzles[k]) S.puzzles[k] = moves;
  return first ? E.puzzleReward(S, id, i, moves <= par) : null;
};
E.sellPrice = g => Math.floor(D.GEAR[g.id].price * 0.4 * (1 + 0.3 * g.plus));

// ---------- Buildings and training ----------
E.buildCost = (S, b) => W.BUILDINGS[b].levels[S.buildings[b] || 0] || null;
E.ch1Done = S => !!(S.areas.tower && S.areas.tower.cleared);
E.reqMet = (S, req) => !req || (req === 'ch1' ? E.ch1Done(S) : req === 'ch2' ? !!S.flags.chapter2_done : true);
E.build = function (S, b) {
  const c = E.buildCost(S, b);
  if (!c || !E.reqMet(S, c.req) || !E.canAfford(S, c)) return false;
  E.pay(S, c);
  S.buildings[b] = (S.buildings[b] || 0) + 1;
  return true;
};
E.sparCost = S => 40 + 20 * (S.buildings.yard || 0);
E.sparXp = (S, id) => Math.round(E.xpNext(S.heroes[id].lvl) * (S.buildings.yard >= 3 ? 0.65 : S.buildings.yard >= 2 ? 0.5 : 0.35));
E.sparMax = S => (S.buildings.yard || 0) >= 4 ? 2 : 1;
E.sparLeft = (S, id) => E.sparMax(S) - (S.spar[id] === true ? 1 : S.spar[id] || 0);
E.spar = function (S, id) {
  if (!S.buildings.yard || E.sparLeft(S, id) <= 0 || S.gold < E.sparCost(S)) return null;
  S.gold -= E.sparCost(S);
  S.spar[id] = (S.spar[id] === true ? 1 : S.spar[id] || 0) + 1;
  const xp = E.sparXp(S, id);
  return { xp, levels: E.gainXp(S, id, xp) };
};

// ---------- Maps ----------
const mapCache = {};
E.areaIndex = id => D.AREAS.findIndex(a => a.id === id);
E.area = id => D.AREAS[E.areaIndex(id)];
E.map = function (id) {
  if (W.MAPS[id]) return W.MAPS[id];
  return mapCache[id] || (mapCache[id] = W.genMap(E.area(id)));
};
E.node = (id, nid) => E.map(id).nodes.find(n => n.id === nid);
E.mapState = function (S, id) {
  if (!S.maps[id]) {
    const start = E.map(id).nodes[0].id;
    S.maps[id] = { at: start, visited: { [start]: true }, done: {}, used: {} };
  }
  return S.maps[id];
};
E.neighbours = function (id, nid) {
  const out = [];
  for (const [a, b] of E.map(id).edges) { if (a === nid) out.push(b); else if (b === nid) out.push(a); }
  return out;
};
E.visible = (S, n) => !n.hidden || !!S.flags[n.hidden];
E.revealed = function (S, id) {
  const st = E.mapState(S, id), out = new Set();
  for (const n of E.map(id).nodes) {
    if (!E.visible(S, n)) continue;
    if (st.visited[n.id]) { out.add(n.id); for (const x of E.neighbours(id, n.id)) if (E.visible(S, E.node(id, x))) out.add(x); }
  }
  return out;
};
E.NEED = {
  burn: 'Needs someone who knows Fire magic in the party.',
  lock: 'Needs Dace in the party to pick the lock.',
  beast: 'Needs Hesk in the party to get near the animals.',
  seal: 'Sealed by a knight\'s oath. Needs Aldric in the party.',
  hex: 'Hidden by magic. Needs Morwen in the party to see the way.',
};
E.meets = function (S, need) {
  if (!need) return true;
  if (need === 'burn') return S.party.some(h => (S.heroes[h].talents.fire || 0) >= 1);
  if (need === 'lock') return S.party.includes('dace');
  if (need === 'beast') return S.party.includes('hesk');
  if (need === 'seal') return S.party.includes('aldric');
  if (need === 'hex') return S.party.includes('morwen');
  return !!S.flags[need];
};
// Can the party walk to this node now? Returns null if fine, or a reason.
E.moveBlock = function (S, id, nid) {
  const st = E.mapState(S, id), n = E.node(id, nid);
  if (!n || !E.revealed(S, id).has(nid)) return 'You can\'t see a way there yet.';
  if (nid === st.at) return 'You\'re already here.';
  const adjacent = E.neighbours(id, st.at).includes(nid);
  if (!adjacent && !st.visited[nid]) return 'Too far. Get closer first.';
  if (!E.meets(S, n.need) && !st.done[nid]) return E.NEED[n.need] || 'Something is missing.';
  return null;
};
E.nodeLevel = function (S, id, n) {
  const a = E.area(id);
  if (S.areas[id].cleared) return a.lvl[1];
  return Math.round(a.lvl[0] + (a.lvl[1] - a.lvl[0]) * (7 - n.y) / 7);
};
E.randomFight = function (S, id, n, rng) {
  rng = rng || Math.random;
  const a = E.area(id), base = E.nodeLevel(S, id, n);
  const size = a.size[0] + Math.floor(rng() * (a.size[1] - a.size[0] + 1));
  const out = [];
  // Ordinary fights keep up with the party: never more than a level below it (at it from chapter two, one over on Hard).
  const tier = E.tierOf(id), floor = E.partyLevel(S) + E.TUNE.floor[tier] + (E.hard(S) ? 1 : 0);
  for (let i = 0; i < size; i++) out.push({ t: a.pool[Math.floor(rng() * a.pool.length)], lvl: Math.max(floor, clamp(base + Math.round(rng() - 0.3), a.lvl[0], a.lvl[1] + 1)) });
  // From the Mill Road on, some fights have an elite: one enemy made tougher with a twist. More of them later on.
  const idx = D.AREAS.findIndex(x => x.id === id), keys = Object.keys(D.ELITES);
  const eChance = (S.areas[id].cleared ? 0.2 : 0.12) + E.TUNE.elite[tier] + (E.hard(S) ? 0.1 : 0);
  if (idx >= 1 && rng() < eChance) {
    const i = Math.floor(rng() * out.length);
    out[i].elite = keys[Math.floor(rng() * keys.length)];
    if (tier >= 2 && out.length > 1 && rng() < 0.3) out[(i + 1) % out.length].elite = keys[Math.floor(rng() * keys.length)];
  }
  // From chapter two, a bigger group may bring a shield-bearer: the others take less while it stands.
  if (tier >= 1 && out.length >= 3 && rng() < 0.3) { const j = out.findIndex(o => !o.elite); if (j >= 0) out[j].guard = true; }
  return out;
};
// ---------- Hunting grounds ----------
// How far into the game a place is: 0 chapter one, 1 chapter two, 2 chapter three.
E.tierOf = id => { const a = E.area(id); return !a ? 0 : a.c4 ? 3 : a.c3 ? 2 : a.c2 ? 1 : 0; };
E.hard = S => !!(S.opts && S.opts.hard);
// Per chapter: how often foes gang up on the weakest, the lowest level an ordinary foe can be against the party, extra elite chance.
E.TUNE = { focus: [0.2, 0.35, 0.45, 0.55], floor: [-2, -1, 0, 1], elite: [0.02, 0.06, 0.1, 0.12] };
E.C4_FOE = { foe: { hp: 3, pow: 1.9, def: 1.15 }, boss: { hp: 3, pow: 1.55, def: 1.15 } };
E.HARD_PAY = 1.5;
// Scars: every hero standing at the end of a Hard win earns them. Bosses and apexes count most.
E.gainScars = function (S, B, out) {
  const G = D.SCAR_GAIN;
  let n = G.win;
  for (const e of B.dead) n += e.apex ? G.apex : e.isBoss ? G.boss : e.elite ? G.elite : 0;
  S.scars = S.scars || {};
  out.scars = n; out.scarUps = []; out.hardTomes = [];
  // the first Hard kill of each boss or apex pays a Tome of Insight
  S.hardKills = S.hardKills || {};
  for (const e of B.dead) if ((e.isBoss || e.apex) && !e.tpl.minion) { const k = e.apex ? 'apex_' + e.apex : e.t; if (!S.hardKills[k] && (D.ENEMIES[e.t].boss || e.apex)) { S.hardKills[k] = true; for (const id of S.roster) S.heroes[id].points += 1; out.hardTomes.push(e.name); } }
  for (const h of B.heroes) {
    if (h.isCreature || h.isCompany || h.hp <= 0 || !D.HARD_ART[h.id]) continue;
    const before = E.scars(S, h.id), after = before + n;
    S.scars[h.id] = after;
    for (const k of ['art', 'hardened', 'art2', 'legend']) if (before < D.SCARS[k] && after >= D.SCARS[k]) out.scarUps.push({ id: h.id, k });
  }
};
E.huntChain = (S, id) => (S.hunt && S.hunt.area === id ? S.hunt.chain : 0);
E.huntMult = (S, id) => Math.min(2, 1 + 0.2 * E.huntChain(S, id));
// Always above the party, so the grounds stay a risk however far you've come.
E.partyLevel = S => Math.round(S.party.reduce((t, h) => t + S.heroes[h].lvl, 0) / S.party.length);
E.huntLevel = (S, id) => Math.max(E.area(id).boss[0].lvl + 1, E.partyLevel(S)) + Math.floor(E.huntChain(S, id) / 2);
E.huntFight = function (S, id, rng) {
  rng = rng || Math.random;
  const a = E.area(id), L = E.huntLevel(S, id), size = Math.min(4, a.size[1]), keys = Object.keys(D.ELITES);
  const out = [];
  for (let i = 0; i < size; i++) out.push({ t: a.pool[Math.floor(rng() * a.pool.length)], lvl: L + (rng() < 0.3 ? 1 : 0) });
  const elites = E.huntChain(S, id) >= 5 ? 2 : rng() < 0.35 ? 1 : 0;
  for (let i = 0; i < elites; i++) out[i].elite = keys[Math.floor(rng() * keys.length)];
  return out;
};
// Later apexes hit harder: parties there have far more tools.
E.APEX_LATE = { c2: { hp: 2.2, pow: 1.35 }, c3: { hp: 2.6, pow: 1.45 } };
E.apexSpec = (S, id) => {
  const ap = W.APEX[id];
  const A = E.area(id), k = A.c3 ? E.APEX_LATE.c3 : A.c2 ? E.APEX_LATE.c2 : { hp: 1, pow: 1 };
  return [{ t: ap.t, lvl: Math.max(A.boss[0].lvl + 4, E.partyLevel(S) + 3), name: ap.name, hpx: 5.5 * k.hp * (ap.hp || 1), pow: 1.4 * k.pow * (ap.pow || 1), apex: id,
    mech: { windup: { every: 3, skill: 'apex_fury', text: ap.name + ' gathers itself to strike the whole party. Defend!' } } }];
};
E.apexUp = (S, id) => !!(S.areas[id] && S.areas[id].cleared && !(S.apexDown || {})[id]);
// After a hunting ground fight: the chain grows on a win and breaks on a loss. Returns what the apex paid, if it fell.
E.huntResult = function (S, id, res) {
  if (!res.won) { S.hunt = null; return null; }
  S.hunt = { area: id, chain: E.huntChain(S, id) + 1 };
  // A short breather after each win: everyone standing gets back a fifth of their health.
  for (const h of S.party) { const st = E.heroStats(S, h), x = S.heroes[h]; if (x.hp > 0) x.hp = Math.min(st.maxHp, x.hp + Math.round(st.maxHp * 0.2)); }
  if (!res.apex) return null;
  S.apexDown = S.apexDown || {}; S.apexDown[id] = true;
  S.apexKills = S.apexKills || {};
  const first = !S.apexKills[id];
  S.apexKills[id] = (S.apexKills[id] || 0) + 1;
  const r = first ? { gear: W.APEX[id].trophy, tome: true } : { gold: 150 + 40 * E.area(id).boss[0].lvl, mats: { shard: 2, ore: 2 } };
  return { first, got: E.applyReward(S, r), gearUid: r._uid };
};
// Bounties: up to two at a time, in cleared areas. Every third one paid also gives a Tome of Insight.
E.bounties = function (S, rng) {
  rng = rng || Math.random;
  S.bounties = S.bounties || [];
  const cleared = D.AREAS.filter(a => S.areas[a.id] && S.areas[a.id].cleared);
  for (let tries = 0; S.bounties.length < 2 && cleared.length && tries < 30; tries++) {
    const a = cleared[Math.floor(rng() * cleared.length)], t = a.pool[Math.floor(rng() * a.pool.length)];
    if (S.bounties.some(b => b.area === a.id && b.t === t)) continue;
    const need = W.BOUNTY_N[Math.floor(rng() * W.BOUNTY_N.length)];
    S.bounties.push({ area: a.id, t, need, have: 0, gold: Math.round((40 + 18 * a.boss[0].lvl) * need / 4) });
  }
  return S.bounties;
};
E.bountyKills = function (S, id, kills) {
  const done = [];
  for (const b of (S.bounties || [])) {
    if (b.area !== id) continue;
    b.have = Math.min(b.need, b.have + kills.filter(k => k === b.t).length);
    if (b.have >= b.need) {
      S.bountiesDone = (S.bountiesDone || 0) + 1;
      const r = { gold: b.gold, mats: { [E.area(id).mat]: 2 }, tome: S.bountiesDone % 3 === 0 };
      done.push({ b, got: E.applyReward(S, r) });
    }
  }
  S.bounties = (S.bounties || []).filter(b => b.have < b.need);
  return done;
};
// Moves along the map. May return an ambush to fight before arriving.
E.move = function (S, id, nid, rng) {
  rng = rng || Math.random;
  const st = E.mapState(S, id), n = E.node(id, nid);
  const firstTime = !st.visited[nid];
  st.at = nid; st.visited[nid] = true; S.stats.steps++;
  const calm = ['start', 'camp', 'boss', 'quest'].includes(n.t) || ((n.t === 'fight' || n.t === 'den') && !st.done[nid]);
  if (!calm && rng() < (firstTime ? 0.3 : 0.18)) return { ambush: E.randomFight(S, id, n, rng) };
  return {};
};
E.applyReward = function (S, r) {
  const out = [];
  if (!r) return out;
  if (r.gold) { S.gold += r.gold; out.push(r.gold + ' gold'); }
  for (const k in (r.items || {})) { S.bag[k] = (S.bag[k] || 0) + r.items[k]; out.push(r.items[k] + ' ' + D.ITEMS[k].name); }
  for (const k in (r.mats || {})) { S.mats[k] = (S.mats[k] || 0) + r.mats[k]; out.push(r.mats[k] + ' ' + D.MATS[k].name); }
  if (r.gear) { const g = E.addGear(S, r.gear); S.flags.got[r.gear] = true; out.push(D.GEAR[r.gear].name); r._uid = g.uid; }
  if (r.tome) { for (const h of S.roster) S.heroes[h].points += 1; out.push('a Tome of Insight (+1 talent point each)'); }
  return out;
};
// What happens on arriving at the current node.
E.arrive = function (S, id) {
  const st = E.mapState(S, id), n = E.node(id, st.at);
  switch (n.t) {
    case 'fight': case 'den':
      if (!st.done[n.id]) return { type: 'fight', enemies: n.enemies, node: n.id };
      return { type: 'none' };
    case 'treasure': {
      if (st.done[n.id]) return { type: 'none' };
      st.done[n.id] = true;
      if (n.flag) S.flags[n.flag] = true;
      for (const f of (n.flags || [])) S.flags[f] = true;
      const got = E.applyReward(S, n.reward);
      if (n.note) got.push(n.note);
      return { type: 'treasure', got, gearUid: n.reward && n.reward._uid };
    }
    case 'gather': {
      if (st.used[n.id]) return { type: 'none', note: 'Picked clean for now. It grows back after you rest at the keep.' };
      st.used[n.id] = true;
      return { type: 'gather', got: E.applyReward(S, { mats: n.mats, items: n.items }) };
    }
    case 'camp': {
      let healed = false;
      if (!st.used[n.id]) {
        st.used[n.id] = true; healed = true;
        const k = E.CAMP_HEAL * (E.hard(S) ? 0.6 : 1);
        for (const h of S.roster) {
          const hs = E.heroStats(S, h), x = S.heroes[h];
          if (x.hp > 0) { x.hp = Math.min(hs.maxHp, x.hp + Math.round(hs.maxHp * k)); x.mp = Math.min(hs.maxMp, x.mp + Math.round(hs.maxMp * k)); }
        }
        for (const c of S.creatures) if (c.hp > 0) c.hp = Math.min(E.creatureStats(c).maxHp, c.hp + Math.round(E.creatureStats(c).maxHp * k));
      }
      const talk = (n.talks || []).find(k => !S.flags.seen[k] && (E.TALK_REQ[k] ? S.roster.includes(E.TALK_REQ[k]) : true));
      return { type: 'camp', healed, talk };
    }
    case 'event': return st.done[n.id] ? { type: 'none' } : { type: 'event', ev: n.ev };
    case 'quest': return { type: 'quest', q: n.q };
    case 'boss': return S.areas[id].cleared ? { type: 'none' } : { type: 'boss' };
    default: return { type: 'none' };
  }
};
// After winning a fixed fight on a node.
E.winNode = function (S, id, nid) {
  const st = E.mapState(S, id), n = E.node(id, nid);
  if (st.done[nid]) return {};
  st.done[nid] = true;
  const out = { got: E.applyReward(S, n.reward), gearUid: n.reward && n.reward._uid };
  if (n.win) {
    if (n.win.flag) S.flags[n.win.flag] = true;
    if (n.win.recruit) E.recruit(S, n.win.recruit);
    out.scene = n.win.scene;
  }
  return out;
};
E.eventChoice = function (S, id, nid, idx) {
  const st = E.mapState(S, id), n = E.node(id, nid), ev = W.EVENTS[n.ev];
  if (st.done[nid]) return null;
  st.done[nid] = true;
  const o = ev.choices[idx].out;
  if (o.flag) S.flags[o.flag] = true;
  if (o.flag2) S.flags[o.flag2] = true;
  E.applyReward(S, o);
  if (o.xp) for (const h of S.party) if (S.heroes[h].hp > 0) E.gainXp(S, h, o.xp);
  return o.text;
};
E.CAMP_HEAL = 0.25;
// Kindling, the camp dice game. A win pays double the stake and +2 trust, once per hero per rest.
E.DICE_STAKES = [0, 50, 200];
E.diceReady = (S, id) => !(S.diced || {})[id];
E.diceResult = function (S, id, stake, won) {
  S.diced = S.diced || {}; S.diced[id] = true;
  const out = { gold: 0, trust: 0 };
  if (won) { out.gold = stake; out.trust = 2; S.gold += stake * 2; E.addTrust(S, { [id]: 2 }); }
  else S.gold = Math.max(0, S.gold - stake);
  return out;
};

E.TALK_REQ = { camp_hesk: 'hesk', camp_dace: 'dace', camp_aldric: 'aldric', camp_morwen: 'morwen', camp_wren: 'wren', camp_thorn: 'wren' };
E.pages = S => (S.flags.seen && S.flags.seen.barrows_out ? 1 : 0) + (S.flags.journal2 ? 1 : 0) + (S.flags.journal3 ? 1 : 0);
// A hero leaving the party, for now or for good. Their gear goes back to the stores.
E.removeHero = function (S, id) {
  if (!S.roster.includes(id)) return;
  const h = S.heroes[id];
  h.stash = Object.assign({}, h.equip);
  h.equip = { weapon: null, armour: null, charm: null };
  S.roster = S.roster.filter(x => x !== id);
  S.flags.gone = (S.flags.gone || []).concat([id]);
  if (S.party.includes(id)) {
    S.party = S.party.filter(x => x !== id);
    const spare = S.roster.find(x => !S.party.includes(x));
    if (spare) S.party.push(spare);
  }
};
E.rejoinHero = function (S, id) {
  if (S.roster.includes(id)) return;
  const h = S.heroes[id];
  const avg = Math.round(S.party.reduce((s, p) => s + S.heroes[p].lvl, 0) / Math.max(1, S.party.length));
  if (h.lvl < avg - 1) { h.points += 2 * (avg - 1 - h.lvl); h.lvl = avg - 1; h.xp = 0; }
  for (const slot in (h.stash || {})) if (h.stash[slot] && E.gearOf(S, h.stash[slot]) && !E.equippedBy(S, h.stash[slot])) h.equip[slot] = h.stash[slot];
  S.roster.push(id);
  S.flags.gone = (S.flags.gone || []).filter(x => x !== id);
  if (S.party.length < 3) S.party.push(id);
  const st = E.heroStats(S, id); h.hp = st.maxHp; h.mp = st.maxMp;
};
E.lanterns = S => ['lantern1', 'lantern2', 'lantern3'].filter(f => S.flags[f]).length;
E.quest = function (S, q) {
  if (q === 'aldric') {
    if (!S.flags.aldric_met) { S.flags.aldric_met = true; return 'aldric_meet'; }
    if (!S.flags.seal_found) return 'aldric_wait';
    if (!S.roster.includes('aldric')) { E.recruit(S, 'aldric'); return 'aldric_join'; }
    return 'aldric_after';
  }
  if (q === 'morwen') {
    if (!S.flags.morwen_met) { S.flags.morwen_met = true; return 'morwen_meet'; }
    if (E.lanterns(S) < 3) return 'morwen_wait';
    if (!S.roster.includes('morwen')) { E.recruit(S, 'morwen'); return 'morwen_join'; }
    return 'morwen_after';
  }
  if (q === 'hesk') {
    if (!S.flags.hesk_quest) { S.flags.hesk_quest = true; return 'hesk_meet'; }
    if (!S.flags.poachers) return 'hesk_wait';
    if (!S.roster.includes('hesk')) {
      E.recruit(S, 'hesk');
      const lvl = Math.max(2, S.heroes.hesk.lvl - 1);
      E.addCreature(S, 'wolf', lvl);
      return 'hesk_join';
    }
    return 'hesk_after';
  }
  return null;
};
E.explored = function (S, id) {
  const st = E.mapState(S, id), nodes = E.map(id).nodes.filter(n => E.visible(S, n));
  const v = nodes.filter(n => st.visited[n.id]).length;
  return Math.round(v / nodes.length * 100);
};

// ---------- Battle ----------
E.enemyStats = (tpl, L) => enemyStats(tpl, L);
function enemyStats(tpl, L) {
  const m = tpl.m;
  return {
    maxHp: Math.round(m.hp * (36 + 19 * L)),
    str: m.str * (8 + 2.9 * L), mag: m.mag * (8 + 2.9 * L),
    def: m.def * (4 + 2.2 * L), res: m.res * (4 + 2.2 * L),
    spd: m.spd * (8 + 0.8 * L), crit: 5,
  };
}

class Battle {
  constructor(S, specs, opts) {
    opts = opts || {};
    this.S = S; this.boss = !!opts.boss; this.rng = opts.rng || Math.random; this.opts = opts;
    // Enemies get cannier as the game goes on: they gang up on the weak, read repeated moves, and the cold goes for healers.
    this.tier = opts.tier != null ? opts.tier : opts.area ? E.tierOf(opts.area) : 0; this.hard = E.hard(S) && !opts.allies;
    this.reads = this.tier >= 1 || this.hard || !!opts.reads;
    this.heroes = S.party.map((id, i) => this.makeHero(id, i));
    const c = E.creatureOf(S, S.companion);
    if (c && c.hp > 0) this.heroes.push(this.makeCreature(c));
    // War battles: the army's companies fight beside the party on their own, like the creature does
    for (const [i, u] of (opts.allies || []).entries()) this.heroes.push(Object.assign({ side: 'h', isCompany: true, key: 'w' + i, statuses: {}, gauge: 0, weak: {}, flags: { immune: [] }, mp: 0, maxMp: 0, crit: 5, horde: true, hp: u.maxHp }, u));
    this.bond = Math.max(0, ...this.heroes.filter(h => !h.isCreature).map(h => h.flags.beastBond || 0));
    this.enemies = [];
    this.letters = {};
    for (const sp of specs) this.addEnemy(sp.t, sp.lvl, sp);
    this.renameEnemies();
    this.over = false; this.won = false; this.fled = false; this.turns = 0; this.dead = []; this.tamed = [];
    this.surge = S.surgeTier ? (S.surge || 0) : 0;
    for (const a of this.all()) a.gauge = this.rng() * 40 + (a.flags && a.flags.firstStrike ? 50 : 0);
  }
  makeHero(id, i) {
    const st = E.heroStats(this.S, id), h = this.S.heroes[id];
    return Object.assign(st, { side: 'h', id, key: 'h' + i, name: D.HEROES[id].name, sprite: D.HEROES[id].sprite, lvl: h.lvl,
      hp: clamp(h.hp, 0, st.maxHp), mp: clamp(h.mp, 0, st.maxMp), statuses: {}, gauge: 0, weak: {} });
  }
  makeCreature(c) {
    const st = E.creatureStats(c);
    return Object.assign(st, { side: 'h', isCreature: true, cid: c.cid, rec: c, key: 'c0', name: E.creatureName(c), sprite: E.creatureSprite(c), lvl: c.lvl,
      hp: clamp(c.hp, 0, st.maxHp), mp: 0, statuses: {}, gauge: 0, weak: {}, flags: { immune: [] }, stance: c.stance });
  }
  addEnemy(t, lvl, o) {
    o = o || {};
    const tpl = D.ENEMIES[t], st = enemyStats(tpl, lvl);
    if (o.hpx) st.maxHp = Math.round(st.maxHp * o.hpx);
    if (o.pow) { st.str *= o.pow; st.mag *= o.pow; }
    if (o.spd) st.spd *= o.spd;
    if (this.hard && !o.horde) { st.maxHp = Math.round(st.maxHp * 1.15); st.str *= 1.08; st.mag *= 1.08; }
    // chapter four: the Kept don't go down easily
    if (this.tier >= 3 && !o.horde) { const k = tpl.boss || o.boss ? E.C4_FOE.boss : E.C4_FOE.foe; st.maxHp = Math.round(st.maxHp * k.hp); st.str *= k.pow; st.mag *= k.pow; st.def *= k.def; st.res *= k.def; }
    let name = o.name || tpl.name;
    if (o.guard) { st.maxHp = Math.round(st.maxHp * 1.5); st.def *= 1.3; }
    const el = o.elite && D.ELITES[o.elite];
    if (el) {
      st.maxHp = Math.round(st.maxHp * 2.6); st.str *= 1.15; st.mag *= 1.15;
      if (o.elite === 'swift') st.spd *= 1.5;
      if (o.elite === 'spellward') st.res *= 2.2;
      if (o.elite === 'bloodthirsty') st.str *= 1.1;
      name = el.name + ' ' + name;
    }
    const a = Object.assign(st, { side: 'e', t, tpl, key: 'e' + (this.enemies.length), name, sprite: tpl.sprite, lvl,
      hp: st.maxHp, mp: 999, maxMp: 999, statuses: {}, gauge: this.rng() * 30, weak: tpl.weak || {}, flags: { immune: [] },
      isBoss: !!tpl.boss || !!o.boss, used: {}, base: name, big: !!o.hpx || !!o.boss || !!el,
      elite: el ? o.elite : null, guard: !!o.guard, apex: o.apex || null, learned: o.resist || null, mech: o.mech || tpl.mech || null, plated: !!(tpl.mech && tpl.mech.plated) || o.elite === 'ironhide', turnsTaken: 0 });
    if (o.resist) a.weak = Object.assign({}, a.weak, { [o.resist]: 0.4 });
    if (o.horde) { a.horde = true; a.xpx = o.xpx || 1; a.maxHp = a.hp = Math.round(o.hpSet); a.str = o.strSet; a.mag = o.strSet; if (o.defSet) a.def = a.res = o.defSet; a.big = true; }
    this.enemies.push(a);
    return a;
  }
  renameEnemies() {
    const counts = {};
    for (const e of this.enemies) counts[e.base] = (counts[e.base] || 0) + 1;
    for (const e of this.enemies) {
      if (counts[e.base] > 1 && !e.lettered) {
        this.letters[e.base] = (this.letters[e.base] || 0) + 1;
        e.name = e.base + ' ' + String.fromCharCode(64 + this.letters[e.base]);
        e.lettered = true;
      }
    }
  }
  all() { return this.heroes.concat(this.enemies); }
  alive(list) { return list.filter(a => a.hp > 0); }
  foes(a) { return a.side === 'h' ? this.enemies : this.heroes; }
  friends(a) { return a.side === 'h' ? this.heroes : this.enemies; }

  stat(a, k) {
    let v = a[k], s = a.statuses;
    if (k === 'str' && s.strUp) v *= 1.3;
    if (k === 'def') { if (s.defUp) v *= 1.5; if (s.defDown) v *= 0.6; }
    if (k === 'res' && s.resUp) v *= 1.5;
    return v;
  }
  rate(a) {
    let r = (a.spd + 20);
    if (a.statuses.slow) r *= 0.5;
    if (a.statuses.haste) r *= 1.6;
    return r;
  }
  advance() {
    const live = this.alive(this.all());
    let dt = Infinity;
    for (const a of live) dt = Math.min(dt, Math.max(0, (100 - a.gauge) / this.rate(a)));
    for (const a of live) a.gauge = Math.min(100, a.gauge + this.rate(a) * dt);
    const ready = live.filter(a => a.gauge >= 99.999).sort((x, y) => y.spd - x.spd);
    return ready[0];
  }
  mpCost(a, sk) {
    let c = sk.mp || 0;
    if (a.side === 'h' && a.flags.mpCut) c = Math.ceil(c * (1 - a.flags.mpCut));
    return c;
  }
  addSurge(n) {
    if (!this.S.surgeTier || this.surging) return;
    this.surge = Math.min(100, this.surge + n);
  }
  surgeReady() { return this.S.surgeTier > 0 && this.surge >= 100; }
  startTurn(a) {
    const ev = [];
    a.defending = false;
    const s = a.statuses;
    const tickDmg = (pct, label) => {
      let n = Math.max(1, Math.round(a.maxHp * (a.isBoss ? pct / 2.5 : pct)));
      if (this.holdingBack(a)) n = Math.max(0, Math.min(n, a.hp - 1));
      a.hp = Math.max(0, a.hp - n);
      ev.push({ t: 'dmg', who: a, n, dot: label });
    };
    if (a.mirror) { a.mirror--; if (!a.mirror) ev.push({ t: 'say', text: 'The black mirror shatters' }); }
    const stilled = !!s.still;
    if (s.poison) tickDmg(0.07, 'poison');
    if (s.burn && a.hp > 0) tickDmg(0.06, 'burn');
    if (s.regen && a.hp > 0) { const n = Math.round(a.maxHp * 0.08); a.hp = Math.min(a.maxHp, a.hp + n); ev.push({ t: 'heal', who: a, n }); }
    for (const k of Object.keys(s)) {
      s[k]--;
      if (s[k] <= 0) { delete s[k]; ev.push({ t: 'off', who: a, s: k }); }
    }
    if (a.hp <= 0) this.ko(a, ev);
    // Held in the Still: the turn is lost (fire from the party thaws it first)
    else if (stilled) { a.lostTurn = true; a.gauge = 0; ev.push({ t: 'say', text: a.name + ' is held in the Still' }); }
    this.check();
    return ev;
  }
  // Fire from the party thaws anyone held in the Still.
  thaw(ev) {
    for (const h of this.alive(this.heroes)) if (h.statuses.still) { delete h.statuses.still; ev.push({ t: 'off', who: h, s: 'still' }); ev.push({ t: 'say', text: 'The fire thaws ' + h.name }); }
  }
  ko(a, ev) {
    a.hp = 0; a.statuses = {}; a.gauge = 0; a.defending = false;
    ev.push({ t: 'ko', who: a });
    if (a.side === 'e' && !this.dead.includes(a)) {
      this.dead.push(a); this.addSurge(4);
      if (a.elite === 'vengeful') {
        ev.push({ t: 'say', text: a.name + ' bursts!' });
        for (const h of this.alive(this.heroes)) {
          const n = Math.max(1, Math.round(h.maxHp * 0.14));
          h.hp = Math.max(0, h.hp - n);
          ev.push({ t: 'dmg', who: h, n, el: 'dark' });
          if (h.hp <= 0) this.ko(h, ev);
        }
      }
    }
  }
  check() {
    if (this.over) return;
    if (!this.alive(this.enemies).length) { this.over = true; this.won = true; }
    else if (!this.alive(this.heroes.filter(h => !h.isCreature && !h.isCompany)).length) { this.over = true; this.won = false; }
  }
  addStatus(t, s, dur, ev) {
    if (t.hp <= 0) return;
    if (t.flags && t.flags.immune && t.flags.immune.includes(s)) { ev.push({ t: 'immune', who: t, s }); return; }
    t.statuses[s] = Math.max(t.statuses[s] || 0, dur);
    ev.push({ t: 'status', who: t, s });
    if (s === 'defDown' && t.plated) { t.plated = false; ev.push({ t: 'warn', who: t, good: true, text: t.name + '\'s armour shatters!' }); }
  }
  // Damage taken through a boss's defences: plate until broken, a ward while its minions stand.
  shield(t) {
    let k = 1;
    if (t.plated) k *= 0.35;
    if (t.mech && t.mech.warded && this.alive(this.enemies).some(o => o !== t)) k *= 0.35;
    if (!t.guard && this.alive(this.enemies).some(o => o !== t && o.guard)) k *= 0.7;
    return k;
  }
  baseDmg(a, t, sk) {
    const phys = sk.type === 'phys';
    const A = phys ? this.stat(a, 'str') : this.stat(a, 'mag');
    const Df = phys ? this.stat(t, 'def') : this.stat(t, 'res');
    let n = sk.power * A * (phys ? 2.2 : 2.6) * 60 / (60 + Df);
    if (sk.el && t.weak[sk.el] != null) n *= t.weak[sk.el];
    if (a.flags && sk.el && a.flags['boost_' + sk.el]) n *= 1 + a.flags['boost_' + sk.el];
    if (sk.execute && t.hp / t.maxHp < sk.execute) n *= 2;
    if (a.isCreature && this.bond) n *= 1 + this.bond;
    if (a.isCreature && a.moveMult) n *= a.moveMult;
    return n;
  }
  calc(a, t, sk, mult) {
    let n = this.baseDmg(a, t, sk) * (mult || 1);
    const el = sk.el && t.weak[sk.el] != null ? t.weak[sk.el] : 1;
    let crit = false;
    if (sk.type === 'phys' && this.rng() * 100 < a.crit) { crit = true; n *= 1.6; }
    n *= 0.9 + this.rng() * 0.2;
    if (t.flags && t.flags.bulwark) n *= 1 - t.flags.bulwark;
    if (t.defending) n *= 0.5;
    // a company or horde hits softer as it loses men
    if (a.horde) n *= Math.max(0.35, a.hp / a.maxHp);
    const sh = t.side === 'e' ? this.shield(t) : 1;
    n *= sh;
    if (a.side === 'h' && this.opts.dmgMult) n *= this.opts.dmgMult;
    if (t.side === 'h' && a.side === 'e' && this.opts.takeMult) n *= this.opts.takeMult;
    return { n: Math.max(1, Math.round(n)), crit, weak: el > 1, resist: el < 1 || sh < 1 };
  }
  expect(a, t, sk, mult) {
    let n = this.baseDmg(a, t, sk) * (sk.hits || 1) * (mult || 1);
    if (sk.type === 'phys') n *= 1 + 0.6 * a.crit / 100;
    return Math.min(n, t.hp * (sk.target === 'random' ? 2 : 1));
  }
  hit(a, t, sk, mult, ev, noCounter) {
    if (t.hp <= 0) return;
    // a sworn brother or sister throws themselves in front of a blow that would kill him, once a fight
    if (t.id === 'hero' && a.side === 'e' && !this.kinUsed && this.S.bonds) {
      const est = this.calc(a, t, sk, mult).n;
      const kin = est >= t.hp && this.alive(this.heroes).find(h => h !== t && !h.isCreature && !h.isCompany && this.S.bonds[h.id] === 'kin');
      if (kin) { this.kinUsed = true; ev.push({ t: 'say', text: kin.name + ' throws themselves in front of the blow!' }); t = kin; }
    }
    // A black mirror sends magic back at whoever cast it.
    if (t.mirror && sk.type === 'mag' && a.side === 'h') {
      const r = this.calc(a, a, sk, mult), n = Math.max(1, Math.round(r.n * 0.6));
      a.hp = Math.max(0, a.hp - n);
      ev.push({ t: 'dmg', who: a, n, el: sk.el || 'mag', by: a, reflect: true });
      if (a.hp <= 0) this.ko(a, ev);
      return;
    }
    if (a.side === 'h' && sk.el && sk.el !== 'phys' && this.S.war && this.S.war.on) { this.S.adapt = this.S.adapt || {}; this.S.adapt[sk.el] = (this.S.adapt[sk.el] || 0) + 1; }
    const r = this.calc(a, t, sk, mult);
    if (this.holdingBack(t)) r.n = Math.max(0, Math.min(r.n, t.hp - 1));
    t.hp = Math.max(0, t.hp - r.n);
    ev.push({ t: 'dmg', who: t, n: r.n, crit: r.crit, weak: r.weak, resist: r.resist, el: sk.el || (sk.type === 'phys' ? 'phys' : 'mag'), by: a, big: r.n > t.maxHp * 0.25, special: this.surging ? 'surge' : sk.combo ? 'combo' : null });
    if (a.side === 'h') this.addSurge(2); else this.addSurge(3);
    if (a.elite === 'bloodthirsty' && a.hp > 0) { const h = Math.round(r.n * 0.5); a.hp = Math.min(a.maxHp, a.hp + h); ev.push({ t: 'heal', who: a, n: h }); }
    if (sk.drain && a.hp > 0) { const h = Math.round(r.n * sk.drain); a.hp = Math.min(a.maxHp, a.hp + h); ev.push({ t: 'heal', who: a, n: h }); }
    if (t.hp <= 0 && t.flags && t.flags.undying && !t.usedUndying) {
      t.usedUndying = true; t.hp = 1;
      ev.push({ t: 'say', text: t.name + ' refuses to fall' });
    }
    if (a.side === 'h' && sk.el === 'fire' && t.plated && t.mech && t.mech.thaw && t.hp > 0) { t.plated = false; ev.push({ t: 'warn', who: t, good: true, text: t.name + '\'s ice hide cracks!' }); }
    if (a.side === 'h' && sk.el === 'fire') this.thaw(ev);
    if (t.hp <= 0) { this.ko(t, ev); return; }
    if (sk.status && this.rng() < (sk.chance == null ? 1 : sk.chance)) for (const s in sk.status) this.addStatus(t, s, sk.status[s], ev);
    if (sk.el === 'fire' && a.flags && a.flags.burnChance && this.rng() < a.flags.burnChance) this.addStatus(t, 'burn', 3, ev);
    if (!noCounter && sk.type === 'phys' && t.side === 'h' && t.flags.counter && a.hp > 0 && this.rng() < t.flags.counter) {
      ev.push({ t: 'say', text: t.name + ' counters!' });
      this.hit(t, a, D.SKILLS.attack, 1, ev, true);
    }
  }
  healAmount(a, sk, mult) {
    let n = sk.power * (this.stat(a, 'mag') * 2.2 + 15) * (mult || 1);
    if (a.flags && a.flags.healBoost) n *= 1 + a.flags.healBoost;
    if (a.isCreature && a.moveMult) n *= a.moveMult;
    return Math.round(n * (0.95 + this.rng() * 0.1));
  }
  targetsFor(a, kind, chosen) {
    const foes = this.alive(this.foes(a)), friends = this.friends(a);
    switch (kind) {
      case 'enemy': return chosen && chosen.hp > 0 && foes.includes(chosen) ? [chosen] : foes.length ? [foes[Math.floor(this.rng() * foes.length)]] : [];
      case 'enemies': return foes;
      case 'ally': {
        if (chosen && chosen.hp > 0 && friends.includes(chosen)) return [chosen];
        const live = this.alive(friends).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp);
        return live.slice(0, 1);
      }
      case 'allies': return this.alive(friends);
      case 'self': return [a];
      case 'deadAlly': {
        if (chosen && chosen.hp <= 0 && friends.includes(chosen)) return [chosen];
        return friends.filter(f => f.hp <= 0).slice(0, 1);
      }
      default: return [];
    }
  }
  // choice: { kind: 'skill'|'item'|'defend'|'flee'|'surge', id, target }
  act(a, c) {
    const ev = [];
    a.gauge = 0; this.turns++;
    if (a.hp <= 0) return ev;
    if (c.kind === 'defend') { a.defending = true; ev.push({ t: 'say', text: a.name + ' braces' }); return ev; }
    if (c.kind === 'kindle') {
      // Isolde opens her hand all the way: the surge fills and the party is healed and steeled. It is counted.
      if (this.kindled) return ev;
      this.kindled = true; this.surge = 100; this.S.toll = (this.S.toll || 0) + 1;
      ev.push({ t: 'surge', who: a, text: 'Kindle the Ember' });
      for (const h of this.alive(this.heroes)) {
        const n = Math.round(h.maxHp * 0.3); h.hp = Math.min(h.maxHp, h.hp + n); ev.push({ t: 'heal', who: h, n });
        this.addStatus(h, 'strUp', 3, ev); this.addStatus(h, 'resUp', 3, ev);
      }
      // the fire comes through the wick first
      const L = this.heroes.find(h => h.id === 'hero' && h.hp > 0);
      if (L && !this.S.flags.fire_shared) { const n = Math.min(L.hp - 1, Math.floor(L.maxHp * 0.15)); if (n > 0) { L.hp -= n; ev.push({ t: 'dmg', who: L, n, dot: 'the Ember pulls' }); } }
      this.thaw(ev);
      return ev;
    }
    if (c.kind === 'windup') {
      const w = a.mech.windup;
      let tgt = null;
      if (w.mark) { const hs = this.alive(this.heroes.filter(h => !h.isCreature && !h.isCompany)); tgt = hs[Math.floor(this.rng() * hs.length)]; }
      a.charge = { skill: w.skill, target: tgt };
      ev.push({ t: 'warn', who: a, mark: tgt, text: w.text.replace('{t}', tgt ? tgt.name : '') });
      return ev;
    }
    if (c.kind === 'freeze') {
      ev.push({ t: 'say', text: a.name + ' breathes the Still over ' + c.target.name + ', the one who mends' });
      this.addStatus(c.target, 'still', 1, ev);
      return ev;
    }
    if (c.kind === 'mirror') {
      a.mirror = a.mech.mirror.turns;
      ev.push({ t: 'warn', who: a, text: a.mech.mirror.text });
      return ev;
    }
    if (c.kind === 'flee') {
      if (this.boss) { ev.push({ t: 'say', text: 'No running from this one' }); return ev; }
      const hs = this.alive(this.heroes), es = this.alive(this.enemies);
      const avg = l => l.reduce((s, x) => s + x.spd, 0) / Math.max(1, l.length);
      const p = clamp(0.5 + (avg(hs) - avg(es)) * 0.03, 0.25, 0.9);
      if (this.rng() < p) { this.over = true; this.fled = true; ev.push({ t: 'say', text: 'Got away' }); }
      else ev.push({ t: 'say', text: 'Couldn\'t get away' });
      return ev;
    }
    if (c.kind === 'item') return this.useItem(a, c, ev);
    if (c.kind === 'surge') {
      if (!this.surgeReady()) return ev;
      const id = D.SURGE[a.id], sk = D.SKILLS[id];
      this.surge = 0; this.surging = true;
      ev.push({ t: 'surge', who: a, text: sk.name });
      this.perform(a, sk, c.target, this.S.surgeTier >= 3 ? 2 : this.S.surgeTier >= 2 ? 1.5 : 1, ev);
      this.surging = false;
      this.check();
      return ev;
    }
    const sk = D.SKILLS[c.id];
    const cost = this.mpCost(a, sk);
    if (a.mp < cost) { ev.push({ t: 'say', text: 'Not enough MP' }); return ev; }
    a.mp -= cost;
    if (sk.hpCost && a.hp > 1 && !this.S.flags.fire_shared) { const n = Math.min(a.hp - 1, Math.max(1, Math.floor(a.maxHp * sk.hpCost * (1 - Math.min(0.9, (a.flags && a.flags.hpCostCut) || 0))))); a.hp -= n; ev.push({ t: 'dmg', who: a, n, dot: 'the brand' }); }
    if (c.id !== 'attack') ev.push({ t: 'say', text: sk.name, who: a, combo: !!sk.combo, awaken: !!sk.awaken, phase: !!c.phase, stype: sk.type });
    let mult = 1;
    if (a.side === 'h' && !a.isCreature && !a.isCompany && c.id !== 'attack' && sk.type !== 'tame' && sk.type !== 'steal') {
      const h = this.S.heroes[a.id];
      const before = E.masteryLevel(h.mastery[c.id]);
      h.mastery[c.id] = (h.mastery[c.id] || 0) + 1;
      const after = E.masteryLevel(h.mastery[c.id]);
      mult = E.masteryMult(h.mastery[c.id] - 1);
      if (sk.combo) mult *= D.COMBO_TIER_MULT[Math.max(0, E.comboTier(h, c.id) - 1)];
      if (a.treeMult && a.treeMult[c.id]) mult *= a.treeMult[c.id];
      if (after > before) ev.push({ t: 'mastery', who: a, skill: c.id, lvl: after });
    }
    // Use the same move twice running and they see it coming: 30% less, then half. Basic attacks and support are never read.
    if (a.side === 'h' && !a.isCompany && c.id !== 'attack' && (sk.type === 'phys' || sk.type === 'mag')) {
      const rk = this.readMult(a, c.id);
      if (rk < 1) { mult *= rk; ev.push({ t: 'say', text: (this.boss ? 'It' : 'They') + ' saw ' + sk.name + ' coming' + (rk < 0.6 ? ' a mile off' : '') }); }
      a.lastMove = c.id; a.repeat = rk < 1 ? (a.repeat || 0) + 1 : 0;
    } else if (a.side === 'h') { a.lastMove = null; a.repeat = 0; }
    if (a.isCreature) a.rec.tally[a.stance] = (a.rec.tally[a.stance] || 0) + 1;
    if (sk.type === 'summon') {
      const room = 4 - this.alive(this.enemies).length;
      for (const t of sk.summon.slice(0, Math.max(0, room))) {
        const e = this.addEnemy(t, Math.max(1, a.lvl - 2));
        ev.push({ t: 'summon', who: e });
      }
      this.renameEnemies();
      return ev;
    }
    if (sk.type === 'tame') { this.tame(a, c.target, ev); this.check(); return ev; }
    if (sk.type === 'steal') { this.steal(a, c.target, ev); return ev; }
    this.perform(a, sk, c.target, mult, ev);
    if (sk.replate && !a.plated) { a.plated = true; ev.push({ t: 'warn', who: a, text: a.name + ' is armoured again. Break it!' }); }
    this.check();
    return ev;
  }
  perform(a, sk, chosen, mult, ev) {
    if (sk.target === 'random') {
      for (let i = 0; i < (sk.hits || 1); i++) {
        const foes = this.alive(this.foes(a));
        if (!foes.length) break;
        this.hit(a, foes[Math.floor(this.rng() * foes.length)], sk, mult, ev);
      }
    } else {
      const targets = this.targetsFor(a, sk.target, chosen);
      for (const t of targets) {
        if (sk.type === 'phys' || sk.type === 'mag') {
          for (let i = 0; i < (sk.hits || 1); i++) this.hit(a, t, sk, mult, ev);
        } else if (sk.type === 'heal') {
          if (t.hp <= 0) continue;
          const n = sk.pct ? Math.round(t.maxHp * sk.pct) : this.healAmount(a, sk, mult);
          t.hp = Math.min(t.maxHp, t.hp + n);
          ev.push({ t: 'heal', who: t, n });
          if (a.side === 'h' && !a.isCompany) this.healer = a;
          if (sk.status) for (const s in sk.status) this.addStatus(t, s, sk.status[s], ev);
        } else if (sk.type === 'revive') {
          if (t.hp > 0) continue;
          t.hp = Math.max(1, Math.round(t.maxHp * sk.pct));
          ev.push({ t: 'revive', who: t, n: t.hp });
        } else if (sk.type === 'buff') {
          for (const s in sk.status) this.addStatus(t, s, sk.status[s], ev);
        }
      }
    }
    if (sk.after) for (const t of this.alive(this.friends(a))) for (const s in sk.after) this.addStatus(t, s, sk.after[s], ev);
  }
  readMult(a, id) {
    if (!this.reads || a.lastMove !== id) return 1;
    return (a.repeat || 0) >= 1 ? 0.5 : 0.7;
  }
  // Wounds help, and so does the tamer being a higher level than the beast.
  tameOdds(t, a) {
    const tamer = a || this.heroes.find(h => h.skills && h.skills.includes('tame'));
    const gap = tamer ? tamer.lvl - t.lvl : 0;
    // Apex beasts: harder, but a beast worn right down is still a fair chance. Each failed try tires it a little more.
    const lo = t.apex ? -0.1 : -0.2, tries = (t.tameTries || 0) * 0.08;
    return clamp(0.08 + 0.85 * Math.pow(1 - t.hp / t.maxHp, 1.3) + (this.opts.tameBonus || 0) + clamp(gap * 0.07, lo, 0.5) + tries, 0.05, 0.95) * (t.apex ? 0.75 : 1);
  }
  // Holding back: while on and someone who can tame is standing, blows and wounds leave tameable beasts on 1 HP.
  holdingBack(t) {
    return !!(this.holdBack && t.side === 'e' && t.tpl.tame && !t.isBoss && this.alive(this.heroes).some(h => h.skills && h.skills.includes('tame')));
  }
  tame(a, t, ev) {
    if (!t || t.hp <= 0) t = this.alive(this.enemies)[0];
    if (!t) return;
    if (!t.tpl.tame || t.isBoss) { ev.push({ t: 'say', text: t.name + ' can\'t be tamed' }); return; }
    const p = this.tameOdds(t, a);
    if (this.rng() < p) {
      t.tamed = true;
      this.tamed.push({ sp: t.tpl.tame, lvl: t.lvl, alpha: !!t.apex });
      ev.push({ t: 'tamed', who: t });
      this.ko(t, ev);
    } else { t.tameTries = (t.tameTries || 0) + 1; ev.push({ t: 'say', text: t.name + ' shakes free (' + Math.round(p * 100) + '% chance). It\'s tiring' }); }
  }
  steal(a, t, ev) {
    if (!t || t.hp <= 0) t = this.alive(this.enemies)[0];
    if (!t) return;
    if (t.stolen) { ev.push({ t: 'say', text: 'Nothing left on ' + t.name }); return; }
    t.stolen = true;
    const S = this.S, r = this.rng();
    if (r < 0.2) { ev.push({ t: 'say', text: 'Missed' }); return; }
    let text;
    if (a.flags.stealPlus && this.rng() < 0.35) {
      const pool = ['ether', 'hi_potion', 'feather'];
      const it = pool[Math.floor(this.rng() * pool.length)];
      S.bag[it] = (S.bag[it] || 0) + 1; text = D.ITEMS[it].name;
    } else if (r < 0.6) {
      const g = Math.round((5 + 3 * t.lvl) * 2 * (t.tpl.gold || 1)); S.gold += g; text = g + ' gold';
    } else {
      const d = (t.tpl.drops || []).find(x => x.mat || x.item);
      if (d && d.mat) { S.mats[d.mat] = (S.mats[d.mat] || 0) + 1; text = D.MATS[d.mat].name; }
      else { const it = d && d.item ? d.item : 'potion'; S.bag[it] = (S.bag[it] || 0) + 1; text = D.ITEMS[it].name; }
    }
    ev.push({ t: 'say', text: 'Stole ' + text });
    ev.push({ t: 'stole', who: t, text });
  }
  useItem(a, c, ev) {
    const it = D.ITEMS[c.id], bag = this.S.bag;
    if (!bag[c.id]) { ev.push({ t: 'say', text: 'None left' }); return ev; }
    bag[c.id]--;
    ev.push({ t: 'say', text: it.name, who: a });
    if (it.flee) {
      if (this.boss) { ev.push({ t: 'say', text: 'The smoke does nothing here' }); return ev; }
      this.over = true; this.fled = true; ev.push({ t: 'say', text: 'Got away' }); return ev;
    }
    if (it.foeStatus) for (const t of this.alive(this.enemies)) for (const s in it.foeStatus) this.addStatus(t, s, it.foeStatus[s], ev);
    if (it.bomb) {
      for (const t of this.alive(this.enemies)) {
        const n = Math.round(it.bomb * (t.weak[it.el] || 1) * (0.9 + this.rng() * 0.2));
        t.hp = Math.max(0, t.hp - n);
        ev.push({ t: 'dmg', who: t, n, weak: (t.weak[it.el] || 1) > 1 });
        if (t.hp <= 0) this.ko(t, ev);
      }
      this.check();
      return ev;
    }
    const t = this.targetsFor(a, it.target, c.target)[0];
    if (!t) return ev;
    if (it.revive) { if (t.hp <= 0) { t.hp = Math.max(1, Math.round(t.maxHp * it.revive)); ev.push({ t: 'revive', who: t, n: t.hp }); } }
    if (it.heal && t.hp > 0) { const n = Math.min(it.heal, t.maxHp - t.hp); t.hp += n; ev.push({ t: 'heal', who: t, n }); }
    if (it.mpHeal && t.hp > 0 && !t.isCreature) { const n = Math.min(it.mpHeal, t.maxMp - t.mp); t.mp += n; ev.push({ t: 'mp', who: t, n }); }
    if (it.cure) for (const s of it.cure) if (t.statuses[s]) { delete t.statuses[s]; ev.push({ t: 'off', who: t, s }); }
    return ev;
  }
  enemyChoice(e) {
    const tpl = e.tpl, m = e.mech || {};
    // A wind-up announced last turn lands now, on the marked hero unless someone is taunting.
    if (e.charge) {
      const ch = e.charge, sk = D.SKILLS[ch.skill];
      e.charge = null;
      let target = null;
      if (sk.target === 'enemy') {
        const hs = this.alive(this.heroes), taunt = hs.find(h => h.statuses.taunt);
        target = taunt || (ch.target && ch.target.hp > 0 ? ch.target : hs[Math.floor(this.rng() * hs.length)]);
      }
      return { kind: 'skill', id: ch.skill, target, unleash: true };
    }
    if (m.mirror && !e.mirrorUsed && e.hp / e.maxHp <= m.mirror.at) { e.mirrorUsed = true; return { kind: 'mirror' }; }
    e.turnsTaken++;
    if (m.windup && e.turnsTaken % m.windup.every === 0) return { kind: 'windup' };
    // In the north the cold goes for whoever keeps mending the others.
    const hl = this.healer;
    if (this.tier >= 2 && hl && hl.hp > 0 && !hl.statuses.still && !e.isBoss && this.rng() < 0.4) { this.healer = null; return { kind: 'freeze', target: hl }; }
    for (const s of tpl.skills) {
      if (s.phase && !e.used[s.id] && e.hp / e.maxHp <= s.phase) { e.used[s.id] = true; return Object.assign(this.withTarget(e, s.id), { phase: true }); }
    }
    const allies = this.alive(this.enemies);
    const ok = tpl.skills.filter(s => s.w > 0 && (
      s.when !== 'allyHurt' || allies.some(x => x.hp / x.maxHp < 0.6)) &&
      (D.SKILLS[s.id].type !== 'summon' || allies.length < 4));
    const total = ok.reduce((x, s) => x + s.w, 0);
    let r = this.rng() * total, pick = ok[0];
    for (const s of ok) { r -= s.w; if (r <= 0) { pick = s; break; } }
    return this.withTarget(e, pick.id);
  }
  withTarget(e, id) {
    const sk = D.SKILLS[id];
    let target = null;
    if (sk.target === 'enemy') {
      const hs = this.alive(this.heroes);
      const taunt = hs.filter(h => h.statuses.taunt);
      // Smarter foes gang up on whoever is closest to falling, and later on go for the healer.
      const focus = E.TUNE.focus[this.tier] + (this.hard ? 0.15 : 0) + (e.isBoss ? 0.1 : 0);
      if (taunt.length && this.rng() < 0.75) target = taunt[0];
      else if (this.rng() < focus) {
        const mender = this.tier >= 1 && hs.find(h => h.skills && h.skills.some(id => D.SKILLS[id] && D.SKILLS[id].type === 'heal'));
        target = mender && this.rng() < 0.35 ? mender : hs.slice().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      }
      else target = hs[Math.floor(this.rng() * hs.length)];
    }
    return { kind: 'skill', id, target };
  }
  // A company on your side: priests pray over whoever is worst off, the rest go for the weakest enemy.
  companyChoice(a) {
    const foes = this.alive(this.enemies);
    if (a.skill === 'company_mend') return { kind: 'skill', id: 'company_mend' };
    const t = a.skill === 'company_volley' ? null : foes.slice().sort((x, y) => x.hp - y.hp)[0];
    return { kind: 'skill', id: a.skill, target: t };
  }
  creatureChoice(a) {
    const foes = this.alive(this.enemies), friends = this.alive(this.heroes);
    const atk = a.skills.filter(s => D.SKILLS[s].type === 'phys' || D.SKILLS[s].type === 'mag');
    const heal = a.skills.find(s => D.SKILLS[s].type === 'heal');
    const pickAtk = () => {
      const id = a.skills.includes('rend') && this.rng() < 0.4 ? 'rend' : atk[Math.floor(this.rng() * atk.length)];
      const t = foes.slice().sort((x, y) => x.hp - y.hp)[0];
      return { kind: 'skill', id, target: t };
    };
    if (a.stance === 'guard') return a.statuses.taunt ? pickAtk() : { kind: 'skill', id: 'guard_ally' };
    if (a.stance === 'support') {
      const hurt = friends.filter(f => f.hp / f.maxHp < 0.6).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp);
      if (hurt.length && heal) return { kind: 'skill', id: heal, target: hurt[0] };
      if (!friends.some(f => f.statuses.strUp) && this.rng() < 0.5) return { kind: 'skill', id: 'howl' };
    }
    return pickAtk();
  }
  autoChoice(a) {
    const S = this.S;
    if (a.isCreature) return this.creatureChoice(a);
    if (a.isCompany) return this.companyChoice(a);
    if (this.holdBack && a.skills.includes('tame')) {
      const t = this.alive(this.enemies).filter(e => this.holdingBack(e) && e.hp / e.maxHp < 0.35).sort((x, y) => this.tameOdds(y, a) - this.tameOdds(x, a))[0];
      if (t) return { kind: 'skill', id: 'tame', target: t };
    }
    const friends = this.heroes, live = this.alive(friends), foes = this.alive(this.enemies);
    const can = id => a.skills.includes(id) && a.mp >= this.mpCost(a, D.SKILLS[id]);
    if (this.surgeReady() && (this.boss || foes.reduce((s, f) => s + f.hp, 0) > a.maxHp * 2)) return { kind: 'surge', target: foes.sort((x, y) => y.hp - x.hp)[0] };
    const dead = friends.filter(f => f.hp <= 0 && !f.isCreature && !f.isCompany);
    if (dead.length && can('raise')) return { kind: 'skill', id: 'raise', target: dead[0] };
    if (dead.length && S.bag.feather && this.opts.autoItems) return { kind: 'item', id: 'feather', target: dead[0] };
    const hurt = live.filter(f => f.hp / f.maxHp < 0.45);
    if (hurt.length >= 2 && can('sanctuary')) return { kind: 'skill', id: 'sanctuary' };
    if (hurt.length >= 2 && can('mass_heal')) return { kind: 'skill', id: 'mass_heal' };
    if (hurt.length && can('heal')) return { kind: 'skill', id: 'heal', target: hurt.sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] };
    if (a.hp / a.maxHp < 0.35 && can('second_wind')) return { kind: 'skill', id: 'second_wind' };
    if (hurt.length && this.opts.autoItems) {
      const t = hurt.sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      if (t.hp / t.maxHp < 0.3) {
        if (S.bag.hi_potion && t.maxHp - t.hp > 120) return { kind: 'item', id: 'hi_potion', target: t };
        if (S.bag.potion) return { kind: 'item', id: 'potion', target: t };
      }
    }
    const thrifty = !this.boss && a.mp < a.maxMp * 0.35;
    let best = { kind: 'skill', id: 'attack', target: foes[0] }, bestV = -1;
    for (const id of a.skills) {
      const sk = D.SKILLS[id];
      if (!(sk.type === 'phys' || sk.type === 'mag') || !can(id) || (thrifty && sk.mp)) continue;
      const mult = E.masteryMult(S.heroes[a.id].mastery[id]) * this.readMult(a, id);
      if (sk.target === 'enemies' || sk.target === 'random') {
        const v = (sk.target === 'random' ? this.expect(a, foes[0], sk, mult) : foes.reduce((s, t) => s + this.expect(a, t, sk, mult), 0)) - (sk.mp || 0) * 1.5;
        if (v > bestV) { bestV = v; best = { kind: 'skill', id }; }
      } else {
        for (const t of foes) {
          let v = this.expect(a, t, sk, mult) - (sk.mp || 0) * 1.5;
          if (sk.status && sk.status.poison && !t.statuses.poison) v += t.maxHp * 0.07 * 2;
          if (v > bestV) { bestV = v; best = { kind: 'skill', id, target: t }; }
        }
      }
    }
    if (this.boss && can('shield_wall') && !a.statuses.defUp && this.rng() < 0.25) return { kind: 'skill', id: 'shield_wall' };
    return best;
  }
}
E.Battle = Battle;

// Writes the battle back to the save and works out rewards.
E.finishBattle = function (S, B) {
  for (const h of B.heroes) {
    if (h.isCompany) continue;
    if (h.isCreature) h.rec.hp = h.hp;
    else { S.heroes[h.id].hp = h.hp; S.heroes[h.id].mp = h.mp; }
  }
  if (S.surgeTier) S.surge = Math.round(B.surge);
  S.stats.battles++;
  const out = { won: B.won, fled: B.fled, xp: 0, gold: 0, mats: {}, items: {}, gear: [], levels: {}, heroXp: {}, bench: {}, tamed: [], creature: null };
  if (!B.won) return out;
  S.stats.wins++;
  E.battleTrust(S);
  const rng = B.rng;
  let xp = 0, gold = 0, lsum = 0;
  const avgLvl = B.dead.reduce((n, e) => n + e.lvl, 0) / Math.max(1, B.dead.length);
  for (const e of B.dead) {
    const ek = e.apex ? 8 : e.elite ? 3 : 1;
    xp += e.tpl.xp * (8 + 5 * e.lvl) * ek * (e.xpx || 1);
    gold += e.tpl.gold * (5 + 3 * e.lvl) * ek;
    if (e.elite) { out.mats.ore = (out.mats.ore || 0) + 1; if (rng() < 0.35) out.items.hi_potion = (out.items.hi_potion || 0) + 1; out.elites = (out.elites || 0) + 1; }
    lsum += e.lvl;
    if (e.tamed) continue;
    for (const d of (e.tpl.drops || [])) {
      if (rng() >= d.c) continue;
      if (d.mat) out.mats[d.mat] = (out.mats[d.mat] || 0) + (d.n || 1);
      if (d.item) out.items[d.item] = (out.items[d.item] || 0) + 1;
      if (d.gear && !(d.once && S.flags.got[d.gear])) { out.gear.push(d.gear); S.flags.got[d.gear] = true; }
    }
  }
  // Hunting ground chain: more XP, gold and drops the longer the run.
  const hm = B.opts.huntMult || 1;
  xp *= hm; gold *= hm;
  // Hard pays: half again the experience, gold and materials
  if (B.hard) { xp *= E.HARD_PAY; gold *= E.HARD_PAY; for (const m in out.mats) out.mats[m] = Math.ceil(out.mats[m] * E.HARD_PAY); out.hard = true; }
  if (hm > 1) for (const m in out.mats) out.mats[m] = Math.round(out.mats[m] * hm);
  out.kills = B.dead.filter(e => !e.tamed).map(e => e.t);
  out.apex = B.dead.find(e => e.apex) ? B.dead.find(e => e.apex).apex : null;
  const avgL = lsum / Math.max(1, B.dead.length);
  const goldBonus = Math.max(0, ...B.heroes.map(h => (h.flags && h.flags.goldBonus) || 0));
  out.gold = Math.round(gold * (1 + goldBonus));
  S.gold += out.gold;
  for (const m in out.mats) S.mats[m] = (S.mats[m] || 0) + out.mats[m];
  for (const i in out.items) S.bag[i] = (S.bag[i] || 0) + out.items[i];
  for (const g of out.gear) E.addGear(S, g);
  // Loot: gear drops with a rolled rarity. Elites, apexes and bosses drop more and better.
  out.loot = [];
  if (!B.opts.allies && !B.opts.noLoot) {
    const best = B.dead.reduce((m, e) => Math.max(m, e.apex ? 3 : e.isBoss ? 2 : e.elite ? 1 : 0), 0);
    const c4 = E.c4(S), chance = (c4 ? [0.03, 0.25, 1, 1] : [0.08, 0.45, 1, 1])[best] * (hm > 1 ? 1.3 : 1) * (B.hard ? 2 : 1), luck = [0, 0.15, 0.3, 0.4][best] + (hm > 1 ? 0.05 * hm : 0) + (B.hard ? 0.3 : 0);
    if (rng() < chance) { const g = E.rollLoot(S, Math.round(avgLvl), luck, rng); if (g) out.loot.push(g.uid); }
    if (best >= 2 && !c4 && rng() < 0.35) { const g = E.rollLoot(S, Math.round(avgLvl), luck, rng); if (g) out.loot.push(g.uid); }
    // On Hard a boss or apex always leaves something Epic or better, a level or two above the fight
    if (B.hard && best >= 2) { const g = E.rollLoot(S, Math.round(avgLvl) + 2, luck + 0.3, rng); if (g) { g.rar = Math.max(3, g.rar); if (!g.aff) { const ks = Object.keys(D.AFFIXES); g.aff = ks[Math.floor(rng() * ks.length)]; } out.loot.push(g.uid); } }
  }
  out.xp = Math.round(xp);
  if (B.hard) E.gainScars(S, B, out);
  // Catching up: party heroes catch up with the rest of the party, bench heroes with the whole roster.
  // So a hard boss can't be closed on by the catch-up bonus alone; only real levels do that.
  const top = Math.max(...S.roster.map(id => S.heroes[id].lvl)), ptop = Math.max(...S.party.map(id => S.heroes[id].lvl));
  const factor = L => clamp(1 + 0.12 * (avgL - L), 0.2, 1.5);
  out.before = {};
  const wm = E.warMods ? E.warMods(S) : null;
  for (const id of S.roster) out.before[id] = E.heroStats(S, id);
  for (const id of S.roster) {
    const hs = S.heroes[id], actor = B.heroes.find(h => h.id === id && !h.isCreature);
    let gain = 0;
    if (actor) {
      if (actor.hp <= 0) continue;
      gain = xp * factor(hs.lvl) * (1 + 0.25 * clamp(ptop - hs.lvl, 0, 4)) * (1 + (actor.flags.xpBonus || 0) + (wm ? wm.heroXp : 0));
      out.heroXp[id] = Math.max(1, Math.round(gain));
    } else {
      const rate = W.YARD_RATE[S.buildings.yard || 0];
      if (!rate) continue;
      gain = xp * factor(hs.lvl) * (1 + 0.25 * clamp(top - hs.lvl, 0, 4)) * rate;
      out.bench[id] = Math.max(1, Math.round(gain));
    }
    const lv = E.gainXp(S, id, Math.max(1, Math.round(gain)));
    if (lv) out.levels[id] = lv;
  }
  const comp = B.heroes.find(h => h.isCreature);
  for (const c of S.creatures) {
    const fighting = comp && comp.cid === c.cid;
    if (fighting && comp.hp <= 0) continue;
    const rate = fighting ? 1 : (S.buildings.kennels >= 5 ? 1 : S.buildings.kennels >= 3 ? 0.75 : S.buildings.kennels >= 2 ? 0.5 : 0);
    if (!rate) continue;
    const gain = Math.max(1, Math.round(xp * factor(c.lvl) * rate * (1 + (wm ? wm.creatureXp : 0))));
    const r = E.creatureXp(S, c, gain);
    if (fighting) out.creature = { name: E.creatureName(c), xp: gain, ups: r.ups, lvl: c.lvl };
    if (r.evolved.length) out.evolved = (out.evolved || []).concat(r.evolved);
  }
  // Taming works even with full kennels; the screen then asks which creature to let go.
  for (const t of B.tamed) {
    const c = E.addCreature(S, t.sp, t.lvl);
    if (t.alpha) { c.alpha = true; c.hp = E.creatureStats(c).maxHp; }
    out.tamed.push(E.creatureName(c));
  }
  return out;
};

// What's close for a hero: things one or two levels or a rank away, to give a reason for one more fight.
E.nextUp = function (S, id) {
  const h = S.heroes[id], L = h.lvl, out = [];
  const lv = n => n <= L ? (h.points ? 'Ready to learn' : 'Unlocked') : n - L === 1 ? 'Next level' : (n - L) + ' levels';
  for (const tk in h.talents) {
    const r = h.talents[tk] || 0, n = E.talentNext(S, id, tk);
    if (!r || n.max || n.req - L > 2) continue;
    const rk = E.treeRanks(h, tk)[r];
    if (!rk) continue;
    out.push({ when: n.req - L, text: `${lv(n.req)}: ${D.TREES[tk].name} rank ${r + 1}${rk.skill ? ' (' + D.SKILLS[rk.skill].name + ')' : ''}` });
  }
  for (const tk of E.pathsReady(S, id)) out.push({ when: 0, text: `Now: ${D.TREES[tk].name} is mastered. Choose its path` });
  if (!h.awakened && D.AWAKEN_LVL - L <= 2) out.push({ when: Math.max(0, D.AWAKEN_LVL - L), text: `${lv(D.AWAKEN_LVL)}: Awakening (${D.SKILLS[D.AWAKEN[id]].name})` });
  for (const c of D.COMBOS) {
    if (E.combosOf(h).includes(c) || !E.comboOpen(S, c)) continue;
    const short = c.trees.map(t => Math.max(0, D.COMBO_RANK - (h.talents[t] || 0)));
    const need = short.reduce((x, y) => x + y, 0);
    if (need === 1) {
      const t = c.trees[short.findIndex(x => x)];
      out.push({ when: 1, text: `1 more rank of ${D.TREES[t].name}: ${c.trees.length > 2 ? 'trinity' : 'combo'} art ${D.SKILLS[c.skill].name}` });
    }
  }
  for (const s of E.heroStats(S, id).skills) {
    if (!D.SKILL_EVO[s] || (h.evolved || {})[s]) continue;
    const left = E.MASTERY[3] - (h.mastery[s] || 0);
    if (left > 0 && left <= 12) out.push({ when: 1, text: `${left} more use${left > 1 ? 's' : ''}: ${D.SKILLS[s].name} can evolve` });
    if (left <= 0) out.push({ when: 0, text: `Now: ${D.SKILLS[s].name} can evolve` });
  }
  return out.sort((a, b) => a.when - b.when);
};
// The companion's next evolution, if it's close.
E.creatureNextUp = function (S) {
  const c = E.creatureOf(S, S.companion);
  if (!c) return null;
  const at = !c.form ? W.EVO_LVL : !c.final ? W.EVO2_LVL : !c.mythic ? W.EVO3_LVL : null;
  if (!at || at - c.lvl > 2) return null;
  const n = Math.max(0, at - c.lvl);
  return `${n <= 1 ? 'Next level' : n + ' levels'}: ${E.creatureName(c)} evolves`;
};

E.gainXp = function (S, id, n) {
  const h = S.heroes[id];
  let ups = 0;
  h.xp += n;
  while (h.xp >= E.xpNext(h.lvl)) {
    const before = E.heroStats(S, id);
    h.xp -= E.xpNext(h.lvl); h.lvl++; h.points += 2; ups++;
    const after = E.heroStats(S, id);
    if (h.hp > 0) h.hp += after.maxHp - before.maxHp;
    h.mp += after.maxMp - before.maxMp;
  }
  return ups;
};

E.defeatPenalty = function (S) {
  const lost = Math.floor(S.gold * 0.1);
  S.gold -= lost;
  E.restParty(S);
  for (const id in S.maps) S.maps[id].at = E.map(id).nodes[0].id;
  return lost;
};

// After a boss win: unlocks the next area, shop tiers and surge. Returns story scenes to show.
// Chapter two areas open from the war: hold the region on the war map (and for the Court, the Gate must be open).
E.areaOpen = function (S, a) {
  if (a.c4) { if (!S.flags.c4_on) return false; const c4 = D.AREAS.filter(x => x.c4), i = c4.indexOf(a); if (a.id === 'the_ice') return !!S.flags.c4_unmasked; return i === 0 || !!(S.areas[c4[i - 1].id] || {}).cleared; }
  if (a.c3) { if (!S.flags.c3_on) return false; const c3 = D.AREAS.filter(x => x.c3), i = c3.indexOf(a); return i === 0 || !!(S.areas[c3[i - 1].id] || {}).cleared; }
  if (!a.c2) return E.areaIndex(a.id) < S.unlocked;
  if (!S.war || !S.war.on || !S.war.regions[a.opens] || S.war.regions[a.opens].owner !== 'p') return false;
  return a.id !== 'hollow_court' || !!S.flags.gate_open;
};
E.clearArea = function (S, areaId) {
  const i = E.areaIndex(areaId);
  if (i < 0) return [];
  S.areas[areaId] = S.areas[areaId] || { cleared: false };
  const A = D.AREAS[i];
  if (A.c4) {
    S.areas[areaId].cleared = true;
    if (areaId === 'the_ice') { S.flags.chapter4_done = true; return ['the_ice_out', 'c4_rescue', 'chapter4_end']; }
    const back = E.c4Thaw(S, areaId), out = [areaId + '_out'].concat(back.map(id => 'thaw_' + id));
    if (areaId === 'court_ice') out.push('c4_unmask');
    return out;
  }
  if (A.c3) {
    S.areas[areaId].cleared = true;
    if (areaId === 'stillwater') S.shopTier = Math.max(S.shopTier, 6);
    if (areaId === 'hoarwood') return S.roster.includes('hero') ? ['hoarwood_out', 'hush_offer'] : ['hoarwood_out'];
    if (areaId === 'still_heart') { S.flags.hush_dead = true; S.flags.chapter3_done = true; return ['still_heart_out', 'c3_choice', 'chapter3_end']; }
    return [areaId + '_out'];
  }
  if (A.c2) {
    S.areas[areaId].cleared = true;
    if (A.marshal) {
      S.flags[A.marshal] = true;
      const left = ['grieve_dead', 'cinder_dead', 'saint_dead'].filter(f => !S.flags[f]).length;
      if (!left && !S.flags.gate_open) { S.flags.gate_open = true; return [areaId + '_out', 'gate_open']; }
      return [areaId + '_out'];
    }
    S.flags.vael_dead = true; S.flags.toll_low = (S.toll || 0) <= 5; S.flags.chapter2_done = true;
    return ['vael_choice', 'chapter2_end'];
  }
  S.areas[areaId].cleared = true;
  S.unlocked = Math.max(S.unlocked, Math.min(D.AREAS.length, i + 2));
  const scenes = [areaId + '_out'];
  if (areaId === 'thornwood' && S.surgeTier < 1) { S.surgeTier = 1; scenes.push('surge1'); }
  if (areaId === 'millroad') {
    S.shopTier = Math.max(S.shopTier, 2);
    if (S.surgeTier < 2) { S.surgeTier = 2; scenes.push('surge2'); }
    if (!S.flags.raid) { S.flags.raid = true; S.flags.market = true; scenes.push('raid_warn'); }
    // The story rewrite: Rook's revelation becomes a choice about Wren, then Hob.
    if (scenes[0] === 'millroad_out' && S.roster.includes('wren') && !S.flags.wren_forgiven && !S.flags.wren_banished) scenes.splice(0, 1, 'wren_choice', 'hob_rescue');
  }
  if (areaId === 'barrows') S.shopTier = Math.max(S.shopTier, 3);
  return scenes;
};
E.bossSpecs = (area, S) => {
  const alt = area.bossAlt && S && !S.flags[area.bossAlt.unless] ? area.bossAlt.boss : area.boss;
  return alt.map(b => ({ t: b.t, lvl: b.lvl }));
};

// ---------- Noticeboard ----------
E.boardStatus = function (S, b) {
  if (b.future) return 'future';
  const has = id => S.roster.includes(id);
  switch (b.id) {
    case 'surge1': return S.surgeTier >= 1 ? 'done' : 'locked';
    case 'surge2': return S.surgeTier >= 2 ? 'done' : 'locked';
    case 'hesk': case 'creatures': return has('hesk') ? 'done' : 'locked';
    case 'dace': case 'locks': return has('dace') ? 'done' : 'locked';
    case 'trader': return S.shopTier >= 2 ? 'done' : 'locked';
    case 'evolve': return S.creatures.some(c => c.form) ? 'done' : 'locked';
    case 'yard': return S.buildings.yard ? 'done' : S.areas.thornwood.cleared ? 'ready' : 'locked';
    case 'kennels': return S.buildings.kennels ? 'done' : has('hesk') ? 'ready' : 'locked';
    case 'aldric': case 'sealed': return has('aldric') ? 'done' : S.unlocked >= 3 ? 'ready' : 'locked';
    case 'morwen': case 'hidden': return has('morwen') ? 'done' : S.unlocked >= 4 ? 'ready' : 'locked';
    case 'bestiary': return Object.keys(S.dex || {}).length >= 10 ? 'done' : S.roster.includes('hesk') ? 'ready' : 'locked';
    case 'evolve2': return S.creatures.some(c => c.final) ? 'done' : S.creatures.some(c => c.form) ? 'ready' : 'locked';
    case 'siege': return S.siege.best >= 1 ? 'done' : S.flags.raid ? 'ready' : 'locked';
    case 'barracks': return S.buildings.barracks ? 'done' : S.siege.best >= 1 ? 'ready' : 'locked';
    case 'walls': return S.buildings.walls ? 'done' : S.siege.best >= 1 ? 'ready' : 'locked';
    case 'night5': return S.siege.best >= 5 ? 'done' : S.flags.raid ? 'ready' : 'locked';
    case 'arena': return S.arena.won.b1 ? 'done' : S.flags.market ? 'ready' : 'locked';
    case 'bronze': return S.arena.won.b5 ? 'done' : S.flags.market ? 'ready' : 'locked';
    case 'emberfox': return S.arena.won.s5 ? 'done' : S.arena.won.b5 ? 'ready' : 'locked';
    case 'goldrank': return S.arena.won.g4 ? 'done' : S.arena.won.s5 ? 'ready' : 'locked';
    default: return 'locked';
  }
};

// ---------- Out of battle ----------
E.fieldItem = function (S, itemId, heroId) {
  const it = D.ITEMS[itemId];
  if (!S.bag[itemId] || it.bomb || it.flee) return false;
  if (it.partyHeal) {
    for (const id of S.roster) {
      const h = S.heroes[id], hs = E.heroStats(S, id);
      if (h.hp > 0) h.hp = Math.min(hs.maxHp, h.hp + Math.round(hs.maxHp * it.partyHeal));
      h.mp = Math.min(hs.maxMp, h.mp + Math.round(hs.maxMp * it.partyHeal));
    }
    S.bag[itemId]--; return true;
  }
  const h = S.heroes[heroId], hs = E.heroStats(S, heroId);
  if (it.revive) { if (h.hp > 0) return false; h.hp = Math.max(1, Math.round(hs.maxHp * it.revive)); }
  else if (h.hp <= 0) return false;
  if (it.heal) { if (h.hp >= hs.maxHp) return false; h.hp = Math.min(hs.maxHp, h.hp + it.heal); }
  if (it.mpHeal) { if (h.mp >= hs.maxMp) return false; h.mp = Math.min(hs.maxMp, h.mp + it.mpHeal); }
  if (it.cure) return false;
  S.bag[itemId]--;
  return true;
};
E.fieldHeal = function (S, casterId, skillId, targetId) {
  const sk = D.SKILLS[skillId], c = S.heroes[casterId], cs = E.heroStats(S, casterId);
  if (!cs.skills.includes(skillId) || c.hp <= 0) return false;
  let cost = sk.mp; if (cs.flags.mpCut) cost = Math.ceil(cost * (1 - cs.flags.mpCut));
  if (c.mp < cost) return false;
  const mult = E.masteryMult(c.mastery[skillId]) * (1 + (cs.flags.healBoost || 0));
  const amount = sk.pct ? null : Math.round(sk.power * (cs.mag * 2.2 + 15) * mult);
  const targets = sk.target === 'allies' ? S.roster : sk.target === 'self' ? [casterId] : [targetId];
  let did = false;
  for (const id of targets) {
    const h = S.heroes[id], hs = E.heroStats(S, id);
    if (sk.type === 'revive') { if (h.hp <= 0) { h.hp = Math.max(1, Math.round(hs.maxHp * sk.pct)); did = true; } continue; }
    if (h.hp <= 0 || h.hp >= hs.maxHp) continue;
    h.hp = Math.min(hs.maxHp, h.hp + (amount == null ? Math.round(hs.maxHp * sk.pct) : amount));
    did = true;
  }
  if (!did) return false;
  c.mp -= cost;
  return true;
};

// ---------- Saves from layer one ----------
E.migrate = function (S) {
  if (!S) return S;
  if (S.v >= 2) return E.ensure(S);
  S.v = 2;
  S.roster = D.OLD_PARTY.slice(); S.party = D.OLD_PARTY.slice();
  S.creatures = []; S.companion = null; S.nextCid = 1;
  S.buildings = { yard: 0, kennels: 0 }; S.spar = {}; S.maps = {};
  S.surge = 0;
  S.surgeTier = S.areas.millroad && S.areas.millroad.cleared ? 2 : S.areas.thornwood && S.areas.thornwood.cleared ? 1 : 0;
  for (const a of D.AREAS) {
    const old = S.areas[a.id] || {};
    S.areas[a.id] = { cleared: !!old.cleared };
    // Don't hand out tomes twice to players who already found one on the old path.
    const tomeFound = Object.keys(old.found || {}).some(k => a.unique[k] && a.unique[k].tome);
    const st = E.mapState(S, a.id);
    for (const n of E.map(a.id).nodes) {
      if (!n.reward) continue;
      if ((n.reward.tome && tomeFound) || (n.reward.gear && S.flags.got[n.reward.gear])) st.done[n.id] = true;
    }
  }
  S.opts = S.opts || { speed: 1 };
  return E.ensure(S);
};

// ---------- Arena ----------
// A bout is open when every earlier bout in its rank is won and the previous rank's final is won.
E.boutOpen = function (S, rankIdx, boutIdx) {
  const ranks = W.ARENA;
  if (!S.flags.market) return false;
  if (rankIdx > 0) { const prev = ranks[rankIdx - 1]; if (!S.arena.won[prev.bouts[prev.bouts.length - 1].id]) return false; }
  for (let i = 0; i < boutIdx; i++) if (!S.arena.won[ranks[rankIdx].bouts[i].id]) return false;
  return true;
};
// Arena fighters are seasoned: tougher than the same beast in the wild.
E.boutFoes = b => b.foes.map(f => Object.assign({}, f, { lvl: f.lvl + 2, hpx: (f.hpx || 1) * 1.8, pow: 1.2 }));
E.findBout = function (id) {
  for (const r of W.ARENA) for (const b of r.bouts) if (b.id === id) return b;
  return null;
};
E.arenaWin = function (S, id) {
  const b = E.findBout(id), first = !S.arena.won[id];
  S.arena.won[id] = true;
  const out = { first, got: [] };
  if (first) {
    const p = Object.assign({}, b.prize);
    out.got = E.applyReward(S, p);
    out.gearUid = p._uid;
    if (p.creature) {
      const lvl = Math.max(8, Math.round(S.party.reduce((s, h) => s + S.heroes[h].lvl, 0) / S.party.length) - 1);
      const c = E.addCreature(S, p.creature, lvl);
      out.creature = E.creatureName(c);
      out.got.push('an ' + out.creature);
    }
  } else {
    const g = 40 + 10 * Math.max(...b.foes.map(f => f.lvl));
    S.gold += g; out.got.push(g + ' gold');
  }
  return out;
};

if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.ENGINE = E;
})(this);
