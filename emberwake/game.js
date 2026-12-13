// Emberwake: screens, menus and the battle UI. Rules live in engine.js.
(function () {
'use strict';
const D = window.DATA, W = window.WORLD, E = window.ENGINE, SP = window.SPRITES, RUN = window.RUN, SUI = window.SIEGEUI;
let stopScene = null;
const AU = window.AUDIO || { unlock() {}, play() {}, sfx() {}, set() {} };
const MOOD = { thornwood: 'wood', millroad: 'wood', barrows: 'dark', fenmire: 'dark', tower: 'dark', greyfort_keep: 'dark', kingsbridge_town: 'dark', drowned_temple: 'dark', hollow_court: 'dread', stillwater: 'frost', hoarwood: 'frost', lantern_college: 'frost', still_heart: 'frost', white_road: 'frost', tower_ice: 'frost', court_ice: 'frost', the_ice: 'frost' };
const DREAD = ['the_raid', 'wren_hollow', 'tower_boss', 'millroad_boss', 'fenmire_out', 'dream_1', 'dream_2', 'tower_in', 'aldric_stair'];
const SAD = ['end_lighthouse', 'end_hollow_wall', 'gift_reclaimed', 'raid_after', 'wren_dies', 'aldric_holds', 'hale_redeemed', 'hale_ended', 'warden_end_dark', 'wren_banished'];
document.addEventListener('pointerdown', () => AU.unlock(), { capture: true });
const KEY = 'emberwake-save-v1';
const app = document.getElementById('app');
const ACT = {}; // every tap handler, by data-a name
let S = null;          // the save
let view = { name: 'title' };

// ---------- helpers ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (a, b) => b ? Math.max(0, Math.min(100, a / b * 100)) : 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = ms => sleep(ms * (S && S.opts.speed === 2 ? 0.5 : 1));
// A sprite, or a hero's painted portrait (cropped to the face) where we have one.
const ART = window.ART || {};
// Painted art for a battle unit: heroes by sprite, enemies by their own id (several bosses share a pixel sprite).
// Tamed creatures borrow the enemy painting of their kind, mirrored (CSS on .pet). Evolved forms use it too,
// with a tint by form (.evo-attack and so on) until they get their own art.
const artOf = a => a.isCompany ? null : a.side === 'e' ? (window.ART_FOE || {})[a.t]
  : a.isCreature ? (a.rec ? evoArt(a.rec) || (window.ART_FOE || {})[a.rec.sp] : null) : ART[a.sprite];
// An evolved creature's own painting, when it has one.
const evoArt = c => c && c.form ? (window.ART_EVO || {})[c.sp + '@' + c.form + (c.final ? '2' : '')] : null;
// Creature sprites (wolf, wolf@attack, wolf@attack2...) map back to their kind so menus can show the painting.
let SPRITE_KIND = null;
const kindOfSprite = id => {
  if (!SPRITE_KIND) { SPRITE_KIND = {}; for (const k in W.CREATURES) SPRITE_KIND[W.CREATURES[k].sprite] = k; }
  return SPRITE_KIND[String(id).split('@')[0]];
};
const img = (id, px, cls) => {
  const s = SP.spriteURL(id, px);
  const kind = !(ART[id] && ART[id].portrait) && kindOfSprite(id), form = String(id).split('@')[1] || '';
  const own = kind && form && (window.ART_EVO || {})[kind + '@' + form], beast = own || (kind && (window.ART_FOE || {})[kind]);
  if (beast) {
    const evo = form && !own ? ' evo-' + form.replace(/\d$/, '') : '';
    return `<img class="beasticon${evo} ${cls || ''}" src="${beast.idle}" width="${s.w}" height="${s.h}" alt="">`;
  }
  if (ART[id] && ART[id].portrait) return `<img class="face ${cls || ''}" src="${ART[id].portrait}" width="${s.w}" height="${s.h}" alt="">`;
  return `<img class="px ${cls || ''}" src="${s.url}" width="${s.w}" height="${s.h}" alt="">`;
};
const STAT_NAMES = { hp: 'HP', mp: 'MP', str: 'Strength', mag: 'Magic', def: 'Defence', res: 'Resistance', spd: 'Speed', crit: 'Critical %' };
const SHORT = { hp: 'HP', mp: 'MP', str: 'STR', mag: 'MAG', def: 'DEF', res: 'RES', spd: 'SPD', crit: 'CRIT' };
const STATUS = { still: 'Still', poison: 'Poison', burn: 'Burn', slow: 'Slow', haste: 'Haste', defUp: 'Guard ▲', defDown: 'Armour ▼', resUp: 'Ward ▲', strUp: 'Fury ▲', taunt: 'Taunt', regen: 'Regen' };
const statLine = st => Object.keys(st || {}).map(k => `${st[k] > 0 ? '+' : ''}${st[k]} ${SHORT[k]}`).join(', ');
const heroName = id => D.HEROES[id].name;
const costText = c => [c.gold ? c.gold + ' g' : ''].concat(Object.keys(c.mats || {}).map(m => `<span class="${(S.mats[m] || 0) >= c.mats[m] ? '' : 'down'}">${c.mats[m]} ${D.MATS[m].name} (${S.mats[m] || 0})</span>`)).filter(Boolean).join(', ');

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } }
function load() {
  try { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
function toast(msg, ms) {
  const t = document.createElement('div');
  t.className = 'toast'; t.innerHTML = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms || 2400);
}
function go(name, extra) {
  view = Object.assign({ name }, extra || {}); render(); window.scrollTo(0, 0);
  AU.play(name === 'title' ? 'title' : name === 'area' ? MOOD[view.id] || 'wood' : name === 'market' ? 'arena' : 'keep');
  if (S && S.flags && S.flags.stagePending && name !== 'title') setTimeout(stageUpWhenFree, 900);
  if (name === 'keep' && S && S.areas.barrows && S.areas.barrows.cleared && !S.flags.raid_done && !S.flags.seen.the_raid) setTimeout(startRaid, 500);
}
// The painting behind each menu screen (blurred and dark).
function backdropFor() {
  const B = window.ART_BG || {}, v = view && view.name;
  if (v === 'area') { const a = E.area(view.id) || {}; return B[view.id] || B[a.bg]; }
  if (v === 'market') return B.arena;
  if (v === 'map') return B.millroad;
  if (v === 'war' || v === 'army') return B.greyfort_keep;
  if (!S || v === 'title') return B.thornwood;
  return warOn() ? B.greyfort_keep : B.thornwood;
}
// Chapter three places borrow older paintings, frosted over until they get their own.
function coldNow() {
  if (document.getElementById('battle') && ctx && ctx.area) return !!(E.area(ctx.area) || {}).cold && !(window.ART_BG || {})[ctx.area];
  return !!(view && view.name === 'area' && (E.area(view.id) || {}).cold && !(window.ART_BG || {})[view.id]);
}
let lastScreen = null;
function render() {
  if (S) save();
  if (stopScene) { stopScene(); stopScene = null; }
  const f = SCREENS[view.name];
  app.innerHTML = f ? f() : '';
  if (view.name !== lastScreen) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); lastScreen = view.name; }
  document.body.dataset.screen = view.name;
  if (window.CINE) { try { CINE.backdrop(backdropFor()); CINE.ambient(true); } catch (e) { /* decoration only */ } }
  document.body.classList.toggle('cold', coldNow());
  const kc = document.getElementById('keepscene');
  if (kc && SUI) { try { stopScene = SUI.mountKeep(kc, S); } catch (e) { kc.remove(); } }
}
function overlay(html, cls) {
  closeOverlay();
  const o = document.createElement('div');
  o.className = 'overlay ' + (cls || ''); o.id = 'ov';
  o.innerHTML = html;
  document.body.appendChild(o);
  return o;
}
function closeOverlay() { const o = document.getElementById('ov'); if (o) o.remove(); }

// Companions' ages, set so every romance option is plainly an adult. About a year passes per chapter.
const HERO_AGE = { bram: 26, wren: 24, isolde: 23, hesk: 44, dace: 25 };
const HERO_AGE_TEXT = { aldric: 'four hundred and thirty, give or take', morwen: 'she won\'t say' };
function ageLine(id) {
  if (HERO_AGE_TEXT[id]) return `<p class="small"><span class="muted">Age</span> <b>${HERO_AGE_TEXT[id]}</b></p>`;
  if (HERO_AGE[id] == null) return '';
  const later = (S.flags.chapter2_done ? 2 : E.ch1Done(S) ? 1 : 0) + (S.flags.c4_on ? 12 : 0);
  return `<p class="small"><span class="muted">Age</span> <b>${HERO_AGE[id] + later}</b></p>`;
}
// Scars from Hard fights: shown once there are any, or while Hard is on.
function scarLine(id) {
  const sc = E.scars(S, id), nx = E.scarNext(S, id), art = D.HARD_ART[id] && D.SKILLS[D.HARD_ART[id]];
  if (!art || (!sc && !E.hard(S))) return '';
  return `<div class="small" style="margin:4px 0 8px"><div class="spread"><span>Scars <span class="muted">(Hard wins)</span></span><b style="color:var(--ember)">${sc}</b></div>
    ${nx ? `<div class="bar" style="margin-top:3px"><i style="width:${pct(sc, nx.at)}%;background:var(--ember)"></i></div><div class="muted" style="margin-top:3px">At ${nx.at}: ${esc(nx.what)}.</div>` : '<div style="color:var(--gold)">A legend.</div>'}
    <div style="margin-top:3px">${sc >= D.SCARS.art ? '<b style="color:var(--gold)">Hard-won art:</b>' : '<span class="muted">Hard-won art:</span>'} <b>${art.name}</b> <span class="muted">${art.desc}</span></div></div>`;
}
function trustLine(id) {
  if (!D.HEROES[id].lead && !S.roster.includes('hero')) return ageLine(id);
  if (D.HEROES[id].lead && S.flags.hush_gift) return `<p class="small"><span class="muted">Age</span> <b>18</b> <span class="muted">(the Hush gave the years back. The brand is white at the edges)</span></p>`;
  if (D.HEROES[id].lead) return `<p class="small"><span class="muted">Age</span> <b>${E.STAGE_AGE[(S.heroStage || 1) - 1]}</b>${(S.heroStage || 1) > 1 ? ' <span class="muted">(the brand has taken years from him)</span>' : ''}</p>`;
  const t = E.trust(S, id), b = E.trustBonus(S, id), lv = E.trustLevel(S, id);
  const age = ageLine(id);
  const col = t < -40 ? 'var(--bad)' : t < 0 ? '#d8a070' : t < 30 ? 'var(--muted)' : 'var(--gold)';
  return age + `<div class="small" style="margin:4px 0 8px"><div class="spread"><span>Trust in ${esc(leadName())}</span><b style="color:${col}">${lv}</b></div>
    <div class="bar" style="margin-top:3px"><i style="width:${(t + 100) / 2}%;background:${col}"></i></div>
    <div class="muted" style="margin-top:3px">${b ? `Fights ${Math.round(b * 100)}% harder beside him.` : 'Trust grows through what you choose, the fights you share and what you say at camp.'}</div>
    ${E.bond(S, id) ? `<div style="margin-top:3px"><b style="color:var(--gold)">${BOND_WORD[E.bond(S, id)]}:</b> <span class="muted">${{ kin: 'takes a killing blow meant for him, once a fight.', love: 'both 8% stronger when they fight side by side.', rival: 'both +8 critical when they fight side by side.' }[E.bond(S, id)]}</span></div>` : ''}${E.refuses(S, id) ? '<div style="margin-top:3px;color:var(--bad)">Won\'t fight beside him. Make it right from the keep.</div>' : ''}
    ${D.BONDS[id] ? `<div style="margin-top:3px">${t >= E.BOND_TRUST ? '<b style="color:var(--gold)">Bond art:</b>' : '<span class="muted">At Trusting:</span>'} <b>${D.SKILLS[D.BONDS[id]].name}</b> <span class="muted">${D.SKILLS[D.BONDS[id]].desc}</span></div>` : ''}</div>`;
}
// ---------- Camps: make camp, then choose who to sit with (talks.js) ----------
function campSheet(healed) {
  if (!leadHere() || !window.TALKS) { return; }
  if ((S.breakNew || []).length) { playBreaks(() => { render(); campSheet(healed); }); return; }
  const others = S.roster.filter(id => id !== 'hero' && TALKS[id]);
  const row = id => {
    const inParty = S.party.includes(id), nt = E.nextTalk(S, id), done = (S.talked || {})[id], lv = E.trustLevel(S, id) + ' ' + E.trust(S, id) + (E.bond(S, id) ? ' · ' + BOND_WORD[E.bond(S, id)] : '');
    let state, btn = '';
    if (S.flags.c4_on && !S.flags.c4_unmasked && id === S.flags.fetch) return `<div class="camprow">${img(D.HEROES[id].sprite, 3)}<div class="grow"><div class="spread"><b>${esc(heroName(id))}</b><span class="small muted">${lv}</span></div><div class="small muted">Sits away from the fire, watching the dark. Doesn't want to talk.</div></div><div class="col"></div></div>`;
    if (E.refuses(S, id)) state = '<span style="color:var(--bad)">Won\'t sit with him. Make it right from the keep.</span>';
    else if (!inParty) state = nt && !nt.locked ? '<span style="color:var(--gold)">Has something to say. Bring them along to hear it.</span>' : 'Not with you.';
    else if (done) state = 'You\'ve talked tonight. Rest at the keep and they\'ll talk again.';
    else if (!nt || nt.locked) {
      state = !nt ? 'Nothing new to say for now.' : 'Not ready to talk about more yet. ' + talkHint(id, nt.talk.need);
      // there's always something to do together: time spent builds trust a little (up to 85), once a rest
      btn = `<button class="sm" data-a="campTime" data-v="${id}">Spend time</button>`;
    }
    else { state = '<b style="color:var(--gold)">Wants to talk.</b> ' + esc(nt.title || ''); btn = `<button class="sm gold" data-a="campTalk" data-v="${id}">Sit with ${esc(heroName(id))}</button><button class="sm" data-a="campTime" data-v="${id}">Spend time</button>`; }
    const ex = inParty && !E.refuses(S, id) && !done && (S.exes || {})[id] && E.bond(S, id) !== 'love' && window.WINBACK && WINBACK[id];
    if (ex) { state += ' <span style="color:var(--gold)">It\'s over between you. For now.</span>'; btn = `<button class="sm gold" data-a="campWinback" data-v="${id}">&#10084; Win her back</button>` + btn; }
    const turn = inParty && !E.refuses(S, id) && E.turnReady(S, id);
    if (turn) { state += ' <span style="color:var(--gold)">Something is shifting between you.</span>'; btn = `<button class="sm gold" data-a="campTurn" data-v="${id}">&#10022; Turning point</button>` + btn; }
    const mo = inParty && !E.refuses(S, id) && memReady(id).length ? `<button class="sm gold" data-a="campMoment" data-v="${id}">&#10022; A moment</button>` : '';
    if (inParty && !E.refuses(S, id) && window.MINI && MINI.dice) btn += E.diceReady(S, id) ? `<button class="sm" data-a="diceAsk" data-v="${id}">&#127922; Dice</button>` : '';
    return `<div class="camprow ${inParty ? '' : 'away'}">${img(D.HEROES[id].sprite, 3)}<div class="grow"><div class="spread"><b>${esc(heroName(id))}</b><span class="small muted">${lv}</span></div><div class="small muted">${state}</div></div><div class="col">${mo}${btn}</div></div>`;
  };
  const o = overlay(`<div class="sheet camp"><h2>Make camp</h2>
    ${healed === null ? '' : `<p class="small ${healed ? '' : 'muted'}">${healed ? `You stop for a while by the fire. <span class="up">Everyone recovers ${Math.round(E.CAMP_HEAL * (E.hard(S) ? 0.6 : 1) * 100)}% HP and MP.</span>` : 'You\'ve already rested here. Rest at the keep and the fire will help again.'}</p>`}
    <p class="small muted">Sit with one person at a time. What you say changes how they see ${esc(leadName())}, and sometimes how the others do.</p>
    <div class="camplist">${others.map(row).join('') || '<p class="muted">Nobody else here yet.</p>'}</div>
    <button class="big" data-a="closeOv">Break camp</button></div>`, 'center');
  void o;
}
const BOND_WORD = { kin: 'Family', love: 'Together', rival: 'Rivals' };
function talkHint(id, n) {
  if (!n) return '';
  if (n.area && !(S.areas[n.area] && S.areas[n.area].cleared)) return `(Later in the story.)`;
  if (n.trust != null && E.trust(S, id) < n.trust) return `(Needs trust ${n.trust}, now ${E.trust(S, id)}. Spend time together, fight side by side, rest at camps.)`;
  return '';
}
ACT.campTalk = id => {
  const t = E.nextTalk(S, id); if (!t || t.locked) return;
  closeOverlay();
  S.talked = S.talked || {}; S.talked[id] = true;
  const key = 'talk_' + t.id;
  t.choices.forEach((c, i) => { dynScenes[key + '_r' + i] = (c.reply || []).concat(c.note ? [['', '\u2726 ' + c.note]] : []); });
  // an older talk heard late reads as something that has been waiting, not as if the chapter hadn't moved on
  const late = S.flags.c3_on && !/_c3|_bond/.test(t.id) ? [['', `Something has been sitting with ${D.HEROES[id].name} since before the snow. Tonight it comes out.`]] : [];
  STX.CHOICES[key] = { lines: late.concat(t.lines), prompt: t.prompt, choices: t.choices.map((c, i) => Object.assign({}, c, { scene: key + '_r' + i, bondHero: id })) };
  save();
  scene(key, () => {
    const sc = t.bondMoment && memReady(id)[0];
    if (sc) playMemory(sc, () => { render(); campSheet(null); });
    else { render(); campSheet(null); }
  });
};
ACT.campOpen = () => campSheet(null);
// Kindling: dice by the fire against one companion. Stake, then MINI.dice.
ACT.diceAsk = id => {
  closeOverlay();
  const o = overlay(`<div class="sheet center"><h2>&#127922; Kindling with ${esc(heroName(id))}</h2>
    <p class="small">Two dice, first to 40. Roll as often as you dare: the throw goes in the pot. Any <b>1</b> and the pot's gone; double ones cost 10 banked as well. Doubles count twice but you must roll again. Bank to keep it.${id === 'dace' ? ' <b>Dace cheats.</b> A seven on his die: call it quick and he loses the pot and 10 points. Call it wrong and you lose 5.' : ''}</p>
    <p class="small muted">Win and they pay double the stake, and like you a bit more for it. One game each a night.</p>
    ${E.DICE_STAKES.map(k => `<button class="big ${k ? '' : 'gold'}" data-a="diceGo" data-v="${id}:${k}" ${S.gold < k ? 'disabled' : ''}>${k ? 'Play for ' + k + ' gold' : 'Play for nothing'}</button>`).join('')}
    <button class="big" data-a="campOpen">Not tonight</button></div>`, 'center');
  void o;
};
ACT.diceGo = v => {
  const [id, k] = v.split(':'), stake = +k;
  if (S.gold < stake || !E.diceReady(S, id)) return;
  closeOverlay();
  MINI.dice({ id, name: esc(heroName(id)), you: esc(leadName()), stake, mild: !!S.opts.mild, bg: backdropFor(), face: (window.ART[id] || {}).portrait,
    reward: won => won ? (stake ? `${esc(heroName(id))} pays ${stake * 2} gold. Trust +2.` : 'Bragging rights. Trust +2.') : (stake ? `You hand over ${stake} gold.` : 'Nothing lost but face.'),
    onDone: (won, quit) => {
      if (quit) { render(); campSheet(null); return; }
      E.diceResult(S, id, stake, won); checkRefusals(); save(); render(); campSheet(null);
    } });
};

// ---------- Relationship scenes (scenes.js) and Memories ----------
// A scene unlocks when its bond forms (when 'bond') or the bond reaches Loyal (when 'loyal'). Seen scenes are kept
// in the save and on the phone (emberwake-mem), so Memories on the title screen still has them after a new game.
const MEM_KEY = 'emberwake-mem', MEMALL_KEY = 'emberwake-memall';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
function memSeenList() { try { return JSON.parse(lsGet(MEM_KEY) || '[]'); } catch (e) { return []; } }
function memSeen(id) { return memSeenList().includes(id) || !!(S && S.flags && S.flags.seen && S.flags.seen['mem_' + id]); }
function memAll() { return lsGet(MEMALL_KEY) === '1'; }
function memMark(id) {
  const l = memSeenList(); if (!l.includes(id)) { l.push(id); lsSet(MEM_KEY, JSON.stringify(l)); }
  if (S && S.flags) { S.flags.seen = S.flags.seen || {}; S.flags.seen['mem_' + id] = true; save(); }
}
const memList = () => (window.SCENES || []).filter(m => !m.standIn);
const memById = id => (window.SCENES || []).find(m => m.id === id);
// scenes this hero has earned in this save and not yet played here
function memReady(id) {
  if (!S || !leadHere() || !window.SCENES) return [];
  const b = E.bond(S, id); if (!b) return [];
  return memList().filter(m => m.hero === id && m.bonds.includes(b) && !(S.flags.seen || {})['mem_' + m.id] && (m.when === 'bond' || E.trust(S, id) >= E.BOUND_TRUST));
}
// night scenes play only with strong language on; Softened plays the gentler stand-in
function playMemory(m, done) {
  memMark(m.id);
  const play = m.night && S && S.opts && S.opts.mild && m.soft ? memById(m.soft) : m;
  const rel = S ? E.bond(S, m.hero) : null;
  // Pick the voice for each shot; a shot with lines only in the other voice is left out (scenes.js).
  const mild = !!(S && S.opts && S.opts.mild);
  const shots = play.shots(rel || (m.bonds[0])).map(sh => {
    const mine = (mild && sh.soft ? sh.soft : sh.text) || [], other = (mild ? sh.text : sh.soft) || [];
    return mine.length || !other.length ? Object.assign({}, sh, { text: mine.map(nameIn) }) : null;
  }).filter(Boolean);
  shots[0] = Object.assign({ title: play.title, sub: heroName(m.hero), titleSize: 1.6 }, shots[0]);
  cine(shots).then(() => { if (done) done(); });
}
ACT.campMoment = id => { const m = memReady(id)[0]; if (!m) return; closeOverlay(); playMemory(m, () => { render(); campSheet(null); }); };
ACT.memories = () => { if (!S) { const o = load(); if (o) boot(o); } memBack = view.name === 'title' ? 'title' : 'keep'; go('memories'); };
let memBack = 'keep';
ACT.memBack = () => go(memBack);
ACT.memPlay = id => { const m = memById(id); if (m && (memSeen(id) || memAll())) playMemory(m, () => render()); };
ACT.memAllOpt = () => { lsSet(MEMALL_KEY, memAll() ? null : '1'); render(); };
// Quiet time together: a line, and a little trust. Counts as that hero's talk for this rest.
// Eight per hero, played in order (S.timeIx), lightest first, so it never repeats until all eight are done.
const TIME_TOGETHER = {
  bram: ['Bram shows {name} how to fold a blade edge properly. {name} gets it wrong nine times. The tenth is nearly right.',
    'They mend boots by the fire and say almost nothing. It\'s good.',
    'Bram arm-wrestles him for the last of the bread. Bram wins. Bram gives him half anyway.',
    'Bram tells the story of the time he set his own eyebrows alight at the forge. Twice. Same week.',
    'They walk the edge of camp checking the watch. Bram points out every star his da named. Most of the names are rude.',
    'Bram asks what {name} remembers of before the gaol. {name} tells him about a river. Bram just listens.',
    'Bram falls asleep sitting up against {name}\'s shoulder. {name} doesn\'t move for an hour.',
    '"Brothers don\'t need to say it," Bram says, out of nowhere. Then he says it anyway.'],
  wren: ['Wren teaches {name} to whistle like a curlew. He sounds like a kettle. She laughs until she cries.',
    'They split a stolen apple and argue about whose half was bigger.',
    'Wren lets him try her bow. He nearly shoots Bram. She calls it the best shot he\'s ever made.',
    'They lie on their backs and Wren names the birds by their calls in the dark. She\'s wrong about the owl. He doesn\'t tell her.',
    'Wren fletches arrows and talks about her sister for the first time. Just a little. Then she changes the subject.',
    'She steals his cloak while he\'s asleep. When he wakes she\'s wearing it and dares him to take it back.',
    'Wren asks him what he\'ll do when it\'s over. She listens properly to the answer, which she never does.',
    'They keep the late watch together. Wren doesn\'t talk once. She sits close enough that their shoulders touch.'],
  isolde: ['Isolde reads to him from her herb book. He falls asleep. She doesn\'t seem to mind.',
    'They sit with the stone and the brand side by side and watch the fire. Neither of them shakes.',
    'Isolde tries to teach him his letters with a stick in the dirt. He writes his name. She makes him do it again, neater.',
    'She dresses a cut on his hand and scolds him the whole time. Her hands are very careful.',
    'They make tea from something she picked. It\'s horrible. They drink all of it out of politeness to each other.',
    'Isolde tells him about the first time she made a flame. She set her master\'s sleeve on fire. She laughs about it, then stops.',
    'She asks what the brand feels like on a quiet night. He tries to explain. She doesn\'t interrupt once.',
    'They watch the fire burn down to coals. Isolde says it\'s her favourite part, when it stops needing anything.'],
  hesk: ['Hesk shows {name} where the hares run. He scares every one of them off. She nearly smiles.',
    'They feed the kennel hounds together. The hounds are in heaven.',
    'Hesk teaches him to walk without snapping twigs. By the end he snaps fewer. She says he walks like a cow.',
    'They sit downwind of a deer and watch it graze until dark. Neither of them says a word.',
    'Hesk carves him a bone whistle. It doesn\'t work. She says that\'s the point; it\'s for luck, not dogs.',
    'She tells him about the Lodge in winter, the old hunters and the snow up to the shutters. She sounds homesick.',
    'Hesk asks to smell the brand. He lets her. She says it smells like a forge, and like him, and nothing to be afraid of.',
    'They sleep out under the trees instead of by the fire. Hesk says it\'s warmer. It isn\'t. Neither of them minds.'],
  dace: ['Dace teaches {name} to palm a coin. Then steals it back. Then teaches him again.',
    'They play knucklebones for buttons. Dace cheats. So does {name}. It\'s a draw.',
    'Dace shows him how to pick a lock with a fish bone. It takes an hour and works once. They celebrate like it\'s a coronation.',
    'They invent a fake noble family between them, with feuds and scandals. By midnight it has a family tree.',
    'Dace tells him about his mam\'s pie stall. He does her voice. It\'s very loud.',
    'Dace admits he can\'t read. {name} admits he can barely. They agree it\'s nobody else\'s business.',
    'Dace gives him back a ring he lifted off him three weeks ago. {name} hadn\'t noticed it was gone. Dace is horrified.',
    'They share the last of Dace\'s good tobacco. Dace says he never shares it. Then he does again the next night.'],
  aldric: ['Aldric drills {name} in the old guard positions until his arms shake.',
    'Aldric tells him about a king who could sing. {name} asks for the song. Aldric remembers half of it.',
    'Aldric polishes his armour and explains every dent. Each one has a name and a date.',
    'He teaches {name} how a knight kneels, and why. {name} gets cramp. Aldric pretends not to notice.',
    'Aldric asks what bread tastes like now. {name} describes it as well as he can. Aldric closes his eyes to listen.',
    'They walk the camp at dawn. Aldric names the old roads under the new ones, four hundred years deep.',
    'Aldric admits he is afraid of fading mid-sentence. {name} says he\'ll finish it for him. Aldric holds him to that.',
    'Aldric says the old order had a word for a friend you\'d die beside. He teaches it to {name}. It\'s a short word.'],
  morwen: ['Morwen teaches {name} the names of fen plants. Half of them are poisons. She seems pleased about that.',
    'She reads his palm and refuses to say what she saw. She keeps hold of his hand a while anyway.',
    'Morwen makes him taste a potion. He\'s sick in a bush. She writes something down.',
    'They catch frogs in the shallows. Morwen talks to each one before she lets it go.',
    'She tells him the curse she\'s proudest of. It involved a bailiff and a goat. He laughs until his ribs hurt.',
    'Morwen braids a charm of reeds into his hair while he pretends to sleep. He leaves it there for days.',
    'She admits she was lonely in the fen. Then denies saying it. Then says it again, more quietly.',
    'They watch the marsh lights from the bank. Morwen says they\'re just gas. She still makes a wish on one.'],
};
// Spend time is a choice: keep them company (towards family), flirt (towards love) or needle them (towards rivals).
// Each pushes the bond's lean by 2; trust from company still stops at 85. Once per hero per rest.
const LEAN_WORD = { kin: 'family', love: 'love', rival: 'rivalry' };
ACT.campTime = id => {
  const nm = heroName(id), b = E.bond(S, id), before = E.trust(S, id);
  S.timeIx = S.timeIx || {};
  const take = (pool, key) => { const i = S.timeIx[key] || 0; return { line: pool[i % pool.length], bump: () => { S.timeIx[key] = i + 1; } }; };
  const love = b === 'love' && window.TIME_LOVE && TIME_LOVE[id];
  const gain = before < 85 ? Math.min(4, 85 - before) : 0;
  const opts = [{ label: love ? 'Be together' : 'Keep them company', sub: (gain ? 'Builds trust. ' : '') + (love ? 'Keeps you close.' : 'Leans towards family.'),
    tone: love ? null : 'warm', lean: [love ? 'love' : 'kin', 2], trust: gain ? { [id]: gain } : null, pick: take(love || TIME_TOGETHER[id] || ['They sit together a while.'], love ? id + '_love' : id) }];
  if (E.ROMANCE.includes(id) && b !== 'love' && window.FLIRT && FLIRT[id])
    opts.push({ label: 'Flirt', sub: 'Sparks something. Leans towards love.', tone: 'charm', lean: ['love', 2], spark: { [id]: 1 }, trust: { [id]: 2 }, pick: take(FLIRT[id], id + '_flirt') });
  if (window.NEEDLE && NEEDLE[id])
    opts.push({ label: 'Needle them', sub: b === 'rival' ? 'Rivals thrive on it. A little trust.' : 'Costs a little trust. Leans towards rivalry.', tone: 'blunt', lean: ['rival', 2],
      trust: { [id]: b === 'rival' ? 2 : -3 }, pick: take(NEEDLE[id], id + '_needle') });
  const key = 'timepick_' + id;
  STX.CHOICES[key] = { lines: [['', `${nm} has a little time.`]], prompt: 'How does {name} spend it?', choices: opts.map((o, i) => ({
    label: o.label, sub: o.sub, tone: o.tone, lean: o.lean, trust: o.trust, spark: o.spark, bondHero: id, scene: key + '_r' + i,
    onPick: () => {
      o.pick.bump(); S.talked = S.talked || {}; S.talked[id] = true;
      const ln = o.pick.line;
      dynScenes[key + '_r' + i] = (Array.isArray(ln) ? ln : [['', ln]]).concat([['', '✦ ' + timeNote(id, before)]]);
    } })) };
  closeOverlay();
  scene(key, () => { render(); campSheet(null); });
};
function timeNote(id, before) {
  const nm = heroName(id), after = E.trust(S, id), b = E.bond(S, id);
  let t = after === before ? `Trust with ${nm} is ${after}.` : `Trust with ${nm}: ${before} to ${after}${E.trustLevel(S, id) !== E.trustLevel(Object.assign({}, S, { trust: Object.assign({}, S.trust, { [id]: before }) }), id) ? ' (now ' + E.trustLevel(S, id) + ')' : ''}.`;
  if (E.turnReady(S, id)) t += ' Something is shifting between them. A turning point is waiting at camp.';
  else if (b) {
    const l = E.lean(S, id), k = ['kin', 'love', 'rival'].filter(x => x !== b).sort((x, y) => l[y] - l[x])[0];
    if (l[k] > 0) t += ` The bond leans towards ${LEAN_WORD[k]}: ${l[k]} of ${Math.max(E.TURN_AT, l[b] + E.TURN_GAP)} to turn it.`;
  }
  const nt = E.nextTalk(S, id);
  if (nt && nt.locked) {
    const n = nt.talk.need || {};
    if (n.area && !(S.areas[n.area] && S.areas[n.area].cleared)) t += ` ${nm}'s next talk comes later in the story.`;
    else if (n.trust != null && after < n.trust) t += ` ${nm}'s next talk needs ${n.trust} (${n.trust - after} to go).`;
  } else if (nt && !nt.locked && !(S.flags.seen || {})['talk_' + nt.id]) t += ` ${nm} has something to say.`;
  return t;
}
// A turning point: the bond has leaned far enough another way. One scene, and it changes, or he lets it pass.
const TURN_OPEN = {
  love: (nm, b) => `Something has been building between ${nm} and {name} for a while. Tonight neither of them pretends it isn't there.`,
  kin: (nm, b) => b === 'love' ? `${nm} has been quieter with {name} lately. Not colder. Steadier.` : `${nm} has stopped sparring with {name} for the sake of it. Something sturdier is under it now.`,
  rival: (nm, b) => b === 'love' ? `It starts as a row about nothing. It isn't about nothing.` : `${nm} has had enough of easy. Every word between them has an edge lately.`,
};
const TURN_NARR = {
  love: b => 'They stop pretending.',
  kin: b => b === 'love' ? 'It doesn\'t end badly. It turns into something steadier.' : 'What\'s left is solid.',
  rival: b => b === 'love' ? 'It ends with raised voices, and something hard and bright takes its place.' : 'The easy part goes out of it. Something sharper takes its place.',
};
const TURN_LABEL = { love: 'Let it happen', kin: 'Let it become family', rival: 'Let it become a rivalry' };
ACT.campTurn = id => {
  const k = E.turnReady(S, id); if (!k) return;
  const b = E.bond(S, id), nm = heroName(id), say = (window.TURN_SAY && TURN_SAY[id] && TURN_SAY[id][k]) || [];
  const key = 'turn_' + id;
  const said = b === 'love' && window.BREAKUP && BREAKUP[id] ? BREAKUP[id][k === 'kin' ? 'cooled' : 'soured'] : say;
  dynScenes[key + '_r0'] = [['', TURN_NARR[k](b)]].concat(said[0] ? [[id, said[0], null, said[1]]] : []);
  dynScenes[key + '_r1'] = [['', `${nm} waits a moment longer, then lets it go. For now.`], ['', '✦ Nothing changes. The pull eases off, but it can build again.']];
  STX.CHOICES[key] = { lines: [['', TURN_OPEN[k](nm, b)]], prompt: 'What does {name} do?', choices: [
    { label: TURN_LABEL[k], sub: `${BOND_WORD[b]} becomes ${LEAN_WORD[k]}.`, bond: k, turn: true, bondHero: id, scene: key + '_r0' },
    { label: 'Leave things as they are', sub: `Stay ${BOND_WORD[b].toLowerCase()}.`, scene: key + '_r1', onPick: () => { const l = E.lean(S, id); l[k] = Math.max(0, l[b]); S.lean[id] = l; } }] };
  closeOverlay();
  scene(key, () => {
    const sc = memReady(id)[0];
    if (sc) playMemory(sc, () => { render(); campSheet(null); }); else { render(); campSheet(null); }
  });
};
// When a romance ends she says so: queued in S.breakNew by the engine, played after the choice that ended it
// (or when camp next opens). If she's not with the roster, a toast.
function playBreaks(then) {
  const id = (S.breakNew || []).shift();
  if (!id) { if (then) then(); return; }
  save();
  const ex = (S.exes || {})[id] || {}, bk = window.BREAKUP && BREAKUP[id], L = bk && bk[ex.cause];
  const nm = heroName(id), oth = ex.other ? heroName(ex.other) : '';
  if (!L || !S.roster.includes(id) || (S.flags.gone || []).includes(id)) { toast(`<b>It's over between ${nm} and ${esc(leadName())}.</b>`, 3600); playBreaks(then); return; }
  const sub = t => t == null ? t : String(t).replace(/\{other\}/g, oth);
  dynScenes['breakup_' + id] = L.map(l => [l[0], sub(l[1]), l[2], sub(l[3])]).concat([['', `✦ It's over between ${nm} and {name}. ${E.canWinBack(S, id) ? 'She might still' : 'In time, with trust back over 60, she might'} hear him out, from camp.`]]);
  scene('breakup_' + id, () => playBreaks(then));
}
ACT.campWinback = id => {
  const w = window.WINBACK && WINBACK[id]; if (!w) return;
  const nm = heroName(id), key = 'winback_' + id, t = E.trust(S, id), sp = (S.spark || {})[id] || 0;
  const talked = () => { S.talked = S.talked || {}; S.talked[id] = true; };
  dynScenes[key + '_r0'] = w.yes.concat([['', `✦ ${nm} and {name}: together again.`]]);
  dynScenes[key + '_r1'] = w.friends.concat([['', `✦ ${nm} and {name}: family, not love. The door isn't locked, but it's shut.`]]);
  dynScenes[key + '_r2'] = w.no;
  const why = [t < 60 ? `trust 60 (now ${t})` : '', sp < E.SPARK_LOVE ? 'more spark between you (flirt at camp)' : ''].filter(Boolean).join(' and ');
  STX.CHOICES[key] = { lines: w.open, prompt: 'What does {name} say?', choices: [
    { label: 'Ask for another chance', sub: 'Back together.', need: 'winback:' + id, locked: `She isn't ready to hear it. Needs ${why}.`, bond: 'love', turn: true, bondHero: id, scene: key + '_r0', onPick: talked },
    { label: 'Ask to stay friends', sub: 'Family instead. It could still turn again one day.', need: 'winfriend:' + id, locked: `Needs trust ${E.BREAK_TRUST} (now ${t}).`, bond: 'kin', turn: true, bondHero: id, scene: key + '_r1', onPick: () => { talked(); if (S.exes) delete S.exes[id]; } },
    { label: 'Leave it', sub: 'Nothing changes.', scene: key + '_r2', onPick: talked }] };
  closeOverlay();
  scene(key, () => { render(); campSheet(null); });
};
// What a choice could cost with others, shown on the button and asked before it lands.
function choiceRisks(c) {
  if (!S || !leadHere() || !c) return [];
  const out = [], pt = E.partner(S), nm = heroName;
  if (pt && c.spark && Object.keys(c.spark).some(k => k !== pt && c.spark[k] > 0)) {
    const n = ((S.strikes || {})[pt] || 0) + 1;
    out.push(n >= E.STRIKES ? `${nm(pt)} will see this. She's let it go twice. This time she'll end it.` : `${nm(pt)} will see this. Trust with her falls, strike ${n} of ${E.STRIKES}.`);
  }
  if (c.trust) for (const id in c.trust) {
    const d = c.trust[id]; if (d >= 0 || !S.roster.includes(id)) continue;
    const now = E.trust(S, id), after = now + d, b = E.bond(S, id);
    if ((b === 'kin' || b === 'love') && after < E.BREAK_TRUST) out.push(b === 'love' ? `This could end things with ${nm(id)}.` : `This could break your bond with ${nm(id)}.`);
    else if (after <= E.REFUSE && now > E.REFUSE) out.push(`${nm(id)} would refuse to fight beside you.`);
  }
  if (c.bond && c.bondHero) {
    const cur = E.bond(S, c.bondHero);
    if (c.bond === 'love') {
      if (pt && pt !== c.bondHero) out.push(`This ends things with ${nm(pt)}.`);
      const hope = E.ROMANCE.filter(o => o !== c.bondHero && o !== pt && S.roster.includes(o) && ((S.spark || {})[o] || 0) >= 3);
      if (hope.length) out.push(`${hope.map(nm).join(' and ')} ${hope.length > 1 ? 'have' : 'has'} hoped for more. It will hurt.`);
    } else if (cur === 'love') out.push(`This ends things romantically with ${nm(c.bondHero)}.`);
  }
  return out;
}
const riskLine = c => { const r = choiceRisks(c); return r.length ? `<span class="crisk">&#9888; ${esc(r.join(' '))}</span>` : ''; };
function riskPanel(k, risks) {
  const box = document.querySelector('.vn-choices'); if (!box) return;
  box.innerHTML = `<div class="riskbox"><b>This could cost you.</b>${risks.map(r => `<p>${esc(r)}</p>`).join('')}</div>
    <button class="big" data-a="storyPick" data-v="${k}!">Go ahead</button><button class="big" data-a="storyBack">Think again</button>`;
}
// At a camp with nothing else to say, someone who's come round to him says so.
function leadCampTalk() {
  if (!leadHere() || !window.LEAD_CAMP) return;
  const id = S.party.find(p => LEAD_CAMP[p] && E.trust(S, p) >= 30 && !S.flags.seen['leadcamp_' + p]);
  if (!id) return;
  dynScenes['leadcamp_' + id] = LEAD_CAMP[id];
  E.addTrust(S, { [id]: 8 });
  scene('leadcamp_' + id, render);
}
// Anyone pushed too far stops fighting beside him until he makes it right.
function checkRefusals() {
  if (!S || !leadHere()) return;
  for (const [id, b] of E.breakCheck(S)) setTimeout(() => toast(`<b>${b === 'love' ? 'It\'s over between ' + heroName(id) + ' and ' + esc(leadName()) : 'The bond with ' + heroName(id) + ' is broken'}.</b> Trust fell below ${E.BREAK_TRUST}.`, 4200), 1200);
  save();
  const out = E.enforceRefusals(S);
  for (const id of out) setTimeout(() => toast(`<b>${heroName(id)} won't fight beside ${esc(leadName())} any more.</b> Make it right from the keep.`, 4200), 1800);
}
function trustToast(delta) {
  setTimeout(checkRefusals, 50);
  const parts = Object.keys(delta).filter(id => S.roster.includes(id) && delta[id]).map(id => `${heroName(id)} ${delta[id] > 0 ? 'trusts you more' : 'trusts you less'}`);
  for (const id in delta) if (D.BONDS[id] && delta[id] > 0 && E.trust(S, id) >= E.BOND_TRUST && E.trust(S, id) - delta[id] < E.BOND_TRUST)
    parts.push(`Bond art with ${heroName(id)}: <b>${D.SKILLS[D.BONDS[id]].name}</b>`);
  if (parts.length) setTimeout(() => toast(parts.join('. ') + '.', 2600), 400);
}
function heroRow(id) {
  const h = S.heroes[id], st = E.heroStats(S, id);
  return `<div class="hero-mini ${h.hp <= 0 ? 'ko' : ''}">${img(D.HEROES[id].sprite, 3)}
    <div><div class="spread small"><b>${heroName(id)}</b><span class="muted">Lv ${h.lvl}${h.points ? ` <span class="pill on">${h.points} pt${h.points > 1 ? 's' : ''}</span>` : ''}</span></div>
    <div class="spread small muted" style="margin-top:3px"><span>HP ${h.hp}/${st.maxHp}</span><span>MP ${h.mp}/${st.maxMp}</span></div>
    <div class="grid2" style="gap:6px;margin-top:3px"><div class="bar ${h.hp < st.maxHp * .3 ? 'low' : ''}"><i style="width:${pct(h.hp, st.maxHp)}%"></i></div><div class="bar mp"><i style="width:${pct(h.mp, st.maxMp)}%"></i></div></div>
    ${h.hp <= 0 ? '<div class="small" style="color:var(--bad);margin-top:3px">Knocked out</div>' : ''}</div></div>`;
}
function creatureRow(c, extra) {
  const st = E.creatureStats(c);
  return `<div class="hero-mini ${c.hp <= 0 ? 'ko' : ''}">${img(E.creatureSprite(c), 2)}
    <div><div class="spread small"><b>${E.creatureName(c)}</b><span class="muted">Lv ${c.lvl} · ${W.STANCES[c.stance].name}</span></div>
    <div class="bar ${c.hp < st.maxHp * .3 ? 'low' : ''}" style="margin-top:5px"><i style="width:${pct(c.hp, st.maxHp)}%"></i></div>${extra || ''}</div></div>`;
}
function partyMini() {
  const c = E.creatureOf(S, S.companion);
  return S.party.map(heroRow).join('') + (c ? creatureRow(c) : '');
}
function partyStrip() {
  const c = E.creatureOf(S, S.companion);
  const cell = (sprite, name, hp, max, ko) => `<div class="strip-cell ${ko ? 'ko' : ''}">${img(sprite, 2)}<div class="grow"><div class="small">${name}</div><div class="bar ${hp < max * .3 ? 'low' : ''}"><i style="width:${pct(hp, max)}%"></i></div></div></div>`;
  return `<div class="strip" data-a="bag">${S.party.map(id => { const st = E.heroStats(S, id), h = S.heroes[id]; return cell(D.HEROES[id].sprite, heroName(id), h.hp, st.maxHp, h.hp <= 0); }).join('')}
    ${c ? cell(E.creatureSprite(c), E.creatureName(c), c.hp, E.creatureStats(c).maxHp, c.hp <= 0) : ''}</div>`;
}

function objective() {
  const f = S.flags, has = id => S.roster.includes(id);
  const lines = [];
  const next = D.AREAS.find(a => !S.areas[a.id].cleared);
  const main = {
    thornwood: 'Find whatever is killing the sheep in Thornwood.',
    millroad: 'Follow the trail to the Old Mill Road and deal with the bandits.',
    barrows: 'Cross the Barrow Hills, where the dead are walking.',
    fenmire: 'Find a way through Fenmire to the tower.',
    tower: 'Climb the Hollow Tower and face the Warden.',
  };
  const c3 = D.AREAS.filter(a => a.c3), c3next = c3.find(a => !S.areas[a.id].cleared);
  const main3 = { stillwater: 'Cross the Stillwater, where the lake froze with the fishermen on it.', hoarwood: 'Go into the Hoarwood and find what the cold wants.',
    lantern_college: 'Find the Lantern College on the northern headland, where Hale studied.', still_heart: 'Walk out onto the frozen sea, to the light under the ice.' };
  const c4 = D.AREAS.filter(a => a.c4), c4next = c4.find(a => !S.areas[a.id].cleared && E.areaOpen(S, a));
  const main4 = { white_road: 'Walk the White Road. Something on it is wearing a face.', tower_ice: 'Climb the Tower in Ice. The lamps are lit.',
    court_ice: 'Find the last of them in the Kept Court.', the_ice: 'Go back out to where he sat.' };
  if (S.flags.chapter4_done) lines.push('Chapter Four is done. Every place stays open for training, taming and treasure.');
  else if (S.flags.c4_on && c4next) lines.push(main4[c4next.id]);
  else if (S.flags.chapter3_done && !S.flags.c4_on) lines.push('A sledge is coming across the ice, out of season.');
  else if (S.flags.chapter3_done) lines.push('Chapter Three is done. Every place stays open for training, taming and treasure.');
  else if (S.flags.c3_on && c3next) lines.push(main3[c3next.id]);
  else if (S.flags.chapter2_done) lines.push('It\'s snowing at midsummer. Something in the north needs looking at.');
  else if (next && main[next.id]) lines.push(main[next.id]);
  else if (warOn()) lines.push('Win the war: take the marshals\' forts and go inside. Then the Hollow Gate.');
  else lines.push('Chapter One is done. Every area is still open for training, taming and treasure.');
  if (f.hesk_quest && !f.poachers) lines.push('Side quest: free Hesk\'s animals from the poacher camp in Thornwood.');
  if (f.poachers && !has('hesk')) lines.push('Side quest: take the animals back to Hesk\'s hut.');
  if (S.areas.thornwood.cleared && !has('dace') && S.unlocked >= 2) lines.push('Rumour: the Mill Road bandits are holding a prisoner in their stockade.');
  if (has('dace') && !S.flags.got.lucky_coin) lines.push('Dace could open the old hunting lodge in Thornwood.');
  if (f.aldric_met && !f.seal_found) lines.push('Side quest: find King Edric\'s seal in the royal vault in the Barrow Hills.');
  if (f.seal_found && !has('aldric')) lines.push('Side quest: take the seal back to the knight\'s tomb.');
  if (f.morwen_met && !has('morwen')) lines.push(`Side quest: find Morwen's three lanterns in Fenmire (${E.lanterns(S)} of 3).`);
  if (has('aldric') && !S.flags.got.kings_signet) lines.push('Aldric can open the oathbound door in the Barrow Hills.');
  if (has('morwen') && !S.flags.got.witch_lantern) lines.push('Morwen can see the path through the mist in Fenmire.');
  return lines.map((l, i) => `<div class="${i ? 'small muted' : ''}" style="${i ? 'margin-top:6px' : ''}">${l}</div>`).join('');
}
function boardReady() { return W.BOARD.some(b => E.boardStatus(S, b) === 'ready'); }

// ---------- Story ----------
const STX = window.STORYX || { STORY5: {}, CHOICES: {} };
// Lines can carry a condition, and heroes who have left the party don't speak.
function lineOk(l) {
  const c = l[2], gone = S.flags.gone || [];
  if (l[0] && gone.includes(l[0])) return false;
  if (!c) return true;
  if (c.includes('&')) return c.split('&').every(x => lineOk([l[0], l[1], x]));
  const neg = c[0] === '!', [kind, val] = (neg ? c.slice(1) : c).split(':');
  const v = kind === 'has' ? S.roster.includes(val) : kind === 'love' ? E.bond(S, val) === 'love' : kind === 'kin' ? E.bond(S, val) === 'kin' : !!S.flags[val];
  return neg ? !v : v;
}
const dynScenes = {};
// Talk and romance lines may name companions for a gag; skip a line naming one who hasn't joined (or has left).
const OPTIONAL_COMPANIONS = ['dace', 'aldric', 'hesk', 'morwen'];
function castOk(l) {
  const t = String(l[1] || '') + ' ' + String(l[3] || ''), gone = S.flags.gone || [];
  return !OPTIONAL_COMPANIONS.some(id => (!S.roster.includes(id) || gone.includes(id)) && new RegExp('\\b' + D.HEROES[id].name + '\\b').test(t));
}
const TALKISH = /^(talk_|time|turn_|winback_|jealous_|breakup_|mend)/;
function sceneLines(key) {
  if (dynScenes[key] && TALKISH.test(key)) return voiced(dynScenes[key].filter(lineOk).filter(castOk));
  let L = dynScenes[key] || STX.STORY5[key] || D.STORY[key] || W.STORY2[key] || W.STORY3[key] || W.STORY4[key] || [];
  const add = leadHere() && window.LEAD_ADD && LEAD_ADD[key];
  if (add && L.length) L = (add.before || []).concat(L, add.after || []);
  return voiced(L.filter(lineOk));
}
// A line can carry a Softened version as its fourth item (talks.js): slower and gentler, not just cleaner words.
// An empty Softened version drops the line when Softened is on.
function voiced(L) {
  const mild = S && S.opts && S.opts.mild;
  return L.filter(l => !(mild && l[3] === '')).map(l => [l[0] === 'fetch' ? (S.flags.fetch || 'bram') : l[0], nameIn(mild && l[3] != null ? l[3] : l[1]), l[2]]);
}
const leadHere = () => !!(S && S.roster && S.roster.includes('hero'));
// {name} in any story text becomes whatever the player called him at the gate.
const leadName = () => (S && S.heroName) || 'The prisoner';
const nameIn = t => tame(c4Tokens(String(t).replace(/\{name\}/g, leadName())));
// Chapter four: {fetch} is whoever came onto the ice for him, {k0} and {k1} the first two taken, {kept:area} who is held there.
function c4Tokens(t) {
  if (!S || !S.flags || !S.flags.fetch || t.indexOf('{') < 0) return t;
  const nm = id => id ? D.HEROES[id].name : 'someone', kept = (S.c4 && S.c4.kept) || [];
  const list = ids => ids.length ? ids.length === 1 ? nm(ids[0]) : ids.slice(0, -1).map(nm).join(', ') + ' and ' + nm(ids[ids.length - 1]) : 'nobody';
  const he = S.flags.fetch === 'bram' || S.flags.fetch === 'dace' || S.flags.fetch === 'aldric', pr = { them: he ? 'him' : 'her', their: he ? 'his' : 'her', they: he ? 'he' : 'she' };
  t = t.replace(/\{(them|their|they|Them|Their|They)\}/g, (m, w) => { const x = pr[w.toLowerCase()]; return w[0] === 'T' ? x[0].toUpperCase() + x.slice(1) : x; });
  return t.replace(/\{fetch\}/g, nm(S.flags.fetch)).replace(/\{k0\}/g, nm(kept[0])).replace(/\{k1\}/g, nm(kept[1])).replace(/\{kept:(\w+)\}/g, (m, a) => list(E.keptIn(S, a)));
}
// Strong language is on by default; Settings can soften it everywhere without touching the script.
const SOFTER = [[/\bthank fuck\b/gi, 'thank God'], [/\bfuck me\b/gi, 'God help me'], [/\bfucking\b/gi, 'bloody'], [/\bfuckers\b/gi, 'bastards'], [/\bfucker\b/gi, 'bastard'], [/\bfuck's sake\b/gi, 'pity\'s sake'], [/\bfuck off\b/gi, 'clear off'], [/\bfucked\b/gi, 'done for'], [/\bfuck\b/gi, 'damn'],
  [/\bshit\b/gi, 'muck'], [/\bpiss off\b/gi, 'clear off'], [/\bbastards\b/gi, 'swine'], [/\bbastard\b/gi, 'swine']];
const tame = t => S && S.opts && S.opts.mild ? SOFTER.reduce((x, [re, w]) => x.replace(re, m => m[0] === m[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w), t) : t;
// Keeps the lead's name and look in step with the save (D.HEROES.hero is read everywhere by name).
function applyLead() {
  if (!S) return;
  D.HEROES.hero.name = S.heroName || 'The prisoner';
  if (window.setHeroArt) setHeroArt(S.flags && S.flags.hush_gift ? 1 : S.heroStage || 1);
}
// His biggest moments get a short cinematic before the conversation, once.
const LEAD_CINE = {
  millroad_boss: () => { const B = window.ART_BG || {}, F = window.ART_FOE || {}, a = leadArt();
    return [{ bg: B.millroad, bgFilter: 'brightness(.5)', from: [1.2, 0, 0], to: [1.32, 0, 2], fx: ['embers'], fxo: { density: .4 },
      figs: [F.rook && { src: F.rook.idle, x: 32, b: 10, h: 46, enter: 'left', flip: false }, a.idle && { src: a.idle, x: 72, b: 10, h: 40, enter: 'right' }].filter(Boolean),
      text: ['A man in a red coat, waiting by the road.', 'Smiling like he already knows your name.'], dur: 5600 }]; },
  tower_in: () => { const B = window.ART_BG || {}, a = leadArt();
    return [{ bg: B.tower, from: [1.35, 0, 4], to: [1.1, 0, -2], fx: ['ash', 'fog'], fxo: { fog: '120,110,140' }, lightning: true,
      text: ['The tower the cart was driving to.'], dur: 4600 },
      { bg: a.eyes, from: [1.05, 0, 0], to: [1.15, 0, 0], fx: ['embers'], fxo: { density: .6 }, text: ['He came anyway.'], dur: 3800 }]; },
  rival_end: () => { const B = window.ART_BG || {}, A = window.ART || {};
    return [{ bg: B.kingsbridge_town, bgFilter: 'brightness(.45) saturate(.8)', from: [1.25, 0, 2], to: [1.38, 0, 0], fx: ['snow', 'embers'], fxo: { density: .6 },
      tint: 'linear-gradient(180deg, rgba(20,40,80,.3), rgba(0,0,0,.45))',
      figs: A.sable_down ? [{ src: A.sable_down, x: 50, b: 10, h: 40, enter: 'fade' }] : [],
      text: ['The frost on the bridge has stopped spreading.', 'So has he.'], dur: 6200 }]; },
  vael_meet: () => { const B = window.ART_BG || {}, a = leadArt();
    return [{ bg: B.hollow_court, from: [1.4, 0, 0], to: [1.1, 0, 3], fx: ['ash'], tint: 'linear-gradient(180deg, rgba(20,20,30,.3), rgba(0,0,0,.5))',
      text: ['Four hundred years of cold.', 'Waiting for one fire to come home.'], dur: 5600 },
      { bg: a.eyes, from: [1.05, 0, 0], to: [1.18, 0, 0], fx: ['embers'], fxo: { density: 1.2 }, text: ['The brand knows where it is.'], flash: 'rgba(255,120,40,.7)', flashAt: 2200, dur: 4200 }]; },
};
function scene(key, then) {
  if (leadHere() && LEAD_CINE[key] && !S.flags.seen['cine_' + key] && window.CINE) {
    S.flags.seen['cine_' + key] = true; save();
    cine(LEAD_CINE[key]()).then(() => scene(key, then)); return;
  }
  if (STX.CHOICES[key]) { choiceScene(key, then); return; }
  if (SAD.includes(key)) AU.play('sad');
  else if (DREAD.includes(key)) AU.play('dread');
  const lines = sceneLines(key);
  if (!lines.length) { then && then(); return; }
  S.flags.seen[key] = true;
  const tr = leadHere() && window.LEAD_TRUST && LEAD_TRUST[key];
  if (tr) { E.addTrust(S, tr); trustToast(tr); }
  save();
  vn(lines, then);
}
// Where a conversation is painted: the battle's place, the area you're in, or the keep.
let sceneBgOverride = null;
function sceneBg() {
  const B = window.ART_BG || {};
  if (sceneBgOverride) return sceneBgOverride;
  if (document.getElementById('battle') && ctx && ctx.area) { const a = E.area(ctx.area) || {}; return B[ctx.area] || B[a.bg] || backdropFor(); }
  return backdropFor();
}
// Conversation player: up to two speakers on stage as large portraits, the speaker lit, text typed out.
// choice: { prompt, choices } shows the decision after the lines.
function vn(lines, then, choice) {
  const o = overlay('', 'vnwrap scene');
  o.innerHTML = `<div class="vn"><div class="vn-bg${coldNow() ? ' cold' : ''}" style="background-image:url('${sceneBg() || ''}')"></div><div class="vn-ports"></div>
    <div class="vn-box"><div class="vn-name" style="display:none"></div><div class="vn-text"></div><div class="vn-more">&#9660;</div></div>
    <button class="vn-skip sm">Skip</button></div>`;
  const ports = o.querySelector('.vn-ports'), nameEl = o.querySelector('.vn-name'), textEl = o.querySelector('.vn-text'), more = o.querySelector('.vn-more');
  const slots = {};
  let i = 0, typing = null, full = '', lastSpeaker = null;
  const portrait = id => { const h = D.HEROES[id], a = h && ART[h.sprite]; if (a && a.portrait) return a.portrait;
    const n = window.NPCS && NPCS[id]; if (!n) return null; return ART['npc_' + id] || (n.foe && (window.ART_FOE || {})[n.foe] && ART_FOE[n.foe].idle) || null; };
  const speaker = id => D.HEROES[id] || (window.NPCS && NPCS[id]);
  const stageFor = id => {
    if (slots[id]) return slots[id];
    const src = portrait(id); if (!src) return null;
    const ids = Object.keys(slots);
    let pos;
    if (ids.length < 2) pos = ids.length ? (slots[ids[0]].dataset.pos === 'l' ? 'r' : 'l') : 'l';
    else { const drop = ids.find(k => k !== lastSpeaker); pos = slots[drop].dataset.pos; slots[drop].remove(); delete slots[drop]; }
    const im = document.createElement('img'); im.className = 'vn-port in ' + pos; im.dataset.pos = pos; im.src = src; im.alt = '';
    ports.appendChild(im);
    requestAnimationFrame(() => requestAnimationFrame(() => im.classList.remove('in')));
    slots[id] = im; return im;
  };
  const type = text => {
    full = text; let n = 0; textEl.textContent = ''; more.style.visibility = 'hidden';
    clearInterval(typing);
    typing = setInterval(() => { n += 2; textEl.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(typing); typing = null; more.style.visibility = ''; } }, 22);
  };
  const showChoices = () => {
    o.onclick = null; clearInterval(typing); typing = null;
    Object.values(slots).forEach(s => s.classList.remove('on'));
    nameEl.style.display = 'none'; more.style.visibility = 'hidden'; o.querySelector('.vn-skip').style.display = 'none';
    textEl.className = 'vn-text narr'; textEl.textContent = nameIn(choice.prompt);
    const box = document.createElement('div'); box.className = 'vn-choices';
    box.innerHTML = choice.choices.map((c, k) => c.need && !choiceMet(c.need) ? (c.locked && leadHere() ? `<button class="big" disabled>${esc(nameIn(c.label))}<span class="small" style="display:block;opacity:.8">${esc(nameIn(c.locked || ''))}</span></button>` : '')
      : `<button class="big" data-a="storyPick" data-v="${k}">${esc(nameIn(c.label))}${c.sub ? `<span class="csub">${esc(nameIn(c.sub))}</span>` : ''}${riskLine(c)}</button>`).join('');
    // a tap meant to finish the last line must never land on a choice
    box.style.pointerEvents = 'none'; box.style.opacity = '.4'; box.style.transition = 'opacity .3s';
    setTimeout(() => { box.style.pointerEvents = ''; box.style.opacity = ''; }, 700);
    o.querySelector('.vn-box').appendChild(box);
  };
  ACT.storyBack = () => { const b = o.querySelector('.vn-choices'); if (b) b.remove(); if (choice) showChoices(); };
  const show = () => {
    if (i >= lines.length) { clearInterval(typing); if (choice) { showChoices(); return; } closeOverlay(); then && then(); return; }
    const [who, text] = lines[i], hero = speaker(who);
    Object.values(slots).forEach(s => s.classList.remove('on'));
    if (hero) {
      const im = stageFor(who); if (im) im.classList.add('on'); lastSpeaker = who;
      nameEl.style.display = ''; nameEl.textContent = hero.name; nameEl.className = 'vn-name' + (im && im.dataset.pos === 'r' ? ' r' : '');
      textEl.className = 'vn-text';
    } else { nameEl.style.display = 'none'; textEl.className = 'vn-text narr'; }
    type(text);
  };
  o.onclick = e => {
    if (e.target.closest('.vn-skip')) { i = lines.length; show(); return; }
    if (typing) { clearInterval(typing); typing = null; textEl.textContent = full; more.style.visibility = ''; return; }
    i++; show();
  };
  show();
}
// A scene that ends in a decision. Options set flags, may act, then play their own scene.
// Choices that only open once something is true (see story_lead.js).
const choiceMet = need => need === 'isolde_bound' ? leadHere() && S.roster.includes('isolde') && E.trust(S, 'isolde') >= E.BOUND_TRUST
  : need === 'hearths' ? leadHere() && S.roster.filter(id => id !== 'hero' && E.trust(S, id) >= E.BOND_TRUST).length >= 4
  : need === 'fate_kept' ? !!S.flags.fate_kept
  : need.startsWith('love:') ? E.canLove(S, need.slice(5))
  : need.startsWith('winback:') ? E.canWinBack(S, need.slice(8))
  : need.startsWith('winfriend:') ? E.trust(S, need.slice(10)) >= E.BREAK_TRUST : true;
function choiceScene(key, then) {
  const ch = STX.CHOICES[key], add = leadHere() && window.LEAD_ADD && LEAD_ADD[key];
  const lines = voiced((add ? (add.before || []).concat(ch.lines, add.after || []) : ch.lines).filter(lineOk).filter(l => !TALKISH.test(key) || castOk(l)));
  S.flags.seen[key] = true; save();
  ACT.storyPick = k => {
    const sure = String(k).endsWith('!'), c = ch.choices[parseInt(k, 10)];
    // anything that could cost him with someone asks first
    const risks = sure ? [] : choiceRisks(c);
    if (risks.length) { riskPanel(parseInt(k, 10), risks); return; }
    closeOverlay();
    Object.assign(S.flags, c.flags || {});
    if (c.trust) { E.addTrust(S, c.trust); trustToast(c.trust); }
    if (c.spark) { S.spark = S.spark || {}; for (const k in c.spark) S.spark[k] = (S.spark[k] || 0) + c.spark[k]; }
    if (c.tone) { S.manner = S.manner || {}; S.manner[c.tone] = (S.manner[c.tone] || 0) + 1; }
    // every answer leans the bond with the one he's talking to: warm towards family, charm towards love, blunt towards rivals
    const lk = c.lean ? c.lean[0] : E.LEAN_TONE[c.tone];
    if (c.bondHero && lk && !c.bond) E.addLean(S, c.bondHero, lk, c.lean ? c.lean[1] : 1);
    // someone he's with notices him flirting with someone else
    const pt = E.partner(S);
    // (a short exchange with her afterwards, JEALOUSY in talks.js, taken in turn; a toast if there's none)
    let jealous = null;
    if (pt && c.spark && Object.keys(c.spark).some(k => k !== pt && c.spark[k] > 0)) {
      E.addTrust(S, { [pt]: -6 });
      const ended = E.strike(S, pt), left = ended ? ` That's the third time. ${heroName(pt)} ends it.` : ` Strike ${S.strikes[pt]} of ${E.STRIKES}.`;
      const js = window.JEALOUSY && JEALOUSY[pt], gone = S.flags.gone || [];
      if (js && S.roster.includes(pt) && !gone.includes(pt)) {
        S.jealIx = S.jealIx || {}; const n = S.jealIx[pt] || 0; S.jealIx[pt] = n + 1;
        dynScenes['jealous_' + pt] = js[n % js.length].concat([['', `✦ ${heroName(pt)} noticed. Trust with her falls by 6.${left}`]]);
        jealous = 'jealous_' + pt;
      } else setTimeout(() => toast(`${heroName(pt)} noticed. She's not pleased.${left}`, 3200), 1400);
    }
    if (c.bond && c.bondHero) {
      const hurt = c.turn ? E.turnBond(S, c.bondHero, c.bond) : E.setBond(S, c.bondHero, c.bond);
      const word = { kin: 'family', love: 'together', rival: 'rivals' }[c.bond];
      setTimeout(() => toast(`${heroName(c.bondHero)} and ${esc(leadName())}: <b>${word}</b>.${hurt.length ? ' ' + hurt.map(heroName).join(' and ') + (hurt.length > 1 ? ' are' : ' is') + ' hurt by it.' : ''}`, 3600), 600);
    }
    if (c.onPick) c.onPick();
    save(); setTimeout(checkRefusals, 50);
    const fin0 = jealous ? () => scene(jealous, then) : then, fin = () => playBreaks(fin0);
    const after = () => { save(); if (c.scene) scene(c.scene, fin); else if (fin) fin(); };
    if (c.act) STORY_ACTS[c.act](after, then); else after();
  };
  vn(lines, then, { prompt: ch.prompt, choices: ch.choices });
}
const STORY_ACTS = {
  banish_wren(next) { E.removeHero(S, 'wren'); next(); },
  aldric_holds(next) {
    E.removeHero(S, 'aldric');
    const g = E.addGear(S, 'aldric_candle'); S.flags.got.aldric_candle = true;
    next();
    setTimeout(() => equipPrompt(g), 400);
  },
  stand_fight(next, then) {
    startBattle([{ t: 'soldier', lvl: 12 }, { t: 'soldier', lvl: 12 }, { t: 'soldier', lvl: 11 }, { t: 'hound', lvl: 11 }],
      { area: 'tower', boss: true, story: true, onWin: () => { S.flags.stair = 'together'; save(); scene('stand_together', () => { go('area', { id: 'tower', msg: 'The stair is clear. The Warden\'s hall is above.' }); }); } });
  },
  surge3(next) { S.surgeTier = 3; next(); },
  hush_gift(next) { S.flags.hush_gift = true; applyLead(); next(); },
  c4_unmask(next) { E.c4Unmask(S); save(); next(); },
};
function startRaid() {
  if (S.flags.raid_done || document.getElementById('battle') || document.getElementById('ov')) return;
  if (stopScene) { stopScene(); stopScene = null; }
  const fight = () => startBattle([{ t: 'hand', lvl: 9 }, { t: 'soldier', lvl: 7 }],
    { area: 'tower', boss: true, story: true, onWin: () => { S.flags.raid_done = true; save(); scene('raid_after', () => { go('keep'); toast('Morvane has Maud. The road to the tower runs through Fenmire.', 4000); }); } });
  if (!S.flags.seen.the_raid) scene('the_raid', fight); else fight();
}
// After the upper stair: Aldric may choose to hold it.
function afterStair() {
  if (S.roster.includes('aldric') && !S.flags.stair) { scene('aldric_stair', () => go('area', { id: 'tower', msg: null })); return true; }
  return false;
}
function chapterEnd() {
  const f = S.flags, L = [];
  L.push(['', 'Dawn comes up over the Hollow Tower. Maud walks out of the doors on Bram\'s arm, swearing at every step.']);
  if (f.wren_fate === 'dead') L.push(['', 'They bury Wren on the hill at Emberwake, facing the woods she knew better than anyone.']);
  else if (f.wren_fate === 'saved') L.push(['wren', 'I owe you a life, witch.'], ['morwen', 'You owe me three. I\'m counting.']);
  else if (S.roster.includes('wren')) L.push(['wren', 'So. A frozen king who wants to eat the sun. Fine. I\'ve got a bow.']);
  if (f.stair === 'aldric') L.push(['', 'Aldric\'s candle hangs over Emberwake\'s gate now. Nobody ever lets it go out.']);
  else if (f.stair === 'together') L.push(['aldric', 'My king rests. My oath is yours now, for whatever is left of me.']);
  if (f.ending === 'redeemed') L.push(['isolde', 'Vael. We know his name now. That\'s a start.']);
  else L.push(['isolde', 'He\'s coming for the ember. Let him come. I\'ll be ready.']);
  if (leadHere()) L.push(['', '{name} stands at the tower window with his left sleeve rolled up. The cracks of light have reached his shoulder now.'],
    ['hero', 'Hale said it eats years. I can feel it counting.'],
    ['isolde', 'Then we find out how to make it stop. That\'s the next thing. Before Vael, before anything.']);
  L.push(['bram', 'Then we\'ll need more than walls.'], ['isolde', 'We\'ll need an army.'],
    ['', 'End of Chapter One. Every choice you made is remembered. Emberwake will need all of them.']);
  dynScenes.chapter_end = L;
}
function scenes(list, then) {
  const next = () => { const k = list.shift(); if (!k) { then && then(); return; } scene(k, next); };
  next();
}

// ---------- Screens ----------
const SCREENS = {};

SCREENS.title = () => {
  const has = !!load();
  return `<div class="title">
    <svg class="flame" viewBox="0 0 64 64"><path d="M32 4c4 10 14 16 14 30a14 14 0 0 1-28 0c0-7 3-11 6-15 0 6 3 9 6 9-2-8 0-16 2-24z" fill="#ff8a3d"/><path d="M32 30c2 5 7 7 7 14a7 7 0 0 1-14 0c0-4 2-6 4-8 0 3 1 4 3 4-1-4-1-7 0-10z" fill="#ffe08a"/></svg>
    <div class="logo">EMBERWAKE</div>
    <p class="tag">${S && warOn() ? 'Chapter Two · The Hollow King' : 'Chapter One · The Hollow Tower'}</p>
    <div class="menu" style="max-width:320px;margin:40px auto 0">
      ${has ? '<button class="primary big" data-a="continue">Continue</button>' : ''}
      <button class="big ${has ? '' : 'primary'}" data-a="newGame">New game</button>
      ${has && (memSeenList().length || memAll()) ? '<button class="big" data-a="memories">Memories</button>' : ''}
      <button class="link" style="margin-top:14px" data-a="importFile">Load a backup file</button>
    </div></div>`;
};

// Hunt bounties on the keep screen: who to kill, where, and what it pays.
function bountyCard(onlyArea) {
  const list = E.bounties(S).filter(b => !onlyArea || b.area === onlyArea);
  if (!list.length) return '';
  return `<div class="card"><div class="spread"><b>Hunt bounties</b><span class="muted small">${S.bountiesDone || 0} paid · every 3rd adds a tome</span></div>
    ${list.map(b => `<div class="spread small" style="margin-top:6px"><span>${D.ENEMIES[b.t].name} in ${E.area(b.area).name}</span><span><b>${b.have}/${b.need}</b> · <span class="goldtxt">${b.gold} g</span></span></div>`).join('')}</div>`;
}
// ---------- The rival ----------
// Sable meets him on the way into certain places (RIVAL in story_lead.js). Duels end when either side is broken.
function rivalMeet(area) {
  if (!leadHere() || !window.RIVAL) return false;
  const R = RIVAL.find(r => r.area === area && !S.flags[r.id] && S.areas[r.when] && S.areas[r.when].cleared);
  if (!R) return false;
  sceneBgOverride = (window.ART_BG || {})[area] || (window.ART_BG || {})[(E.area(area) || {}).bg];
  scene(R.id, () => { sceneBgOverride = null; rivalFight(R, area); });
  return true;
}
function rivalFight(R, area) {
  const keep = S.party.slice();
  if (R.solo) S.party = ['hero'];
  const L = Math.round(keep.reduce((n, p) => n + S.heroes[p].lvl, 0) / keep.length) + R.lvl;
  startBattle([{ t: 'sable', lvl: L, hpx: R.hpx || 1, pow: R.pow || 1 }], { area, story: true, duel: R.duel, custom: res => {
    S.party = keep; E.restParty(S);
    const won = ctx_duelWon != null ? ctx_duelWon : res.won; ctx_duelWon = null;
    S.rival = S.rival || { won: 0, lost: 0 }; S.rival[won ? 'won' : 'lost']++;
    if (!R.final || won) S.flags[R.id] = true;
    save();
    const after = () => { sceneBgOverride = null; go('area', { id: area, msg: null }); };
    sceneBgOverride = (window.ART_BG || {})[area] || (window.ART_BG || {})[(E.area(area) || {}).bg];
    if (R.final && won) { scene('rival_end', () => {
      const g = E.addGear(S, 'sable_shard'); save();
      after(); setTimeout(() => equipPrompt(g), 300); }); return; }
    scene(R.id + (won ? '_won' : '_lost'), after);
  } });
}
let ctx_duelWon = null;
// A duel stops as soon as either side is broken.
function duelCheck() {
  if (!ctx || !ctx.duel || !B || B.over) return;
  const sb = B.enemies.find(e => e.t === 'sable'), L = B.heroes.find(h => h.id === 'hero');
  if (!sb || !L) return;
  if (sb.hp <= sb.maxHp * 0.3) { ctx_duelWon = true; B.over = true; B.won = true; banner('Sable is broken'); }
  else if (L.hp <= L.maxHp * 0.3 || L.hp <= 0) { ctx_duelWon = false; L.hp = Math.max(1, L.hp); B.over = true; B.won = false; banner(leadName() + ' is broken'); }
}
// Side quests offered by heroes who trust him enough.
// Making it right with someone who won't fight beside him: a fight together where they're from, then a talk.
function mendCard() {
  if (!leadHere() || !window.MEND) return '';
  const list = S.roster.filter(id => E.refuses(S, id) && MEND[id]);
  if (!list.length) return '';
  return `<div class="card defend alert"><b class="serif" style="font-size:1.05rem;color:var(--bad)">Someone won't fight beside you</b>
    ${list.map(id => `<div class="spread" style="margin-top:8px"><div class="grow"><b>${heroName(id)}</b><div class="small muted">${['isolde', 'bram'].includes(id) ? 'The story can\'t go on without them. ' : ''}Go and find them, fight beside them once, and talk.</div></div>
      <button class="sm gold" data-a="mend" data-v="${id}">Make it right</button></div>`).join('')}</div>`;
}
ACT.mend = id => {
  const q = window.LEAD_QUESTS && LEAD_QUESTS[id], area = q ? q.area : 'thornwood', foes = q ? q.foes : ['wolf', 'wolf', 'wolf'];
  S.mending = id;
  if (!S.party.includes(id)) { const i = S.party.length < 3 ? S.party.length : S.party.length - 1; S.party[i] = id; }
  dynScenes['mend_in_' + id] = [['', `${heroName(id)} has gone off alone to ${E.area(area).name}. ${esc(leadName())} goes after them, and finds them in trouble.`]];
  dynScenes['mend_out_' + id] = MEND[id];
  sceneBgOverride = (window.ART_BG || {})[area];
  scene('mend_in_' + id, () => {
    sceneBgOverride = null;
    const L = Math.round(S.party.reduce((n, p) => n + S.heroes[p].lvl, 0) / S.party.length);
    startBattle(foes.map(t => ({ t, lvl: L })), { area, story: true, onWin: () => {
      E.mend(S, id); save();
      sceneBgOverride = (window.ART_BG || {})[area];
      scene('mend_out_' + id, () => { sceneBgOverride = null; go('keep'); toast(`${heroName(id)} will fight beside him again.`, 3000); });
    } });
  });
};
function leadQuestCard() {
  if (!leadHere() || !window.LEAD_QUESTS) return '';
  const gone = S.flags.gone || [];
  const ready = S.roster.filter(id => LEAD_QUESTS[id] && !gone.includes(id) && !S.flags['q_' + id] && E.trust(S, id) >= E.BOND_TRUST && S.areas[LEAD_QUESTS[id].area] && S.areas[LEAD_QUESTS[id].area].cleared);
  if (!ready.length) return '';
  return `<div class="card defend"><b class="serif" style="font-size:1.05rem">Someone wants a word</b>
    ${ready.map(id => `<div class="spread" style="margin-top:8px"><div class="grow"><b>${heroName(id)}</b>: ${esc(LEAD_QUESTS[id].name)}<div class="small muted">${E.area(LEAD_QUESTS[id].area).name}</div></div>
      <button class="sm gold" data-a="leadQuest" data-v="${id}">Go</button></div>`).join('')}</div>`;
}
ACT.leadQuest = id => {
  const q = LEAD_QUESTS[id];
  if (!S.party.includes(id)) { const i = S.party.length < 3 ? S.party.length : S.party.length - 1; S.party[i] = id; }
  dynScenes['lq_in_' + id] = q.intro; dynScenes['lq_out_' + id] = q.after;
  sceneBgOverride = (window.ART_BG || {})[q.area];
  scene('lq_in_' + id, () => {
    sceneBgOverride = null;
    const L = Math.round(S.party.reduce((n, p) => n + S.heroes[p].lvl, 0) / S.party.length);
    startBattle(q.foes.map((t, i) => ({ t, lvl: i ? L : L + 1 })), { area: q.area, story: true, onWin: () => {
      S.flags['q_' + id] = true; E.addTrust(S, { [id]: 15 });
      const g = E.addGear(S, q.reward); save();
      sceneBgOverride = (window.ART_BG || {})[q.area];
      scene('lq_out_' + id, () => { sceneBgOverride = null; go('keep'); equipPrompt(g); });
    } });
  });
};
// Emberwake itself, painted, with what's been built along the bottom.
function keepArt() {
  const A = window.ART || {};
  if (!A.keep_ruined) return '<canvas id="keepscene" class="keepscene"></canvas>';
  const b = S.buildings || {}, big = (b.walls || 0) + (b.barracks || 0), any = big + (b.yard || 0) + (b.kennels || 0) + (S.flags.market ? 1 : 0);
  const pic = (big >= 2 && A.keep_stage3) || (any >= 2 && A.keep_stage2) || A.keep_ruined;
  const built = Object.keys(S.buildings || {}).filter(k => S.buildings[k] > 0 && W.BUILDINGS[k]).map(k => W.BUILDINGS[k].name + (S.buildings[k] > 1 ? ' ' + 'I'.repeat(S.buildings[k]) : ''));
  if (S.flags.market) built.unshift(S.flags.raid_done ? 'Tilly\'s stall' : 'Hob\'s trading post');
  return `<div class="keepart"><div class="kimg" style="background-image:url('${pic}')"></div><div class="kfire"></div>
    ${built.length ? `<div class="kbuilt">${built.map(b => `<span>${esc(b)}</span>`).join('')}</div>` : ''}</div>`;
}
SCREENS.keep = () => {
  const shopName = S.flags.raid_done ? 'Tilly\'s stall' : S.shopTier >= 2 ? 'Hob\'s Trading Post' : 'Supplies';
  const pts = S.roster.some(id => S.heroes[id].points > 0 || E.readyToEvolve(S, id).length || E.pathsReady(S, id).length);
  const bench = S.roster.filter(id => !S.party.includes(id));
  const raid = S.flags.raid ? `<div class="card defend ${S.siege.best ? '' : 'alert'}"><div class="spread"><b class="serif" style="font-size:1.1rem">${S.siege.best ? 'Defend Emberwake' : 'The Hollow are coming!'}</b>
      <span class="pill on">${S.siege.best >= RUN.MAX_NIGHT ? 'All nights held' : 'Night ' + (S.siege.best + 1)}</span></div>
      <div class="small muted" style="margin-top:4px">${S.siege.best ? `${S.siege.best} night${S.siege.best > 1 ? 's' : ''} held. Each new night pays well the first time.` : 'Rook told them where you are. Meet them on the road before they reach the gate.'}</div>
      <button class="big ${S.siege.best ? 'gold' : 'primary'}" data-a="defend">Take the road</button></div>` : '';
  const attack = S.areas.barrows && S.areas.barrows.cleared && !S.flags.raid_done ? `<div class="card defend alert"><b class="serif" style="font-size:1.1rem;color:var(--bad)">Emberwake is under attack!</b>
      <div class="small muted" style="margin-top:4px">Morvane's Hand is in the yard. Rest, gear up, then drive them out.</div><button class="primary big" data-a="raid">Drive them out</button></div>` : '';
  return `<div class="topbar"><h1>Emberwake Keep</h1><span class="goldtxt">${S.gold} g</span></div>
    ${keepArt()}${c3Card()}${c4Card()}${mendCard()}${leadQuestCard()}${attack}${warCard()}${raid}
    <p class="muted">${S.buildings.yard || S.buildings.kennels ? 'The keep is waking up. ' + [S.buildings.yard ? 'A training yard' : '', S.buildings.kennels ? 'kennels' : ''].filter(Boolean).join(' and ') + ' where there was rubble.' : 'A ruined keep on the hill. Half a roof, a cold forge and some bedrolls.'}</p>
    <div class="card"><div class="small muted">Next</div>${objective()}</div>
    ${bountyCard()}
    <div class="card">${partyMini()}${bench.length ? `<div class="small muted" style="margin-top:6px">On the bench: ${bench.map(heroName).join(', ')}${S.buildings.yard ? ' (training)' : ''}</div>` : ''}</div>
    ${S.surgeTier ? `<div class="card"><div class="spread small"><b style="color:var(--ember)">Ember Surge${S.surgeTier >= 2 ? ' II' : ''}</b><span class="muted">${S.surge}%</span></div><div class="bar surge" style="margin-top:6px"><i style="width:${S.surge}%"></i></div><div class="small muted" style="margin-top:6px">Builds as you fight and carries over. Save it for a boss or spend it when things get rough.</div></div>` : ''}
    <button class="primary big" data-a="map">Set out</button>
    <div class="grid2" style="margin-top:8px">
      <button data-a="rest">Rest (free)</button>
      <button data-a="board" class="${boardReady() ? 'gold' : ''}">Noticeboard${boardReady() ? ' ●' : ''}</button>
      <button data-a="party">${pts ? 'Party ●' : 'Party'}</button>
      ${S.roster.includes('hesk') ? `<button data-a="creatures">Creatures (${S.creatures.length}/${E.capacity(S)})</button>` : ''}
      ${S.buildings.yard ? '<button data-a="yard">Training yard</button>' : ''}
      <button data-a="shop">${shopName}</button>
      <button data-a="forge">Bram's forge</button>
      ${window.FARM && FARM.open(S) ? `<button data-a="farm" class="${FARM.waiting(S) || !S.farm ? 'gold' : ''}">The farm${S.farm ? (FARM.waiting(S) ? ' ● ' + FARM.waiting(S) : '') : ' ●'}</button>` : ''}
      ${E.trialOpen(S) ? `<button data-a="trial" class="${(S.trial && S.trial.run) ? 'gold' : ''}">The Proving Stair${(S.trial && S.trial.run) ? ' ●' : ''}</button>` : ''}
      <button data-a="bag">Bag</button>
      ${leadHere() && window.SCENES ? '<button data-a="memories">Memories</button>' : ''}
      <button data-a="settings">Settings</button>
    </div>`;
};

SCREENS.board = () => {
  const icon = { done: '<span class="pill good">Done</span>', ready: '<span class="pill on">Ready</span>', locked: '<span class="pill">Locked</span>', future: '<span class="pill">Coming</span>' };
  const rows = W.BOARD.map(b => {
    const st = E.boardStatus(S, b);
    let action = '';
    if (b.build) {
      const lvl = S.buildings[b.build] || 0, bd = W.BUILDINGS[b.build], c = E.buildCost(S, b.build);
      if (st === 'ready' || (st === 'done' && c)) {
        const ok = E.reqMet(S, c.req);
        action = `<div class="small" style="margin-top:6px">${lvl ? 'Upgrade' : 'Build'}${lvl ? ' to level ' + (lvl + 1) : ''}: ${bd.levels[lvl].text}<br><span class="muted">${ok ? costText(c) : W.BUILD_REQ[c.req]}</span></div>
          <button class="sm gold" style="margin-top:6px" data-a="build" data-v="${b.build}" ${ok && E.canAfford(S, c) ? '' : 'disabled'}>${ok ? (lvl ? 'Upgrade' : 'Build') : 'Not yet'}</button>`;
      }
    }
    return `<div style="${st === 'locked' || st === 'future' ? 'opacity:.7' : ''}"><div class="spread"><b>${b.name}</b>${icon[st]}</div>
      <div class="small muted">${st === 'done' && b.build ? W.BUILDINGS[b.build].desc : b.how}</div>${action}</div>`;
  }).join('');
  return `<div class="topbar"><h1>Noticeboard</h1><button class="sm" data-a="keep">Back</button></div>
    <p class="muted">What's been done, what's next and what's still out there.</p>
    <div class="card list">${rows}</div>`;
};

// The painted map of the land: tap a place to go there. Spots are placed in % of the painting.
const MAP_SPOTS = { keep: [46, 37], thornwood: [48, 55], millroad: [62, 33], market: [82, 34], barrows: [20, 30], fenmire: [14, 63], tower: [37, 13],
  kingsbridge_town: [78, 58], greyfort_keep: [88, 69], drowned_temple: [80, 85], hollow_court: [54, 5],
  stillwater: [70, 16], hoarwood: [22, 12], lantern_college: [86, 8], still_heart: [66, 3],
  white_road: [58, 44], tower_ice: [31, 19], court_ice: [47, 8], the_ice: [78, 3] };
function worldMap() {
  const A = window.ART || {};
  if (!A.world_map) return '';
  const spot = (id, label, state, act, v) => { const p = MAP_SPOTS[id]; if (!p) return '';
    return `<button class="mapspot ${state}" style="left:${p[0]}%;top:${p[1]}%" data-a="${act}" data-v="${v || id}"><i></i><span>${label}</span></button>`; };
  const ch1 = D.AREAS.filter(a => !a.c2 && !a.c3);
  const next = ch1.find((a, i) => i < S.unlocked && !S.areas[a.id].cleared);
  const out = [spot('keep', 'Emberwake', 'home', 'keep')];
  ch1.forEach((a, i) => { const open = i < S.unlocked, st = S.areas[a.id];
    out.push(open ? spot(a.id, a.name, st.cleared ? 'done' : a === next ? 'next' : 'open', 'enter') : spot(a.id, '???', 'locked', 'mapLocked')); });
  if (S.flags.market) out.push(spot('market', 'Brightwater', 'open', 'market'));
  if (warOn()) for (const a of D.AREAS.filter(x => x.c2)) { const open = E.areaOpen(S, a), st = S.areas[a.id];
    out.push(open ? spot(a.id, a.name, st.cleared ? 'done' : 'next', 'enter') : spot(a.id, a.name, 'locked', 'mapLocked')); }
  if (S.flags.c3_on) for (const a of D.AREAS.filter(x => x.c3)) { const open = E.areaOpen(S, a), st = S.areas[a.id];
    out.push(open ? spot(a.id, a.name, st.cleared ? 'done' : 'next', 'enter') : spot(a.id, '???', 'locked', 'mapLocked')); }
  if (S.flags.c4_on) for (const a of D.AREAS.filter(x => x.c4)) { const open = E.areaOpen(S, a), st = S.areas[a.id];
    out.push(open ? spot(a.id, a.name, st.cleared ? 'done' : 'next', 'enter') : spot(a.id, '???', 'locked', 'mapLocked')); }
  return `<div class="worldmap"><img src="${A.world_map}" alt="">${out.join('')}</div><p class="muted small" style="text-align:center;margin:6px 0 2px">Tap a place to go there. Details below.</p>`;
}
ACT.mapLocked = () => toast('Not yet. Clear the way there first.');
SCREENS.map = () => {
  const rows = D.AREAS.filter(a => !a.c2 && !a.c3).map((a, i) => {
    const st = S.areas[a.id], open = i < S.unlocked;
    if (!open) return `<div class="card" style="opacity:.5"><div class="spread"><b class="serif">???</b><span class="pill">Locked</span></div><p class="muted">Clear ${D.AREAS[i - 1].name} first.</p></div>`;
    const ex = E.explored(S, a.id);
    return `<div class="card">${(window.ART_BG || {})[a.id] || (window.ART_BG || {})[a.bg] ? `<div class="cardart" style="background-image:url('${(window.ART_BG || {})[a.id] || (window.ART_BG || {})[a.bg]}')"></div>` : ''}<div class="spread"><b class="serif" style="font-size:1.1rem">${a.name}</b>
      <span class="pill ${st.cleared ? 'good' : 'on'}">${st.cleared ? 'Cleared' : 'Lv ' + a.lvl[0] + ' to ' + a.lvl[1]}</span></div>
      <p class="muted">${a.desc}</p>
      <div class="bar xp"><i style="width:${ex}%"></i></div>
      <div class="spread small muted" style="margin-top:4px"><span>${ex}% explored</span><span>${D.MATS[a.mat].name} here</span></div>
      <button class="big ${st.cleared ? '' : 'primary'}" data-a="enter" data-v="${a.id}">${ex > 10 ? 'Go back' : 'Explore'}</button></div>`;
  }).join('');
  const market = S.flags.market ? `<div class="card town">${(window.ART_BG || {}).arena ? `<div class="cardart" style="background-image:url('${ART_BG.arena}')"></div>` : ''}<div class="spread"><b class="serif" style="font-size:1.1rem">Brightwater Market</b><span class="pill on">Town</span></div>
    <p class="muted">A busy market town east along the road, with a fighting pit at its heart.</p>
    <div class="small muted">Arena: ${['bronze', 'silver', 'gold'].map((r, i) => { const rank = W.ARENA[i]; const won = rank.bouts.filter(b => S.arena.won[b.id]).length; return `${rank.name} ${won}/${rank.bouts.length}`; }).join(' · ')}</div>
    <button class="big gold" data-a="market">Go to Brightwater</button></div>` : '';
  const c2 = warOn() ? `<h2 class="serif" style="margin:14px 0 4px">Chapter two</h2>` + D.AREAS.filter(a => a.c2).map(a => {
    const st = S.areas[a.id], open = E.areaOpen(S, a), R = WAR.REGIONS[a.opens];
    if (!open) return `<div class="card" style="opacity:.55"><div class="spread"><b class="serif">${a.name}</b><span class="pill">Locked</span></div><p class="muted small">${a.id === 'hollow_court' && WAR.owns(S, a.opens) ? 'The Gate is sealed while any marshal lives.' : `Take ${R.name} on the war map first.`}</p></div>`;
    const ex = E.explored(S, a.id);
    return `<div class="card">${(window.ART_BG || {})[a.id] || (window.ART_BG || {})[a.bg] ? `<div class="cardart" style="background-image:url('${(window.ART_BG || {})[a.id] || (window.ART_BG || {})[a.bg]}')"></div>` : ''}<div class="spread"><b class="serif" style="font-size:1.1rem">${a.name}</b><span class="pill ${st.cleared ? 'good' : 'bad'}">${st.cleared ? 'Cleared' : 'Lv ' + a.lvl[0] + ' to ' + a.lvl[1]}</span></div>
      <p class="muted">${a.desc}</p><div class="bar xp"><i style="width:${ex}%"></i></div>
      <div class="spread small muted" style="margin-top:4px"><span>${ex}% explored</span><span>${D.MATS[a.mat].name} here</span></div>
      <button class="big ${st.cleared ? '' : 'primary'}" data-a="enter" data-v="${a.id}">${ex > 10 ? 'Go back' : 'Go inside'}</button></div>`;
  }).join('') : '';
  const c3 = S.flags.c3_on ? `<h2 class="serif" style="margin:14px 0 4px">Chapter three</h2>` + D.AREAS.filter(a => a.c3).map((a, i, all) => {
    const st = S.areas[a.id], open = E.areaOpen(S, a);
    if (!open) return `<div class="card" style="opacity:.5"><div class="spread"><b class="serif">???</b><span class="pill">Locked</span></div><p class="muted small">Clear ${all[i - 1].name} first.</p></div>`;
    const ex = E.explored(S, a.id), art = (window.ART_BG || {})[a.id] || (window.ART_BG || {})[a.bg];
    return `<div class="card">${art ? `<div class="cardart${(window.ART_BG || {})[a.id] ? '' : ' cold'}" style="background-image:url('${art}')"></div>` : ''}<div class="spread"><b class="serif" style="font-size:1.1rem">${a.name}</b><span class="pill ${st.cleared ? 'good' : 'bad'}">${st.cleared ? 'Cleared' : 'Lv ' + a.lvl[0] + ' to ' + a.lvl[1]}</span></div>
      <p class="muted">${a.desc}</p><div class="bar xp"><i style="width:${ex}%"></i></div>
      <div class="spread small muted" style="margin-top:4px"><span>${ex}% explored</span><span>${D.MATS[a.mat].name} here</span></div>
      <button class="big ${st.cleared ? '' : 'primary'}" data-a="enter" data-v="${a.id}">${ex > 10 ? 'Go back' : 'Go there'}</button></div>`;
  }).join('') : '';
  const c4 = S.flags.c4_on ? `<h2 class="serif" style="margin:14px 0 4px">Chapter four</h2>` + D.AREAS.filter(a => a.c4).map((a, i, all) => {
    const st = S.areas[a.id], open = E.areaOpen(S, a);
    if (!open) return `<div class="card" style="opacity:.5"><div class="spread"><b class="serif">???</b><span class="pill">Locked</span></div><p class="muted small">${a.id === 'the_ice' ? 'Not yet. Find the last of them first.' : `Clear ${all[i - 1].name} first.`}</p></div>`;
    const ex = E.explored(S, a.id), art = (window.ART_BG || {})[a.id] || (window.ART_BG || {})[a.bg];
    return `<div class="card">${art ? `<div class="cardart${(window.ART_BG || {})[a.id] ? '' : ' cold'}" style="background-image:url('${art}')"></div>` : ''}<div class="spread"><b class="serif" style="font-size:1.1rem">${a.name}</b><span class="pill ${st.cleared ? 'good' : 'bad'}">${st.cleared ? 'Cleared' : 'Lv ' + a.lvl[0] + ' to ' + a.lvl[1]}</span></div>
      <p class="muted">${a.desc}</p><div class="bar xp"><i style="width:${ex}%"></i></div>
      <div class="spread small muted" style="margin-top:4px"><span>${ex}% explored</span><span>${D.MATS[a.mat].name} here</span></div>
      <button class="big ${st.cleared ? '' : 'primary'}" data-a="enter" data-v="${a.id}">${ex > 10 ? 'Go back' : 'Go there'}</button></div>`;
  }).join('') : '';
  return `<div class="topbar"><h1>Where to?</h1><button class="sm" data-a="keep">Keep</button></div>${worldMap()}${c4}${c3}${market}${c2}<h2 class="serif" style="margin:14px 0 4px">${warOn() ? 'Chapter one' : ''}</h2>${rows}`;
};

// Node icons, drawn small in white.
const ICON = {
  start: '<path d="M-2.6 1.6v-2.4l2.6-2 2.6 2v2.4z" fill="#fff"/>',
  fight: '<path d="M-2.6-2.6l5.2 5.2M2.6-2.6l-5.2 5.2" stroke="#fff" stroke-width="1.1"/>',
  treasure: '<rect x="-2.6" y="-1.8" width="5.2" height="3.8" rx=".6" fill="#fff"/><rect x="-2.6" y="-.6" width="5.2" height=".7" fill="#00000066"/>',
  gather: '<path d="M-2.4 2.4C-2.4-1.6 0-2.8 2.6-2.6 2.6 0.4 1 2.4-2.4 2.4z" fill="#fff"/>',
  camp: '<path d="M-3 2.4L0-2.8 3 2.4z" fill="#fff"/>',
  event: '<text y="2" text-anchor="middle" font-size="5.5" font-weight="700" fill="#fff">?</text>',
  den: '<circle cx="-1.6" cy="-1.4" r=".9" fill="#fff"/><circle cx="1.6" cy="-1.4" r=".9" fill="#fff"/><circle cx="0" cy="1.2" r="1.5" fill="#fff"/>',
  quest: '<text y="2" text-anchor="middle" font-size="5.5" font-weight="700" fill="#fff">!</text>',
  boss: '<path d="M-3 2V-1.6l1.5 1.4L0-2.6l1.5 2.4L3-1.6V2z" fill="#fff"/>',
  lock: '<rect x="-2" y="-.4" width="4" height="3" rx=".4" fill="#fff"/><path d="M-1.2-.4v-1a1.2 1.2 0 0 1 2.4 0v1" stroke="#fff" stroke-width=".8" fill="none"/>',
};
const NODE_COL = { start: '#5a6a8a', fight: '#b4442f', treasure: '#c8952a', gather: '#4f8a3a', camp: '#2f7d6f', event: '#7a5ab8', den: '#a0642a', quest: '#d4a630', boss: '#8a1a3a' };
const X = x => 10 + x * 20, Y = y => 8 + y * 13;
function mapSVG(id) {
  const m = E.map(id), st = E.mapState(S, id), rev = E.revealed(S, id);
  let lines = '', nodes = '';
  for (const [a, b] of m.edges) {
    if (!rev.has(a) || !rev.has(b)) continue;
    const na = E.node(id, a), nb = E.node(id, b);
    const walked = st.visited[a] && st.visited[b];
    lines += `<line x1="${X(na.x)}" y1="${Y(na.y)}" x2="${X(nb.x)}" y2="${Y(nb.y)}" stroke="${walked ? '#8a8470' : '#4a4a5a'}" stroke-width="${walked ? 1.1 : .8}" ${walked ? '' : 'stroke-dasharray="1.6 1.4"'}/>`;
  }
  for (const n of m.nodes) {
    if (!rev.has(n.id)) continue;
    const here = st.at === n.id, done = st.done[n.id] || (n.t === 'boss' && S.areas[id].cleared);
    const blocked = !E.meets(S, n.need) && !st.done[n.id];
    const visited = st.visited[n.id];
    const col = blocked ? '#3a3a48' : NODE_COL[n.t];
    const dim = (done && n.t !== 'den' && n.t !== 'camp' && n.t !== 'gather' && n.t !== 'quest') || (n.t === 'gather' && st.used[n.id]);
    const campGlow = n.t === 'camp' && !blocked ? `<circle r="11" fill="url(#campglow)"><animate attributeName="r" values="10;12.5;10" dur="2.4s" repeatCount="indefinite"/></circle>` : '';
    const campTalk = n.t === 'camp' && leadHere() && window.TALKS && S.party.some(p => E.canTalk(S, p));
    nodes += `<g transform="translate(${X(n.x)} ${Y(n.y)})" data-a="node" data-v="${n.id}" style="cursor:pointer">${campGlow}
      ${here ? '<circle r="7.6" fill="none" stroke="#ffd76a" stroke-width="1.2"><animate attributeName="r" values="7;8.2;7" dur="1.6s" repeatCount="indefinite"/></circle>' : ''}
      <circle r="9" fill="transparent"/>
      <circle r="5.4" fill="${col}" stroke="${visited ? '#00000088' : '#ffffff55'}" stroke-width=".6" opacity="${dim ? .45 : 1}"/>
      <g opacity="${dim ? .5 : 1}">${blocked ? ICON.lock : ICON[n.t] || ''}</g>
      ${!visited && !blocked ? '<circle cx="4" cy="-4" r="1.3" fill="#ffd76a"/>' : ''}
      ${n.t === 'camp' && !blocked ? `<text y="9.6" text-anchor="middle" font-size="3" fill="#ffd9a0" style="font-family:Cinzel,serif;paint-order:stroke;stroke:#000;stroke-width:.6">Camp</text>` : ''}
      ${campTalk ? '<g transform="translate(5 -5)"><circle r="2.4" fill="#d4a630" stroke="#000" stroke-width=".4"/><text y="1.1" text-anchor="middle" font-size="3" fill="#000" font-weight="700">!</text></g>' : ''}</g>`;
  }
  return `<svg class="mapsvg" viewBox="0 0 100 ${Y(7) + 8}"><defs><radialGradient id="campglow"><stop offset="0" stop-color="#ffb04a" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient></defs>${lines}${nodes}</svg>`;
}

SCREENS.area = () => {
  const id = view.id, a = E.area(id), st = E.mapState(S, id), n = E.node(id, st.at);
  const bossName = D.ENEMIES[a.boss[0].t].name;
  const allKo = S.party.every(h => S.heroes[h].hp <= 0);
  const acts = [];
  if (n.t === 'boss' && !S.areas[id].cleared) acts.push(`<button class="primary big" data-a="boss" ${allKo ? 'disabled' : ''}>Face ${bossName}</button>`);
  if (n.t === 'den' && st.done[n.id]) {
    const kinds = [...new Set(n.hunt)].filter(k => D.ENEMIES[k].tame);
    const why = !S.party.includes('hesk') ? 'Hesk has to be in the party to tame anything. Swap her in from Party, Line-up.'
      : '';
    acts.push(`<div class="card"><b>Beast hunt</b><div class="small muted" style="margin-top:4px">Lives here: ${kinds.map(k => D.ENEMIES[k].name + (S.dex && S.dex[D.ENEMIES[k].tame] ? ' (tamed before)' : ' <b style="color:var(--gold)">(new!)</b>')).join(', ')}.</div>
      <div class="small" style="margin-top:4px">Wear a beast down, then use Hesk's <b>Tame</b> button. The more hurt it is and the higher Hesk's level above it, the better the odds. Hunting here adds 15%.</div>
      ${why ? `<div class="small" style="color:var(--bad);margin-top:4px">${why}</div>` : ''}
      <button class="big gold" data-a="hunt" ${allKo || why ? 'disabled' : ''}>Hunt for a beast to tame</button></div>`);
  }
  if (n.t === 'camp' && leadHere() && window.TALKS) { const w = S.party.filter(p => E.canTalk(S, p)).length; acts.push(`<button class="big ${w ? 'gold' : ''}" data-a="campOpen">Sit by the fire${w ? ` · ${w} want${w > 1 ? '' : 's'} to talk` : ''}</button>`); }
  if (n.t === 'quest') acts.push('<button class="big gold" data-a="talk">Talk</button>');
  if (n.t === 'event' && !st.done[n.id]) acts.push('<button class="big gold" data-a="eventGo">Look closer</button>');
  acts.push(`<button class="big" data-a="train" ${allKo ? 'disabled' : ''}>Look for a fight</button>`);
  if (S.areas[id].cleared && W.APEX[id]) acts.push(huntCard(id, allKo));
  if (window.MINI && E.fishOpen(S, id)) acts.push(`<button class="big ${E.fishReady(S, id) ? 'gold' : ''}" data-a="fishGo" ${E.fishReady(S, id) ? '' : 'disabled'}>${E.fishReady(S, id) ? '🎣 Fish through the ice · 3 casts' : '🎣 Fished out until you rest at the keep'}</button>`);
  if (window.MINI && E.PUZZLES[id]) acts.push(puzzleCard(id));
  return `<div class="topbar"><h1>${a.name}</h1><span class="goldtxt">${S.gold} g</span></div>
    <div class="spread small muted"><span>${E.explored(S, id)}% explored</span><span>Enemies Lv ${a.lvl[0]} to ${a.lvl[1] + (S.areas[id].cleared ? 1 : 0)}</span></div>
    <div class="mapwrap">${mapSVG(id)}</div>
    <div class="small muted" style="text-align:center;margin:-2px 0 6px">Tap a spot next to you to move. Gold dots are unexplored.</div>
    <div class="card"><div class="spread"><b class="serif" style="font-size:1.05rem">${n.name}</b>${n.t === 'boss' && !S.areas[id].cleared ? bossGap(a.boss[0].lvl) : ''}</div>
      <div class="muted small">${n.desc}</div>
      ${view.msg ? `<div class="eventtxt" style="margin-top:8px">${view.msg}</div>` : ''}</div>
    ${partyStrip()}
    ${acts.join('')}
    <div class="grid3" style="margin-top:8px"><button data-a="party">Party</button><button data-a="bag">Bag</button><button data-a="keep">Keep</button></div>`;
};

// Ice fishing: three casts per cold place per rest.
const FISH_TEXT = k => { const r = E.fishReward(S, k, false); return r.tome ? 'a Tome of Insight' : [r.gold > 1 ? r.gold + ' gold' : r.gold ? 'one gold coin, which was in the boot' : '', ...Object.keys(r.items || {}).map(i => D.ITEMS[i].name), ...Object.keys(r.mats || {}).map(m => r.mats[m] + ' ' + D.MATS[m].name)].filter(Boolean).join(', '); };
ACT.fishGo = () => {
  const id = view.id;
  if (!E.fishReady(S, id)) return;
  E.mapState(S, id).used.fish = true; save();
  MINI.fish({ casts: 3, mild: !!S.opts.mild, bg: backdropFor(), who: S.roster.includes('bram') ? 'Bram' : esc(heroName(S.party.find(p => p !== 'hero') || 'hero')), face: S.roster.includes('bram') ? (window.ART.bram || {}).portrait : null,
    roll: () => { const f = E.rollFish(); f.rewardText = FISH_TEXT(f.id); if (f.id === 'kept_carp') f.rewardText += '. It\'s been frozen four hundred years and it\'s still cross about it'; return f; },
    onDone: catches => {
      const lines = catches.map(c => { const r = E.landFish(S, c.id, c.kg); return `${c.name} (${c.kg} kg${r.big ? ', your biggest' : ''}): ${r.got.join(', ')}`; });
      save(); render();
      if (lines.length) toast(lines.join('<br>'), 4500);
    } });
};
// The old puzzles in the cold places: three each, paid the first time, better under par.
const PUZ_SAY = {
  ice: ['wren', 'It\'s ice. You slide till you hit something. Don\'t think about it or you\'ll go flat on your arse.', 'It\'s ice. You slide till you hit something. Don\'t think about it or you\'ll go flat on your backside.'],
  runes: ['morwen', 'Touch one and the ones beside it wake as well. Don\'t look at me like that. I didn\'t carve them.', 'Touch one and the ones beside it wake as well. Don\'t look at me like that. I didn\'t carve them.'],
  college: ['isolde', 'College locks. They taught us these in the first year. I failed. Twice. Don\'t tell Bram.', 'College locks. They taught us these in the first year. I failed. Twice. Don\'t tell Bram.'],
};
const PUZ_PAY = ['gold and Emberglass (double under par)', 'a piece of rolled gear (better under par)', 'a Tome of Insight (two under par)'];
function puzzleCard(id) {
  const P = E.PUZZLES[id];
  return `<div class="card"><b>${P.name}</b><div class="small muted" style="margin-top:4px">${P.kind === 'ice' ? 'Old paths across the ice. You slide until something stops you.' : 'Old stones with runes cut in them. Wake every rune and something opens.'} Each pays the first time; finish within par for more.</div>
    ${P.list.map((q, i) => { const done = E.puzzleDone(S, id, i), best = done && S.puzzles[id + '_' + i]; return `<div class="spread" style="margin-top:6px"><span class="small">${i + 1}. ${['Easy', 'Harder', 'Hardest'][i]} · ${done ? `<span class="up">done in ${best}</span>` : PUZ_PAY[i]}</span><button class="sm ${done ? '' : 'gold'}" data-a="puzGo" data-v="${i}">${done ? 'Again' : 'Try it'}</button></div>`; }).join('')}</div>`;
}
ACT.puzGo = v => {
  const id = view.id, i = +v, P = E.PUZZLES[id], q = P.list[i];
  const key = P.kind === 'ice' ? 'ice' : id === 'lantern_college' ? 'college' : 'runes';
  const [hero, full, soft] = PUZ_SAY[key], has = S.roster.includes(hero);
  const o = { name: `${P.name} ${i + 1}`, mild: !!S.opts.mild, bg: backdropFor(), who: has ? esc(heroName(hero)) : esc(leadName()), face: has ? (window.ART[hero] || {}).portrait : null, line: full, lineSoft: soft,
    token: (window.ART.hero || {}).portrait,
    reward: (m, par) => E.puzzleDone(S, id, i) ? 'Done before. Nothing new in it, but it\'s a nice view.' : `First time: ${PUZ_PAY[i]}.${m <= par ? ' Within par.' : ''}`,
    onDone: (won, m, par) => {
      if (!won) { render(); return; }
      const got = E.solvePuzzle(S, id, i, m, par); save(); render();
      if (got) { toast(`${P.name} ${i + 1}: ${got.join(', ')}`, 4000); if (got.uid) { const g = E.gearOf(S, got.uid); if (g) equipPrompt(g); } }
    } };
  if (P.kind === 'ice') MINI.ice(Object.assign(o, { n: q.n, minPar: q.par }));
  else MINI.runes(Object.assign(o, { n: q.n, scramble: q.k }));
};
// The hunting grounds: hard respawning fights, a chain bonus, the apex beast and this area's bounties.
function huntCard(id, allKo) {
  const ch = E.huntChain(S, id), ap = W.APEX[id], up = E.apexUp(S, id), apL = E.apexSpec(S, id)[0].lvl;
  const killed = (S.apexKills || {})[id];
  return `<div class="card huntcard"><div class="spread"><b class="serif" style="font-size:1.05rem">Hunting grounds</b><span class="pill ${ch ? 'on' : ''}">${ch ? `Chain ${ch} · ×${E.huntMult(S, id).toFixed(1)}` : 'No chain yet'}</span></div>
    <div class="small muted" style="margin-top:4px">Enemies Lv ${E.huntLevel(S, id)}+, often elites. Win fights in a row to build a chain: +20% XP, gold and drops per win, up to double. Only a short breather between fights, and they get tougher as the chain grows. Lose, run or rest at the keep and the chain breaks.</div>
    <button class="big gold" data-a="ground" ${allKo ? 'disabled' : ''}>${ch ? 'Push on' : 'Hunt'} (Lv ${E.huntLevel(S, id)})</button>
    <div class="apex ${up ? '' : 'gone'}"><div class="spread"><b>${ap.name}</b><span class="pill bad">Apex · Lv ${apL}</span></div>
      <div class="small muted">${ap.desc} ${killed ? `Brought down ${killed} time${killed > 1 ? 's' : ''}.` : `First kill: <b style="color:var(--gold)">${D.GEAR[ap.trophy].name}</b> and a Tome of Insight.`} ${D.ENEMIES[ap.t].tame ? 'Hesk can tame it as an Alpha (half the usual odds).' : 'It can\'t be tamed.'}</div>
      ${up ? `<button class="big" data-a="apex" ${allKo ? 'disabled' : ''}>Hunt ${ap.name}</button>` : '<div class="small muted" style="margin-top:6px">Gone to ground. It comes back after you rest at the keep.</div>'}</div>
    ${bountyCard(id).replace('class="card"', 'class="bountyin"')}</div>`;
}
// The boss's level against the party's, so you can watch the gap close.
function bossGap(bl) {
  const pl = Math.round(S.party.reduce((t, h) => t + S.heroes[h].lvl, 0) / S.party.length), gap = bl - pl;
  const cls = gap >= 2 ? 'bad' : gap >= 1 ? 'on' : 'good';
  return `<span class="pill ${cls}">Boss Lv ${bl} · you ${pl}${gap > 0 ? ` · ${gap} short` : ''}</span>`;
}
SCREENS.party = () => {
  const id = view.hero || S.party[0], tab = view.tab || 'stats';
  if (tab === 'lineup') return partyFrame(lineupHTML());
  const h = S.heroes[id], st = E.heroStats(S, id), def = D.HEROES[id];
  let body = '';
  if (tab === 'stats') {
    body = `<div class="card"><div class="spread"><b class="serif" style="font-size:1.15rem">${def.name}</b><span class="muted">${E.heroTitle(h) ? `<b style="color:var(--gold)">${E.heroTitle(h)}</b>` : def.role}</span></div>
      <p class="muted">${nameIn(def.blurb)}</p>
      ${trustLine(id)}${scarLine(id)}
      <div class="spread small"><span>Level ${h.lvl}</span><span class="muted">${h.xp}/${E.xpNext(h.lvl)} XP</span></div>
      <div class="bar xp" style="margin:4px 0 12px"><i style="width:${pct(h.xp, E.xpNext(h.lvl))}%"></i></div>
      <div class="stats">
        <div><span>HP</span><b>${h.hp}/${st.maxHp}</b></div><div><span>MP</span><b>${h.mp}/${st.maxMp}</b></div>
        ${['str', 'mag', 'def', 'res', 'spd', 'crit'].map(k => `<div><span>${STAT_NAMES[k]}</span><b>${st[k]}</b></div>`).join('')}
      </div>
      ${S.surgeTier ? `<p class="small" style="margin-top:10px"><b style="color:var(--ember)">Surge: ${D.SKILLS[D.SURGE[id]].name}</b> <span class="muted">${D.SKILLS[D.SURGE[id]].desc}</span></p>` : ''}
      ${(def.innate || []).map(s => `<p class="small"><b>${D.SKILLS[s].name}</b> <span class="muted">${D.SKILLS[s].desc}</span></p>`).join('')}
      ${awakenCard(id)}
      <p class="muted" style="margin-top:10px">Talent points: <b style="color:var(--gold)">${h.points}</b>. Two per level, plus any Tomes of Insight you find.</p></div>`;
  } else if (tab === 'talents') {
    body = `<div class="card"><div class="spread"><b>Talent points</b><span class="pill on">${h.points}</span></div>
      ${E.c4(S) ? `<p class="small" style="color:var(--gold)">Four trees at most: ${esc(heroName(id))}'s own ${E.NATIVE[id].map(t => D.TREES[t].name).join(' and ')}, and two you choose${E.chosenTrees(S, id).length ? ` (${E.chosenTrees(S, id).map(t => D.TREES[t].name).join(', ')})` : ''}. ${2 - Math.min(2, E.chosenTrees(S, id).length)} left to choose.</p>` : ''}
      <p class="muted small">${E.c4(S) ? 'Any tree can be one of the two you choose.' : 'Anyone can learn any tree.'} Ranks unlock at levels ${D.TALENT_REQ.join(', ')} and cost ${D.TALENT_COST.join(', ')} points. Master all six and the tree <b>evolves</b>: pick one of two paths with three more ranks. Two trees at rank ${D.COMBO_RANK} teach a <b>combo art</b> only that pair can do.</p>
      ${Object.keys(D.TREES).filter(tk => !D.TREES[tk].only || D.TREES[tk].only === id).map(tk => {
        const tr = D.TREES[tk], r = h.talents[tk] || 0, n = E.talentNext(S, id, tk), path = h.paths && h.paths[tk];
        const rankLine = (rk, i) => {
          const label = rk.skill ? `<b>${D.SKILLS[rk.skill].name}</b> <span class="muted">${D.SKILLS[rk.skill].mp} MP. ${D.SKILLS[rk.skill].desc || ''}</span>` : rk.text;
          const cls = i < r ? 'have' : i === r ? 'next' : 'locked';
          const req = i < 6 ? D.TALENT_REQ[i] : D.PATH_REQ[i - 6], cost = i < 6 ? D.TALENT_COST[i] : D.PATH_COST[i - 6];
          const sw = tr.stageReq && (S.heroStage || 1) < tr.stageReq[i];
          return `<div class="rank ${cls}">${i + 1}. ${label} <span class="muted small">(${sw ? 'not yet awake' : 'Lv ' + req}, ${cost} pt)</span></div>`;
        };
        const all = E.treeRanks(h, tk).map(rankLine);
        const ranks = all.slice(0, 6).join('') + (path != null ? `<div class="small" style="color:${tr.colour};margin:8px 0 2px">Path of the ${tr.paths[path].name}</div>` + all.slice(6).join('') : '');
        const pathBox = n.path ? `<div class="evochoice"><div class="small" style="color:var(--gold);margin:6px 0 4px">Mastered. Choose the path ${tr.name} takes:</div>
          ${tr.paths.map((pp, k) => `<button class="sm gold evobtn" data-a="choosePath" data-v="${tk}:${k}"><b>${pp.name}</b><span class="small">${pp.desc} Learns ${pp.ranks.filter(x => x.skill).map(x => D.SKILLS[x.skill].name).join(' and ')}.</span></button>`).join('')}</div>`
          : r >= 4 && path == null && tr.paths ? `<div class="small muted" style="margin-top:6px">At six ranks this tree evolves into ${tr.paths.map(pp => pp.name).join(' or ')}.</div>` : '';
        const total = path != null ? 9 : 6, ttl = path != null ? ` <span class="small" style="color:${tr.colour}">${tr.paths[path].name}</span>` : '';
        const btn = n.capped ? '<span class="pill">Full</span>' : n.done ? '<span class="pill good">Mastered</span>' : n.path ? '<span class="pill on">Evolve</span>' : `<button class="sm ${n.ok ? 'gold' : ''}" data-a="learn" data-v="${tk}" ${n.ok ? '' : 'disabled'}>${n.stage && !n.stageOk ? 'Not yet' : h.lvl < n.req ? 'Lv ' + n.req : 'Learn ' + n.cost}</button>`;
        return `<details ${view.open === tk || n.path ? 'open' : ''}><summary><div class="spread">
          <div><b style="color:${tr.colour}">${tr.name}</b>${ttl} <span class="dots" style="color:${tr.colour}">${'●'.repeat(Math.min(r, total))}${'○'.repeat(Math.max(0, total - r))}</span><div class="muted small">${tr.desc}</div></div>
          ${btn}</div></summary>${ranks}${pathBox}${masteryLine(h, tk, r, path)}</details>`;
      }).join('')}
      ${comboList(h)}</div>`;
  } else if (tab === 'gear') {
    body = `<div class="card">${['weapon', 'armour', 'charm'].map(slot => {
      const g = E.gearOf(S, h.equip[slot]);
      return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="spread"><div><div class="muted small">${slot[0].toUpperCase() + slot.slice(1)}</div>
        ${g ? gearLabel(g) : '<b>Nothing</b>'}<div class="small muted">${g ? gearDesc(g) : ''}</div></div>
        <button class="sm" data-a="slot" data-v="${slot}">Change</button></div></div>`;
    }).join('')}</div>
    ${view.slot ? slotPicker(id, view.slot) : ''}`;
  } else {
    const skills = st.skills.filter(s => s !== 'attack' && !(def.innate || []).includes(s));
    body = `<div class="card"><p class="muted small">Skills get stronger the more you use them. Each mastery star adds 10% power. At four stars a skill can <b>evolve</b> into one of two stronger forms, and starts earning stars again.</p>
      ${skills.length ? skills.map(s => {
        const sk = D.SKILLS[s], uses = h.mastery[s] || 0, lv = E.masteryLevel(uses), nextAt = E.MASTERY[lv];
        const evo = E.canEvolve(S, id, s) ? `<div class="evochoice"><div class="small" style="color:var(--gold);margin:6px 0 4px">Mastered. Choose what it becomes:</div>
          ${D.SKILL_EVO[s].map((o, k) => `<button class="sm gold evobtn" data-a="evolveSkill" data-v="${s}:${k}"><b>${o.name}</b><span class="small">${o.desc} ${D.SKILLS[o.id].mp || 0} MP</span></button>`).join('')}</div>`
          : D.SKILL_EVO[s] ? `<div class="small muted">Evolves at four stars into ${D.SKILL_EVO[s].map(o => o.name).join(' or ')}.</div>` : sk.evolvedFrom ? `<div class="small" style="color:var(--gold)">Evolved from ${D.SKILLS[sk.evolvedFrom].name}.</div>` : '';
        return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="spread"><b>${sk.name}</b><span style="color:var(--gold)">${'★'.repeat(lv)}${'☆'.repeat(4 - lv)}</span></div>
          <div class="small muted">${sk.mp || 0} MP. ${sk.desc || ''} Used ${uses} times${nextAt ? `, next star at ${nextAt}` : ', fully mastered'}.</div>${evo}</div>`;
      }).join('') : '<p class="muted">No skills yet. Learn some in Talents.</p>'}</div>`;
  }
  return partyFrame(body, id);
};
// Going deep pays: rank 6 makes the tree's own moves stronger, rank 9 with a path is grandmastery.
function masteryLine(h, tk, r, path) {
  const gm = D.GRANDMASTERY[tk]; if (!gm) return '';
  const full = D.TREES[tk].paths ? D.GM_RANK : 6, adept = r >= D.ADEPT_RANK && full > 6, grand = E.grandmasteries(h).includes(tk);
  return `<div class="small" style="margin-top:8px;padding-top:6px;border-top:1px dashed var(--line)">
    ${full > 6 ? `<div class="${adept ? '' : 'muted'}">${adept ? '&#10003;' : '&#9675;'} <b>Adept</b> (rank ${D.ADEPT_RANK}): this tree's moves +${Math.round((D.ADEPT_MULT - 1) * 100)}%.</div>` : ''}
    <div class="${grand ? '' : 'muted'}" style="margin-top:3px">${grand ? '&#10003;' : '&#9675;'} <b style="${grand ? 'color:var(--gold)' : ''}">Grandmastery: ${gm.name}</b> (rank ${full}${full > 6 ? ', path chosen' : ''}): ${gm.desc}</div></div>`;
}
// Combo arts this hero has, and the ones within reach (one of the trees already started).
const TIER_NAME = ['', '', ' II', ' III'];
function comboList(h) {
  const near = D.COMBOS.filter(c => c.trees.some(t => (h.talents[t] || 0) > 0));
  if (!near.length) return '';
  const row = c => {
    const has = c.trees.every(t => (h.talents[t] || 0) >= D.COMBO_RANK) && E.comboOpen(S, c), sk = D.SKILLS[c.skill], tier = has ? E.comboTier(h, c.skill) : 0;
    const need = c.trees.map(t => `<span style="color:${D.TREES[t].colour}">${D.TREES[t].name} ${Math.min(h.talents[t] || 0, D.COMBO_RANK)}/${D.COMBO_RANK}</span>`).join(' + ');
    const grow = !has ? '' : tier === 1 ? `<div class="small muted">Grows to II (+20%) with every tree here at rank 6.</div>` : tier === 2 ? `<div class="small muted">Grows to III (+40%) with a path chosen in every tree here.</div>` : '';
    return `<div class="rank ${has ? 'have' : 'locked'}"><b>${sk.name}${TIER_NAME[tier]}</b> <span class="muted">${sk.mp} MP. ${sk.desc}</span><div class="small">${need}</div>${grow}</div>`;
  };
  const pairs = near.filter(c => c.trees.length === 2), trios = near.filter(c => c.trees.length === 3);
  const four = Object.keys(h.talents).filter(t => (h.talents[t] || 0) >= D.COMBO_RANK).length, gsk = D.SKILLS[D.GRAND.steel];
  return `<div style="margin-top:12px"><b>Combo arts</b><div class="muted small">Two trees at rank ${D.COMBO_RANK} or more teach these. They grow stronger as both trees go deeper.</div>${pairs.map(row).join('')}</div>
    ${trios.length ? `<div style="margin-top:12px"><b>Trinity arts</b><div class="muted small">Three trees at rank ${D.COMBO_RANK} or more.${E.ch1Done(S) ? '' : ' <b style="color:var(--gold)">Open in chapter two.</b>'}</div>${trios.map(row).join('')}</div>` : ''}
    <div style="margin-top:12px"><b>The Fourfold Art</b>${E.grandOpen(S) ? '' : ' <span class="small" style="color:var(--gold)">Opens in chapter three.</span>'}<div class="rank ${four >= 4 && E.grandOpen(S) ? 'have' : 'locked'}"><span class="muted">${gsk.mp} MP. ${gsk.desc} Steel or spell, whichever the hero is stronger in.</span><div class="small">Any four trees at rank ${D.COMBO_RANK}: ${Math.min(four, 4)}/4</div></div></div>`;
}
function partyFrame(body, id) {
  const tab = view.tab || 'stats';
  const tabs = ['stats', 'talents', 'gear', 'skills', 'lineup'].map(t => {
    const dot = (t === 'talents' && id && (S.heroes[id].points || E.pathsReady(S, id).length)) || (t === 'skills' && id && E.readyToEvolve(S, id).length);
    return `<button class="${t === tab ? 'on' : ''}" data-a="ptab" data-v="${t}">${t === 'lineup' ? 'Line-up' : t[0].toUpperCase() + t.slice(1)}${dot ? ' ●' : ''}</button>`;
  }).join('');
  return `<div class="topbar"><h1>Party</h1><button class="sm" data-a="back">Back</button></div>
    ${tab === 'lineup' ? '' : `<div class="herotabs">${S.roster.map(pid => `<button class="${pid === id ? 'on' : ''}" data-a="phero" data-v="${pid}">${img(D.HEROES[pid].sprite, 2)}<span class="small">${heroName(pid)}${S.heroes[pid].points ? ' ●' : ''}</span></button>`).join('')}</div>`}
    <div class="tabs">${tabs}</div>${body}`;
}
function lineupHTML() {
  const bench = S.roster.filter(id => !S.party.includes(id));
  const c = E.creatureOf(S, S.companion);
  return `<div class="card"><h2>In the party</h2><p class="muted small">Three go out. Who you take decides which locked places you can open: Fire burns through brambles, Dace picks locks, Hesk can get near wild beasts.</p>
    ${S.party.map(id => `<div class="spread" style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="grow">${heroRow(id)}</div>
      ${bench.length && !D.HEROES[id].lead ? `<button class="sm" data-a="swapOut" data-v="${id}">Swap</button>` : D.HEROES[id].lead ? '<span class="pill on">Always</span>' : ''}</div>`).join('')}</div>
    ${bench.length ? `<div class="card"><h2>On the bench</h2><p class="muted small">${S.buildings.yard ? `Bench heroes earn ${Math.round(W.YARD_RATE[S.buildings.yard] * 100)}% of fight XP at the training yard.` : 'Build a training yard so bench heroes earn XP while you fight.'} Heroes behind the leader always earn bonus XP to catch up.</p>
      ${bench.map(id => { const gen = warOn() && WAR.generalOf(S, id), hurt = false; return `<div class="spread" style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="grow">${heroRow(id)}${gen ? `<div class="small" style="color:var(--gold)">Leading ${gen.name}</div>` : hurt ? `<div class="small" style="color:#ffb0a0">Wounded: ${S.war.wounded[id]} more days</div>` : ''}</div><button class="sm gold" data-a="swapIn" data-v="${id}">Bring in</button></div>`; }).join('')}</div>` : '<div class="card muted small">Nobody on the bench yet. Recruits will join as you find them.</div>'}
    ${S.roster.includes('hesk') ? `<div class="card"><h2>Creature</h2>${c ? creatureRow(c) : '<p class="muted">None chosen.</p>'}<button class="sm" style="margin-top:8px" data-a="creatures">Change creature</button></div>` : ''}`;
}

// A gear name in its rarity colour, with the rarity named if it's above Common.
function gearLabel(g) {
  const r = E.gearRarity(g), R = D.RARITY[r];
  return `<b class="rar rar${r}" style="color:${R.col}">${esc(E.gearName(g))}${g.temper ? ' ' + '✦'.repeat(g.temper) : ''}</b>${r ? ` <span class="pill" style="color:${R.col};border-color:${R.col}">${R.name}</span>` : ''}`;
}
function gearDesc(g) {
  const d = D.GEAR[g.id], who = E.c4(S) && d.kind ? S.roster.filter(id => E.canWear(S, id, g)).map(heroName).join(' or ') : '';
  return [E.c4(S) && d.kind ? `${E.KIND_NAME[d.kind][0].toUpperCase() + E.KIND_NAME[d.kind].slice(1)}${who ? ' (' + who + ')' : ''}` : '', statLine(E.gearStats(g)), d.desc].filter(Boolean).join('. ');
}
function deltaFor(heroId, slot, uid) {
  const before = E.heroStats(S, heroId);
  const copy = JSON.parse(JSON.stringify(S));
  E.equip(copy, heroId, slot, uid);
  const after = E.heroStats(copy, heroId);
  const out = [];
  for (const k of ['maxHp', 'maxMp', 'str', 'mag', 'def', 'res', 'spd', 'crit']) {
    const d = after[k] - before[k];
    if (d) out.push(`<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d} ${SHORT[k.replace('max', '').toLowerCase()] || k}</span>`);
  }
  return out.join(' ') || '<span class="muted">no change</span>';
}
function slotPicker(heroId, slot) {
  const all = S.gear.filter(g => D.GEAR[g.id].slot === slot && g.uid !== S.heroes[heroId].equip[slot]), items = all.filter(g => E.canWear(S, heroId, g)), unfit = all.length - items.length;
  const kind = E.c4(S) && slot !== 'charm' ? (slot === 'weapon' ? E.WEAPON : E.ARMOUR)[heroId] : null;
  return `<div class="card"><h2>Choose ${slot}</h2>${kind ? `<p class="small muted">${esc(heroName(heroId))} only uses ${E.KIND_NAME[kind]}.${unfit ? ` ${unfit} other piece${unfit > 1 ? 's' : ''} in the stores won't suit.` : ''}</p>` : ''}
    ${items.length ? items.map(g => {
      const by = E.equippedBy(S, g.uid);
      return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="spread"><div class="grow">${gearLabel(g)}${by ? ` <span class="pill">${heroName(by)}</span>` : ''}
        <div class="small muted">${gearDesc(g)}</div><div class="small">${deltaFor(heroId, slot, g.uid)}</div></div>
        <button class="sm gold" data-a="equip" data-v="${g.uid}">Equip</button></div></div>`;
    }).join('') : '<p class="muted">Nothing else to wear here. Buy more from the shop or find it out there.</p>'}
    ${slot === 'charm' && S.heroes[heroId].equip.charm ? '<button class="sm" data-a="equip" data-v="none">Take off charm</button>' : ''}
    <button class="link" data-a="slot" data-v="">Close</button></div>`;
}

const stars = n => `<span class="pot">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
// Gear and training on each creature card.
function awakenCard(id) {
  const h = S.heroes[id], sk = D.SKILLS[D.AWAKEN[id]];
  if (h.awakened) return `<div class="awaken done"><b>Awakened.</b> <span class="small muted">+10% to every stat. Signature move: <b>${sk.name}</b>.</span></div>`;
  return `<div class="awaken"><div class="spread"><b>Awakening</b><span class="pill ${h.lvl >= D.AWAKEN_LVL ? 'on' : ''}">Level ${D.AWAKEN_LVL}</span></div>
    <div class="small muted" style="margin-top:4px">+10% to every stat and a signature move: <b>${sk.name}</b>, ${sk.desc} Costs ${costText(D.AWAKEN_COST)}.</div>
    ${h.lvl >= D.AWAKEN_LVL ? `<button class="sm gold" style="margin-top:6px" data-a="awaken" ${E.canAwaken(S, id) ? '' : 'disabled'}>Awaken ${heroName(id)}</button>` : ''}</div>`;
}
ACT.awaken = () => {
  if (E.awaken(S, view.hero)) { AU.sfx('surge'); toast(`${heroName(view.hero)} awakens. <b>${D.SKILLS[D.AWAKEN[view.hero]].name}</b> learned.`, 3500); save(); render(); }
};
function beastBlock(c) {
  const g = E.beastGearOf(S, c), pts = E.trainPoints(c), tr = c.train || {};
  const lines = Object.keys(E.TRAIN).map(k => {
    const d = E.TRAIN[k], r = tr[k] || 0, locked = d.needForm && !c.form;
    return `<div class="spread small" style="margin-top:4px"><span><b>${d.name}</b> <span class="pot">${'●'.repeat(r)}<span class="off">${'●'.repeat(d.max - r)}</span></span> <span class="muted">${locked ? 'after its first evolution' : d.desc}</span></span>
      ${r < d.max && !locked ? `<button class="sm ${E.canTrain(c, k) ? 'gold' : ''}" data-a="trainBeast" data-v="${c.cid}:${k}" ${E.canTrain(c, k) ? '' : 'disabled'}>+${E.trainCost(r)}</button>` : ''}</div>`;
  }).join('');
  return `<div class="beastbox"><div class="spread small"><span>Gear: <b>${g ? E.gearName(g) : 'none'}</b> ${g ? `<span class="muted">${statLine(E.gearStats(g))}</span>` : ''}</span><button class="sm" data-a="beastGear" data-v="${c.cid}">Change</button></div>
    <details ${pts ? 'open' : ''}><summary class="small">Training <span class="${pts ? 'goldtxt' : 'muted'}">${pts} point${pts === 1 ? '' : 's'}</span> <span class="muted">(one per level)</span></summary>${lines}</details></div>`;
}
ACT.trainBeast = v => {
  const [cid, k] = v.split(':'), c = E.creatureOf(S, +cid);
  if (c && E.trainCreature(c, k)) { save(); render(); }
};
ACT.beastGear = v => {
  const c = E.creatureOf(S, +v);
  const list = S.gear.filter(g => D.GEAR[g.id].slot === 'beast');
  overlay(`<div class="sheet"><h2>Gear for ${esc(E.creatureName(c))}</h2>
    ${list.length ? list.map(g => { const o = E.beastOwner(S, g.uid); return `<div class="spread" style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="grow">${gearLabel(g)}<div class="small muted">${statLine(E.gearStats(g))}${o && o !== c ? ' · on ' + esc(E.creatureName(o)) : ''}</div></div>
      ${c.gear === g.uid ? '<span class="pill good">On</span>' : `<button class="sm gold" data-a="beastOn" data-v="${c.cid}:${g.uid}">Equip</button>`}</div>`; }).join('') : '<p class="muted">No beast gear yet. Collars and barding are sold at the market.</p>'}
    ${c.gear != null ? `<button class="big" data-a="beastOn" data-v="${c.cid}:none">Take it off</button>` : ''}
    <button class="big" data-a="closeOv">Done</button></div>`);
};
ACT.beastOn = v => {
  const [cid, uid] = v.split(':');
  E.equipBeast(S, +cid, uid === 'none' ? null : +uid);
  closeOverlay(); save(); render();
};
// Buying beast gear: pick which creature wears it.
function beastPicker(inst) {
  overlay(`<div class="sheet"><h2>${E.gearName(inst)}</h2><p class="muted small">${statLine(E.gearStats(inst))}</p><p>Which creature should wear it?</p>
    ${S.creatures.map(c => `<div class="spread" style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="row">${img(E.creatureSprite(c), 2)}<div><b>${esc(E.creatureName(c))}</b><div class="small muted">Lv ${c.lvl}${E.beastGearOf(S, c) ? ' · wearing ' + E.gearName(E.beastGearOf(S, c)) : ''}</div></div></div>
      <button class="sm gold" data-a="beastOn" data-v="${c.cid}:${inst.uid}">Equip</button></div>`).join('') || '<p class="muted">No creatures yet.</p>'}
    <button class="big" data-a="closeOv">Keep it for later</button></div>`);
}
function kennelUpgrade() {
  const c = E.buildCost(S, 'kennels');
  if (!c || !S.buildings.kennels) return '';
  const next = W.KENNEL_CAP[S.buildings.kennels + 1];
  return `<div class="card"><div class="spread"><b>Expand the kennels</b><span class="pill">${E.capacity(S)} → ${next} places</span></div>
    <div class="small muted" style="margin-top:4px">${c.text} Costs ${costText(c)}.</div>
    <button class="sm gold" style="margin-top:6px" data-a="kennelUp" ${E.canAfford(S, c) ? '' : 'disabled'}>Expand</button></div>`;
}
SCREENS.creatures = () => {
  const cap = E.capacity(S), advice = E.releaseAdvice(S);
  const list = S.creatures.map(c => {
    const pot = E.potential(c);
    const st = E.creatureStats(c), t = c.tally, total = t.attack + t.guard + t.support;
    const lean = ['attack', 'guard', 'support'].sort((a, b) => t[b] - t[a])[0];
    const evo = c.mythic ? `<div class="small" style="color:var(--gold)">An Elder. Nothing left to become.</div>` : c.final ? `<div class="small" style="color:var(--gold)">Becomes an <b>Elder ${W.EVO2[c.sp][c.form]}</b> at level ${W.EVO3_LVL}: a quarter stronger and a new move.</div>` : c.form ? `<div class="small" style="color:var(--gold)">Evolved: ${W.STANCES[c.form].name} form. Evolves once more at level ${W.EVO2_LVL} into a <b>${W.EVO2[c.sp][c.form]}</b>.</div>`
      : `<div class="small muted">Evolves three times: at levels ${W.EVO_LVL}, ${W.EVO2_LVL} and ${W.EVO3_LVL}. ${total ? `Leaning ${W.STANCES[lean].name} (${t.attack} attack, ${t.guard} guard, ${t.support} support turns), which would make it a <b>${W.CREATURES[c.sp].evo[lean]}</b>.` : 'Its stance in battle decides what it becomes.'}</div>`;
    return `<div class="card ${advice[c.cid] ? 'advise' : ''}"><div class="spread"><div class="row">${img(E.creatureSprite(c), 3)}<div><b>${E.creatureName(c)}</b><div class="small muted">Lv ${c.lvl} · HP ${c.hp}/${st.maxHp} · STR ${st.str} · MAG ${st.mag} · DEF ${st.def}</div>
      <div class="small">Potential ${stars(pot.stars)} <span class="muted">${c.mythic ? 'at its peak form' : c.final ? 'becomes an Elder ' + W.EVO2[c.sp][c.form] + ' at ' + W.EVO3_LVL : 'tops out as ' + (c.form ? '' : 'up to ') + (/^[AEIOU]/.test(pot.tops) ? 'an ' : 'a ') + pot.tops}</span></div></div></div>
      ${S.companion === c.cid ? '<span class="pill good">With you</span>' : `<button class="sm gold" data-a="companion" data-v="${c.cid}">Take along</button>`}</div>
      <div class="bar xp" style="margin:8px 0 4px"><i style="width:${pct(c.xp, E.xpNext(c.lvl))}%"></i></div>${evo}
      <div class="row" style="margin-top:8px">${Object.keys(W.STANCES).map(s => `<button class="sm ${c.stance === s ? 'gold' : ''}" data-a="stance" data-v="${c.cid}:${s}">${W.STANCES[s].name}</button>`).join('')}
      <button class="sm ${advice[c.cid] ? 'bad' : ''}" data-a="release" data-v="${c.cid}" ${S.companion === c.cid ? 'disabled' : ''}>Release</button></div>
      <div class="small muted" style="margin-top:4px">${W.STANCES[c.stance].desc}</div>
      ${beastBlock(c)}
      ${advice[c.cid] ? `<div class="small advice">Suggested to release. ${advice[c.cid]}</div>` : ''}</div>`;
  }).join('');
  return `<div class="topbar"><h1>Creatures</h1><button class="sm" data-a="back">Back</button></div>
    <p class="muted">${S.creatures.length} of ${cap} places. Hesk can tame a beast in battle once it's badly hurt, even with the kennels full: you choose who to let go after. One creature fights beside you and earns XP. ${S.buildings.kennels >= 3 ? 'The rest earn three quarters XP in the kennels.' : S.buildings.kennels >= 2 ? 'The rest earn half XP in the kennels.' : ''} Potential is how strong a creature can end up, not how strong it is now.</p>
    ${kennelUpgrade()}
    ${list || '<div class="card muted">No creatures yet.</div>'}
    ${!S.buildings.kennels ? '<button class="big" data-a="board">More room: build kennels on the noticeboard</button>' : ''}
    <div class="card"><h2>Beast book</h2><p class="muted small">${Object.keys(S.dex || {}).length} of ${Object.keys(W.CREATURES).length} kinds tamed. Rewards at 3, 5, 8 and 10.</p>
      <div class="list">${Object.keys(W.CREATURES).map(k => { const has = S.dex && S.dex[k]; return `<div class="row">${has ? img(W.CREATURES[k].sprite, 2) : `<span style="opacity:.25;filter:brightness(0)">${img(W.CREATURES[k].sprite, 2)}</span>`}<div class="grow"><b>${has ? W.CREATURES[k].name : '???'}</b><div class="small muted">${W.HABITAT[k]}</div></div></div>`; }).join('')}</div></div>`;
};

SCREENS.yard = () => {
  const cost = E.sparCost(S);
  return `<div class="topbar"><h1>Training yard</h1><span class="goldtxt">${S.gold} g</span></div>
    <p class="muted">Heroes on the bench earn ${Math.round(W.YARD_RATE[S.buildings.yard] * 100)}% of fight XP here. Anyone behind the leader earns bonus XP in every fight. A sparring session gives a big chunk of XP to one hero, ${E.sparMax(S) > 1 ? 'twice' : 'once'} each per rest.${E.buildCost(S, 'yard') ? ` <span class="small">Next: ${W.BUILDINGS.yard.levels[S.buildings.yard].text} (noticeboard)</span>` : ''}</p>
    <div class="card list">${S.roster.map(id => {
      const h = S.heroes[id];
      return `<div class="spread"><div class="grow"><b>${heroName(id)}</b> <span class="muted small">Lv ${h.lvl}${S.party.includes(id) ? '' : ', bench'}</span>
        <div class="bar xp" style="margin-top:4px"><i style="width:${pct(h.xp, E.xpNext(h.lvl))}%"></i></div></div>
        <button class="sm gold" data-a="spar" data-v="${id}" ${E.sparLeft(S, id) <= 0 || S.gold < cost ? 'disabled' : ''}>${E.sparLeft(S, id) <= 0 ? 'Done' : `Spar ${cost} g (+${E.sparXp(S, id)} XP)${E.sparMax(S) > 1 ? ' · ' + E.sparLeft(S, id) + ' left' : ''}`}</button></div>`;
    }).join('')}</div>
    <button class="big" data-a="keep">Back</button>`;
};

SCREENS.shop = () => {
  const tab = view.tab || 'buy';
  const name = S.flags.raid_done ? 'Tilly\'s stall' : S.shopTier >= 2 ? 'Hob\'s Trading Post' : 'Supplies';
  let body = '';
  if (tab === 'buy') {
    const items = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].tier <= S.shopTier);
    const kinds = new Set(S.roster.map(h => E.WEAPON[h]).concat(S.roster.map(h => E.ARMOUR[h])));
    const gear = Object.keys(D.GEAR).filter(k => !D.GEAR[k].unique && D.GEAR[k].tier && D.GEAR[k].tier <= S.shopTier && (!E.c4(S) || D.GEAR[k].slot === 'charm' || (D.GEAR[k].kind && kinds.has(D.GEAR[k].kind))));
    body = `<div class="card"><h2>Supplies</h2><div class="list">${items.map(k => {
      const it = D.ITEMS[k];
      return `<div class="spread"><div class="grow"><b>${it.name}</b> <span class="muted small">× ${S.bag[k] || 0}</span><div class="small muted">${it.desc}</div></div>
        <button class="sm gold" data-a="buy" data-v="${k}" ${S.gold < it.price ? 'disabled' : ''}>${it.price} g</button></div>`;
    }).join('')}</div></div>
    <div class="card"><h2>Arms and armour</h2>${S.shopTier < 3 ? `<p class="muted small">${S.shopTier < 2 ? 'Basic stock only. A proper trader would carry better.' : 'Steel will come once the roads are safer.'}</p>` : ''}
    <div class="list">${gear.sort((a, b) => D.GEAR[a].slot.localeCompare(D.GEAR[b].slot) || D.GEAR[a].price - D.GEAR[b].price).map(k => {
      const g = D.GEAR[k], own = S.gear.filter(x => x.id === k).length;
      return `<div class="spread"><div class="grow"><b>${g.name}</b> <span class="muted small">${g.slot}${own ? ', own ' + own : ''}</span><div class="small muted">${gearDesc({ id: k, plus: 0 })}</div></div>
        <button class="sm gold" data-a="buyGear" data-v="${k}" ${S.gold < g.price ? 'disabled' : ''}>${g.price} g</button></div>`;
    }).join('')}</div></div>`;
  } else {
    const spare = S.gear.filter(g => !E.equippedBy(S, g.uid));
    body = `<div class="card"><h2>Sell spare gear</h2><p class="muted small">Only gear nobody is wearing.</p><div class="list">${spare.length ? spare.map(g => `<div class="spread"><div class="grow">${gearLabel(g)}<div class="small muted">${gearDesc(g)}</div></div>
      <button class="sm" data-a="sell" data-v="${g.uid}">Sell ${E.sellPrice(g)} g</button></div>`).join('') : '<p class="muted">Nothing spare.</p>'}</div></div>`;
  }
  return `<div class="topbar"><h1>${name}</h1><span class="goldtxt">${S.gold} g</span></div>
    <div class="tabs"><button class="${tab === 'buy' ? 'on' : ''}" data-a="stab" data-v="buy">Buy</button><button class="${tab === 'sell' ? 'on' : ''}" data-a="stab" data-v="sell">Sell</button><button data-a="keep">Back</button></div>${body}`;
};

// Legendary weapons: one per hero. Level, chapter one, materials and gold, then a trial where the weapon is waiting.
function ultimateCard() {
  const rows = S.roster.filter(id => E.ULTIMATE[id] && !(S.flags.gone || []).includes(id)).map(id => {
    const u = E.ULTIMATE[id], st = E.ultimateState(S, id), G = D.GEAR[u.gear];
    if (st.done) return `<div class="spread"><div class="grow"><b style="color:${D.RARITY[4].col}">${G.name}</b> <span class="muted small">${heroName(id)}</span></div><span class="pill good">Forged</span></div>`;
    const need = [!st.ch1 && 'finish chapter one', !st.lvlOk && `${heroName(id)} level ${E.ULT_LVL}`].filter(Boolean);
    return `<div><div class="spread"><div class="grow"><b style="color:${D.RARITY[4].col}">${G.name}</b> <span class="muted small">for ${heroName(id)}</span>
      <div class="small muted">${G.desc}. ${statLine(E.gearStats({ id: u.gear, plus: 0 }))}</div>
      <div class="small">${need.length ? '<span class="muted">Needs ' + need.join(' and ') + '</span>' : `Trial in ${E.area(u.area).name}. ${costText(st.cost)}`}</div></div>
      ${need.length ? '' : `<button class="sm gold" data-a="ultTrial" data-v="${id}" ${st.afford ? '' : 'disabled'}>Trial</button>`}</div></div>`;
  }).join('');
  return rows ? `<div class="card list"><h2>Legendary weapons</h2><p class="muted small">One for each of them. Bring what Bram needs, then win the trial and he forges it.</p>${rows}</div>` : '';
}
ACT.ultTrial = id => {
  const u = E.ULTIMATE[id], st = E.ultimateState(S, id);
  if (!st || st.done || !st.afford) return;
  const a = E.area(u.area);
  overlay(`<div class="sheet" style="text-align:center"><h2>The trial of ${esc(D.GEAR[u.gear].name)}</h2>
    <p>Bram needs it tempered in real blood. Three of the worst things in ${a.name} are waiting. ${heroName(id)} must fight.</p>
    <p class="muted small">Costs ${costText(st.cost)} when you win. Losing costs nothing.</p>
    <button class="primary big" data-a="ultGo" data-v="${id}">Begin the trial</button><button class="link" data-a="closeOv">Not yet</button></div>`, 'center');
  ACT.ultGo = () => {
    closeOverlay();
    if (!S.party.includes(id)) { const i = S.party.findIndex(p => !D.HEROES[p].lead && p !== 'hero'); S.party[i < 0 ? S.party.length - 1 : i] = id; }
    const L = Math.round(S.party.reduce((n, p) => n + S.heroes[p].lvl, 0) / S.party.length) + 2;
    startBattle(u.foes.map((t, i) => ({ t, lvl: L, elite: ['ironhide', 'bloodthirsty', 'swift'][i] })), { area: u.area, story: true, onWin: () => {
      if (!E.canAfford(S, st.cost)) { toast('Not enough to pay Bram. Come back with it.'); go('forge'); return; }
      E.pay(S, st.cost); S.flags['ult_' + id] = true;
      const g = E.addGear(S, u.gear); save();
      AU.sfx('level'); go('forge');
      overlay(`<div class="sheet" style="text-align:center"><h2 style="color:${D.RARITY[4].col}">${esc(D.GEAR[u.gear].name)}</h2><p>${esc(D.GEAR[u.gear].desc)}.</p>
        <p class="small">${statLine(E.gearStats(g))}</p><button class="primary big" data-a="ultEquip" data-v="${g.uid}:${id}">Give it to ${heroName(id)}</button></div>`, 'center');
      ACT.ultEquip = v => { const [uid, who] = v.split(':'); E.equip(S, who, 'weapon', +uid); closeOverlay(); save(); render(); };
    } });
  };
};
SCREENS.forge = () => {
  const mats = Object.keys(D.MATS).map(m => `<span class="pill">${D.MATS[m].name} ${S.mats[m] || 0}</span>`).join(' ');
  const list = S.gear.slice().sort((a, b) => (E.equippedBy(S, b.uid) ? 1 : 0) - (E.equippedBy(S, a.uid) ? 1 : 0)).map(g => {
    const c = E.forgeCost(g), by = E.equippedBy(S, g.uid);
    const next = c ? E.gearStats(Object.assign({}, g, { plus: g.plus + 1 })) : null;
    return `<div><div class="spread"><div class="grow">${gearLabel(g)}${by ? ` <span class="pill">${heroName(by)}</span>` : ''}
      <div class="small muted">${gearDesc(g)}</div>
      ${c ? `<div class="small">Next: <span class="up">${statLine(next)}</span></div><div class="small muted">${costText(c)}</div>` : '<div class="small" style="color:var(--gold)">Fully forged</div>'}</div>
      ${c && Object.keys(D.GEAR[g.id].stats || {}).length ? `<div style="display:flex;flex-direction:column;gap:6px"><button class="sm gold" data-a="forgeSelf" data-v="${g.uid}" ${E.canForge(S, g) ? '' : 'disabled'}>⚒ Strike it</button><button class="sm" data-a="forgeIt" data-v="${g.uid}" ${E.canForge(S, g) ? '' : 'disabled'}>Bram does it</button></div>` : ''}</div></div>`;
  }).join('');
  return `<div class="topbar"><h1>Bram's forge</h1><span class="goldtxt">${S.gold} g</span></div>
    <p class="muted">His father's tools, cleaned and hung back up. Each level adds 15% to a piece's stats. Materials come from fights and foraging.</p>
    <p class="small">⚒ <b>Strike it</b> yourself: five blows while the iron cools, then the quench. Fine work hands back half the materials. A masterwork does that and tempers the piece, +5% to its stats (✦, up to three).</p>
    ${ultimateCard()}<div class="card">${mats}</div><div class="card list">${list}</div><button class="big" data-a="keep">Back</button>`;
};

// ---------- The Proving Stair ----------
const TRIAL_MILE_TEXT = { 5: 'a Tome of Insight', 10: 'a piece of rolled gear and 3 Ember Shards', 15: 'a Tome and 3 Emberglass', 20: 'good gear, likely Epic', 25: 'two Tomes', 30: 'great gear', 40: 'great gear', 50: 'great gear' };
SCREENS.trial = () => {
  const T = E.trialState(S), R = T.run, bg = (window.ART_BG || {}).tower;
  const next = E.TRIAL_MILES.find(f => !T.got[f]);
  const miles = E.TRIAL_MILES.map(f => `<span class="pill ${T.got[f] ? 'good' : ''}">${T.got[f] ? '✓ ' : ''}${f}</span>`).join(' ');
  let body;
  if (R) {
    const f = R.floor + 1, tw = R.twist && E.TRIAL_TWISTS[R.twist];
    const bars = R.party.map(id => { const st = E.heroStats(S, id), x = R.hp[id] || { hp: st.maxHp, mp: st.maxMp }; return `<div class="spread small"><span>${esc(heroName(id))}</span><span class="${x.hp <= 0 ? 'bad' : ''}">${x.hp <= 0 ? 'Down' : x.hp + ' / ' + st.maxHp}</span></div><div class="bar ${x.hp < st.maxHp * .3 ? 'low' : ''}" style="margin:3px 0 6px"><i style="width:${pct(Math.max(0, x.hp), st.maxHp)}%"></i></div>`; }).join('');
    const foes = R.specs.map(x => (x.name || D.ENEMIES[x.t].name) + (x.elite ? ' (elite)' : '') + (x.guard ? ' ⛨' : '')).join(', ');
    body = `<div class="card"><div class="spread"><b class="serif" style="font-size:1.25rem;color:var(--gold)">Floor ${f}${f % 5 === 0 ? ' · a guardian' : ''}</b><span class="goldtxt">${R.bank} g banked</span></div>
      ${R.landing ? '<p class="small up">A landing with a fire. Everyone got half their health back.</p>' : ''}
      <p style="margin:8px 0 4px"><b>${tw ? tw.name : 'No twist'}</b>${tw ? `: <span class="muted">${tw.desc}</span>` : ''}</p>
      <p class="small muted">Waiting: ${esc(foes)}, about level ${E.trialLevel(S, f)}.</p>
      ${bars}
      <p class="small" style="margin-top:8px">${R.fury > 1 ? `Fury ×${R.fury.toFixed(2)} · ` : ''}${R.ward < 1 ? `Ward ${Math.round((1 - R.ward) * 100)}% · ` : ''}Health carries from floor to floor. Boons are the only healing.</p>
      <button class="primary big" data-a="trialGo">Climb to floor ${f}</button>
      <button class="big" data-a="trialLeave">Leave with ${R.bank} gold</button>
      <p class="small muted">Fall and you keep half of what's banked.</p></div>`;
  } else {
    body = `<div class="card"><p>Everyone heals before the first floor. After that, health carries up the stair and only the boons you pick heal you. Every fifth floor there's a landing with a fire, and a guardian. Each floor has a twist.</p>
      <p class="small">Gold is banked as you climb: leave with all of it whenever you like, or fall and keep half. Experience and drops as normal. The first time you reach a marked floor it pays extra.</p>
      <button class="primary big" data-a="trialStart">Start a climb with ${S.party.map(heroName).map(esc).join(', ')}</button></div>`;
  }
  return `<div class="topbar"><h1>The Proving Stair</h1><span class="goldtxt">${S.gold} g</span></div>
    ${bg ? `<div class="cardart" style="background-image:url('${bg}');height:120px;border-radius:10px;margin-bottom:8px;background-size:cover;background-position:50% 40%"></div>` : ''}
    <p class="muted">Under the keep there's a stair nobody remembers building. It goes down further than the hill is tall, and something waits on every landing. It's never the same twice.</p>
    <div class="card"><div class="spread"><span>Best: <b style="color:var(--gold)">floor ${T.best || 0}</b></span><span class="small muted">${T.runs || 0} climb${T.runs === 1 ? '' : 's'}</span></div>
      <div class="small" style="margin-top:6px">${miles}</div>${next ? `<div class="small muted" style="margin-top:4px">Floor ${next} first time: ${TRIAL_MILE_TEXT[next] || 'great gear'}.</div>` : ''}</div>
    ${body}<button class="big" data-a="keep">Back</button>`;
};
ACT.trial = () => go('trial');
ACT.trialStart = () => { E.trialStart(S); save(); render(); };
ACT.trialLeave = () => { const n = E.trialLeave(S); save(); toast(`You climb back up with ${n} gold.`); render(); };
ACT.trialGo = () => {
  const R = S.trial && S.trial.run;
  if (!R) return;
  E.trialEnter(S);
  if (!S.party.length) { toast('Nobody from that climb is here.'); return; }
  const f = R.floor + 1;
  startBattle(R.specs.map(x => Object.assign({}, x)), { area: 'tower', boss: true, story: true, bopts: E.trialOpts(S), custom: res => {
    const out = E.trialAfter(S, res.won); save();
    const lv = Object.keys(res.levels || {}).map(id => `${heroName(id)} reached level ${S.heroes[id].lvl}`);
    if (!res.won) {
      AU.play('sad');
      go('trial');
      overlay(`<div class="sheet" style="text-align:center"><h2>Fallen on floor ${f}</h2><p>The stair lets go of you. You wake at the bottom step, which is somehow the top.</p>
        <p><span class="goldtxt">Kept ${out.kept} gold</span>${out.lost ? ` <span class="muted">(lost ${out.lost})</span>` : ''}</p><p>Best: floor ${S.trial.best}</p>${lv.map(x => `<p class="small up">${x}</p>`).join('')}
        <button class="primary big" data-a="closeOv">Back</button></div>`, 'center');
      return;
    }
    AU.play('victory');
    const boons = E.trialBoonChoice(S);
    go('trial');
    overlay(`<div class="sheet" style="text-align:center"><h2>Floor ${out.floor} cleared</h2>
      <p><span class="goldtxt">+${out.gold} gold banked</span>${out.newBest ? ' · <b style="color:var(--gold)">New best!</b>' : ''}</p>
      ${out.got.length ? `<p style="color:var(--gold)"><b>First time on floor ${out.floor}:</b> ${out.got.map(esc).join(', ')}</p>` : ''}${lv.map(x => `<p class="small up">${x}</p>`).join('')}
      <p class="muted small">Pick a boon for the climb.</p>
      ${boons.map(k => `<button class="big trialboon" data-a="trialBoon" data-v="${k}"><b>${E.TRIAL_BOONS[k].name}</b><span class="small">${E.TRIAL_BOONS[k].desc}</span></button>`).join('')}</div>`, 'center');
    ACT.trialBoon = k => {
      E.trialBoon(S, k); E.trialNext(S); save(); closeOverlay(); render();
      if (out.got.uid) { const g = E.gearOf(S, out.got.uid); if (g) equipPrompt(g); }
    };
  } });
};

SCREENS.bag = () => {
  const items = Object.keys(D.ITEMS).filter(k => S.bag[k] > 0);
  const casters = [];
  for (const id of S.roster) {
    const st = E.heroStats(S, id);
    for (const s of st.skills) if (['heal', 'revive'].includes(D.SKILLS[s].type)) casters.push({ id, s });
  }
  return `<div class="topbar"><h1>Bag</h1><button class="sm" data-a="back">Back</button></div>
    <div class="card">${partyMini()}</div>
    <div class="card"><h2>Items</h2><div class="list">${items.length ? items.map(k => {
      const it = D.ITEMS[k], field = !it.bomb && !it.flee && !it.cure && !it.foeStatus;
      return `<div class="spread"><div class="grow"><b>${it.name}</b> <span class="muted small">× ${S.bag[k]}</span><div class="small muted">${it.desc}</div></div>
        ${field ? `<button class="sm gold" data-a="useItem" data-v="${k}">Use</button>` : '<span class="muted small">In battle</span>'}</div>`;
    }).join('') : '<p class="muted">Empty.</p>'}</div></div>
    ${casters.length ? `<div class="card"><h2>Healing magic</h2><div class="list">${casters.map(c => {
      const sk = D.SKILLS[c.s];
      return `<div class="spread"><div class="grow"><b>${sk.name}</b> <span class="muted small">${heroName(c.id)}, ${sk.mp} MP (has ${S.heroes[c.id].mp})</span></div>
        <button class="sm gold" data-a="castField" data-v="${c.id}:${c.s}">Cast</button></div>`;
    }).join('')}</div></div>` : ''}
    <div class="card"><h2>Materials</h2>${Object.keys(D.MATS).map(m => `<span class="pill">${D.MATS[m].name} ${S.mats[m] || 0}</span>`).join(' ')}</div>`;
};

SCREENS.memories = () => {
  const mild = S && S.opts && S.opts.mild, list = memList(), open = list.filter(m => memSeen(m.id) || memAll()).length;
  const card = m => {
    const ok = memSeen(m.id) || memAll(), th = m.night && mild && m.soft ? memById(m.soft).thumb : m.thumb;
    return ok ? `<button class="mem" data-a="memPlay" data-v="${m.id}" style="background-image:url('${th}')"><span><b>${esc(m.title)}</b><i>${esc(heroName(m.hero))}</i></span>${m.shots().some(x => x.video) ? '<em>&#9654;</em>' : ''}</button>`
      : `<div class="mem locked"><div class="sil" style="background-image:url('${m.thumb}')"></div><span><b>Locked</b><i>${esc(m.hint)}</i></span></div>`;
  };
  const heroes = [...new Set(list.map(m => m.hero))];
  return `<div class="topbar"><h1>Memories</h1><button class="sm" data-a="memBack">Back</button></div>
    <div class="card"><p class="small muted">Moments with the people closest to him. ${open} of ${list.length} found. Tap one to see it again.${mild ? ' Language is Softened, so the night scenes show something gentler.' : ''}</p></div>
    ${heroes.map(h => `<div class="card"><h2>${esc(heroName(h))}</h2><div class="memgrid">${list.filter(m => m.hero === h).map(card).join('')}</div></div>`).join('')}`;
};
SCREENS.settings = () => `<div class="topbar"><h1>Settings</h1><button class="sm" data-a="keep">Back</button></div>
  <div class="card"><h2>Screen</h2><p class="muted small">Menus are always upright.</p>
    ${[['cine', 'Cutscenes'], ['battle', 'Battles']].map(([k, n]) => `<div class="spread" style="margin-top:8px"><b>${n}</b><div class="row">${[[true, 'Sideways'], [false, 'Upright']].map(([v, l]) =>
      `<button class="sm ${CINE.turnPrefs()[k] === v ? 'gold' : ''}" data-a="turnPref" data-v="${k}:${v ? 1 : 0}">${l}</button>`).join('')}</div></div>`).join('')}
    <p class="muted small">Android turns the screen for you (the game goes full screen the first time). On an iPhone, turn the phone yourself.</p></div>
  ${leadHere() ? '<div class="card"><h2>Story</h2><button class="big" data-a="rewatch">Watch the opening again</button></div>' : ''}
  <div class="card"><h2>Testing</h2><div class="spread"><span class="small">Unlock every scene in Memories</span><button class="sm ${memAll() ? 'gold' : ''}" data-a="memAllOpt">${memAll() ? 'On' : 'Off'}</button></div><p class="muted small">For trying them out. Turn it off and only the ones you've reached show.</p></div>
  <div class="card"><h2>Language</h2><div class="spread"><span class="small">Strong language in conversations</span><button class="sm ${S.opts.mild ? '' : 'gold'}" data-a="mildOpt">${S.opts.mild ? 'Softened' : 'On'}</button></div><p class="muted small">Some of them swear. Softened swaps the worst words for milder ones everywhere.</p></div>
  <div class="card"><h2>Challenge</h2><div class="row">
    <button class="${!S.opts.hard ? 'gold' : ''}" data-a="hardOpt" data-v="0">Standard</button>
    <button class="${S.opts.hard ? 'gold' : ''}" data-a="hardOpt" data-v="1">Hard</button></div>
    <p class="muted small">Hard: enemies a level higher, 15% more health and 8% more power, more elites, smarter targeting, camps heal less. Switch any time.</p>
    <p class="small"><b style="color:var(--gold)">What Hard pays:</b> half again the experience, gold and materials. Twice the gear drops, rarer. Every boss and apex leaves something Epic or better, and the first Hard kill of each one is a Tome of Insight. Every Hard win scars the heroes who stood through it: 25 scars teaches each of them a move you can only get this way, 75 makes them battle-hardened (+6% every stat), 150 grows the move, 300 makes them a legend.</p></div>
  <div class="card"><h2>Battle speed</h2><div class="row">
    <button class="${S.opts.speed !== 2 ? 'gold' : ''}" data-a="speed" data-v="1">Normal</button>
    <button class="${S.opts.speed === 2 ? 'gold' : ''}" data-a="speed" data-v="2">Fast</button></div>
    <div class="row"><span class="muted small" style="flex:1">Screen shake on big hits</span><button class="sm ${S.opts.shake !== false ? 'gold' : ''}" data-a="shakeOpt">${S.opts.shake !== false ? 'On' : 'Off'}</button></div>
    <p class="muted small">Auto battle can be switched on and off during any fight. Handy for training.</p></div>
  <div class="card"><h2>Sound</h2><div class="row">
    <button class="${S.opts.music !== false ? 'gold' : ''}" data-a="music">Music ${S.opts.music !== false ? 'on' : 'off'}</button>
    <button class="${S.opts.sfx !== false ? 'gold' : ''}" data-a="sfx">Sounds ${S.opts.sfx !== false ? 'on' : 'off'}</button></div>
    <p class="muted small">On iPhone, the ring/silent switch mutes the game.</p></div>
  <div class="card"><h2>Your save</h2><p class="muted small">The game saves itself on this phone after every step. Browsers can clear saved data, so save a backup file now and then. On Android it opens the share sheet: send it to Drive, email or a chat with yourself.</p>
    <button class="primary" data-a="exportSave">Save a backup file</button> <button data-a="importFile">Load a backup file</button>
    <div style="margin-top:10px"><button class="link small" data-a="importOpen">Paste a save code instead</button></div></div>
  <div class="card"><h2>Record</h2><p class="muted small">${S.stats.wins} fights won of ${S.stats.battles}. ${S.stats.steps} moves on the map.</p></div>
  <div class="card"><h2>Start again</h2><p class="muted small">Wipes this save.</p><button data-a="wipe" style="border-color:var(--bad);color:var(--bad)">New game</button></div>`;

// Defend the road: the siege as a runner (runner.js). Night list, what helps, and replays.
SCREENS.defend = () => {
  const best = S.siege.best, next = Math.min(RUN.MAX_NIGHT, best + 1), b = S.buildings;
  const ms = n => {
    const m = RUN.MILESTONES[n];
    if (!m) return '';
    return 'First time: ' + [m.gold ? m.gold + ' gold' : '', m.tome ? 'a Tome of Insight' : '', m.gear ? D.GEAR[m.gear].name : '', m.mats ? Object.keys(m.mats).map(k => m.mats[k] + ' ' + D.MATS[k].name).join(', ') : ''].filter(Boolean).join(', ');
  };
  const road = n => { const r = RUN.road(n), host = r[r.length - 1]; return `${r.filter(x => x.type === 'squad').length} squads on the road, a host of ${host.m}${host.captain ? ' and a captain' : ''}`; };
  const powers = S.party.filter(id => RUN.POWERS[id]).map(id => `<div class="small"><b>${heroName(id)}: ${RUN.POWERS[id].name}</b> <span class="muted">${RUN.POWERS[id].desc}</span></div>`).join('');
  const stars = n => '★'.repeat(S.siege.stars[n] || 0) + '☆'.repeat(3 - (S.siege.stars[n] || 0));
  const past = [];
  for (let n = best; n >= 1; n--) past.push(`<div class="spread"><span>Night ${n} <span style="color:var(--gold)">${stars(n)}</span></span><button class="sm" data-a="night" data-v="${n}">Replay</button></div>`);
  return `<div class="topbar"><h1>Defend the road</h1><button class="sm" data-a="keep">Back</button></div>
    <p class="muted">The Hollow come up the road at night. March out to meet them. Drag to steer through the gates: blue ones help, red ones cost men. Your archers shoot what's ahead and your heroes' powers are buttons. Beat the host at the end before it reaches the gate.</p>
    ${best < RUN.MAX_NIGHT ? `<div class="card defend alert"><div class="spread"><b class="serif" style="font-size:1.15rem">Night ${next}</b><span class="pill bad">${RUN.road(next).length - 1} rows</span></div>
      <div class="small muted" style="margin-top:4px">Expect ${road(next)}.</div>
      <div class="small" style="margin-top:4px;color:var(--gold)">${ms(next) || 'Gold, iron and shadow shards.'}</div>
      <button class="primary big" data-a="night" data-v="${next}">Take the road</button></div>` : '<div class="card">Every night held. Emberwake stands. Replay any night for more stars and materials.</div>'}
    <div class="card"><h2>What you march with</h2>
      <div class="small">Men: <b>${10 + 6 * (b.barracks || 0)}</b> to start${b.barracks ? `, ${Math.round(15 * b.barracks)}% tougher (barracks)` : ' (build barracks for more)'}. Gate: <b>${Math.round(100 * [1, 1.5, 2.1, 2.8][b.walls || 0])}</b>${b.walls ? ' (stone walls)' : ' (build walls to strengthen it)'}. ${(b.yard || 0) >= 2 ? 'Four boons to choose from (training yard).' : 'Three boons to choose from; a training yard at level 2 offers a fourth.'}</div>
      <div class="small muted" style="margin-top:4px">Your heroes' levels make every man fight harder, so training counts here too.</div>
      <h3>Hero powers</h3>${powers}<p class="muted small">The three heroes in your party bring their powers. Change who goes from Party, Line-up.</p>
      <button class="sm" data-a="board">Build barracks and walls</button></div>
    ${past.length ? `<div class="card"><h2>Nights held</h2><div class="list">${past.join('')}</div><p class="muted small">Three stars: hold, keep the gate untouched, and finish with at least four in ten of the most men you had. Replays pay less gold but still give iron and shards.</p></div>` : ''}`;
};

SCREENS.market = () => {
  const ranks = W.ARENA.map((rank, ri) => {
    const prevFinal = ri > 0 ? W.ARENA[ri - 1].bouts[W.ARENA[ri - 1].bouts.length - 1] : null;
    const open = !prevFinal || S.arena.won[prevFinal.id];
    const bouts = rank.bouts.map((b, bi) => {
      const won = S.arena.won[b.id], can = E.boutOpen(S, ri, bi);
      const foes = E.boutFoes(b).map(f => `${f.name || D.ENEMIES[f.t].name} Lv ${f.lvl}`).join(', ');
      const pz = b.prize, prize = [pz.gold ? pz.gold + ' gold' : '', pz.tome ? 'Tome of Insight' : '', pz.gear ? D.GEAR[pz.gear].name : '', pz.creature ? 'a rare creature' : '', pz.items ? Object.keys(pz.items).map(k => pz.items[k] + ' ' + D.ITEMS[k].name).join(', ') : ''].filter(Boolean).join(', ');
      return `<div class="bout ${won ? 'won' : ''} ${b.final ? 'final' : ''}" style="${can || won ? '' : 'opacity:.5'}"><div class="spread"><b>${b.name}</b>${won ? '<span class="pill good">Won</span>' : b.final ? '<span class="pill bad">Final</span>' : ''}</div>
        <div class="small muted">${b.desc}</div><div class="small" style="margin-top:4px">${foes}</div>
        <div class="small" style="color:var(--gold);margin-top:2px">${won ? 'Rematch pays gold' : 'Prize: ' + prize}</div>
        ${can ? `<button class="sm ${won ? '' : 'gold'}" style="margin-top:6px" data-a="bout" data-v="${b.id}">${won ? 'Rematch' : 'Fight'}</button>` : ''}</div>`;
    }).join('');
    return `<div class="card"><div class="spread"><h2 style="margin:0">${rank.name}</h2><span class="muted small">Suggested Lv ${rank.lvl}</span></div>
      ${open ? '' : `<p class="muted small">Win the ${W.ARENA[ri - 1].name} final to enter.</p>`}${bouts}</div>`;
  }).join('');
  return `<div class="topbar"><h1>Brightwater</h1><span class="goldtxt">${S.gold} g</span></div>
    <p class="muted">The pit master takes your names. Healers patch you up before every bout, and losing costs nothing but pride.</p>
    ${ranks}<button class="big" data-a="map">Back to the road</button>`;
};

// ---------- Actions ----------
// ---------- The lead's opening ----------
// Cart, ambush, the fire, a fight alone in the woods (the brand catches him), the walk, the gate, his name.
// S.flags.opening tracks where it got to, so Continue picks it back up.
const DEFAULT_NAME = 'Corin';
const STAGE_AT = { millroad: 2, tower: 3, kingsbridge_town: 4 };
const leadArt = n => ART['hero' + (n || S.heroStage || 1)] || ART.hero || {};
function cine(shots, opts) { return new Promise(r => { if (!window.CINE) { r(); return; } CINE.ambient(false); CINE.play(shots, r, opts); }); }
function openingShots() {
  const B = window.ART_BG || {}, A = window.ART || {}, a1 = leadArt(1);
  return [
    { bg: A.open_cart, from: [1.08, 0, 3], to: [1.22, 0, -2], fx: ['rain'], bars: true, tint: 'linear-gradient(180deg, rgba(0,10,30,.25), rgba(0,0,0,.35))',
      text: ['Three days out from the gaol at Kingsbridge.', 'Two guards. One prisoner.', 'A rope waiting at the end of the road.'], dur: 7600 },
    { bg: a1.eyes, from: [1.05, 0, 0], to: [1.15, 0, 0], fx: ['rain'], text: ['Whatever he had done, it was going to cost him his neck.'], dur: 5000 },
    { bg: A.open_ambush, from: [1.25, 0, -4], to: [1.05, 0, 3], fx: ['rain', 'fog'], fxo: { fog: '150,160,180' }, lightning: true,
      text: ['The lanterns went out one by one.'], dur: 5600 },
    { bg: A.open_wreck, bgFilter: 'brightness(.35) blur(3px)', from: [1.3, 0, 0], to: [1.4, 0, 0], fx: ['embers'], fxo: { density: 1.6 },
      tint: 'radial-gradient(ellipse at 50% 70%, rgba(255,80,20,.35), rgba(0,0,0,.6))',
      figs: a1.power ? [{ src: a1.power, x: 50, b: 14, h: 46, enter: 'up', glow: 'rgba(255,90,20,.7)' }] : [],
      text: ['Then the cage was burning.', 'And something in his wrist woke up screaming.'], flash: 'rgba(255,120,40,.95)', flashAt: 2400, shake: true, dur: 6200 },
    { bg: A.open_wreck, from: [1.05, 0, 2], to: [1.18, 0, -2], fx: ['rain', 'embers'], fxo: { density: .7 },
      text: ['Everyone else on that road was dead.', 'Something out in the trees was still hungry.'], dur: 6400 },
  ];
}
function walkShots() {
  const B = window.ART_BG || {}, A = window.ART || {}, a1 = leadArt(1);
  return [
    { bg: B.thornwood, bgFilter: 'brightness(.55) saturate(.8)', from: [1.15, 3, 0], to: [1.1, -3, 0], fx: ['fog'], fxo: { fog: '210,200,190', density: .8 },
      figs: a1.hurt ? [{ src: a1.hurt, x: 52, b: 10, h: 38, enter: 'fade' }] : [],
      text: ['The hounds burned.', 'He didn\'t stay to watch.'], dur: 5400 },
    { bg: B.thornwood, bgFilter: 'brightness(.4) blur(2px)', from: [1.3, 0, 0], to: [1.36, 0, 0], fx: ['rain'],
      text: ['Two days in the woods.', 'No food. No sleep.', 'No idea what he was now.'], dur: 6400 },
    { bg: A.open_gate, from: [1.05, 0, -3], to: [1.18, 0, 4], fx: ['fog'], fxo: { fog: '220,225,235', density: .6 },
      text: ['Then walls on a hill.', 'And someone standing in them.'], dur: 6200 },
    { bg: A.keep_ruined, from: [1.4, 0, 0], to: [1.12, 0, 0], fx: ['embers'], fxo: { density: .6 },
      title: 'EMBERWAKE', sub: 'Chapter One · The Hollow Tower', titleDelay: 700, dur: 5200 },
  ];
}
async function runOpening() {
  const f = S.flags;
  if (!f.opening) { AU.play('dread'); await cine(openingShots()); f.opening = 'fight'; save(); }
  if (f.opening === 'fight') { openingFight(); return; }
  arrival();
}
function openingFight() {
  go('keep');
  startBattle([{ t: 'hound', lvl: 1 }, { t: 'hound', lvl: 1 }], { area: 'thornwood', story: true, flare: true,
    custom: async () => {
      E.healParty(S); S.flags.opening = 'walked'; save();
      AU.play('sad'); await cine(walkShots());
      arrival();
    } });
  setTimeout(() => banner('Alone. Two of them. Run or fight.'), 400);
}
// When he's nearly dead (or dead), the brand answers: a burst of fire that ends the fight.
async function flareCheck() {
  if (!ctx || !ctx.flare || ctx.flared || !B) return;
  const L = B.heroes.find(h => h.id === 'hero');
  if (!L || L.hp > L.maxHp * 0.35) return;
  ctx.flared = true;
  L.hp = Math.max(1, L.hp); B.over = false; B.won = false;
  refreshUnits(); drawBars();
  const a1 = leadArt(1);
  await cine([{ bg: (window.ART_BG || {}).thornwood, bgFilter: 'brightness(.22) blur(2px)', from: [1.3, 0, 0], to: [1.45, 0, 0], fx: ['embers'], fxo: { density: 1.8 },
    tint: 'radial-gradient(ellipse at 50% 60%, rgba(255,70,10,.4), rgba(0,0,0,.7))',
    figs: a1.power ? [{ src: a1.power, x: 50, b: 13, h: 50, enter: 'up', glow: 'rgba(255,90,20,.8)' }] : [],
    text: ['Not like this.', 'Not in the mud.'], flash: 'rgba(255,130,40,.95)', flashAt: 2300, shake: true, dur: 4400 }], { noSkip: true });
  const lu = unitEl(L);
  shakeField(true);
  for (const e of B.enemies.filter(x => x.hp > 0)) {
    const eu = unitEl(e);
    if (FX && lu && eu) { try { FX.bolt(lu, eu, 'fire', 0.4); } catch (err) { /* effects only */ } }
    await T(260);
    e.hp = 0;
    if (eu) { eu.classList.add('dying'); if (FX) FX.puff(eu, 'death'); }
    floatText(e, 'BURNED', 'label');
  }
  await T(700);
  refreshUnits(); drawBars();
  B.over = true; B.won = true;
}
function arrival() {
  S.flags.opening = 'gate'; save();
  go('keep'); AU.play('keep');
  sceneBgOverride = (window.ART || {}).open_gate;
  scene('lead_gate', () => askName(() => {
    sceneBgOverride = (window.ART || {}).keep_ruined;
    scene('lead_irons', () => scene('lead_settle', () => {
      for (const id of D.KEEP_THREE) E.recruit(S, id, Math.max(1, S.heroes.hero.lvl));
      E.restParty(S);
      S.flags.arrived = true; S.flags.seen.intro = true; delete S.flags.opening; save();
      scene('lead_morning', () => { sceneBgOverride = null; go('keep'); toast('Check the Noticeboard to see what you can unlock.', 3200); });
    }));
  }));
}
function askName(done) {
  const o = overlay(`<div class="sheet namesheet" style="text-align:center">
    <h2>"Have you got a name?"</h2>
    <p class="muted">He's never said it out loud to anyone who mattered. What does he tell them?</p>
    <input id="leadname" class="namebox" maxlength="16" value="${esc(S.heroName || DEFAULT_NAME)}" autocomplete="off" autocapitalize="words" spellcheck="false">
    <button class="primary big" data-a="nameOk">That's my name</button></div>`, 'center');
  const inp = o.querySelector('#leadname');
  setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { /* phones may refuse */ } }, 200);
  ACT.nameOk = () => {
    let v = (inp.value || '').replace(/[^A-Za-z' -]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!v) v = DEFAULT_NAME;
    S.heroName = v.charAt(0).toUpperCase() + v.slice(1);
    applyLead(); save(); closeOverlay(); done();
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') ACT.nameOk(); });
}
// The brand wakes further: what it did, what it cost, the face he has now.
function stageUpWhenFree() {
  if (!S || !S.flags.stagePending) return;
  if (document.getElementById('ov') || document.getElementById('battle') || document.getElementById('cine')) { setTimeout(stageUpWhenFree, 1500); return; }
  const target = S.flags.stagePending; delete S.flags.stagePending;
  const from = S.heroStage || 1;
  if (from >= target) { save(); return; }
  const before = leadArt(from), ageWas = E.STAGE_AGE[from - 1];
  E.stageUp(S); save();
  const n = S.heroStage, after = leadArt(n), age = E.STAGE_AGE[n - 1], words = (window.LEAD_TEXT && LEAD_TEXT.stage[n]) || [];
  AU.play('dread');
  cine([
    { bg: (window.ART_BG || {}).tower, bgFilter: 'brightness(.2) blur(3px)', from: [1.3, 0, 0], to: [1.4, 0, 0], fx: ['embers'], fxo: { density: 1.5 },
      tint: 'radial-gradient(ellipse at 50% 60%, rgba(255,70,10,.35), rgba(0,0,0,.7))',
      figs: before.power ? [{ src: before.power, x: 50, b: 12, h: 50, enter: 'up', glow: 'rgba(255,90,20,.8)' }] : [],
      text: words, flash: 'rgba(255,130,40,.9)', flashAt: 2600, shake: true, dur: 5600 },
    { bg: after.eyes, from: [1.04, 0, 0], to: [1.14, 0, 0], fx: ['embers'], fxo: { density: .5 }, text: [`He was ${ageWas} this morning.`], dur: 4200 },
    { bg: (window.ART_BG || {}).thornwood, bgFilter: 'brightness(.25) blur(4px)', from: [1.2, 0, 0], to: [1.25, 0, 0],
      figs: after.portrait ? [{ src: after.portrait, x: 50, b: 22, h: 52, enter: 'fade', soft: true }] : [],
      text: [`${leadName()} is ${age} now.`], dur: 5000 },
  ]).then(() => { applyLead(); AU.play('keep'); render(); toast('The Brand wakes further. New ranks are open on its talent tree.', 3600); });
}
ACT.rewatch = async () => { AU.play('dread'); await cine(openingShots()); await cine(walkShots()); AU.play('keep'); render(); };
ACT.newGame = () => {
  if (load() && !confirm('Start a new game? Your current save will be replaced.')) return;
  ACT.newGo();
};
ACT.newGo = () => {
  closeOverlay();
  S = E.newGame(); applyLead(); save();
  setTimeout(runOpening, 400);
};
function boot(obj) {
  S = E.migrate(obj);
  AU.set({ music: S.opts && S.opts.music !== false, sfx: S.opts && S.opts.sfx !== false });
  if (!S.opts) S.opts = { speed: 1 };
  // first-version war saves: named squads become companies. Never let a failed upgrade stop the game loading.
  if (S.war && WAR) { try { WAR.upgrade(S); } catch (e) { console.error(e); } }
  E.clampParty(S); if (S.roster.includes('hero')) E.enforceRefusals(S); E.c4GearAll(S); applyLead(); save();
}
ACT.continue = () => {
  const old = load();
  const wasV1 = old && (!old.v || old.v < 2);
  boot(old);
  if (S.roster.includes('hero') && !S.flags.arrived) { runOpening(); return; }
  go('keep');
  if (wasV1) overlay(`<div class="sheet"><h2>Emberwake has changed</h2><p>Areas are now maps you explore, there are people to recruit, creatures to tame, Ember Surge and a noticeboard of things to unlock.</p>
    <p class="muted small">Your heroes, levels, gear, gold and cleared areas are kept. Maps start fresh, so there's treasure to find even in places you've cleared.</p>
    <button class="primary big" data-a="closeOv">Let's see</button></div>`, 'center');
};
ACT.keep = () => go('keep');
ACT.raid = () => startRaid();
ACT.defend = () => go('defend');
ACT.night = v => {
  const n = +v;
  if (stopScene) { stopScene(); stopScene = null; }
  AU.play('siege');
  RUN.play(S, n, {}, r => { AU.play('keep'); siegeOver(r); });
};
function siegeOver(r) {
  if (r.result === 'retreat') { go('defend'); return; }
  if (r.result === 'lost') {
    save(); go('defend');
    overlay(`<div class="sheet" style="text-align:center"><h2>The road is lost</h2><p>The Hollow break through. The survivors drive them off at dawn with pitchforks and fire, but it was close.</p>
      <p class="muted">Nothing is lost. Pick your gates more carefully, level up your heroes and build the barracks and walls, then try Night ${r.n} again.</p>
      <button class="primary big" data-a="closeOv">Back</button></div>`, 'center');
    return;
  }
  const out = RUN.reward(S, E, r.n, r.stars);
  save(); go('defend');
  overlay(`<div class="sheet" style="text-align:center"><h2>Dawn! Night ${r.n} held</h2>
    <div class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
    <p class="muted small">${r.kills} Hollow fell. ${r.lost ? r.lost + ' of your men fell.' : 'Not one man lost.'} ${r.stars < 3 ? 'For three stars keep the gate untouched and finish with at least four in ten of the most men you had.' : ''}</p>
    <p><b class="goldtxt">${out.got.join(', ')}</b></p>${out.text ? `<p>${out.text}</p>` : ''}
    <button class="primary big" data-a="siegeDone">Continue</button></div>`, 'center');
  ACT.siegeDone = () => {
    closeOverlay();
    const after = () => { if (out.gearUid) equipPrompt(E.gearOf(S, out.gearUid)); };
    if (r.n === 1 && out.first) scene('siege1_won', () => { go('keep'); after(); });
    else after();
  };
}
ACT.market = () => {
  if (!S.flags.seen.arena_intro) scene('arena_intro', () => go('market'));
  else go('market');
};
ACT.bout = id => {
  const b = E.findBout(id);
  E.healParty(S);
  startBattle(E.boutFoes(b), { area: 'arena', boss: true, arena: id });
};
ACT.map = () => go('map');
ACT.board = () => go('board');
ACT.yard = () => go('yard');
ACT.creatures = () => go('creatures', { from: view.name === 'creatures' ? view.from : view.name, fromId: view.id, fromTab: view.tab });
ACT.rest = () => {
  E.restParty(S);
  if (window.FARM) FARM.night(S);
  if (!warOn()) { toast('The party rests. Everyone is back to full, and foraging spots have grown back.'); render(); return; }
  const rep = WAR.day(S);
  // Generals and the wounded can't fight in the party.
  save();
  dayReport(rep, () => { if (rep.siege) warSiege(rep); else render(); });
};
ACT.party = () => go('party', { hero: S.party[0], tab: 'stats', from: view.name === 'party' ? view.from : view.name, fromId: view.id });
ACT.bag = () => go('bag', { from: view.name, fromId: view.id });
ACT.back = () => {
  if (view.from === 'area') go('area', { id: view.fromId });
  else if (view.from === 'party') go('party', { hero: S.party[0], tab: view.fromTab || 'lineup', from: 'keep' });
  else go(view.from || 'keep');
};
ACT.shop = () => go('shop', { tab: 'buy' });
ACT.forge = () => go('forge');
// The farm behind the keep (farm.js): opens after the Mill Road.
ACT.farm = () => {
  const A = window.ART || {};
  FARM.show(S, { bg: miniBg(), face: A.npc_tilly || null,
    save, partyLvl: () => E.partyLevel(S),
    pay: r => {
      const out = [];
      if (r.crate) { const g = E.rollLoot(S, E.partyLevel(S), 0.25); if (g) out.push('The carter left a crate: ' + gearLabel(g)); }
      if (r.tome) { for (const h of S.roster) S.heroes[h].points += 1; out.push('Tucked under the seat: a Tome of Insight (+1 talent point each)'); }
      return out.join('<br>');
    },
    // the keep wagon: farm coins turned into something for the party
    supply: id => {
      const L = E.partyLevel(S);
      if (id === 'gold') { const g = Math.round(250 * (1 + L / 12)); S.gold += g; return 'The wagon brings back ' + g + ' gold.'; }
      if (id === 'mats') {
        const got = { ore: 3 }, pool = D.AREAS.filter(a => a.mat && (S.areas[a.id] || {}).cleared).map(a => a.mat), m = pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'pelt';
        got[m] = (got[m] || 0) + 2; if (E.ch1Done(S)) got.starsteel = 1; if (S.flags.chapter2_done) got.emberglass = 1;
        const out = []; for (const k in got) { S.mats[k] = (S.mats[k] || 0) + got[k]; out.push(got[k] + ' ' + D.MATS[k].name); }
        return 'Forge supplies for Bram: ' + out.join(', ') + '.';
      }
      if (id === 'crate') { const g = E.rollLoot(S, L, 0.3); return g ? 'A crate of gear: ' + gearLabel(g) : 'The crate was full of straw. Sorry.'; }
      if (id === 'tome') { for (const h of S.roster) S.heroes[h].points += 1; return 'A Tome of Insight: +1 talent point for everyone.'; }
      return '';
    },
    onDone: () => { save(); render(); } });
};

ACT.settings = () => go('settings');
ACT.phero = v => { view.hero = v; view.slot = null; render(); };
ACT.ptab = v => { view.tab = v; view.slot = null; if (!view.hero) view.hero = S.party[0]; render(); };
ACT.stab = v => { view.tab = v; render(); };
ACT.learn = v => {
  if (E.learnTalent(S, view.hero, v)) {
    const h = S.heroes[view.hero], r = h.talents[v], rk = E.treeRanks(h, v)[r - 1];
    toast(`${heroName(view.hero)} learned ${rk.skill ? D.SKILLS[rk.skill].name : rk.text}`);
    if (r === D.COMBO_RANK) { for (const c of E.combosOf(h, S).filter(c => c.trees.includes(v))) setTimeout(() => toast(`${c.trees.length > 2 ? 'Trinity' : 'Combo'} art! ${heroName(view.hero)} can now use <b>${D.SKILLS[c.skill].name}</b>.`, 3200), 900);
      if (E.grandOpen(S) && Object.keys(h.talents).filter(t => (h.talents[t] || 0) >= D.COMBO_RANK).length === D.GRAND.trees) setTimeout(() => toast(`Four trees mastered to rank ${D.COMBO_RANK}! ${heroName(view.hero)} learns <b>the Fourfold Art</b>.`, 3600), 1800); }
    if (r === D.ADEPT_RANK && D.GRANDMASTERY[v]) setTimeout(() => toast(`<b>Adept</b>: ${D.TREES[v].name} moves are 12% stronger for ${heroName(view.hero)}.`, 3000), 600);
    if ((r === D.GM_RANK || (r === 6 && !D.TREES[v].paths)) && E.grandmasteries(h).includes(v)) setTimeout(() => toast(`<b>Grandmastery: ${D.GRANDMASTERY[v].name}!</b> ${D.GRANDMASTERY[v].desc}`, 4200), 600);
    if (r === 6) for (const c of E.combosOf(h, S).filter(c => c.trees.includes(v) && E.comboTier(h, c.skill) === 2)) setTimeout(() => toast(`<b>${D.SKILLS[c.skill].name} II</b>: the combo grows stronger.`, 3000), 1200);
    if (r === 6) setTimeout(() => toast(`${D.TREES[v].name} mastered. Choose the path it takes.`, 3200), 900);
    view.open = v; render();
  }
};
ACT.slot = v => { view.slot = v || null; render(); };
ACT.equip = v => { E.equip(S, view.hero, view.slot, v === 'none' ? null : +v); view.slot = null; render(); };
ACT.swapIn = v => {
  if (E.refuses(S, v)) { toast(`${heroName(v)} won't fight beside ${esc(leadName())}. Make it right from the keep first.`, 3200); return; }
  overlay(`<div class="sheet"><h2>Bring in ${heroName(v)} for</h2>${S.party.filter(id => !D.HEROES[id].lead).map(id => `<button class="big" data-a="swapDo" data-v="${v}:${id}">${heroName(id)}</button>`).join('')}<button class="link" data-a="closeOv">Cancel</button></div>`);
};
ACT.swapOut = v => {
  const bench = S.roster.filter(id => !S.party.includes(id) && !E.refuses(S, id));
  overlay(`<div class="sheet"><h2>Swap ${heroName(v)} for</h2>${bench.map(id => `<button class="big" data-a="swapDo" data-v="${id}:${v}">${heroName(id)}</button>`).join('')}<button class="link" data-a="closeOv">Cancel</button></div>`);
};
ACT.swapDo = v => {
  const [inn, out] = v.split(':');
  S.party = S.party.map(id => id === out ? inn : id);
  closeOverlay(); toast(`${heroName(inn)} is in, ${heroName(out)} sits out.`); render();
};
ACT.companion = v => { S.companion = +v; toast(E.creatureName(E.creatureOf(S, +v)) + ' comes with you.'); render(); };
ACT.stance = v => { const [cid, s] = v.split(':'); E.creatureOf(S, +cid).stance = s; render(); };
ACT.release = v => {
  const c = E.creatureOf(S, +v), pot = E.potential(c);
  overlay(`<div class="sheet" style="text-align:center"><h2>Release ${esc(E.creatureName(c))}?</h2>${img(E.creatureSprite(c), 4)}
    <p>Level ${c.lvl} · Potential ${stars(pot.stars)}</p><p class="muted small">It goes back to the wild. This can't be undone.</p>
    <button class="primary big" data-a="releaseGo" data-v="${c.cid}">Release</button><button class="big" data-a="closeOv">Keep it</button></div>`, 'center');
};
ACT.releaseGo = v => {
  const c = E.creatureOf(S, +v);
  closeOverlay();
  if (!c) return;
  S.creatures = S.creatures.filter(x => x !== c);
  if (S.companion === c.cid) S.companion = S.creatures[0] ? S.creatures[0].cid : null;
  toast(`${E.creatureName(c)} runs off into the trees.`);
  save();
  if (ACT.afterRoom) { const f = ACT.afterRoom; if (S.creatures.length <= E.capacity(S)) { ACT.afterRoom = null; f(); } else makeRoom(f); return; }
  render();
};
ACT.kennelUp = () => { if (E.build(S, 'kennels')) { toast(`Kennels expanded: room for ${E.capacity(S)}.`); save(); render(); } };
// Over capacity after a tame: pick who goes, new arrival included. The suggested ones are marked.
function makeRoom(then) {
  ACT.afterRoom = then;
  const advice = E.releaseAdvice(S), cap = E.capacity(S);
  overlay(`<div class="sheet levelup"><h2>The kennels are full</h2><p class="muted">${S.creatures.length} creatures, room for ${cap}. Let one go.</p>
    ${S.creatures.slice().sort((a, b) => (advice[b.cid] ? 1 : 0) - (advice[a.cid] ? 1 : 0) || E.potential(a).score - E.potential(b).score).map(c => {
      const pot = E.potential(c), isNew = c === S.creatures[S.creatures.length - 1];
      return `<div class="lvcard ${advice[c.cid] ? 'advise' : ''}"><div class="spread"><div class="row">${img(E.creatureSprite(c), 3)}<div><b>${esc(E.creatureName(c))}</b>${isNew ? ' <span class="pill good">New</span>' : ''}${S.companion === c.cid ? ' <span class="pill">With you</span>' : ''}
        <div class="small">Lv ${c.lvl} · ${stars(pot.stars)}</div></div></div>
        <button class="sm ${advice[c.cid] ? 'bad' : ''}" data-a="releaseGo" data-v="${c.cid}" ${S.companion === c.cid ? 'disabled' : ''}>Release</button></div>
        ${advice[c.cid] ? `<div class="small advice">${advice[c.cid]}</div>` : ''}</div>`;
    }).join('')}
    ${E.buildCost(S, 'kennels') && E.canAfford(S, E.buildCost(S, 'kennels')) && S.buildings.kennels ? `<button class="big gold" data-a="roomUp">Expand the kennels instead (${costText(E.buildCost(S, 'kennels'))})</button>` : ''}</div>`, 'center');
}
ACT.roomUp = () => { E.build(S, 'kennels'); save(); closeOverlay(); toast(`Kennels expanded: room for ${E.capacity(S)}.`); const f = ACT.afterRoom; ACT.afterRoom = null; if (S.creatures.length > E.capacity(S)) makeRoom(f); else f(); };
ACT.build = b => {
  if (E.build(S, b)) { toast(`${W.BUILDINGS[b].name} built. ${W.BUILDINGS[b].levels[S.buildings[b] - 1].text}`, 3200); render(); }
};
ACT.spar = id => {
  const r = E.spar(S, id);
  if (r) { toast(`${heroName(id)} spars. +${r.xp} XP${r.levels ? ` · <b style="color:var(--gold)">Level ${S.heroes[id].lvl}!</b>` : ''}`); render(); }
};
ACT.buy = k => {
  const it = D.ITEMS[k];
  if (S.gold < it.price) return;
  S.gold -= it.price; S.bag[k] = (S.bag[k] || 0) + 1; render();
};
ACT.buyGear = k => {
  const g = D.GEAR[k];
  if (S.gold < g.price) return;
  S.gold -= g.price;
  const inst = E.addGear(S, k);
  render();
  equipPrompt(inst);
};
function equipPrompt(inst) {
  if (!inst) return;
  const slot = D.GEAR[inst.id].slot;
  if (slot === 'beast') { beastPicker(inst); return; }
  overlay(`<div class="sheet"><h2>${gearLabel(inst)}</h2><p class="muted small">${gearDesc(inst)}</p><p>Who should use it?</p>
    ${S.roster.filter(id => E.canWear(S, id, inst)).map(id => `<div class="spread" style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="grow"><b>${heroName(id)}</b><div class="small">${deltaFor(id, slot, inst.uid)}</div></div>
      <button class="sm gold" data-a="equipOn" data-v="${id}:${inst.uid}">Equip</button></div>`).join('')}
    <button class="big" data-a="closeOv">Keep it in the bag</button></div>`);
}
ACT.equipOn = v => {
  const [id, uid] = v.split(':');
  E.equip(S, id, D.GEAR[E.gearOf(S, +uid).id].slot, +uid);
  closeOverlay(); toast(`${heroName(id)} equips it.`); render();
};
ACT.closeOv = () => closeOverlay();
ACT.sell = v => {
  const g = E.gearOf(S, +v);
  if (!g || E.equippedBy(S, g.uid) || E.beastOwner(S, g.uid)) return;
  S.gold += E.sellPrice(g);
  S.gear = S.gear.filter(x => x !== g);
  render();
};
// The keep's own painting as it stands now, for the forge.
function miniBg() { const A = window.ART || {}, m = /url\('([^']+)'\)/.exec(keepArt()); return m ? m[1] : (A.keep_ruined || backdropFor()); }
ACT.forgeSelf = v => {
  const g = E.gearOf(S, +v);
  if (!g || !E.canForge(S, g) || !window.MINI) return;
  const tempered = (g.temper || 0) >= E.TEMPER_MAX;
  MINI.forge({ name: E.gearName(g), plus: g.plus, mild: !!S.opts.mild, bg: miniBg(), face: (window.ART.bram || {}).portrait,
    reward: gr => gr === 'master' ? (tempered ? 'Already tempered three times. Half the materials back.' : `Tempered ✦ (+5% to its stats) and half the materials back.`) : gr === 'fine' ? 'Half the materials back.' : gr === 'rough' ? 'It takes. No bonus.' : 'It takes. Just. Bram pretends not to look.',
    onDone: gr => {
      const r = E.forgeWork(S, +v, gr);
      if (r) { save(); toast(`Forged ${E.gearName(g)}${r.tempered ? ' <b>✦ tempered</b>' : ''}${r.back.length ? '. Back: ' + r.back.join(', ') : ''}`, 3500); if (gr === 'master') AU.sfx('level'); }
      render();
    } });
};
ACT.forgeIt = v => { if (E.forge(S, +v)) { toast('Forged ' + E.gearName(E.gearOf(S, +v))); render(); } };
ACT.useItem = k => {
  const it = D.ITEMS[k];
  if (it.partyHeal) { if (E.fieldItem(S, k)) { toast('Everyone eats. HP and MP restored.'); render(); } return; }
  pickHero(`Use ${it.name} on`, id => {
    if (E.fieldItem(S, k, id)) { toast(`${it.name} used on ${heroName(id)}`); render(); }
    else toast('That wouldn\'t do anything.');
  }, it.revive);
};
ACT.castField = v => {
  const [caster, s] = v.split(':'), sk = D.SKILLS[s];
  const run = target => { if (E.fieldHeal(S, caster, s, target)) { toast(`${sk.name} cast`); render(); } else toast('Not now. Not enough MP, or nobody needs it.'); };
  if (sk.target === 'ally' || sk.target === 'deadAlly') pickHero(`${sk.name} on`, run, sk.target === 'deadAlly');
  else run(caster);
};
function pickHero(title, cb, dead) {
  overlay(`<div class="sheet"><h2>${title}</h2>${S.roster.map(id => {
    const h = S.heroes[id], st = E.heroStats(S, id);
    return `<button class="big" data-a="pickHero" data-v="${id}" ${dead ? (h.hp > 0 ? 'disabled' : '') : (h.hp <= 0 ? 'disabled' : '')}>${heroName(id)} · HP ${h.hp}/${st.maxHp} · MP ${h.mp}/${st.maxMp}</button>`;
  }).join('')}<button class="link" data-a="closeOv">Cancel</button></div>`);
  ACT.pickHero = id => { closeOverlay(); cb(id); };
}
ACT.evolveSkill = v => {
  const [skill, k] = v.split(':'), id = view.hero, opt = D.SKILL_EVO[skill][+k];
  overlay(`<div class="sheet" style="text-align:center"><h2>Evolve ${D.SKILLS[skill].name}?</h2><p><b style="color:var(--gold)">${opt.name}</b>: ${opt.desc}</p>
    <p class="muted small">This can't be undone. The other choice will be gone for ${heroName(id)}.</p>
    <button class="primary big" data-a="evolveGo" data-v="${v}">Evolve</button><button class="big" data-a="closeOv">Not yet</button></div>`, 'center');
};
ACT.choosePath = v => {
  const [tk, k] = v.split(':'), pp = D.TREES[tk].paths[+k];
  overlay(`<div class="sheet" style="text-align:center"><h2>The path of the ${pp.name}?</h2><p>${pp.desc}</p>
    <div style="text-align:left">${pp.ranks.map((rk, i) => `<div class="rank">${i + 7}. ${rk.skill ? `<b>${D.SKILLS[rk.skill].name}</b> <span class="muted">${D.SKILLS[rk.skill].desc}</span>` : rk.text} <span class="muted small">(Lv ${D.PATH_REQ[i]})</span></div>`).join('')}</div>
    <p class="muted small">This can't be undone. The other path will be gone for ${heroName(view.hero)}.</p>
    <button class="primary big" data-a="pathGo" data-v="${v}">Choose ${pp.name}</button><button class="big" data-a="closeOv">Not yet</button></div>`, 'center');
};
ACT.pathGo = v => {
  const [tk, k] = v.split(':');
  closeOverlay();
  if (E.choosePath(S, view.hero, tk, +k)) { AU.sfx('level'); toast(`${heroName(view.hero)} walks the path of the <b>${D.TREES[tk].paths[+k].name}</b>.`, 3000); }
  view.open = tk; render();
};
ACT.evolveGo = v => {
  const [skill, k] = v.split(':'), opt = E.evolveSkill(S, view.hero, skill, +k);
  closeOverlay();
  if (opt) { AU.sfx('level'); toast(`${D.SKILLS[skill].name} evolved into <b>${opt.name}</b>!`, 3000); }
  render();
};
ACT.music = () => { S.opts.music = S.opts.music === false; AU.set({ music: S.opts.music }); render(); };
ACT.sfx = () => { S.opts.sfx = S.opts.sfx === false; AU.set({ sfx: S.opts.sfx }); render(); };
ACT.turnPref = v => { const [k, on] = v.split(':'); CINE.setTurnPref(k, on === '1'); render(); };
// The battle screen's own switch: turn this fight (and later ones) sideways or back upright, right now.
ACT.bTurn = async () => { const on = !CINE.turnPrefs().battle; CINE.setTurnPref('battle', on); const ok = await CINE.applyOrient(); drawCmd();
  toast(ok ? `Battles ${on ? 'sideways' : 'upright'} from now on. Change it here or in Settings.` : 'Your phone won\'t let the game turn the screen. Turn the phone yourself.', 3000); };
ACT.speed = v => { S.opts.speed = +v; render(); };
ACT.hardOpt = v => { S.opts.hard = v === '1'; save(); render(); };
ACT.mildOpt = () => { S.opts.mild = !S.opts.mild; save(); render(); };
ACT.shakeOpt = () => { S.opts.shake = S.opts.shake === false; render(); };

// Save files
const saveCode = () => 'EMBER1.' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function parseCode(t) {
  const m = String(t || '').match(/EMBER1\.([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try { const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return o.heroes && o.areas ? o : null; } catch (e) { return null; }
}
ACT.exportSave = async () => {
  const d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const name = `emberwake-save-${stamp}.txt`, text = saveCode();
  const file = new File([text], name, { type: 'text/plain' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Emberwake save' }); toast('Backup sent.'); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('Backup file saved to your downloads.');
};
ACT.importFile = () => {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.txt,text/plain';
  inp.onchange = () => {
    const f = inp.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const obj = parseCode(r.result);
      if (!obj) { toast('That file isn\'t an Emberwake save.'); return; }
      if (S && !confirm('Replace the game on this phone with this backup?')) return;
      boot(obj); toast('Save loaded.'); go('keep');
    };
    r.readAsText(f);
  };
  inp.click();
};
ACT.importOpen = () => overlay(`<div class="sheet"><h2>Paste a save code</h2><p class="muted small">Paste a code that starts EMBER1. This replaces the game on this phone.</p>
  <textarea id="imp"></textarea><button class="primary big" data-a="importGo">Load it</button><button class="link" data-a="closeOv">Cancel</button></div>`);
ACT.importGo = () => {
  const obj = parseCode(document.getElementById('imp').value);
  if (!obj) { toast('That code didn\'t work. Check you copied all of it, or use a backup file.'); return; }
  boot(obj); closeOverlay(); toast('Save loaded.'); go('keep');
};
ACT.wipe = () => {
  if (!confirm('Wipe this save and start again? This can\'t be undone unless you have a backup file.')) return;
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  S = null; go('title');
};

// ---------- Exploring ----------
ACT.enter = id => {
  const st = E.mapState(S, id);
  const open = () => { if (!rivalMeet(id)) go('area', { id, msg: null }); };
  if (!S.flags.seen[id + '_in']) scene(id + '_in', open); else open();
  void st;
};
function areaMsg(msg) { view.msg = msg; render(); }
ACT.node = nid => {
  const id = view.id, block = E.moveBlock(S, id, nid);
  if (block) { if (nid !== E.mapState(S, id).at) toast(block); return; }
  const r = E.move(S, id, nid);
  view.msg = null; render();
  if (r.ambush) startBattle(r.ambush, { area: id, ambush: true, after: arrive });
  else arrive();
};
function arrive() {
  const id0 = view.id, st0 = E.mapState(S, id0), n0 = E.node(id0, st0.at);
  // A locked strongroom: Dace picks it with you, or it jams until the next rest at the keep.
  if (n0 && n0.t === 'treasure' && n0.need === 'lock' && !st0.done[n0.id] && window.MINI) {
    if (st0.used[n0.id] === 'jam') { areaMsg('The lock is still jammed from last time. Rest at the keep and it will have forgotten what you did to it.'); return; }
    MINI.lock({ name: n0.name, pins: E.lockPins(id0), picks: 3, mild: !!S.opts.mild, bg: backdropFor(), face: (window.ART.dace || {}).portrait,
      reward: (won, clean) => won ? (clean ? 'Not a scratch on it. Dace pockets a little extra for the craftsmanship, and hands it to you.' : 'Open.') : 'Jammed solid. Rest at the keep and try again.',
      onDone: (won, clean) => {
        if (!won) { st0.used[n0.id] = 'jam'; save(); areaMsg('The lock jammed. Rest at the keep and try again.'); return; }
        const r = arriveNow();
        if (clean) { const b = 20 + 6 * E.partyLevel(S); S.gold += b; save(); toast(`Clean pick: +${b} gold`); }
        return r;
      } });
    return;
  }
  arriveNow();
}
function arriveNow() {
  const id = view.id, a = E.arrive(S, id), st = E.mapState(S, id);
  switch (a.type) {
    case 'fight':
      if (a.node === 'w13' && S.flags.wren_banished && !S.flags.wren_fate) {
        scene('wren_hollow', () => startBattle([{ t: 'hwren', lvl: 11 }, { t: 'soldier', lvl: 10 }], { area: id, boss: true, story: true, onWin: () => {
          E.winNode(S, id, 'w13');
          const saved = S.roster.includes('morwen');
          S.flags.wren_fate = saved ? 'saved' : 'dead';
          if (saved) E.rejoinHero(S, 'wren');
          save();
          scene(saved ? 'wren_saved' : 'wren_dies', () => { go('area', { id, msg: null }); afterStair(); });
        } }));
        return;
      }
      startBattle(a.enemies, { area: id, node: a.node }); return;
    case 'treasure':
      areaMsg(`Found <b class="goldtxt">${a.got.join(', ')}</b>.`);
      if (a.gearUid) setTimeout(() => equipPrompt(E.gearOf(S, a.gearUid)), 50);
      return;
    case 'gather': areaMsg(`Gathered <b>${a.got.join(', ')}</b>. It grows back after you rest at the keep.`); return;
    case 'camp': {
      const msg = a.healed ? `You make camp for a while. <span class="up">Everyone recovers ${Math.round(E.CAMP_HEAL * (E.hard(S) ? 0.6 : 1) * 100)}% HP and MP.</span>` : 'You\'ve already rested here. Rest at the keep and it will help again.';
      areaMsg(msg);
      if (a.healed && leadHere()) { const d = {}; for (const id of S.party) if (id !== 'hero' && E.trust(S, id) < 70) d[id] = 2; E.addTrust(S, d); }
      if (a.talk) scene(a.talk, () => { render(); campSheet(a.healed); });
      else campSheet(a.healed);
      return;
    }
    case 'event': runEvent(); return;
    case 'quest': ACT.talk(); return;
    case 'boss': areaMsg(`${D.ENEMIES[E.area(id).boss[0].t].name} is here. Rest first if you need to. The keep is free.`); return;
    default: areaMsg(a.note || null); void st;
  }
}
function runEvent() {
  const id = view.id, st = E.mapState(S, id), n = E.node(id, st.at), ev = W.EVENTS[n.ev];
  scenes([], () => {});
  let i = 0;
  const o = overlay('', 'scene');
  const show = () => {
    if (i < ev.lines.length) {
      const [who, text] = ev.lines[i], hero = D.HEROES[who];
      o.innerHTML = `<div class="dialog">${hero ? `<div class="who">${img(hero.sprite, 3)}${hero.name}</div>` : ''}<div class="text ${hero ? '' : 'narr'}">${esc(text)}</div><div class="next">tap</div></div>`;
      o.onclick = () => { i++; show(); };
      return;
    }
    o.onclick = null;
    o.innerHTML = `<div class="dialog"><div class="text narr" style="margin-bottom:10px">What do you do?</div>
      ${ev.choices.map((c, k) => `<button class="big" data-a="choose" data-v="${k}">${c.label}</button>`).join('')}</div>`;
  };
  ACT.choose = k => {
    const text = E.eventChoice(S, id, n.id, +k);
    closeOverlay();
    areaMsg(esc(text || ''));
  };
  show();
}
ACT.eventGo = () => runEvent();
ACT.talk = () => {
  const id = view.id, n = E.node(id, E.mapState(S, id).at);
  const before = S.roster.length;
  const key = E.quest(S, n.q);
  save();
  scene(key, () => {
    render();
    if (S.roster.length > before) joinCard(S.roster[S.roster.length - 1]);
  });
};
const JOIN = {
  hesk: ['She brings a wolf cub that fights beside the party. In battle Hesk can <b>Tame</b> wounded beasts.', 'New on the noticeboard: kennels.'],
  dace: ['He can <b>Steal</b> in battle and pick locks. Take him back to the locked lodge in Thornwood and the toll house on the road.', ''],
  aldric: ['A wall in armour with holy steel. <b>Stand Fast</b> draws enemy attacks for free, and once his Oath tree is trained he refuses to fall. He opens <b>oathbound doors</b>: one in these hills, one in the tower.', 'His siege power, Oath of Iron, halves damage to every defender.'],
  morwen: ['Curses, drains and <b>Mire</b>, which slows every enemy at once. She sees <b>hidden paths</b>: one in this fen, one in the tower.', 'Her siege power, Mire, bogs down a whole crowd.'],
};
function joinCard(id) {
  const j = JOIN[id] || ['', ''];
  overlay(`<div class="sheet" style="text-align:center">${img(D.HEROES[id].sprite, 4)}<h2 style="margin-top:8px">${heroName(id)} joins!</h2>
    <p>${j[0]}</p><p class="muted small">${j[1]} Swap people in and out from Party, Line-up.</p>
    <button class="primary big" data-a="closeOv">Brilliant</button></div>`, 'center');
}
ACT.train = () => {
  const id = view.id, n = E.node(id, E.mapState(S, id).at);
  startBattle(E.randomFight(S, id, n), { area: id });
};
ACT.hunt = () => {
  const id = view.id, n = E.node(id, E.mapState(S, id).at), lvl = E.nodeLevel(S, id, n);
  const k = 1 + Math.floor(Math.random() * 2);
  const specs = [];
  for (let i = 0; i < k; i++) specs.push({ t: n.hunt[Math.floor(Math.random() * n.hunt.length)], lvl });
  startBattle(specs, { area: id, hunt: true });
};
ACT.ground = () => {
  const id = view.id;
  startBattle(E.huntFight(S, id), { area: id, ground: true, huntMult: E.huntMult(S, id) });
};
ACT.apex = () => {
  const id = view.id;
  startBattle(E.apexSpec(S, id), { area: id, ground: true, apex: true, huntMult: E.huntMult(S, id) });
};
ACT.boss = () => {
  const id = view.id, a = E.area(id);
  const need = ['isolde', 'bram'].find(h => E.refuses(S, h));
  if (need && leadHere()) { areaMsg(`You can't face what's here without ${heroName(need)}, and ${heroName(need)} won't fight beside ${esc(leadName())}. Make it right from the keep first.`); return; }
  const specs = E.bossSpecs(a, S);
  if (id === 'tower' && S.flags.warden_secret) specs[0].hpx = 0.82;
  const el = a.c2 ? learnedEl() : null;
  if (el) specs[0].resist = el;
  let fight = () => startBattle(specs, { area: id, boss: true, learned: el });
  const pre = [];
  if (!S.flags.seen[id + '_boss']) pre.push(id + '_boss');
  if (id === 'barrows' && S.party.includes('aldric') && !S.flags.seen.shade_aldric) pre.push('shade_aldric');
  // the Hush wants its gift back before the end
  if (id === 'still_heart' && S.flags.hush_gift) { pre.push('gift_reclaimed'); const f0 = fight; fight = () => { S.flags.hush_gift = false; S.flags.hush_reclaimed = true; applyLead(); save(); f0(); }; }
  if (pre.length) scenes(pre, fight); else fight();
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = ACT[el.dataset.a];
  if (f) { e.preventDefault(); f(el.dataset.v, el); }
});

// ---------- The war (chapter two) ----------
const WAR = window.WAR;
const OWN_COL = { p: '#d4a630', h: '#7a3ab8' };
const warOn = () => WAR && WAR.active(S);
const pctTxt = p => Math.round(p * 100) + '%';
const pctPlus = x => (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';
const ACT_COL = { march: '#7ad8ff', attack: '#e0574a', relieve: '#ffb84a' };
const ACT_TXT = { march: 'March', attack: 'Attack', relieve: 'Relieve' };
function regionState(id) {
  const r = S.war.regions[id];
  if (WAR.locked(S, id)) return { txt: 'Sealed', cls: '' };
  if (r.owner === 'p' && r.lost) return { txt: 'Ruins', cls: '' };
  if (r.owner === 'p') return { txt: r.siege ? 'Under siege!' : 'Yours', cls: r.siege ? 'bad' : 'good' };
  return { txt: r.lost ? 'Lost' : 'Hollow', cls: 'bad' };
}
const selArmy = () => S.war.armies.find(a => a.id === view.army) || null;
function warMapSVG() {
  const w = S.war, sel = view.region, army = selArmy();
  let g = '';
  for (const [a, b] of WAR.ROADS) { const A = WAR.REGIONS[a], B = WAR.REGIONS[b]; g += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#3a3d52" stroke-width="1.1"/>`; }
  for (const h of w.hollow) {
    const next = WAR.path(h.at, h.to)[0], A = WAR.REGIONS[h.at];
    if (next) { const B = WAR.REGIONS[next]; g += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="#e0574a" stroke-width="1.4" stroke-dasharray="2 1.5"/>`; }
  }
  for (const id in WAR.REGIONS) {
    const R = WAR.REGIONS[id], r = w.regions[id], act = army ? WAR.action(S, army, id).kind : null;
    const col = WAR.locked(S, id) ? '#22222c' : r.lost && r.owner === 'p' ? '#5a5560' : OWN_COL[r.owner];
    const shape = R.kind === 'fort' || R.kind === 'citadel' ? `<rect x="-3.6" y="-3.6" width="7.2" height="7.2" rx="1" fill="${col}" stroke="${sel === id ? '#fff' : '#00000088'}" stroke-width="${sel === id ? 0.9 : 0.5}"/>`
      : `<circle r="${R.kind === 'keep' || R.kind === 'town' ? 4.2 : 3.4}" fill="${col}" stroke="${sel === id ? '#fff' : '#00000088'}" stroke-width="${sel === id ? 0.9 : 0.5}"/>`;
    g += `<g transform="translate(${R.x} ${R.y})" data-a="wRegion" data-v="${id}" style="cursor:pointer">
      ${act ? `<circle r="6.2" fill="none" stroke="${ACT_COL[act]}" stroke-width=".9" stroke-dasharray="1.6 1"/><text y="-7" text-anchor="middle" font-size="2.8" font-weight="700" fill="${ACT_COL[act]}">${ACT_TXT[act]}</text>` : ''}
      ${r.siege ? '<circle r="5.6" fill="none" stroke="#e0574a" stroke-width="1"><animate attributeName="r" values="5;6.5;5" dur="1s" repeatCount="indefinite"/></circle>' : ''}
      <circle r="7" fill="transparent"/>${shape}
      ${R.named && !r.lost ? '<circle cx="2.8" cy="-2.8" r="1.1" fill="#fff"/>' : ''}
      <text y="7.6" text-anchor="middle" font-size="2.9" fill="${r.lost ? '#8a8590' : '#e8e2d0'}">${R.name}</text></g>`;
  }
  const at = {};
  for (const a of w.armies) {
    const R = WAR.REGIONS[a.at], k = at[a.at] = (at[a.at] || 0) + 1, ready = WAR.ready(S, a);
    g += `<g transform="translate(${R.x - 6 + k * 2.6} ${R.y - 6.8})" data-a="wSel" data-v="${a.id}" style="cursor:pointer"><path d="M0 0h2.8v3.4l-1.4-.9-1.4.9z" fill="${a.id === view.army ? '#7ad8ff' : ready ? '#4a8ad8' : '#3a4050'}" stroke="#000" stroke-width=".3"/></g>`;
  }
  for (const h of w.hollow) { const R = WAR.REGIONS[h.at]; g += `<g transform="translate(${R.x + 3} ${R.y - 6.8})"><path d="M0 3.2L1.5 0 3 3.2z" fill="#e0574a" stroke="#000" stroke-width=".3"/></g>`; }
  return `<svg class="warsvg" viewBox="0 -4 100 104">${g}</svg>`;
}
function bonusText(b) {
  if (!b) return '';
  const n = { stat: 'hero stats', heroXp: 'hero XP', soldierXp: 'soldier XP', soldierPower: 'soldier strength', creatureXp: 'creature XP' };
  return Object.keys(b).map(k => k === 'shop' ? `tier ${b[k]} gear in the shops` : k === 'armyHeal' ? 'armies recover faster' : `+${Math.round(b[k] * 100)}% ${n[k]}`).join(', ');
}
function yieldText(y) { return y ? Object.keys(y).map(k => `${y[k]} ${k === 'gold' ? 'gold' : k === 'levy' ? 'levy' : D.MATS[k].name}`).join(', ') + ' a day' : ''; }
// "Soldiers 180 + Aldric +48% + forts +15% = 293"
function mineSum(a, b) {
  const parts = [`Soldiers ${b.soldiers}`];
  if (b.gen) parts.push(`${heroName(a.general)} ${pctPlus(b.gen)}`);
  if (b.lead) parts.push(`Leaders ${pctPlus(b.lead)}`);
  if (b.held) parts.push(`Forts held ${pctPlus(b.held)}`);
  if (b.tired) parts.push(`Regrouping ${pctPlus(b.tired)}`);
  return `${parts.join(' · ')} = <b>${b.total}</b>`;
}
function foeSum(f) {
  const parts = [];
  if (f.garrison) parts.push(f.walls > 1 ? `Garrison ${f.garrison} × walls ${f.walls}` : `Garrison ${f.garrison}`);
  if (f.armies) parts.push(`Hollow army ${f.armies}`);
  return `${parts.join(' + ')} = <b>${f.total}</b>`;
}
function oddsWord(p) { return p >= 0.8 ? 'very likely' : p >= 0.6 ? 'likely' : p >= 0.4 ? 'a coin toss' : p >= 0.2 ? 'unlikely' : 'very unlikely'; }
const WAR_HELP = `<details class="card"><summary><b>How the war works</b></summary><ol class="small" style="margin:6px 0 0 16px;padding:0">
  <li><b>Your turn:</b> each army can do one thing a day. Pick an army (blue flag), and the map shows where it can <span style="color:#7ad8ff">March</span> (your own ground), <span style="color:#e0574a">Attack</span> (Hollow ground) or <span style="color:#ffb84a">Relieve</span> (Hollow besieging your place). Only the next region along a road.</li>
  <li><b>Battles:</b> strength against strength. Auto-resolve rolls the odds shown. Fight it yourself and your party of three fights alongside the army's companies, which act on their own like your creature. Your party gives you a real edge.</li>
  <li><b>End the day</b> (or rest at the keep): the Hollow move. A Hollow army reaching your ground besieges it for a day. Relieve it the next day or it falls. An army standing there defends it automatically.</li>
  <li><b>Places with people</b> (white dot) are lost for good if they fall.</li>
  <li><b>Getting stronger:</b> recruit on your own ground, rank companies up in battle and spend their points, give each army a general (+2% strength per hero level), and hold forts for bonuses. Barracks and forts let armies grow bigger.</li></ol></details>`;
SCREENS.war = () => {
  const w = S.war, inc = WAR.income(S), mods = WAR.mods(S), sel = view.region, army = selArmy();
  let card = '';
  if (sel) {
    const R = WAR.REGIONS[sel], r = w.regions[sel], st = regionState(sel), foe = WAR.foeBreakdown(S, sel);
    let act = '';
    if (army) {
      const a = WAR.action(S, army, sel);
      if (a.kind === 'march') act = `<button class="big primary" data-a="wMarch" data-v="${sel}">March ${army.name} here</button>`;
      else if (a.kind) {
        const f = WAR.forecast(S, army, sel);
        act = `<div class="odds"><div class="small">${army.name}: ${mineSum(army, f.mine)}</div><div class="small">The Hollow: ${foeSum(f.foe)}</div>
          <div class="spread" style="margin-top:4px"><b>${pctTxt(f.p)} to win on auto</b><span class="small muted">${oddsWord(f.p)} · about ${f.lost} of ${WAR.soldiers(army)} would fall</span></div></div>
          <button class="big primary" data-a="wFight" data-v="${sel}">⚔ Fight it yourself (party + army)</button>
          <button class="big" data-a="wAuto" data-v="${sel}">Auto-resolve · ${pctTxt(f.p)}</button>`;
      } else act = `<div class="small muted" style="margin-top:6px">${a.why}</div>`;
    } else act = '<div class="small muted" style="margin-top:6px">Pick an army first (a blue flag, or Select below).</div>';
    card = `<div class="card"><div class="spread"><b class="serif" style="font-size:1.1rem">${R.name}</b><span class="pill ${st.cls}">${st.txt}</span></div>
      <div class="small muted" style="margin-top:4px">${sel === 'hollowgate' && S.flags.gate_open ? 'The Gate stands open. Whatever is inside is waiting for Isolde.' : r.lost ? `${R.people ? R.people.replace(/^./, c => c.toUpperCase()) + ' are gone. ' : ''}Only ruins left. Holding it gives nothing now.` : R.desc}</div>
      ${!r.lost && R.bonus ? `<div class="small" style="margin-top:4px;color:var(--gold)">Holding it: ${bonusText(R.bonus)}.</div>` : ''}
      ${!r.lost && R.yields ? `<div class="small muted">Pays ${yieldText(R.yields)}.</div>` : ''}
      ${foe.total ? `<div class="small" style="margin-top:4px;color:#ffb0a0">Hollow here: ${foeSum(foe)}</div>` : ''}
      ${act}${chapter2Buttons(sel)}</div>`;
  }
  const threats = w.hollow.map(h => { const route = WAR.path(h.at, h.to); return `<div class="spread small" style="margin-top:4px"><span><b style="color:#ffb0a0">${h.name}</b> (${h.power}) at ${WAR.REGIONS[h.at].name}</span><span class="muted">→ ${WAR.REGIONS[h.to].name}, ${route.length ? route.length + ' day' + (route.length > 1 ? 's' : '') : h.besieging ? 'besieging' : 'there now'}</span></div>`; }).join('');
  return `<div class="topbar"><h1>The war · Day ${w.day}</h1><button class="sm" data-a="keep">Keep</button></div>
    <div class="spread small"><span class="goldtxt">${S.gold} g</span><span>Levy <b>${w.levy}</b></span><span class="muted">+${inc.gold || 0} g, +${inc.levy || 0} levy a day</span></div>
    ${army ? `<div class="selbar">Selected: <b>${army.name}</b> at ${WAR.REGIONS[army.at].name} · ${WAR.ready(S, army) ? '<span style="color:var(--good)">ready to act</span>' : army.broken ? `<span style="color:#ffb0a0">regrouping ${army.broken}d</span>` : '<span class="muted">done for today</span>'}. Tap a ringed place.</div>` : ''}
    <div class="mapwrap">${warMapSVG()}</div>
    ${card}
    ${threats ? `<div class="card"><b>Hollow on the march</b>${threats}</div>` : ''}
    <div class="card"><div class="spread"><b>Your armies</b><span class="muted small">${w.armies.length} of ${WAR.armySlots(S)} · up to ${WAR.armyCap(S)} soldiers each</span></div>
      ${w.armies.map(a => { const b = WAR.breakdown(S, a, 'atk'); return `<div class="warmy ${a.id === view.army ? 'on' : ''}"><div><b>${a.name}</b> <span class="small muted">at ${WAR.REGIONS[a.at].name} · ${WAR.ready(S, a) ? 'ready' : a.broken ? 'regrouping' : 'done today'}</span>
        <div class="small">${WAR.soldiers(a)} soldiers in ${a.companies.length} compan${a.companies.length === 1 ? 'y' : 'ies'} · strength <b>${b.total}</b></div>
        <div class="small muted">${mineSum(a, b)}</div></div>
        <div class="row" style="margin-top:6px"><button class="sm ${a.id === view.army ? 'gold' : ''}" data-a="wSel" data-v="${a.id}">${a.id === view.army ? 'Selected' : 'Select'}</button><button class="sm" data-a="wArmy" data-v="${a.id}">Manage</button></div></div>`; }).join('')}
      ${w.armies.length < WAR.armySlots(S) ? `<button class="big" data-a="wNewArmy">Raise a new army (${w.armies.length + 1} of ${WAR.armySlots(S)})</button>` : '<div class="small muted" style="margin-top:6px">More armies: barracks levels, forts held and Ashby each add one.</div>'}</div>
    <div class="card"><b>What you hold gives you</b><div class="small" style="margin-top:4px">${bonusText(Object.fromEntries(Object.entries(mods).filter(([, v]) => v))) || '<span class="muted">Nothing yet. Take forts and keep villages safe.</span>'}</div></div>
    ${WAR_HELP}
    <button class="primary big" data-a="wDay">End the day (rest at the keep)</button>
    ${w.reports[0] ? '<button class="link small" data-a="wLast">Yesterday\'s report</button>' : ''}`;
};
ACT.war = () => { go('war', { region: null, army: (S.war.armies.find(a => WAR.ready(S, a)) || S.war.armies[0] || {}).id }); setTimeout(storyBeat, 200); };
ACT.wRegion = v => { view.region = v; render(); };
ACT.wSel = v => { view.army = +v; render(); };
ACT.wMarch = rid => { const err = WAR.march(S, selArmy(), rid); if (err) toast(err); else { save(); toast(`${selArmy().name} marches to ${WAR.REGIONS[rid].name}.`); } render(); };
ACT.wAuto = rid => {
  const a = selArmy(), rep = WAR.attack(S, a, rid);
  if (rep.error) { toast(rep.error); return; }
  save(); battleReport(rep, () => render());
};
ACT.wNewArmy = () => { const a = WAR.newArmy(S); save(); go('army', { id: a.id }); };
ACT.wArmy = v => go('army', { id: +v });
ACT.wDay = () => ACT.rest();
ACT.wLast = () => dayReport(S.war.reports[0], () => {});
function battleCard(b) {
  return `<div class="lvcard"><div class="spread"><b>${b.defend ? '🛡' : '⚔'} ${b.army} at ${b.where}</b><span class="pill ${b.won ? 'good' : 'bad'}">${b.won ? 'Won' : 'Lost'}</span></div>
    ${b.P ? `<div class="small muted">${b.P} against ${b.Q} · ${pctTxt(b.p)} odds</div>` : ''}
    ${b.losses.length ? `<div class="small" style="color:#ffb0a0">Fallen: ${b.losses.map(l => `${l.dead} of the ${esc(l.name)}`).join(', ')}</div>` : '<div class="small" style="color:var(--good)">Nobody fell.</div>'}
    ${b.promoted.length ? `<div class="small" style="color:var(--gold)">Promoted: ${b.promoted.map(p => `${esc(p.name)} now ${WAR.RANKS[p.rank - 1]}`).join(', ')}</div>` : ''}
    ${b.heroXp ? `<div class="small">General +${b.heroXp} XP${b.heroLevels ? ' <b style="color:var(--gold)">Level up!</b>' : ''}</div>` : ''}
    ${b.captured ? `<div class="small" style="color:var(--gold)"><b>${b.where} is yours!</b></div>` : ''}</div>`;
}
function battleReport(b, then) {
  overlay(`<div class="sheet levelup"><h2>${b.won ? 'Victory' : 'Beaten'}</h2>${battleCard(b)}<button class="primary big" data-a="repOk">Back to the war</button></div>`, 'center');
  ACT.repOk = () => { closeOverlay(); then(); storyBeat(); };
}
function dayReport(rep, then) {
  const inc = rep.income || {};
  overlay(`<div class="sheet levelup"><h2>Day ${rep.day} ends</h2>
    ${rep.lines.map(l => `<p class="small" style="${l.cls === 'bad' ? 'color:#ffb0a0' : l.cls === 'good' ? 'color:var(--good)' : l.cls === 'warn' ? 'color:var(--gold)' : ''}">${l.t}</p>`).join('') || '<p class="muted">A quiet night.</p>'}
    ${rep.battles.map(battleCard).join('')}<p class="small muted">Income: ${Object.keys(inc).map(k => `${inc[k]} ${k === 'gold' || k === 'levy' ? k : D.MATS[k].name}`).join(', ')}</p>
    <button class="primary big" data-a="repOk">${rep.siege ? 'Meet them on the road!' : 'Continue'}</button></div>`, 'center');
  ACT.repOk = () => { closeOverlay(); then(); setTimeout(storyBeat, 200); };
}
// Fight a war battle yourself: the party, plus the army's companies acting on their own, against Hollow companies.
ACT.wFight = rid => {
  const a = selArmy(), act = WAR.action(S, a, rid);
  if (!a || !(act.kind === 'attack' || act.kind === 'relieve')) { toast(act.why || 'Nothing to fight there.'); return; }
  if (S.party.every(h => S.heroes[h].hp <= 0)) { toast('Your party needs to rest first.'); return; }
  const L = E.partyLevel(S), kind = WAR.REGIONS[rid].kind;
  S.war.fightingArmy = a.id;
  startBattle(WAR.hordeSpecs(S, rid, L), { area: ['fort', 'citadel', 'mine'].includes(kind) ? 'tower' : kind === 'temple' ? 'fenmire' : 'millroad', boss: true, story: true, war: { aid: a.id, rid }, allies: WAR.battleUnits(S, a, L) });
};
// Called from endBattle for war battles.
function warBattleEnd(res, c, close) {
  const a = S.war.armies.find(x => x.id === c.war.aid), losses = {};
  for (const u of B.heroes.filter(h => h.isCompany)) losses[u.cls] = res.won ? 1 - u.hp / u.maxHp : Math.max(0.6, 1 - u.hp / u.maxHp);
  const rep = WAR.foughtResult(S, a, c.war.rid, { won: res.won, losses });
  if (!res.won) E.restParty(S);
  save(); close();
  go('war', { region: c.war.rid, army: a.id });
  const after = () => { if (res.levels && Object.keys(res.levels).length) levelUpScreen(res, () => {}); };
  battleReport(rep, after);
}
// The Hollow reached Emberwake: a siege night at a strength to match the army.
function warSiege(rep) {
  const n = WAR.siegeNight(rep.siege.power);
  AU.play('siege');
  RUN.play(S, n, { war: true, title: 'The Hollow march on Emberwake', sub: `A Hollow army is on the road to the keep (as hard as night ${n}). Choose one thing, then meet it.`, seed: 500 + (S.war ? S.war.day : 0) }, r => {
    AU.play('keep');
    const won = r.result === 'won', lost = WAR.siegeResult(S, rep.siege.hid, won);
    E.restParty(S); save();
    overlay(`<div class="sheet" style="text-align:center"><h2>${won ? 'Emberwake holds' : 'They broke in'}</h2><p>${won ? 'Your column meets theirs on the road and breaks it. What\'s left scatters into the dark.' : `They burned the stores before the survivors drove them off. Lost ${lost} gold and half the levy.`}</p>
      <button class="primary big" data-a="closeOv">Back to the keep</button></div>`, 'center');
    go('keep');
  });
}
SCREENS.army = () => {
  const a = S.war.armies.find(x => x.id === view.id);
  if (!a) return SCREENS.war();
  const gens = S.roster.filter(id => !(S.flags.gone || []).includes(id)), atk = WAR.breakdown(S, a, 'atk'), def = WAR.breakdown(S, a, 'def'), cap = WAR.armyCap(S);
  return `<div class="topbar"><h1>${a.name}</h1><button class="sm" data-a="war">War map</button></div>
    <div class="card"><div class="small">At <b>${WAR.REGIONS[a.at].name}</b> · ${WAR.soldiers(a)} of ${cap} soldiers · ${a.companies.length} of ${WAR.COMPANIES} companies</div>
      <div class="small" style="margin-top:4px">Attacking: ${mineSum(a, atk)}</div><div class="small">Defending: ${mineSum(a, def)}</div></div>
    <div class="card"><b>General</b><div class="small muted">A hero who leads an army adds +2% strength per level (+15% more if Awakened) and earns XP from its battles. They stay in your party too.</div>
      <div class="row" style="flex-wrap:wrap;margin-top:6px">${gens.map(id => { const other = WAR.generalOf(S, id), bonus = 0.02 * S.heroes[id].lvl + (S.heroes[id].awakened ? 0.15 : 0); return `<button class="sm ${a.general === id ? 'gold' : ''}" data-a="wGen" data-v="${a.id}:${id}" ${other && other !== a ? 'disabled' : ''}>${heroName(id)} ${pctPlus(bonus)}${other && other !== a ? ' (' + other.name + ')' : ''}</button>`; }).join('')}
      ${a.general ? `<button class="sm" data-a="wGen" data-v="${a.id}:">Nobody</button>` : ''}</div></div>
    <div class="card"><div class="spread"><b>Recruit</b><span class="small">Levy <b>${S.war.levy}</b> · <span class="goldtxt">${S.gold} g</span></span></div>
      <div class="small muted">Five at a time, into a company of that kind. Only on your own ground.</div>
      ${Object.keys(WAR.TYPES).map(t => { const d = WAR.TYPES[t], ok = WAR.unlocked(S, t), c = WAR.recruitCost(t, 5); return `<div class="spread" style="padding:5px 0;border-bottom:1px solid var(--line)"><div class="small"><b>${d.name}</b> <span class="muted">${d.desc}${ok ? '' : ' Needs ' + (d.req[0] === 'barracks' ? 'barracks level ' + d.req[1] : WAR.REGIONS[d.req[1]].name + ' held')}.</span></div>
        <button class="sm ${ok ? 'gold' : ''}" data-a="wRecruit" data-v="${a.id}:${t}" ${ok ? '' : 'disabled'}>+5 · ${c.gold}g ${c.levy}L</button></div>`; }).join('')}</div>
    <div class="card"><b>Companies</b> <span class="muted small">They rank up together from battles. Each rank and star is a point to spend: tap one.</span>
      ${a.companies.map(c => { const pts = WAR.points(c), next = WAR.nextRankXp(c);
        return `<div class="soldier" data-a="wCompany" data-v="${a.id}:${c.id}"><div class="spread"><span><b>${esc(c.name)}</b> <span class="small muted">×${c.n}</span></span><span class="pot">${'★'.repeat(WAR.stars(c))}<span class="off">${'★'.repeat(5 - WAR.stars(c))}</span></span></div>
          <div class="spread small"><span class="muted">${WAR.title(c)} · ${c.battles} battles · strength ${Math.round(WAR.companyPower(S, c, 'atk'))}</span>${pts ? `<span class="goldtxt">${pts} point${pts > 1 ? 's' : ''}</span>` : ''}</div>
          ${next ? `<div class="bar xp" style="margin-top:3px"><i style="width:${Math.min(100, 100 * c.xp / next)}%"></i></div>` : '<div class="small" style="color:var(--gold)">Legendary.</div>'}</div>`; }).join('') || '<p class="muted">No soldiers yet. Recruit above.</p>'}</div>`;
};
ACT.wGen = v => { const [aid, id] = v.split(':'), err = WAR.setGeneral(S, +aid, id || null); if (err) toast(err); save(); render(); };
ACT.wRecruit = v => { const [aid, t] = v.split(':'), r = WAR.recruit(S, +aid, t, 5); if (typeof r === 'string') toast(r); else toast(`Five ${WAR.TYPES[t].name.toLowerCase()} join the ${esc(r.name)}.`); save(); render(); };
ACT.wCompany = v => {
  const [aid, cid] = v.split(':'), c = S.war.armies.find(x => x.id === +aid).companies.find(x => x.id === +cid), pts = WAR.points(c);
  overlay(`<div class="sheet"><h2>${esc(c.name)}</h2><p class="small muted">×${c.n} · ${WAR.title(c)}, rank ${c.rank} of 10 · ${c.battles} battles · ${pts} point${pts === 1 ? '' : 's'} to spend</p>
    ${Object.keys(WAR.PERKS).map(k => { const d = WAR.PERKS[k], r = c.perks[k] || 0; return `<div class="spread" style="padding:6px 0;border-bottom:1px solid var(--line)"><div><b>${d.name}</b> <span class="pot">${'●'.repeat(r)}<span class="off">${'●'.repeat(d.max - r)}</span></span><div class="small muted">${d.desc}</div></div>
      ${r < d.max ? `<button class="sm ${pts ? 'gold' : ''}" data-a="wPerk" data-v="${v}:${k}" ${pts ? '' : 'disabled'}>+1</button>` : ''}</div>`; }).join('')}
    <button class="big" data-a="closeOv">Done</button></div>`);
};
ACT.wPerk = v => { const [aid, cid, k] = v.split(':'), c = S.war.armies.find(x => x.id === +aid).companies.find(x => x.id === +cid); if (WAR.buyPerk(c, k)) { save(); render(); ACT.wCompany(aid + ':' + cid); } };

// ---------- Chapter two: the marshals, the Gate and the king ----------
// The element the Hollow have learned from you: whichever you've used most in the war, once it's been used a lot.
function learnedEl() {
  const a = S.adapt || {}, top = Object.keys(a).sort((x, y) => a[y] - a[x])[0];
  return top && a[top] >= 20 ? top : null;
}
function chapter2Buttons(rid) {
  const area = D.AREAS.find(a => a.c2 && a.opens === rid);
  if (area && E.areaOpen(S, area)) return `<button class="big primary" data-a="enter" data-v="${area.id}">Go inside: ${area.name}${S.areas[area.id].cleared ? '' : ' · ' + bossGap(area.boss[0].lvl)}</button>`;
  if (area && WAR.owns(S, rid) && area.id === 'hollow_court') return '<div class="small muted" style="margin-top:6px">The Gate is sealed while any marshal lives.</div>';
  return '';
}
function chapter2ButtonsOld(rid) {
  if (!S.war.regions[rid] || S.war.regions[rid].owner !== 'p') return '';
  const l = WAR.LIEUTENANTS[rid];
  if (l && !S.flags[l.flag]) return `<button class="big primary" data-a="corner" data-v="${rid}">Corner ${D.ENEMIES[l.t].name} in the keep · ${bossGap(D.ENEMIES[l.t].lvl)}</button><div class="small muted">The fort is yours, but its marshal has dug in. While any marshal lives, every Hollow army is stronger and the Gate stays sealed.</div>`;
  if (rid === 'hollowgate' && !S.flags.vael_dead) return `<button class="big primary" data-a="faceVael">Go into the Hollow Gate · ${bossGap(D.ENEMIES.vael.lvl)}</button>`;
  return '';
}
// Story bosses have set levels, so training for them pays off. Their escorts are two levels below.
function storyFight(specs, onWin) {
  const L = D.ENEMIES[specs[0].t].lvl, el = learnedEl();
  startBattle(specs.map((sp, i) => Object.assign({ lvl: i === 0 ? L : L - 2, resist: i === 0 ? el : null }, sp)), { area: 'tower', boss: true, story: true, learned: el, onWin });
}
ACT.corner = rid => {
  const l = WAR.LIEUTENANTS[rid];
  scene(l.scene, () => storyFight(l.t === 'saint' ? [{ t: l.t }, { t: 'acolyte' }] : l.t === 'grieve' ? [{ t: l.t }, { t: 'soldier' }, { t: 'soldier' }] : [{ t: l.t }, { t: 'soldier' }], () => {
    S.flags[l.flag] = true; save();
    scene(l.after, () => {
      if (!WAR.marshalsAlive(S) && !S.flags.gate_open) { S.flags.gate_open = true; save(); scene('gate_open', () => go('war', { region: 'hollowgate' })); }
      else go('war', { region: rid });
    });
  }));
};
ACT.faceVael = () => scene('vael_meet', () => storyFight([{ t: 'vael' }, { t: 'soldier' }], () => {
  S.flags.vael_dead = true; S.flags.toll_low = (S.toll || 0) <= 5; save();
  scene('vael_choice', () => scene('chapter2_end', () => { S.flags.chapter2_done = true; save(); go('keep'); }));
}));
// ---------- Chapter two story beats: scenes as the war moves ----------
const BEATS = [
  ['c2_day2', () => S.war.day >= 2],
  ['c2_ashby', () => WAR.owns(S, 'ashby')],
  ['c2_prisoner', () => S.war.day >= 4 || Object.keys(S.war.regions).some(id => S.war.regions[id].taken)],
  ['c2_first_loss', () => Object.values(S.war.regions).some(r => r.lost)],
  ['c2_kindle_dream', () => (S.toll || 0) >= 2],
  ['c2_first_fort', () => ['barrowwatch', 'stonecut', 'greyfort', 'kingsbridge', 'temple'].some(id => WAR.owns(S, id))],
  ['c2_one_down', () => WAR.marshalsAlive(S) <= 2],
  ['c2_ash_hands', () => (S.toll || 0) >= 5],
];
function storyBeat() {
  if (!warOn() || document.getElementById('ov') || document.getElementById('battle') || document.getElementById('siege')) return;
  const b = BEATS.find(([k, ok]) => !S.flags.seen[k] && ok());
  if (b) scene(b[0], () => render());
}
// Chapter three begins once the war's story is done: snow at midsummer.
function c3Card() {
  if (!S.flags.chapter2_done || S.flags.c3_on) return '';
  return `<div class="card defend alert"><b class="serif" style="font-size:1.1rem;color:#9fd8ff">Snow at midsummer</b>
    <div class="small muted" style="margin-top:4px">It's snowing in the yard out of a clear blue sky.</div><button class="primary big" data-a="c3Begin">Go and look</button></div>`;
}
ACT.c3Begin = () => {
  const f = S.flags; f.fate_shared = f.ember_fate === 'shared'; f.fate_kept = f.ember_fate === 'kept'; f.fate_broken = !f.fate_shared && !f.fate_kept;
  save();
  const B = window.ART_BG || {}, a = leadArt(), A = window.ART || {};
  AU.play('frost');
  const go3 = () => scene('c3_begins', () => { S.flags.c3_on = true; S.shopTier = Math.max(S.shopTier, 5); save(); go('map'); toast('Chapter three. The Stillwater is open on the map.', 3500); });
  if (!window.CINE) { go3(); return; }
  cine([{ bg: A.keep_stage3 || A.keep_stage2 || A.keep_ruined || B.thornwood, bgFilter: 'saturate(.4) brightness(.85)', from: [1.1, 0, 0], to: [1.22, 0, 2], fx: ['snow'], fxo: { density: 1.4 },
      tint: 'linear-gradient(180deg, rgba(150,190,230,.25), rgba(10,20,40,.35))', text: ['Midsummer.', 'And it is snowing.'], dur: 5200 },
    a.eyes ? { bg: a.eyes, bgFilter: 'saturate(.5)', from: [1.05, 0, 0], to: [1.15, 0, 0], fx: ['snow'], fxo: { density: .8 }, text: ['For the first time, the brand is cold.'], dur: 4200 } : null,
    { bg: B.still_heart || B.hollow_court, bgFilter: 'brightness(.45) saturate(.6)', from: [1.3, 0, 0], to: [1.1, 0, 0], fx: ['snow', 'fog'], fxo: { fog: '170,200,230', density: 1.2 },
      tint: 'linear-gradient(180deg, rgba(120,170,220,.25), rgba(0,0,0,.5))', title: 'Chapter Three', sub: 'The Hush', dur: 5200 }].filter(Boolean)).then(go3);
};
// Chapter four begins once chapter three is done: a sledge out of season.
function c4Card() {
  if (!S.flags.chapter3_done || S.flags.c4_on) return '';
  return `<div class="card defend alert"><b class="serif" style="font-size:1.1rem;color:#9fd8ff">A sledge out of season</b>
    <div class="small muted" style="margin-top:4px">It's the dead of winter, and someone is coming across the ice.</div><button class="primary big" data-a="c4Begin">Twelve years later</button></div>`;
}
ACT.c4Begin = () => {
  E.c4Start(S); save();
  const B = window.ART_BG || {}, a = leadArt(), A = window.ART || {};
  AU.play('frost');
  const go4 = () => scene('c4_begins', () => { save(); go('map'); toast('Chapter four. The White Road is open on the map.', 3500); });
  if (!window.CINE) { go4(); return; }
  cine([{ bg: B.still_heart || B.hollow_court, bgFilter: 'brightness(.5) saturate(.5)', from: [1.05, 0, 0], to: [1.2, 0, -2], fx: ['snow', 'fog'], fxo: { fog: '170,200,230', density: 1.1 },
      tint: 'linear-gradient(180deg, rgba(120,170,220,.2), rgba(0,0,0,.5))', text: ['Twelve years.', 'Nothing has moved out here.', 'Until now.'], dur: 6000 },
    a.eyes ? { bg: a.eyes, bgFilter: 'saturate(.4) brightness(.9)', from: [1.05, 0, 0], to: [1.14, 0, 0], fx: ['snow'], fxo: { density: .7 }, text: ['Someone is coming across the ice.'], dur: 4200 } : null,
    { bg: B.still_heart || B.hollow_court, bgFilter: 'brightness(.4) saturate(.5)', from: [1.3, 0, 0], to: [1.1, 0, 0], fx: ['snow', 'fog'], fxo: { fog: '170,200,230', density: 1.3 },
      tint: 'linear-gradient(180deg, rgba(120,170,220,.25), rgba(0,0,0,.55))', title: 'Chapter Four', sub: 'The Kept', dur: 5200 }].filter(Boolean)).then(go4);
};
// Starting the war after chapter one.
ACT.warBegin = () => scene('war_begins', () => scene('kindle_first', () => { WAR.start(S); S.shopTier = Math.max(S.shopTier, 4); save(); ACT.war(); }));
function warCard() {
  if (!WAR) return '';
  if (!warOn()) return S.areas.tower && S.areas.tower.cleared ? `<div class="card defend alert"><b class="serif" style="font-size:1.1rem;color:var(--bad)">The beacons are lit</b>
    <div class="small muted" style="margin-top:4px">Fire on every hill to the north. Something is coming.</div><button class="primary big" data-a="warBegin">Go to the walls</button></div>` : '';
  setTimeout(storyBeat, 400);
  const w = S.war, threat = w.hollow.find(h => WAR.REGIONS[h.to].named || h.to === 'emberwake'), siege = Object.keys(w.regions).find(id => w.regions[id].siege);
  return `<div class="card defend ${siege ? 'alert' : ''}"><div class="spread"><b class="serif" style="font-size:1.1rem">The war</b><span class="pill on">Day ${w.day}</span></div>
    <div class="small muted" style="margin-top:4px">${siege ? `<b style="color:var(--bad)">${WAR.REGIONS[siege].name} is under siege!</b> Relieve it today or it falls.` : !w.armies.some(a => WAR.ready(S, a)) ? 'Every army has acted. Rest to end the day.' : threat ? `${threat.name} is marching on ${WAR.REGIONS[threat.to].name}.` : `${WAR.owned(S).length} regions held. Resting here ends the day.`}</div>
    <button class="big gold" data-a="war">War map</button></div>`;
}

// ---------- Battle UI ----------
const BG = {
  arena: ['#3a2a20', '#5a4232', '#d8b878', '#a8844c'],
  thornwood: ['#6fa0c8', '#b8d4e0', '#3a6a32', '#1f3d1c'],
  millroad: ['#e08a5a', '#f0c890', '#7a6a44', '#4a3e28'],
  barrows: ['#4a5468', '#8a94a8', '#55665a', '#2e3a30'],
  fenmire: ['#3a5048', '#6a8478', '#34463a', '#1a261c'],
  tower: ['#2a2040', '#5a4878', '#463e56', '#22202c'],
};
let B = null, ctx = null, pending = null, FX = null;
const unitEl = a => document.getElementById('u-' + a.key);
function shakeField(hard) {
  const f = document.querySelector('#battle .field');
  if (!f || S.opts.shake === false) return;
  f.classList.remove('shake', 'shake2'); void f.offsetWidth; f.classList.add(hard ? 'shake2' : 'shake');
}
// Big hits land with a short freeze, a white flash on the target and a flash over the field.
async function impact(who, level) {
  const u = unitEl(who), f = document.querySelector('#battle .field');
  if (u) u.classList.add('impact');
  if (f) { f.classList.remove('hitflash', 'hitflash2'); void f.offsetWidth; f.classList.add(level >= 2 ? 'hitflash2' : 'hitflash'); }
  await sleep(level >= 2 ? 150 : 90);
  if (u) u.classList.remove('impact');
  shakeField(level >= 2);
}
// How a fighter moves before their action lands: a lunge for blows, a glow and gathering sparks for spells,
// then a bolt across the field for ranged attacks and spells aimed at an enemy.
const RANGED = ['wren', 'isolde', 'morwen'];
async function actMotion(a, c, u) {
  if (!u || !c) { await T(150); return; }
  // painted heroes switch to their attack picture for any action, then back
  const sk = c.kind === 'skill' ? D.SKILLS[c.id] : c.kind === 'surge' ? D.SKILLS[D.SURGE[a.id]] : null;
  const art = artOf(a), pic = art && art.attack && u.querySelector('img.paint');
  if (pic) { pic.src = sk && sk.el === 'fire' && art.power ? art.power : art.attack; setTimeout(() => { pic.src = restPose(a, art); }, 700 * (S.opts.speed === 2 ? 0.5 : 1)); }
  const type = sk ? sk.type : c.kind === 'item' ? 'item' : 'phys';
  const el = sk && sk.el ? (sk.el === 'light' ? 'light' : sk.el === 'dark' ? 'dark' : sk.el) : type === 'heal' ? 'heal' : 'mag';
  u.classList.add('step');
  if (type === 'mag' || type === 'heal' || type === 'buff' || type === 'revive') {
    u.classList.add(type === 'heal' || type === 'revive' ? 'castheal' : 'cast');
    if (FX) FX.gather(u, el);
    await T(260);
    const t = c.target && unitEl(c.target);
    if (FX && t && type === 'mag') { FX.bolt(u, t, el); await T(230); }
    return;
  }
  if (type === 'phys') {
    const ranged = a.side === 'h' ? RANGED.includes(a.id) || a.cls === 'archers' : a.ranged || /arrow|volley|bolt|spit/.test(c.id || '');
    const t = c.target && unitEl(c.target);
    if (ranged && t && FX) { u.classList.add('cast'); await T(120); FX.bolt(u, t, sk && sk.el ? el : 'phys', 0.2); await T(180); return; }
    u.classList.add('lunge'); u.style.setProperty('--dir', a.side === 'h' ? '-1' : '1');
    await T(200);
    return;
  }
  await T(150);
}
// Combo Arts, Ember Surges and Awakened moves: the field darkens, the hero's portrait sweeps across and the name comes up.
async function bigMove(text, kind, who) {
  const f = document.querySelector('#battle .field');
  if (!f) return;
  const d = document.createElement('div');
  d.className = 'bigmove ' + kind;
  const face = who && who.sprite && !who.isCompany ? `<div class="cutin">${img(who.sprite, 9)}</div>` : '';
  d.innerHTML = `${face}<small>${kind === 'combo' ? 'Combo Art' : kind === 'awaken' ? 'Awakened' : 'Ember Surge'}</small><b>${esc(text)}</b>`;
  f.appendChild(d);
  await T(kind === 'combo' ? 650 : 750);
  setTimeout(() => d.remove(), 500);
  d.classList.add('out');
}

// First time you meet a boss, it gets an entrance: its painting rises out of the dark and its name lands.
const BOSS_SUB = { old_tusk: 'Terror of Thornwood', rook: 'Captain of the Mill Road', shade: 'Keeper of the Barrows', drowned: 'Guardian of Fenmire',
  hand: 'Enforcer of the Hollow Tower', warden: 'Master of the Hollow Tower', grieve: 'Marshal of Greyfort', cinder: 'Marshal of Kingsbridge',
  saint: 'Marshal of the Temple', vael: 'Lord of the Hollow Court', mother_rime: 'Keeper of the Stillwater', white_stag: 'Heart of the Hoarwood',
  provost: 'Last Master of the Lantern College', white_wick: 'The Cold Wick', the_hush: 'The Other Half of the Year',
  kept_rook: 'A Face It Was Given', kept_warden: 'A Face It Was Given', kept_vael: 'A Face It Was Given', hush_mask: 'In a Borrowed Face' };
function startBattle(specs, c) {
  const boss = c && c.boss && !c.arena && window.CINE && !document.getElementById('cine') && specs.find(sp => D.ENEMIES[sp.t] && D.ENEMIES[sp.t].boss);
  if (boss && !S.flags.seen['arrive_' + boss.t]) {
    S.flags.seen['arrive_' + boss.t] = true; save();
    const BGs = window.ART_BG || {}, a = E.area(c.area) || {}, art = (window.ART_FOE || {})[boss.t], name = D.ENEMIES[boss.t].name;
    AU.play('boss'); CINE.ambient(false);
    CINE.bossIntro({ bg: BGs[c.area] || BGs[a.bg] || BGs.tower, src: art && art.idle, name, sub: BOSS_SUB[boss.t] || '',
      size: Math.min(2, 30 / name.length) }, () => startBattleNow(specs, c));
    return;
  }
  startBattleNow(specs, c);
}
function startBattleNow(specs, c) {
  if (window.CINE) CINE.ambient(false);
  ctx = c;
  AU.play(c.arena ? 'arena' : (c.boss || c.story) ? 'boss' : 'battle');
  if (window.CINE) CINE.setMode('battle', true);
  B = new E.Battle(S, specs, Object.assign({ boss: !!c.boss, autoItems: false, tameBonus: c.hunt ? 0.15 : 0, huntMult: c.huntMult || 1, allies: c.allies, area: c.area }, c.bopts || {}));
  const bgKey = (E.area(c.area) || {}).bg || c.area;
  const bg = BG[bgKey] || BG.thornwood;
  const ABG = window.ART_BG || {}, artBg = ABG[c.area] || ABG[bgKey];
  const el = document.createElement('div');
  el.id = 'battle';
  const cold = (E.area(c.area) || {}).cold && !ABG[c.area];
  el.innerHTML = `<div class="field lay${artBg ? ' painted' : ''}${cold ? ' cold' : ''}" data-floor="${artBg ? (BG_FLOOR[ABG[c.area] ? c.area : bgKey] || 0.62) : 0.45}"><div class="sky" style="background:linear-gradient(180deg,${bg[0]},${bg[1]})"></div>
    <div class="ground" style="background:linear-gradient(180deg,${bg[2]},${bg[3]})"></div><canvas class="bgc" id="bgc"></canvas>${artBg ? `<img class="bgimg" src="${artBg}" alt="">` : ''}${cold ? '<div class="frostveil"></div>' : ''}
    <div class="foes" id="foes"></div><div class="friends" id="friends"></div><div class="banner" id="banner"></div></div>
    <div class="pbars" id="pbars"></div><div class="cmd" id="cmd"></div>`;
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  if (window.BFX) {
    try { BFX.paint(el.querySelector('#bgc'), bgKey || 'thornwood'); } catch (e) { /* plain gradient stays */ }
    try { FX = BFX.fx(el.querySelector('.field')); } catch (e) { FX = null; }
  }
  // Taming fights start holding back, so nobody kills the beast before Hesk gets a go.
  B.holdBack = !!(c.hunt || c.apex) && B.heroes.some(h => h.skills && h.skills.includes('tame'));
  drawUnits(); drawBars(); drawCmd();
  if (c.ambush) banner('Ambush!');
  if (c.hunt) banner('Beast hunt: weaken one, then Tame it', true);
  if (c.learned) warnBanner(`They have learned your ${c.learned}. ${B.enemies[0].name} resists it now. Try something else.`);
  if (c.apex) warnBanner(`${W.APEX[c.area].name}, the apex of ${E.area(c.area).name}!`);
  else if (c.ground && B.enemies.some(e => e.elite)) warnBanner(B.enemies.filter(e => e.elite).map(e => `${e.name}: ${D.ELITES[e.elite].desc}`).join(' '), false);
  else if (B.enemies.some(e => e.elite)) warnBanner(B.enemies.filter(e => e.elite).map(e => `Elite! ${e.name}: ${D.ELITES[e.elite].desc}`).join(' '), false);
  else if (B.enemies.some(e => e.guard)) warnBanner(`⛨ ${B.enemies.find(e => e.guard).name} carries a shield for the others: they take less damage while it stands. Bring it down first.`, false);
  else if (B.reads && !S.flags.seen.tip_reads) { S.flags.seen.tip_reads = true; warnBanner('They learn now. Use the same move twice running and they see it coming. Mix it up.', false); }
  runBattle();
}
function unitHTML(a) {
  let px;
  if (a.side === 'h') px = a.isCreature ? 3 : 4;
  else {
    const big = a.isBoss || B.enemies.filter(e => e.hp > 0).length <= 2;
    const sp = SP.variant(a.sprite);
    px = Math.round((big ? 4 : 3) * (sp.scale || 1));
  }
  if (a.isCreature) px = Math.round(3 * (SP.variant(a.sprite).scale || 1));
  if (a.isCompany) px = 3;
  return `<div class="unit ${a.hp <= 0 ? 'ko' : ''} ${a.isCreature ? 'pet' + (a.rec && a.rec.form && !evoArt(a.rec) ? ' evo-' + a.rec.form + (a.rec.final ? ' evo-final' : '') : '') + (a.rec && a.rec.alpha ? ' alpha' : '') : ''} ${a.isBoss ? 'boss' : ''} ${artOf(a) && artOf(a).idle ? 'hasart' : ''}" id="u-${a.key}" data-a="tgt" data-v="${a.key}">
    <div class="spr" style="animation-delay:-${(Math.random() * 2).toFixed(2)}s">${artOf(a) && artOf(a).idle ? `<img class="paint" src="${artOf(a).idle}" alt=""${artOf(a).scale ? ` style="--fs:${artOf(a).scale}"` : ''}>` : img(a.sprite, px)}</div>
    ${a.isCompany ? `<div class="uname">${esc(a.name)}</div>` : ''}${a.side === 'e' ? `<div class="uname">${esc(a.name)}</div><div class="hpmini"><i style="width:${pct(a.hp, a.maxHp)}%"></i></div>` : ''}
    <div class="sts"></div></div>`;
}
function drawUnits() {
  const foes = document.getElementById('foes');
  const live = B.enemies.filter(e => e.hp > 0);
  foes.className = 'foes' + (live.length === 1 ? ' one' : '');
  foes.innerHTML = live.map(unitHTML).join('');
  const fr = document.getElementById('friends'); fr.innerHTML = B.heroes.map(unitHTML).join('');
  layoutField();
  refreshUnits();
}
// Where the floor starts in each battle painting (fraction of its height, measured by eye). Everyone stands between there and the bottom.
const BG_FLOOR = { thornwood: 0.62, millroad: 0.6, barrows: 0.62, fenmire: 0.62, tower: 0.72, arena: 0.7, greyfort_keep: 0.72, kingsbridge_town: 0.68,
  drowned_temple: 0.75, hollow_court: 0.68, stillwater: 0.64, hoarwood: 0.75, lantern_college: 0.78, still_heart: 0.7 };
// Lays the battlefield out for whatever shape the screen is: the painting is zoomed (from the bottom) until there's enough floor,
// then each side stands in rows on that floor, back row smaller, sized so nobody overlaps or leaves the field.
function layoutField() {
  const f = document.querySelector('#battle .field'); if (!f || !B) return;
  const W = f.clientWidth, H = f.clientHeight; if (!W || !H) return;
  const F = +f.dataset.floor || 0.45, im = f.querySelector('.bgimg');
  let floorY = H * F;
  if (im) {
    const minBand = H * (W > H ? 0.5 : 0.44);
    let k = Math.max(W / 1200, H / 1200);
    if (1200 * k * (1 - F) < minBand) k = minBand / (1200 * (1 - F));
    const sz = 1200 * k;
    Object.assign(im.style, { width: sz + 'px', height: sz + 'px', left: (W - sz) / 2 + 'px', top: (H - sz) + 'px', right: 'auto', bottom: 'auto', objectFit: 'fill' });
    floorY = H - sz * (1 - F);
  }
  // rows never start higher than 40% down, however much floor the painting shows
  floorY = Math.max(floorY, H * 0.4);
  const band = H - floorY;
  // one row of fighters at a given depth (1 = front, 0 = back)
  const placeRow = (list, depth, x0, x1, toward, hBase) => {
    list.forEach((a, i) => {
      const inRow = list.length, yFront = H - Math.max(band * 0.06, 10), yBack = floorY + band * 0.3;
      const y = yBack + (yFront - yBack) * depth, s = 0.78 + 0.22 * depth;
      const x = (x0 + (x1 - x0) * ((i + 0.5) / inRow)) * W + toward * (depth - 0.5) * 0.06 * W;
      const u = document.getElementById('u-' + a.key); if (!u) return;
      const ar = artOf(a), pic = u.querySelector('img.paint');
      let h = hBase * s * (ar && ar.scale ? ar.scale : 1) * (a.isCreature ? 0.8 : 1) * (a.isBoss && pic ? 1.45 : 1);
      h = Math.min(h, y - 40);
      // the painting's real shape: wide figures (bosses, beasts) must still fit the room they have
      const asp = pic && pic.naturalWidth ? pic.naturalWidth / pic.naturalHeight : 0.75, room = (x1 - x0) * W / inRow * (inRow === 1 ? 1.1 : 1.05);
      if (pic && h * asp > room) h = room / asp;
      if (pic) { pic.style.height = h + 'px'; pic.style.maxWidth = 'none'; if (!pic.naturalWidth && !pic.dataset.relay) { pic.dataset.relay = 1; pic.addEventListener('load', layoutField, { once: true }); } }
      const iw = pic ? h * asp : (u.querySelector('.spr').offsetWidth || 60), w = Math.max(70, iw);
      const cx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
      Object.assign(u.style, { left: (cx - w / 2) + 'px', top: 'auto', bottom: (H - y) + 'px', width: w + 'px', zIndex: 2 + Math.round(depth * 3) });
    });
  };
  const side = (units, x0, x1, toward) => {
    const n = units.length; if (!n) return;
    const bosses = units.filter(a => a.isBoss), rest = units.filter(a => !a.isBoss);
    // a boss stands alone at the front with the whole side to itself; its guards stand behind
    if (bosses.length && rest.length) {
      const hB = Math.max(46, Math.min(band * 0.85, H * 0.46));
      // boss on the outer side, guards towards the middle and a step back, so names and bodies don't stack
      const outer = toward > 0, span = x1 - x0, bx0 = outer ? x0 : x0 + span * 0.38, bx1 = outer ? x0 + span * 0.62 : x1;
      const gx0 = outer ? x0 + span * 0.5 : x0, gx1 = outer ? x1 : x0 + span * 0.5;
      placeRow(rest, 0.35, gx0, gx1, toward, Math.max(46, Math.min(band * 0.85, H * 0.46, (gx1 - gx0) * W / rest.length / 0.62)));
      placeRow(bosses, 1, bx0, bx1, toward, hB);
      return;
    }
    const rows = n <= 2 ? 1 : n <= 6 ? 2 : 3, per = Math.ceil(n / rows);
    const hBase = Math.max(46, Math.min(band * 0.85, H * 0.46, (x1 - x0) * W / per / 0.62));
    for (let r = 0; r < rows; r++) placeRow(units.slice(r * per, r * per + per), rows === 1 ? 1 : r / (rows - 1), x0, x1, toward, hBase);
  };
  side(B.enemies.filter(e => e.hp > 0), 0.02, 0.47, 1);
  side(B.heroes, 0.55, 0.98, -1);
}
window.addEventListener('resize', () => { if (B && document.getElementById('battle')) layoutField(); });
const restPose = (a, art) => art.hurt && a.hp > 0 && a.hp < a.maxHp * 0.3 ? art.hurt : art.idle;
function refreshUnits() {
  for (const a of B.all()) {
    const u = document.getElementById('u-' + a.key);
    if (!u) continue;
    const ar = artOf(a), pic = ar && ar.hurt && !u.classList.contains('lunge') && u.querySelector('img.paint');
    if (pic && !pic.src.endsWith(restPose(a, ar))) pic.src = restPose(a, ar);
    u.classList.toggle('ko', a.hp <= 0);
    const bar = u.querySelector('.hpmini i'); if (bar) bar.style.width = pct(a.hp, a.maxHp) + '%';
    u.querySelector('.sts').textContent = stsText(a);
    u.classList.toggle('elite', !!a.elite);
    u.classList.toggle('guard', !!a.guard);
    u.classList.toggle('charging', !!a.charge);
    u.classList.toggle('marked', B.enemies.some(e => e.hp > 0 && e.charge && e.charge.target === a));
  }
  const sg = document.getElementById('surgebar');
  if (sg) { sg.style.width = B.surge + '%'; sg.parentNode.classList.toggle('full', B.surgeReady()); }
}
// Statuses plus the boss and elite states that matter: armour to break, a wind-up, a mirror, a ward.
function stsText(a) {
  const out = Object.keys(a.statuses).map(s => STATUS[s]);
  if (a.plated) out.unshift('Armoured');
  if (a.charge) out.unshift('Winding up!');
  if (a.mirror) out.unshift('Mirror');
  if (a.mech && a.mech.warded && B.alive(B.enemies).some(o => o !== a)) out.unshift('Shielded');
  if (a.side === 'h' && B.enemies.some(e => e.hp > 0 && e.charge && e.charge.target === a)) out.unshift('MARKED');
  return out.join(' ');
}
function drawBars(active) {
  document.getElementById('pbars').innerHTML = B.heroes.map(h => h.isCreature || h.isCompany
    ? `<div class="prow pet ${h.hp <= 0 ? 'ko' : ''}" id="r-${h.key}" data-a="tgt" data-v="${h.key}">
        <div><div class="nm">${esc(h.name)}</div><div class="sts">${Object.keys(h.statuses).map(s => STATUS[s]).join(' ')}</div></div>
        <div style="grid-column:span 2"><div class="num"><span>HP</span><span>${h.hp}/${h.maxHp}</span></div><div class="bar ${h.hp < h.maxHp * .3 ? 'low' : ''}"><i style="width:${pct(h.hp, h.maxHp)}%"></i></div></div>
        <div class="small muted" style="text-align:right">${h.isCompany ? 'Auto' : W.STANCES[h.stance].name}</div></div>`
    : `<div class="prow ${h.hp <= 0 ? 'ko' : ''} ${active === h ? 'active' : ''}" id="r-${h.key}" data-a="tgt" data-v="${h.key}">
    <div><div class="nm">${h.name}</div><div class="sts">${stsText(h)}</div></div>
    <div><div class="num"><span>HP</span><span>${h.hp}/${h.maxHp}</span></div><div class="bar ${h.hp < h.maxHp * .3 ? 'low' : ''}"><i style="width:${pct(h.hp, h.maxHp)}%"></i></div></div>
    <div><div class="num"><span>MP</span><span>${h.mp}/${h.maxMp}</span></div><div class="bar mp"><i style="width:${pct(h.mp, h.maxMp)}%"></i></div></div>
    <div><div class="num"><span>ATB</span></div><div class="bar atb"><i style="width:${h.hp > 0 ? h.gauge : 0}%"></i></div></div></div>`).join('');
}
function updateGauges() {
  for (const h of B.heroes) {
    const r = document.getElementById('r-' + h.key);
    const i = r && r.querySelector('.atb i');
    if (i) i.style.width = (h.hp > 0 ? h.gauge : 0) + '%';
  }
}
function banner(text, big) {
  const b = document.getElementById('banner');
  if (!b) return;
  b.textContent = text; b.classList.add('show'); b.classList.toggle('big', !!big);
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), (big ? 1300 : 900) * (S.opts.speed === 2 ? 0.6 : 1));
}
// A boss changing phase: the screen flashes red, the boss swells and glows from then on, and says what's happening.
async function bossPhase(who, text, stype) {
  text = stype === 'summon' ? `${text}. Reinforcements are coming` : stype === 'buff' ? `${text}. Something has changed in it` : text;
  const u = unitEl(who), f = document.querySelector('#battle .field');
  AU.sfx('gate');
  if (f) { f.classList.remove('phaseflash'); void f.offsetWidth; f.classList.add('phaseflash'); }
  if (u) u.classList.add('enraged');
  shakeField(true);
  warnBanner(`${who.name} changes. ${text}!`);
  await T(1300);
}
function warnBanner(text, good) {
  const f = document.querySelector('#battle .field');
  if (!f) return;
  const d = document.createElement('div');
  d.className = 'warnban' + (good ? ' good' : '');
  d.textContent = text;
  f.appendChild(d);
  setTimeout(() => d.remove(), 2600 * (S.opts.speed === 2 ? 0.6 : 1));
}
function floatText(a, text, cls) {
  const u = document.getElementById('u-' + a.key);
  if (!u) return;
  const f = document.createElement('div');
  f.className = 'float ' + (cls || ''); f.textContent = text;
  u.appendChild(f);
  setTimeout(() => f.remove(), 1000);
}
function pulse(a, cls) {
  const u = document.getElementById('u-' + a.key);
  if (!u) return;
  u.classList.remove(cls); void u.offsetWidth; u.classList.add(cls);
  setTimeout(() => u.classList.remove(cls), 320);
}
async function play(evs) {
  for (const ev of evs) {
    switch (ev.t) {
      case 'say':
        if (ev.combo || ev.awaken) { AU.sfx('surge'); await bigMove(ev.text, ev.combo ? 'combo' : 'awaken', ev.who); break; }
        if (ev.phase && ev.who && ev.who.isBoss) { await bossPhase(ev.who, ev.text, ev.stype); break; }
        banner(ev.text); await T(ev.who ? 380 : 650); break;
      case 'surge': {
        AU.sfx('surge');
        const f = document.querySelector('.field'); f.classList.add('surgeflash'); setTimeout(() => f.classList.remove('surgeflash'), 700);
        if (FX) FX.surge(); shakeField(true);
        await bigMove(ev.text, 'surge', ev.who);
        refreshUnits(); break;
      }
      case 'dmg': {
        const lvl = ev.dot ? 0 : ev.special ? 2 : ev.crit || ev.weak ? 1 : ev.big ? 1 : 0;
        const cls = ev.special ? 'huge' : ev.crit ? 'crit' : ev.weak ? 'weak' : ev.resist ? 'resist' : '';
        floatText(ev.who, ev.n + (ev.crit || ev.special ? '!' : ''), cls);
        if (ev.crit) floatText(ev.who, 'CRITICAL', 'label crit');
        if (ev.weak) floatText(ev.who, 'WEAK!', 'label weak');
        if (ev.resist) floatText(ev.who, ev.who.plated ? 'armour holds' : 'resisted', 'label');
        if (B && B.holdingBack(ev.who) && ev.who.hp <= 1) floatText(ev.who, 'held back', 'label');
        if (ev.reflect) floatText(ev.who, 'reflected!', 'label weak');
        if (ev.dot) floatText(ev.who, STATUS[ev.dot], 'label');
        { const hu = unitEl(ev.who); if (hu) hu.style.setProperty('--kb', ev.who.side === 'h' ? '1' : '-1'); }
        pulse(ev.who, 'hit'); pulse(ev.who, 'flash');
        if (FX) FX.hit(unitEl(ev.who), ev.dot === 'poison' ? 'poison' : (ev.dot === 'burn' || ev.dot === 'the brand' || ev.dot === 'the Ember pulls') ? 'fire' : ev.el || 'phys', lvl > 0);
        AU.sfx(ev.crit || lvl >= 2 ? 'crit' : ev.el === 'fire' ? 'fire' : ev.el === 'frost' ? 'frost' : ev.el && ev.el !== 'phys' ? 'magic' : 'hit');
        refreshUnits(); drawBars();
        if (lvl) await impact(ev.who, lvl);
        await T(lvl ? 260 : 300); break;
      }
      case 'heal': AU.sfx('heal'); floatText(ev.who, '+' + ev.n, 'heal'); if (FX) FX.puff(unitEl(ev.who), 'heal'); refreshUnits(); drawBars(); await T(280); break;
      case 'mp': floatText(ev.who, '+' + ev.n + ' MP', 'mp'); drawBars(); await T(280); break;
      case 'revive': floatText(ev.who, 'Back up!', 'heal'); if (FX) FX.puff(unitEl(ev.who), 'light'); refreshUnits(); drawBars(); await T(400); break;
      case 'status': floatText(ev.who, STATUS[ev.s], 'label'); refreshUnits(); drawBars(); await T(230); break;
      case 'immune': floatText(ev.who, 'Immune', 'label'); await T(230); break;
      case 'warn': {
        AU.sfx(ev.good ? 'crit' : 'gate');
        warnBanner(ev.text, ev.good);
        pulse(ev.who, 'flash'); if (!ev.good) shakeField();
        refreshUnits(); drawBars(); await T(ev.good ? 900 : 1500); break;
      }
      case 'off': refreshUnits(); drawBars(); break;
      case 'ko': {
        AU.sfx('ko');
        const ku = unitEl(ev.who);
        if (ev.who.side === 'e' && ku) { ku.classList.add('dying'); if (FX) FX.puff(ku, 'death'); await T(420); }
        refreshUnits(); drawBars(); await T(200); break;
      }
      case 'tamed': AU.sfx('tame'); floatText(ev.who, 'Tamed!', 'heal'); banner(ev.who.name + ' is tamed!', true); await T(900); break;
      case 'stole': floatText(ev.who, ev.text, 'label'); await T(300); break;
      case 'summon': drawUnits(); pulse(ev.who, 'flash'); banner(ev.who.name + ' joins the fight'); await T(500); break;
      case 'mastery': toast(ev.lvl >= 4 && D.SKILL_EVO[ev.skill] ? `<b>${D.SKILLS[ev.skill].name} mastered!</b> Evolve it from Party, Skills.` : `${D.SKILLS[ev.skill].name} mastery ${'★'.repeat(ev.lvl)}`, ev.lvl >= 4 ? 3500 : 2200); break;
    }
  }
  refreshUnits();
}
async function runBattle() {
  await T(350);
  while (!B.over) {
    const a = B.advance();
    if (!a) break;
    updateGauges();
    await T(a.side === 'h' ? 170 : 130);
    const pre = B.startTurn(a);
    if (pre.length) await play(pre);
    await flareCheck();
    if (B.over) break;
    if (a.hp <= 0) continue;
    if (a.lostTurn) { a.lostTurn = false; drawBars(); continue; }
    let c;
    if (a.isCreature) c = B.creatureChoice(a);
    else if (a.isCompany) c = B.companyChoice(a);
    else if (a.side === 'h') {
      drawBars(a);
      const u0 = document.getElementById('u-' + a.key); if (u0) u0.classList.add('active');
      c = S.opts.auto ? B.autoChoice(a) : await choose(a);
      if (u0) u0.classList.remove('active');
    } else c = B.enemyChoice(a);
    const u = document.getElementById('u-' + a.key);
    await actMotion(a, c, u);
    const ev = B.act(a, c);
    await play(ev);
    await flareCheck();
    duelCheck();
    if (u) u.classList.remove('step', 'lunge', 'cast', 'castheal');
    drawBars();
    if (a.side === 'h') drawCmd();
  }
  await T(400);
  endBattle();
}

function choose(a) { return new Promise(res => { pending = { a, res, mode: 'main' }; drawCmd(); }); }
function resolve(c) {
  const p = pending; pending = null;
  clearTargets(); drawCmd();
  p.res(c);
}
function clearTargets() { document.querySelectorAll('.targetable').forEach(x => x.classList.remove('targetable')); }
function surgeHTML() {
  if (!S.surgeTier) return '';
  return `<div class="surgewrap ${B.surgeReady() ? 'full' : ''}"><span>Surge</span><div class="bar surge"><i id="surgebar" style="width:${B.surge}%"></i></div></div>`;
}
function drawCmd() {
  const el = document.getElementById('cmd');
  if (!el) return;
  const canHold = B && B.heroes.some(h => h.skills && h.skills.includes('tame')) && B.enemies.some(e => e.hp > 0 && e.tpl.tame && !e.isBoss);
  const autoBtn = (canHold ? `<button class="sm holdbtn ${B.holdBack ? 'on' : ''}" data-a="bHold">Hold back ${B.holdBack ? 'on' : 'off'}</button>` : '') + `<button class="sm turnbtn" data-a="bTurn" title="Turn the screen">&#10227; Turn</button>` + `<button class="sm autobtn ${S.opts.auto ? 'on' : ''}" data-a="bAuto">Auto ${S.opts.auto ? 'on' : 'off'}</button>`;
  if (!pending) { el.innerHTML = `<div class="cmdtop"><span class="muted small">${ctx && ctx.arena ? 'Arena' : B && B.boss ? 'Boss fight' : ''}</span>${surgeHTML()}${autoBtn}</div>`; return; }
  const a = pending.a;
  if (pending.mode === 'main') {
    const surge = B.surgeReady() ? `<button class="surgebtn" data-a="bSurge">EMBER SURGE · ${D.SKILLS[D.SURGE[a.id]].name}</button>` : '';
    const beasts = a.skills.includes('tame') ? B.enemies.filter(e => e.hp > 0 && e.tpl.tame && !e.isBoss) : [];
    const best = beasts.sort((x, y) => B.tameOdds(y, a) - B.tameOdds(x, a))[0];
    const tameBtn = best ? `<button class="gold" style="width:100%;margin-bottom:8px" data-a="bSkill" data-v="tame">Tame · best odds ${Math.round(B.tameOdds(best, a) * 100)}% (${esc(best.name)})</button>` : '';
    const kindle = a.id === 'isolde' && warOn() && !B.kindled ? `<button class="kindlebtn" data-a="bKindle">Kindle the Ember <span class="small">(${S.toll || 0} so far)</span></button>` : '';
    el.innerHTML = `<div class="cmdtop"><b class="serif">${a.name}'s turn</b>${surgeHTML()}${autoBtn}</div>${surge}${kindle}${tameBtn}
      <div class="grid2"><button class="primary" data-a="bAttack">Attack</button><button data-a="bSkills">Skills</button>
      <button data-a="bItems">Items</button><button data-a="bDefend">Defend</button></div>
      ${B.boss ? '' : '<button class="link" style="width:100%;margin-top:6px" data-a="bFlee">Try to run</button>'}`;
  } else if (pending.mode === 'skills') {
    const list = a.skills.filter(s => s !== 'attack');
    el.innerHTML = `<div class="cmdtop"><b class="serif">${a.name} · MP ${a.mp}</b><button class="sm" data-a="bBack">Back</button></div>
      ${list.length ? list.map(s => {
        const sk = D.SKILLS[s], cost = B.mpCost(a, sk), lv = E.masteryLevel(S.heroes[a.id].mastery[s]);
        return `<button class="skill" data-a="bSkill" data-v="${s}" ${a.mp < cost ? 'disabled' : ''}><span>${sk.name} <span style="color:var(--gold);font-size:.75rem">${'★'.repeat(lv)}</span></span><span class="c">${cost ? cost + ' MP' : ''}</span></button>`;
      }).join('') : '<p class="muted">No skills yet. Learn talents from the Party menu.</p>'}`;
  } else if (pending.mode === 'items') {
    const list = Object.keys(D.ITEMS).filter(k => S.bag[k] > 0 && !D.ITEMS[k].field);
    el.innerHTML = `<div class="cmdtop"><b class="serif">Items</b><button class="sm" data-a="bBack">Back</button></div>
      ${list.length ? list.map(k => `<button class="skill" data-a="bItem" data-v="${k}"><span>${D.ITEMS[k].name}</span><span class="c">× ${S.bag[k]}</span></button>`).join('') : '<p class="muted">Nothing usable.</p>'}`;
  } else if (pending.mode === 'target') {
    el.innerHTML = `<div class="cmdtop"><b class="serif">${pending.label}: choose a target</b><button class="sm" data-a="bBack">Back</button></div>
      <p class="muted small">Tap ${pending.kind === 'enemy' ? 'an enemy' : 'a party member'} above.${pending.hint ? ' ' + pending.hint : ''}</p>`;
  }
}
function startTargeting(kind, choice, label, hint) {
  pending.mode = 'target'; pending.kind = kind; pending.choice = choice; pending.label = label; pending.hint = hint;
  clearTargets();
  const list = kind === 'enemy' ? B.enemies.filter(e => e.hp > 0) : kind === 'deadAlly' ? B.heroes.filter(h => h.hp <= 0) : B.heroes.filter(h => h.hp > 0);
  if (!list.length) { toast('No one to target.'); pending.mode = 'main'; drawCmd(); return; }
  if (list.length === 1) { resolve(Object.assign({}, choice, { target: list[0] })); return; }
  for (const t of list) { const u = document.getElementById('u-' + t.key); if (u) u.classList.add('targetable'); }
  drawCmd();
}
ACT.tgt = key => {
  if (!pending || pending.mode !== 'target') return;
  const t = B.all().find(x => x.key === key);
  if (!t) return;
  const ok = pending.kind === 'enemy' ? (t.side === 'e' && t.hp > 0) : pending.kind === 'deadAlly' ? (t.side === 'h' && t.hp <= 0) : (t.side === 'h' && t.hp > 0);
  if (!ok) return;
  resolve(Object.assign({}, pending.choice, { target: t }));
};
ACT.bAttack = () => startTargeting('enemy', { kind: 'skill', id: 'attack' }, 'Attack');
ACT.bSkills = () => { pending.mode = 'skills'; drawCmd(); };
ACT.bItems = () => { pending.mode = 'items'; drawCmd(); };
ACT.bBack = () => { pending.mode = 'main'; clearTargets(); drawCmd(); };
ACT.bDefend = () => resolve({ kind: 'defend' });
ACT.bFlee = () => resolve({ kind: 'flee' });
ACT.bKindle = () => resolve({ kind: 'kindle' });
ACT.bSurge = () => {
  const sk = D.SKILLS[D.SURGE[pending.a.id]];
  if (sk.target === 'enemy') startTargeting('enemy', { kind: 'surge' }, sk.name);
  else resolve({ kind: 'surge' });
};
ACT.bSkill = s => {
  const sk = D.SKILLS[s], c = { kind: 'skill', id: s };
  if (sk.type === 'tame') {
    const beasts = B.enemies.filter(e => e.hp > 0 && e.tpl.tame && !e.isBoss);
    if (!beasts.length) { toast('Nothing here can be tamed.'); return; }
    const odds = beasts.map(e => `${e.name} ${Math.round(B.tameOdds(e, pending.a) * 100)}%`).join(', ');
    startTargeting('enemy', c, 'Tame', `Odds now: ${odds}. Wear them down first.`);
    return;
  }
  if (sk.target === 'enemy' || sk.target === 'ally' || sk.target === 'deadAlly') startTargeting(sk.target, c, sk.name);
  else resolve(c);
};
ACT.bItem = k => {
  const it = D.ITEMS[k], c = { kind: 'item', id: k };
  if (it.target === 'ally' || it.target === 'deadAlly') startTargeting(it.target, c, it.name);
  else resolve(c);
};
ACT.bHold = () => { B.holdBack = !B.holdBack; toast(B.holdBack ? 'Holding back: blows leave beasts on 1 HP so Hesk can tame them.' : 'No holding back.', 2200); drawCmd(); };
ACT.bAuto = () => {
  S.opts.auto = !S.opts.auto; save();
  if (S.opts.auto && pending) resolve(B.autoChoice(pending.a));
  else drawCmd();
};

function endBattle() {
  const res = E.finishBattle(S, B);
  AU.play(null); AU.sfx(res.won ? 'victory' : res.fled ? 'click' : 'defeat');
  if (Object.keys(res.levels || {}).length) setTimeout(() => AU.sfx('level'), 700);
  const c = ctx, area = c.area;
  let nodeOut = null, bossScenes = null;
  if (res.won && c.node) nodeOut = E.winNode(S, area, c.node);
  const huntOut = c.ground ? E.huntResult(S, area, res) : null;
  if (c.ground && res.fled) S.hunt = null;
  const bountyOut = res.won && res.kills ? E.bountyKills(S, area, res.kills) : [];
  if (res.won && c.boss && !c.arena && !c.story) bossScenes = E.clearArea(S, area);
  if (bossScenes && STAGE_AT[area] && S.roster.includes('hero') && (S.heroStage || 1) < STAGE_AT[area]) S.flags.stagePending = STAGE_AT[area];
  if (bossScenes && area === 'tower') {
    chapterEnd();
    bossScenes = [E.pages(S) >= 3 ? 'hale_choice' : 'warden_end_dark', 'chapter_end'];
    dynScenes.chapter_end = null;
    S.flags.pendingEnd = true;
  }
  save();
  const close = () => { if (FX) { FX.stop(); FX = null; } const b = document.getElementById('battle'); if (b) b.remove(); document.body.style.overflow = ''; B = null; if (window.CINE) CINE.setMode('battle', false); };
  if (c.custom) { close(); c.custom(res); return; }
  if (c.war) { warBattleEnd(res, c, close); return; }
  if (c.arena) {
    if (!res.won) {
      E.healParty(S); save();
      overlay(`<div class="sheet" style="text-align:center"><h2>Beaten</h2><p>The crowd groans. The healers drag you off the sand and patch you up.</p><p class="muted">No harm done. Train, forge and come back.</p>
        <button class="primary big" data-a="afterArena">Back to the pit</button></div>`, 'center');
      ACT.afterArena = () => { closeOverlay(); close(); go('market'); };
      return;
    }
    const out = E.arenaWin(S, c.arena), bout = E.findBout(c.arena);
    E.healParty(S); save();
    const xpLines = S.party.map(id => res.heroXp[id] ? `${heroName(id)} +${res.heroXp[id]} XP${res.levels[id] ? ` <b style="color:var(--gold)">Level ${S.heroes[id].lvl}!</b>` : ''}` : '').filter(Boolean).join('<br>');
    overlay(`<div class="sheet" style="text-align:center"><h2>${bout.final && out.first ? 'Champion!' : 'The crowd roars'}</h2>
      <p class="small">${xpLines}</p><p><span class="goldtxt">+${res.gold} gold</span></p>
      <p><b style="color:var(--gold)">${out.first ? 'Prize: ' : ''}${out.got.join(', ')}</b></p>
      <button class="primary big" data-a="afterArena">Continue</button></div>`, 'center');
    ACT.afterArena = () => {
      closeOverlay(); close(); go('market');
      const after = () => { if (out.gearUid) equipPrompt(E.gearOf(S, out.gearUid)); };
      if (out.creature && !S.flags.seen.fox_won) scene('fox_won', () => { go('market'); after(); });
      else after();
    };
    return;
  }
  if (res.fled) { close(); go('area', { id: area, msg: 'You got away. Nobody\'s proud of it.' }); return; }
  if (!res.won) {
    const lost = E.defeatPenalty(S); save();
    overlay(`<div class="sheet" style="text-align:center"><h2>Defeated</h2><p>The party drags itself back to Emberwake and wakes the next morning, sore but alive.</p>
      <p class="muted">Lost ${lost} gold. Everything else is kept, including experience. Train, forge, learn, then go again.</p>
      <button class="primary big" data-a="afterLoss">Back to the keep</button></div>`, 'center');
    ACT.afterLoss = () => { closeOverlay(); close(); go('keep'); };
    return;
  }
  const lines = [];
  for (const id of S.roster) {
    const xp = res.heroXp[id], bx = res.bench[id], lv = res.levels[id];
    if (!xp && !bx && !S.party.includes(id)) continue;
    lines.push(`<div class="spread"><span>${heroName(id)}${bx ? ' <span class="muted small">(bench)</span>' : ''}</span><span>${xp || bx ? '+' + (xp || bx) + ' XP' : '<span class="muted">Knocked out, no XP</span>'}${lv ? ` <b style="color:var(--gold)">Level ${S.heroes[id].lvl}!</b>` : ''}</span></div>`);
  }
  if (res.creature) lines.push(`<div class="spread"><span>${res.creature.name}</span><span>+${res.creature.xp} XP${res.creature.ups ? ` <b style="color:var(--gold)">Level ${res.creature.lvl}!</b>` : ''}</span></div>`);
  const loot = [];
  for (const m in res.mats) loot.push(`${res.mats[m]} ${D.MATS[m].name}`);
  for (const i in res.items) loot.push(`${res.items[i]} ${D.ITEMS[i].name}`);
  for (const g of res.gear) loot.push(`<b style="color:var(--gold)">${D.GEAR[g].name}</b>`);
  for (const u of (res.loot || [])) { const g = E.gearOf(S, u); if (g) loot.push(gearLabel(g)); }
  if (nodeOut && nodeOut.got && nodeOut.got.length) loot.push(...nodeOut.got.map(x => `<b style="color:var(--gold)">${x}</b>`));
  if (huntOut) loot.push(...huntOut.got.map(x => `<b style="color:var(--gold)">${x}</b>`));
  const chainLine = c.ground ? `<p class="small" style="color:var(--gold)">Hunting chain ${E.huntChain(S, area)}. Next fight pays ×${E.huntMult(S, area).toFixed(1)}. A short breather: everyone standing gets back a fifth of their health.</p>` : '';
  const bountyLine = bountyOut.map(o => `<p class="small" style="color:var(--good)"><b>Bounty paid:</b> ${o.b.need} ${D.ENEMIES[o.b.t].name}. ${o.got.join(', ')}</p>`).join('');
  const anyLevel = Object.keys(res.levels).length;
  const SCAR_TXT = { art: id => `learns <b>${D.SKILLS[D.HARD_ART[id]].name}</b>`, hardened: () => 'is battle-hardened: +6% every stat', art2: id => `${D.SKILLS[D.HARD_ART[id]].name} grows stronger`, legend: () => 'is a legend: +12% every stat, +5 critical' };
  const hardLine = res.hard ? `<p class="small" style="color:var(--ember)"><b>Hard:</b> +50% experience, gold and materials. Scars +${res.scars}.</p>`
    + (res.hardTomes || []).map(n => `<p class="small" style="color:var(--gold)"><b>First Hard kill of ${esc(n)}:</b> a Tome of Insight for everyone.</p>`).join('')
    + (res.scarUps || []).map(u => `<p style="color:var(--gold)"><b>${esc(heroName(u.id))}</b> ${SCAR_TXT[u.k](u.id)}!</p>`).join('') : '';
  overlay(`<div class="sheet"><h2>Victory</h2><div class="list">${lines.join('')}</div>
    <p><span class="goldtxt">+${res.gold} gold</span>${loot.length ? ' · ' + loot.join(', ') : ''}</p>
    ${chainLine}${bountyLine}${hardLine}
    ${res.tamed.length ? `<p style="color:var(--good)"><b>Tamed: ${res.tamed.join(', ')}!</b> It's in your kennels. Set it as your companion from Creatures at the keep.</p>` : ''}
    ${(S.dexNews || []).map(t => `<p style="color:var(--gold)"><b>Beast book: ${t}</b></p>`).join('')}
    ${anyLevel ? '' : nextUpLines(2)}
    <button class="primary big" data-a="afterWin">Continue</button></div>`, 'center');
  S.dexNews = []; save();
  ACT.afterWin = () => {
    closeOverlay(); close();
    const queue = [];
    if (anyLevel) queue.push(() => levelUpScreen(res, next));
    if (S.creatures.length > E.capacity(S)) queue.push(() => makeRoom(next));
    for (const ev of (res.evolved || [])) queue.push(() => evolveScreen(ev, next));
    for (const u of (res.loot || [])) { const inst = E.gearOf(S, u); if (inst && E.gearRarity(inst) >= 2) queue.push(() => { equipPrompt(inst); ACT.closeOv = () => { closeOverlay(); ACT.closeOv = () => closeOverlay(); next(); }; }); }
    for (const g of res.gear) { const inst = S.gear.slice().reverse().find(x => x.id === g); if (inst) queue.push(() => { equipPrompt(inst); ACT.closeOv = () => { closeOverlay(); ACT.closeOv = () => closeOverlay(); next(); }; }); }
    if (huntOut && huntOut.gearUid) queue.push(() => { equipPrompt(E.gearOf(S, huntOut.gearUid)); ACT.closeOv = () => { closeOverlay(); ACT.closeOv = () => closeOverlay(); next(); }; });
    if (nodeOut && nodeOut.gearUid) queue.push(() => { equipPrompt(E.gearOf(S, nodeOut.gearUid)); ACT.closeOv = () => { closeOverlay(); ACT.closeOv = () => closeOverlay(); next(); }; });
    if (area && !c.boss && !c.story && !c.arena && !c.apex && window.MINI && Math.random() < E.strongboxChance(S, area, c.ground)) queue.push(() => strongbox(area, next));
    function next() {
      ACT.closeOv = () => closeOverlay();
      const f = queue.shift();
      if (f) { f(); return; }
      if (c.onWin) { c.onWin(); return; }
      if (bossScenes && area === 'tower') {
        scene(bossScenes[0], () => { chapterEnd(); scene('chapter_end', () => go('keep')); });
        return;
      }
      if (c.node === 'w13' && !nodeOut.scene) { go('area', { id: area, msg: 'The upper stair is clear.' }); afterStair(); return; }
      if (bossScenes) {
        scenes(bossScenes.slice(), () => { go('keep'); if (!E.area(area).c2 && area !== 'tower') toast('A new area is open on the map. Check the noticeboard too.', 3500); });
        return;
      }
      if (nodeOut && nodeOut.scene) {
        scene(nodeOut.scene, () => {
          go('area', { id: area, msg: null });
          if (S.roster.includes('dace') && nodeOut.scene === 'dace_join') joinCard('dace');
          if (nodeOut.scene === 'lantern_got' || nodeOut.scene === 'seal_found') toast(nodeOut.scene === 'seal_found' ? 'Take the seal back to the knight\'s tomb.' : `Lanterns found: ${E.lanterns(S)} of 3.`, 3000);
        });
        return;
      }
      if (c.after) { go('area', { id: area, msg: null }); c.after(); return; }
      go('area', { id: area, msg: 'The fight is won.' });
    }
    next();
  };
}
// A strongbox off one of the fallen: Dace picks it with you, or you leave it.
function strongbox(area, then) {
  const pins = E.lockPins(area);
  overlay(`<div class="sheet" style="text-align:center"><h2>Strongbox</h2><p>One of them was carrying an iron box with a proper lock on it. ${pins} pins.</p>
    <p class="muted small">Dace can talk you through it. Three picks. A clean pick, with none broken, pays better.</p>
    <button class="primary big" data-a="sbPick">Pick it</button><button class="big" data-a="sbLeave">Leave it</button></div>`, 'center');
  ACT.sbLeave = () => { closeOverlay(); then(); };
  ACT.sbPick = () => {
    closeOverlay();
    MINI.lock({ name: 'Strongbox', pins, picks: 3, mild: !!S.opts.mild, bg: (window.ART_BG || {})[area] || backdropFor(), face: (window.ART.dace || {}).portrait,
      reward: (won, clean) => won ? (clean ? 'A clean pick. The good stuff is still in one piece.' : 'Open, and only slightly dented.') : 'Jammed for good. Dace kicks it into a ditch.',
      onDone: (won, clean) => {
        if (!won) { then(); return; }
        const r = E.openStrongbox(S, area, clean); save();
        toast('Strongbox: ' + r.got.join(', '), 4000);
        if (r.gearUid) { const inst = E.gearOf(S, r.gearUid); if (inst && E.gearRarity(inst) >= 2) { equipPrompt(inst); ACT.closeOv = () => { closeOverlay(); ACT.closeOv = () => closeOverlay(); then(); }; return; } }
        then();
      } });
  };
}
// The level up screen: every stat that went up, old and new, then what's close.
const LV_STATS = [['maxHp', 'HP'], ['maxMp', 'MP'], ['str', 'Strength'], ['mag', 'Magic'], ['def', 'Defence'], ['res', 'Resistance'], ['spd', 'Speed'], ['crit', 'Critical %']];
function levelUpScreen(res, then) {
  const ids = Object.keys(res.levels);
  const cards = ids.map(id => {
    const h = S.heroes[id], a = res.before[id], b = E.heroStats(S, id), ups = res.levels[id];
    const rows = LV_STATS.filter(([k]) => b[k] !== a[k]).map(([k, n]) => `<div class="lvrow"><span>${n}</span><span class="muted">${a[k]}</span><span class="arrow">→</span><b>${b[k]}</b><span class="up">+${b[k] - a[k]}</span></div>`).join('');
    const near = E.nextUp(S, id).slice(0, 3).map(x => `<div class="small nextup">▸ ${x.text}</div>`).join('');
    return `<div class="lvcard"><div class="spread"><div style="display:flex;align-items:center;gap:8px">${img(D.HEROES[id].sprite, 3)}<b class="serif" style="font-size:1.1rem">${heroName(id)}</b></div>
      <div class="lvnum"><span class="muted">Lv ${h.lvl - ups}</span> → <b>${h.lvl}</b></div></div>
      ${rows}<div class="small" style="color:var(--gold);margin-top:4px">+${2 * ups} talent points</div>${near ? `<div style="margin-top:6px">${near}</div>` : ''}</div>`;
  }).join('');
  const cr = res.creature && res.creature.ups ? `<div class="lvcard"><div class="spread"><b>${esc(res.creature.name)}</b><div class="lvnum"><span class="muted">Lv ${res.creature.lvl - res.creature.ups}</span> → <b>${res.creature.lvl}</b></div></div>${E.creatureNextUp(S) ? `<div class="small nextup">▸ ${E.creatureNextUp(S)}</div>` : ''}</div>` : '';
  overlay(`<div class="sheet levelup"><h2 class="lvtitle">Level up!</h2>${cards}${cr}
    <p class="muted small" style="text-align:center">Spend talent points from Party.</p>
    <button class="primary big" data-a="lvDone">Continue</button></div>`, 'center');
  ACT.lvDone = () => { closeOverlay(); then(); };
}
// One or two nudges for the victory screen: whatever is closest to happening.
function nextUpLines(n) {
  const all = [];
  const cn = E.creatureNextUp(S);
  if (cn) all.push({ when: 0.5, text: cn });
  for (const id of S.party) for (const x of E.nextUp(S, id)) all.push({ when: x.when, text: `${heroName(id)}: ${x.text}` });
  all.sort((a, b) => a.when - b.when);
  return all.length ? `<div style="margin:6px 0">${all.slice(0, n).map(x => `<div class="small nextup">▸ ${x.text}</div>`).join('')}</div>` : '';
}
function evolveScreen(ev, then) {
  const c = S.creatures.find(x => E.creatureName(x) === ev.to);
  const sprite = c ? E.creatureSprite(c) : null;
  overlay(`<div class="sheet" style="text-align:center"><p class="muted">Something is happening to ${esc(ev.from)}...</p>
    ${sprite ? `<div class="evo">${img(ev.mythic ? sprite : ev.final ? sprite.slice(0, -1) : sprite.split('@')[0], 4)}<span>→</span>${img(sprite, 4)}</div>` : ''}
    <h2>${esc(ev.from)} became a ${esc(ev.to)}!</h2><p class="muted small">${ev.mythic ? 'An Elder: a quarter stronger again, with a move that changes fights.' : ev.final ? 'Its last form but one. Stronger in every way, with its most powerful move. At level ' + W.EVO3_LVL + ' it can become an Elder.' : W.STANCES[ev.form].name + ' form, shaped by how it fought. It\'s stronger in every way and learned new moves.'}</p>
    <button class="primary big" data-a="evoOk">Brilliant</button></div>`, 'center');
  ACT.evoOk = () => { closeOverlay(); then(); };
}

// For tests run in a headless browser: a window onto the running game.
window.__ew = { get S() { return S; }, get B() { return B; }, startBattle, ACT, go };

// ---------- Boot ----------
go('title');
})();
