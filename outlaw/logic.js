// Outlaw Sky: characters, the fight engine and progress rules. No drawing in here, so tools/sim.js can run it in Node.
(function (root) {
'use strict';
const L = {};
// ---------- statuses. good: 1 helps, 0 hurts ----------
L.ST = {
  taunt: { n: 'Taunt', good: 1, d: 'Enemies have to attack this one' }, up: { n: 'Power up', good: 1, d: 'Hits 40% harder' }, guard: { n: 'Guard', good: 1, d: 'Takes 35% less damage' },
  quick: { n: 'Quick', good: 1, d: '30% faster' }, regen: { n: 'Mending', good: 1, d: 'Heals 6% each turn' }, hide: { n: 'Hidden', good: 1, d: 'Can\u2019t be targeted' }, riposte: { n: 'Riposte', good: 1, d: 'Hits back when hit' },
  burn: { n: 'Burn', good: 0, d: 'Loses 4% health each turn. Scrap shields soak it up' }, shock: { n: 'Shock', good: 0, d: 'Can\u2019t be given anything good, and heals half as much' }, stun: { n: 'Stun', good: 0, d: 'Misses a turn' }, slow: { n: 'Slow', good: 0, d: '30% slower' },
  weak: { n: 'Weak', good: 0, d: 'Hits 35% softer' }, crack: { n: 'Cracked', good: 0, d: 'Takes 35% more damage' }, blind: { n: 'Blind', good: 0, d: 'Half its hits miss' }, mark: { n: 'Marked', good: 0, d: 'Always in reach, crits land more' },
};
L.FAC = { drift: { n: 'Drifters', c: '#ffb23e', d: 'Fast. Crits earn extra turns.' }, scrap: { n: 'Scrap', c: '#4fd0e8', d: 'Shields, shocks and repairs.' }, kin: { n: 'Kindled', c: '#ff6a3d', d: 'Burn everything, heal off the flames.' }, dom: { n: 'Dominion', c: '#c23b52', d: 'The empire.' } };
// ---------- ability pieces. to: t chosen, foes, self, allies, low (most hurt ally), fac (own faction) ----------
const hit = (m, o) => ({ k: 'hit', m, n: 1, to: 't', ...o }), put = (s, n, to, ch) => ({ k: 'put', s, n, to: to || 't', ch: ch == null ? 1 : ch }), heal = (m, to) => ({ k: 'heal', m, to: to || 'low' }), shield = (m, to) => ({ k: 'shield', m, to: to || 'self' }), tm = (v, to) => ({ k: 'tm', v, to: to || 'self' }), clean = to => ({ k: 'clean', to: to || 'allies' }), strip = to => ({ k: 'strip', to: to || 't' }), help = (n, fac) => ({ k: 'help', n, fac });
const A = (n, d, v, cd, t, fx, after) => ({ n, d, v, cd, t, fx, after });
const isF = f => u => u.def.fac === f;
// p: what a character always does. lead: what they add when they're the leader. Both are told about everything that happens.
const C = L.C = {
  // ----- Drifters -----
  tally: { n: 'Tally Voss', role: 'Leader', fac: 'drift', hp: 1020, atk: 126, df: 36, spd: 118, crit: .25, kit: [
    A('Quick Draw', 'Two shots.', 'shot', 0, 'foe', [hit(.58, { n: 2 })]), A('All Together', 'Shoots, then two allies join in on the same target.', 'shot', 4, 'foe', [hit(.8), help(2)]), A('Empty the Chamber', 'Six shots. Cracks the target.', 'shot', 5, 'foe', [put('crack', 2), hit(.42, { n: 6 })])],
    pt: ['Lucky', 'Each crit moves Tally forward 10%.'], p(b, u, e) { if (e.e === 'hit' && e.u === u && e.crit) b.tm(u, .1); },
    lt: 'Drifters start 25% forward. When one crits, they move forward 12%.', lead(b, u, e) { if (e.e === 'start') b.live(u.side).filter(isF('drift')).forEach(a => b.tm(a, .25)); if (e.e === 'hit' && e.crit && e.u.side === u.side && isF('drift')(e.u) && !e.react) b.tm(e.u, .12); } },
  moss: { n: 'Moss', role: 'Tank', fac: 'drift', hp: 1680, atk: 105, df: 62, spd: 96, crit: .1, kit: [
    A('Haymaker', 'A heavy punch that may leave them weak.', 'smash', 0, 'foe', [hit(1), put('weak', 1, 't', .5)]), A('Come On Then', 'Taunts for two turns behind a guard, and heals.', 'roar', 4, 'self', [put('taunt', 2, 'self'), put('guard', 2, 'self'), heal(.15, 'self')]), A('Table Flip', 'Hits everyone and slows them.', 'quake', 5, 'foes', [hit(.6, { to: 'foes' }), put('slow', 2, 'foes', .6)])],
    pt: ['Don\u2019t Touch Them', 'When an ally drops below half health, Moss taunts for a turn. Once each.'], p(b, u, e) { if (e.e === 'hit' && e.t.side === u.side && e.t !== u && e.t.hp > 0 && e.t.hp < e.t.mhp / 2 && !(u.mem.seen || (u.mem.seen = {}))[e.t.uid]) { u.mem.seen[e.t.uid] = 1; b.put(u, u, 'taunt', 1); } } },
  six: { raw: 1, n: 'Sixpence', role: 'Attacker', fac: 'drift', hp: 880, atk: 188, df: 26, spd: 108, crit: .3, kit: [
    A('Paid Shot', 'One clean shot. Much stronger on a marked target.', 'snipe', 0, 'foe', [hit(1.05, { x: { s: 'mark', m: 1.35 } })]), A('Name on a List', 'Marks a target and shoots it.', 'snipe', 3, 'foe', [put('mark', 3), hit(.9)]), A('Long Goodbye', 'A huge shot. A kill makes it ready again.', 'snipe', 5, 'foe', [hit(2.5, { low: .4, lm: 1.4 })], (b, u, t, r) => { if (r.kills) u.cd[2] = 0; })],
    pt: ['Bounty', 'Shots go straight through shields. Any marked enemy going down gives Sixpence a full turn.'], p(b, u, e) { if (e.e === 'down' && e.t.side !== u.side && e.marked) b.tm(u, 1); } },
  doc: { n: 'Doc Halloran', role: 'Healer', fac: 'drift', hp: 1080, atk: 100, df: 36, spd: 112, crit: .1, kit: [
    A('Sharp Scratch', 'A dart. Heals the most hurt ally a little.', 'dart', 0, 'foe', [hit(.85), heal(.07)]), A('Patch Up', 'Heals the whole squad and clears what\u2019s hurting them.', 'heal', 4, 'allies', [clean(), heal(.24, 'allies')]), A('Something Stronger', 'One ally hits harder, runs quicker and moves forward half a turn.', 'buff', 4, 'ally', [put('up', 2), put('quick', 2), tm(.5, 't')])],
    pt: ['House Call', 'The first ally to drop below 30% gets healed for 25%.'], p(b, u, e) { if (e.e === 'hit' && !u.mem.used && e.t.side === u.side && e.t.hp > 0 && e.t.hp < e.t.mhp * .3) { u.mem.used = 1; b.heal(u, e.t, .25); } } },
  nim: { n: 'Nim', role: 'Trickster', fac: 'drift', hp: 940, atk: 164, df: 24, spd: 132, crit: .28, kit: [
    A('Light Fingers', 'A stab that steals 15% of their turn.', 'slash', 0, 'foe', [hit(.92), tm(-.15, 't'), tm(.15)]), A('Smoke Pellet', 'Hides, and blinds two turns of every enemy\u2019s aim.', 'smoke', 5, 'self', [put('hide', 2, 'self'), put('blind', 1, 'foes', .65)]), A('Finders Keepers', 'Steals everything good from the target, then stabs twice.', 'slash', 4, 'foe', [{ k: 'steal', to: 't' }, hit(.85, { n: 2 })])],
    pt: ['From the Shadows', 'Hits from hiding always crit.'], p() { }, sure: u => !!u.st.hide },
  // ----- Scrap -----
  foreman: { n: 'Foreman 9', role: 'Leader', fac: 'scrap', hp: 1600, atk: 182, df: 52, spd: 110, crit: .12, kit: [
    A('Rivet Gun', 'A rivet that usually shocks.', 'shot', 0, 'foe', [hit(1), put('shock', 2, 't', .75)]), A('Safety First', 'Shields the whole squad.', 'shield', 4, 'allies', [shield(.17, 'allies')]), A('Overtime', 'Scrap allies hit harder and move forward 30%.', 'buff', 5, 'allies', [put('up', 2, 'fac'), tm(.3, 'fac')])],
    pt: ['Union Rules', 'Takes 25% less damage while shielded.'], p() { }, tough: u => u.sh > 0 ? .75 : 1,
    lt: 'Scrap start with a shield worth 16% of their health. When one breaks, the attacker is shocked and slowed.', lead(b, u, e) { if (e.e === 'start') b.live(u.side).filter(isF('scrap')).forEach(a => b.shield(u, a, .16)); if (e.e === 'break' && e.t.side === u.side && isF('scrap')(e.t) && e.u && e.u.side !== u.side) { b.put(u, e.u, 'shock', 2); b.put(u, e.u, 'slow', 1); } } },
  bulwark: { n: 'Bulwark', role: 'Tank', fac: 'scrap', hp: 1700, atk: 108, df: 72, spd: 94, crit: .08, kit: [
    A('Shield Bash', 'A bash that slows.', 'smash', 0, 'foe', [hit(.95), put('slow', 1, 't', .6)]), A('Plant Feet', 'Shields itself and taunts for two turns.', 'shield', 4, 'self', [shield(.28), put('taunt', 2, 'self')]), A('Wide Load', 'Rams everyone. May stun.', 'quake', 5, 'foes', [hit(.55, { to: 'foes' }), put('stun', 1, 'foes', .3)])],
    pt: ['Spare Plating', 'Gains a small shield at the start of each turn.'], p(b, u, e) { if (e.e === 'turn' && e.u === u) b.shield(u, u, .06); } },
  tinker: { n: 'Tinker', role: 'Healer', fac: 'scrap', hp: 980, atk: 92, df: 40, spd: 114, crit: .1, kit: [
    A('Spot Weld', 'A spark that may shock. Shields the most hurt ally.', 'zap', 0, 'foe', [hit(.8), put('shock', 1, 't', .4), shield(.07, 'low')]), A('Running Repairs', 'Heals everyone, then keeps them mending.', 'heal', 5, 'allies', [heal(.11, 'allies'), put('regen', 2, 'allies')]), A('Off and On Again', 'Brings a fallen ally back with 35% health. If nobody\u2019s down, a big heal.', 'revive', 6, 'allies', [{ k: 'raise', m: .35 }])],
    pt: ['Spare Parts', 'Each time a shield breaks, Tinker moves forward 10%.'], p(b, u, e) { if (e.e === 'break') b.tm(u, .1); } },
  coil: { n: 'Coil', role: 'Attacker', fac: 'scrap', hp: 960, atk: 192, df: 32, spd: 111, crit: .2, kit: [
    A('Static', 'A bolt that shocks. Hits shocked enemies harder.', 'zap', 0, 'foe', [hit(.95, { x: { s: 'shock', m: 1.3 } }), put('shock', 2, 't', .7)]), A('Chain Lightning', 'Hits everyone, harder if they\u2019re shocked.', 'zap', 4, 'foes', [hit(.72, { to: 'foes', x: { s: 'shock', m: 1.45 } })]), A('Overload', 'A massive jolt. Stuns if they were shocked.', 'zap', 5, 'foe', [{ k: 'putif', s: 'stun', if: 'shock', n: 1, to: 't' }, hit(2.1)])],
    pt: ['Live Wire', 'Anyone who hits Coil is shocked.'], p(b, u, e) { if (e.e === 'hit' && e.t === u && !e.react) b.put(u, e.u, 'shock', 1); } },
  hush: { n: 'Hush', role: 'Attacker', fac: 'scrap', hp: 950, atk: 192, df: 32, spd: 120, crit: .24, kit: [
    A('Wrist Blade', 'A cut. Harder if they have nothing good on them.', 'slash', 0, 'foe', [hit(1, { bare: 1.25 })]), A('Mute', 'Strips everything good and shocks.', 'slash', 4, 'foe', [strip(), put('shock', 2), hit(1.1)]), A('Decommission', 'Double damage on anyone under half health.', 'slash', 5, 'foe', [hit(1.55, { low: .5, lm: 2 })])],
    pt: ['No Witnesses', 'A kill hides Hush for a turn and moves it forward 40%.'], p(b, u, e) { if (e.e === 'down' && e.u === u) { b.put(u, u, 'hide', 1); b.tm(u, .4); } } },
  // ----- the Kindled -----
  oru: { n: 'Abbot Oru', role: 'Leader', fac: 'kin', hp: 1280, atk: 134, df: 46, spd: 104, crit: .12, kit: [
    A('Censer', 'A swing that always burns.', 'fire', 0, 'foe', [hit(.95), put('burn', 2)]), A('Ring the Bell', 'Kindled allies attack the target with him.', 'fire', 5, 'foe', [hit(.95), help(4, 'kin')]), A('Last Sermon', 'Burns everyone twice over and weakens them.', 'firestorm', 5, 'foes', [hit(.45, { to: 'foes' }), put('burn', 3, 'foes'), put('weak', 2, 'foes', .5)])],
    pt: ['Steady Flame', 'Can\u2019t be burned or stunned.'], p() { }, immune: ['burn', 'stun'],
    lt: 'Whenever a burn hurts an enemy, every Kindled ally heals 3%.', lead(b, u, e) { if (e.e === 'burn' && e.t.side !== u.side) b.live(u.side).filter(isF('kin')).forEach(a => b.heal(u, a, .03, 1)); } },
  vey: { n: 'Sister Vey', role: 'Attacker', fac: 'kin', hp: 860, atk: 158, df: 28, spd: 122, crit: .26, kit: [
    A('Twin Flames', 'Two cuts, harder on anyone burning.', 'flameslash', 0, 'foe', [hit(.52, { n: 2, x: { s: 'burn', m: 1.35 } })]), A('Light Them Up', 'A cut that burns for three turns and cracks.', 'flameslash', 3, 'foe', [hit(.9), put('burn', 3), put('crack', 2)]), A('Dance of Embers', 'Cuts everyone, harder on anyone burning.', 'flameslash', 5, 'foes', [hit(.8, { to: 'foes', x: { s: 'burn', m: 1.5 } })])],
    pt: ['Fed by Fire', 'Moves forward 6% each time an enemy burns.'], p(b, u, e) { if (e.e === 'burn' && e.t.side !== u.side) b.tm(u, .06); } },
  tull: { n: 'Brother Tull', role: 'Tank', fac: 'kin', hp: 1500, atk: 100, df: 60, spd: 94, crit: .1, kit: [
    A('Hot Iron', 'A hammer blow that may burn.', 'smash', 0, 'foe', [hit(1), put('burn', 2, 't', .5)]), A('Try Me', 'Taunts and hits back for two turns.', 'roar', 4, 'self', [put('taunt', 2, 'self'), put('riposte', 2, 'self'), put('guard', 1, 'self')]), A('Forge Breath', 'Burns everyone. Heals for each enemy burning.', 'firestorm', 5, 'foes', [hit(.5, { to: 'foes' }), put('burn', 2, 'foes', .7)], (b, u) => b.heal(u, u, .06 * b.live(1 - u.side).filter(e => e.st.burn).length))],
    pt: ['Scalding', 'Anyone who hits Tull may catch fire.'], p(b, u, e) { if (e.e === 'hit' && e.t === u && !e.react && b.rnd() < .4) b.put(u, e.u, 'burn', 2); } },
  pim: { n: 'Novice Pim', role: 'Support', fac: 'kin', hp: 960, atk: 104, df: 34, spd: 116, crit: .12, kit: [
    A('Spark', 'A small flame. Moves the ally with the least turn forward 15%.', 'fire', 0, 'foe', [hit(.85), { k: 'tmlow', v: .15 }]), A('Deep Breath', 'The squad hits harder and heals a bit.', 'buff', 4, 'allies', [put('up', 2, 'allies'), heal(.1, 'allies')]), A('Second Wind', 'Heals one ally for half, and their moves are ready a turn sooner.', 'heal', 4, 'ally', [heal(.5, 't'), { k: 'cool', to: 't' }])],
    pt: ['Learning', 'Hits 5% harder after every turn, up to double.'], p(b, u, e) { if (e.e === 'turn' && e.u === u) u.mem.grow = Math.min(1, (u.mem.grow || 0) + .05); }, more: u => 1 + (u.mem.grow || 0) },
  ash: { n: 'Ashwing', role: 'Attacker', fac: 'kin', hp: 900, atk: 146, df: 28, spd: 110, crit: .18, kit: [
    A('Peck', 'A burning bite.', 'fire', 0, 'foe', [hit(.95), put('burn', 2, 't', .6)]), A('Fly Over', 'Burns every enemy.', 'firestorm', 4, 'foes', [hit(.55, { to: 'foes' }), put('burn', 2, 'foes')]), A('Flashpoint', 'Every burn goes off at once.', 'boom', 5, 'foes', [{ k: 'pop', m: .95 }])],
    pt: ['From the Ashes', 'Comes back once with 35% health.'], p(b, u, e) { if (e.e === 'down' && e.t === u && !u.mem.rose) { u.mem.rose = 1; b.raise(u, u, .35); } } },
  // ----- the Dominion: enemies only -----
  trooper: { n: 'Trooper', role: 'Attacker', fac: 'dom', foe: 1, hp: 780, atk: 122, df: 24, spd: 101, crit: .1, kit: [A('Rifle', 'A shot.', 'shot', 0, 'foe', [hit(.95)]), A('Burst', 'Three shots.', 'shot', 4, 'foe', [hit(.5, { n: 3 })])], pt: ['Drilled', 'Nothing special.'], p() { } },
  riot: { n: 'Riot Guard', role: 'Tank', fac: 'dom', foe: 1, hp: 1350, atk: 92, df: 58, spd: 90, crit: .05, kit: [A('Baton', 'A hit that may stun.', 'smash', 0, 'foe', [hit(.9), put('stun', 1, 't', .2)]), A('Wall Up', 'Taunts behind a guard.', 'shield', 4, 'self', [put('taunt', 2, 'self'), put('guard', 2, 'self')])], pt: ['Heavy', 'Nothing special.'], p() { } },
  medic: { n: 'Field Medic', role: 'Healer', fac: 'dom', foe: 1, hp: 820, atk: 88, df: 26, spd: 106, crit: .05, kit: [A('Sidearm', 'A shot.', 'shot', 0, 'foe', [hit(.85)]), A('Stims', 'Heals the squad.', 'heal', 4, 'allies', [heal(.16, 'allies')])], pt: ['Triage', 'Nothing special.'], p() { } },
  scout: { n: 'Longshot', role: 'Attacker', fac: 'dom', foe: 1, hp: 660, atk: 158, df: 18, spd: 98, crit: .25, kit: [A('Aimed Shot', 'A heavy shot.', 'snipe', 0, 'foe', [hit(1)]), A('Paint Target', 'Marks and cracks a target.', 'snipe', 3, 'foe', [put('mark', 2), put('crack', 2), hit(.8)])], pt: ['Patient', 'Nothing special.'], p() { } },
  officer: { n: 'Officer', role: 'Leader', fac: 'dom', foe: 1, hp: 1100, atk: 118, df: 38, spd: 112, crit: .15, kit: [A('Swagger Stick', 'A hit that weakens.', 'slash', 0, 'foe', [hit(.9), put('weak', 1, 't', .5)]), A('Fire at Will', 'Two allies attack with the officer.', 'shot', 4, 'foe', [hit(.7), help(2)]), A('On the Double', 'The squad hits harder and moves forward.', 'buff', 5, 'allies', [put('up', 2, 'allies'), tm(.2, 'allies')])], pt: ['Promoted', 'Nothing special.'], p() { },
    lt: 'Dominion allies are 10% faster.', lead(b, u, e) { if (e.e === 'start') b.live(u.side).forEach(a => { a.spd *= 1.1; }); } },
  walker: { n: 'Siege Walker', role: 'Boss', fac: 'dom', foe: 1, boss: 1, hp: 3900, atk: 150, df: 55, spd: 96, crit: .1, kit: [A('Twin Cannons', 'Two heavy shots.', 'shot', 0, 'foe', [hit(.62, { n: 2 })]), A('Stomp', 'Hits everyone and slows them.', 'quake', 3, 'foes', [hit(.6, { to: 'foes' }), put('slow', 1, 'foes', .5)]), A('Missile Rack', 'Hits everyone hard.', 'boom', 5, 'foes', [hit(.95, { to: 'foes' })])], pt: ['Armoured', 'Can\u2019t be stunned.'], p() { }, immune: ['stun'] },
  warden: { n: 'Warden Krail', role: 'Boss', fac: 'dom', foe: 1, boss: 1, hp: 4300, atk: 165, df: 50, spd: 114, crit: .2, kit: [A('Shock Lance', 'A thrust that shocks.', 'zap', 0, 'foe', [hit(1), put('shock', 1, 't', .5)]), A('Kneel', 'Weakens and slows everyone.', 'roar', 4, 'foes', [hit(.4, { to: 'foes' }), put('weak', 2, 'foes', .7), put('slow', 2, 'foes', .5)]), A('Execution', 'Double damage on anyone under half health.', 'zap', 4, 'foe', [hit(1.35, { low: .5, lm: 1.8 })])], pt: ['Never Alone', 'Below half health, calls the squad to attack and moves up a full turn. Once.'], p(b, u, e) { if (e.e === 'hit' && e.t === u && u.hp > 0 && u.hp < u.mhp / 2 && !u.mem.rage) { u.mem.rage = 1; b.clean(u); b.put(u, u, 'up', 3); b.tm(u, 1); } }, immune: ['stun'],
    lt: 'Dominion allies hit 15% harder.', lead(b, u, e) { if (e.e === 'start') b.live(u.side).forEach(a => { a.atk *= 1.15; }); } },
};
L.HEROES = Object.keys(C).filter(k => !C[k].foe);
// ---------- growing ----------
L.MAXLV = 30; L.MAXG = 5; L.MAXS = 5;
L.need = s => [0, 15, 30, 55, 90][s] || 0;                   // shards for the next star
L.lvCost = l => 30 + l * 22; L.gearCost = g => [0, 8, 18, 32, 50][g] || 0;
L.gearLv = g => [0, 4, 10, 17, 24][g] || 0;                 // level needed for the next gear tier
L.grow = (lv, g, s) => (1 + .085 * (lv - 1)) * (1 + .11 * (g - 1)) * (1 + .09 * (s - 1));
L.stats = (id, o) => { const c = C[id], k = L.grow(o.lv, o.g, o.s), x = o.x || 1; return { hp: Math.round(c.hp * k * Math.pow(x, .4)), atk: Math.round(c.atk * k * x), df: c.df, spd: c.spd, crit: c.crit }; };
L.power = (id, o) => { const s = L.stats(id, o), c = C[id]; return Math.round((s.hp * (1 + s.df / 100) * .28 + s.atk * 3.2) * (.6 + c.spd / 250)); };
// ---------- the fight ----------
class Fight {
  constructor(a, b, seed) { this.seed = seed || 1; this.log = []; this.over = 0; this.n = 0; this.u = []; [a, b].forEach((T, side) => T.forEach((o, i) => { const d = C[o.id], s = L.stats(o.id, o); this.u.push({ uid: side * 10 + i, id: o.id, def: d, side, slot: i, lv: o.lv, mhp: s.hp, hp: s.hp, atk: s.atk, df: s.df, spd: s.spd, crit: s.crit, tm: this.rnd() * .1, sh: 0, st: {}, cd: d.kit.map((k, j) => j ? Math.max(0, Math.min(2, k.cd - 3)) : 0), mem: {}, dead: 0, lead: i === 0 && !!d.lead }); })); this.tell({ e: 'start' }); this.log = []; }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; let x = this.seed; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }
  live(s) { return this.u.filter(u => u.side === s && !u.dead); }
  say(e) { this.log.push(e); }
  tell(e) { if (this.deep > 6) return; this.deep = (this.deep || 0) + 1; for (const u of this.u) { if (u.dead && e.t !== u) continue; u.def.p(this, u, e); if (u.lead && !u.dead) u.def.lead(this, u, e); } this.deep--; }
  speed(u) { return u.spd * (u.st.quick ? 1.3 : 1) * (u.st.slow ? .7 : 1); }
  tm(u, v) { if (u.dead) return; u.tm = Math.max(0, Math.min(1.5, u.tm + v)); if (Math.abs(v) >= .1) this.say({ e: 'tm', t: u, v }); }
  put(u, t, s, n) { if (t.dead) return; const S = L.ST[s]; if (S.good && t.st.shock) return; if (t.def.immune && t.def.immune.includes(s)) return this.say({ e: 'no', t, s: 'Immune' }); if (s === 'stun' && t.mem.stun === this.n && this.n) return; t.st[s] = Math.max(t.st[s] || 0, n + (t === this.cur ? 1 : 0)); this.say({ e: 'put', t, s }); }
  shield(u, t, m) { if (t.dead || t.st.shock) return; t.sh = Math.min(t.mhp * .6, t.sh + t.mhp * m); this.say({ e: 'shield', t, sh: t.sh }); }
  heal(u, t, m, quiet) { if (t.dead) return; const v = Math.round(Math.min(t.mhp - t.hp, t.mhp * m * (t.st.shock ? .5 : 1))); t.hp += v; if (v > 0) this.say({ e: 'heal', t, v, hp: t.hp, quiet }); }
  clean(t) { let k = 0; for (const s in t.st) if (!L.ST[s].good) { delete t.st[s]; k++; } if (k) this.say({ e: 'clean', t }); }
  lose(u, t, v, o) { o = o || {}; let left = v; if (t.sh > 0 && !o.raw) { const s = Math.min(t.sh, left); t.sh -= s; left -= s; if (t.sh <= 0) { t.sh = 0; this.say({ e: 'break', t }); this.later.push({ e: 'break', t, u }); } } t.hp = Math.max(0, t.hp - left); }
  down(u, t) { if (t.dead || t.hp > 0) return; const marked = !!t.st.mark; t.dead = 1; t.st = {}; t.sh = 0; t.tm = 0; this.say({ e: 'down', t, u }); this.tell({ e: 'down', t, u, marked }); }
  raise(u, t, m) { if (!t.dead) return; t.dead = 0; t.hp = Math.round(t.mhp * m); t.tm = 0; t.st = {}; this.say({ e: 'raise', t, hp: t.hp }); }
  strike(u, t, f, react) {
    if (t.dead || u.dead) return 0; if (u.st.blind && this.rnd() < .5) { this.say({ e: 'miss', u, t }); return 0; }
    let m = 1.35 * (1 + Math.max(0, this.n - 45) * .015) * f.m * u.atk * (u.st.up ? 1.4 : 1) * (u.st.weak ? .65 : 1) * (t.st.guard ? .65 : 1) * (t.st.crack ? 1.35 : 1) * (.93 + this.rnd() * .14) * 100 / (100 + t.df);
    if (u.def.more) m *= u.def.more(u); if (t.def.tough) m *= t.def.tough(t); if (f.x && t.st[f.x.s]) m *= f.x.m; if (f.low && t.hp < t.mhp * f.low) m *= f.lm; if (f.bare && !Object.keys(t.st).some(s => L.ST[s].good) && !t.sh) m *= f.bare;
    const crit = u.def.sure && u.def.sure(u) || this.rnd() < u.crit + (t.st.mark ? .25 : 0); if (crit) m *= 1.6; const v = Math.max(1, Math.round(m)); this.lose(u, t, v, { raw: f.raw || u.def.raw }); this.say({ e: 'hit', u, t, v, crit, hp: t.hp, sh: t.sh }); this.tell({ e: 'hit', u, t, v, crit, react }); this.flush(); const was = t.dead; this.down(u, t); return !was && t.hp <= 0 ? 2 : 1;
  }
  flush() { while (this.later.length) this.tell(this.later.shift()); }
  who(u, t, to) { const mine = this.live(u.side); return to === 't' ? [t] : to === 'self' ? [u] : to === 'foes' ? this.live(1 - u.side) : to === 'allies' ? mine : to === 'fac' ? mine.filter(a => a.def.fac === u.def.fac) : to === 'low' ? [mine.slice().sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]] : []; }
  // who u may pick for ability a
  targets(u, i) { const a = u.def.kit[i]; if (a.t === 'ally') return this.live(u.side); if (a.t !== 'foe') return []; const F = this.live(1 - u.side), T = F.filter(f => f.st.taunt), V = F.filter(f => !f.st.hide || f.st.mark); return T.length ? F.filter(f => f.st.taunt || f.st.mark) : V.length ? V : F; }
  run(u, a, t, react) {
    const r = { kills: 0 };
    for (const f of a.fx) { const W = f.to ? this.who(u, t, f.to).filter(Boolean) : [];
      if (f.k === 'hit') for (let i = 0; i < f.n; i++) for (const w of W) { if (this.strike(u, w, f, react) === 2) r.kills++; }
      else if (f.k === 'put') W.forEach(w => { if (this.rnd() < f.ch) this.put(u, w, f.s, f.n); });
      else if (f.k === 'putif') W.forEach(w => { if (w.st[f.if]) this.put(u, w, f.s, f.n); });
      else if (f.k === 'heal') W.forEach(w => this.heal(u, w, f.m)); else if (f.k === 'shield') W.forEach(w => this.shield(u, w, f.m)); else if (f.k === 'tm') W.forEach(w => this.tm(w, f.v)); else if (f.k === 'clean') W.forEach(w => this.clean(w));
      else if (f.k === 'tmlow') { const w = this.live(u.side).filter(x => x !== u).sort((x, y) => x.tm - y.tm)[0]; if (w) this.tm(w, f.v); }
      else if (f.k === 'cool') W.forEach(w => { w.cd = w.cd.map(c => Math.max(0, c - 1)); });
      else if (f.k === 'strip' || f.k === 'steal') W.forEach(w => { let k = 0; for (const s in w.st) if (L.ST[s].good) { const n = w.st[s]; delete w.st[s]; k++; if (f.k === 'steal' && s !== 'taunt') this.put(u, u, s, n); } if (k) this.say({ e: 'strip', t: w }); });
      else if (f.k === 'raise') { const d = this.u.filter(x => x.side === u.side && x.dead).sort((x, y) => y.atk - x.atk)[0]; if (d) this.raise(u, d, f.m); else this.who(u, t, 'low').forEach(w => this.heal(u, w, f.m)); }
      else if (f.k === 'pop') this.live(1 - u.side).forEach(w => { const n = w.st.burn; if (!n) return; delete w.st.burn; this.say({ e: 'fade', t: w, s: 'burn' }); if (this.strike(u, w, { m: f.m + n * .3 }, react) === 2) r.kills++; });
      else if (f.k === 'help') { const H = this.live(u.side).filter(x => x !== u && !x.st.stun && (!f.fac || x.def.fac === f.fac)).sort((x, y) => y.atk - x.atk).slice(0, f.n); for (const h of H) { if (t.dead) break; const b = h.def.kit[0]; this.say({ e: 'cast', u: h, a: b, t, help: 1 }); this.run(h, b, t, 1); } }
    }
    if (a.after && !u.dead) a.after(this, u, t, r); return r;
  }
  // moves time on to whoever acts next. Gives back that unit, or null if they lost their turn
  next() {
    this.later = this.later || []; const L0 = this.u.filter(u => !u.dead); let w = L0.filter(u => u.tm >= 1).sort((a, b) => b.tm - a.tm || this.speed(b) - this.speed(a))[0];
    if (!w) { let best = 1e9; for (const u of L0) { const d = (1 - u.tm) / this.speed(u); if (d < best) { best = d; w = u; } } for (const u of L0) u.tm = u === w ? 1 : Math.min(.9999, u.tm + best * this.speed(u)); }
    this.n++; w.tm = 0; this.cur = null; this.say({ e: 'turn', u: w }); w.cd = w.cd.map(c => Math.max(0, c - 1));
    if (w.st.burn) { const v = Math.round(w.mhp * (w.def.boss ? .025 : .04)); this.lose(null, w, v, { raw: w.def.fac !== 'scrap' }); this.say({ e: 'burnt', t: w, v, hp: w.hp, sh: w.sh }); this.tell({ e: 'burn', t: w }); this.down(null, w); this.end(); if (w.dead) { return null; } } if (w.st.regen) this.heal(w, w, .06);
    this.cur = w; this.tell({ e: 'turn', u: w }); if (w.st.stun) { w.mem.stun = this.n; this.say({ e: 'stunned', t: w }); this.done(w); return null; } return w;
  }
  done(u) { if (!u.dead) for (const s in u.st) if (--u.st[s] <= 0) { delete u.st[s]; this.say({ e: 'fade', t: u, s }); } this.cur = null; this.end(); }
  act(u, i, t) {
    const a = u.def.kit[i], ok = this.targets(u, i); if (a.t === 'foe' || a.t === 'ally') { if (!ok.includes(t)) t = ok[0]; } else t = a.t === 'self' ? u : null; u.cd[i] = a.cd ? a.cd : 0; this.say({ e: 'cast', u, a, t, i }); this.run(u, a, t);
    if (a.t === 'foe' && t && !t.dead && t.st.riposte && !u.dead) { const b = t.def.kit[0]; this.say({ e: 'cast', u: t, a: b, t: u, help: 1, back: 1 }); this.run(t, b, u, 1); }
    this.flush(); this.done(u);
  }
  end() { if (this.over) return; if (!this.live(1).length) this.over = 1; else if (!this.live(0).length) this.over = 2; else if (this.n > 400) this.over = 2; }
  // the computer's choice: specials when they'd do something, then the best target
  pick(u, focus) {
    const mine = this.live(u.side), foes = this.live(1 - u.side), hurt = mine.filter(m => m.hp < m.mhp * .62).length, low = Math.min(...mine.map(m => m.hp / m.mhp)), dead = this.u.some(x => x.side === u.side && x.dead); let best = [0, -1];
    u.def.kit.forEach((a, i) => { if (!i || u.cd[i]) return; const k = a.fx.map(f => f.k), hits = k.includes('hit') || k.includes('pop'); let v = 2 + i * .3;
      if (k.includes('raise')) v = dead ? 9 : low < .4 ? 5 : -1; else if (!hits && k.includes('heal')) v = a.t === 'self' ? 4 : hurt >= 2 || low < .42 ? 7 : k.includes('put') && a.v === 'buff' ? 2.5 : -1; else if (a.fx.some(f => f.s === 'taunt')) v = u.st.taunt || u.hp < u.mhp * .15 ? -1 : 5; else if (k.includes('shield')) v = mine.filter(m => m.sh > m.mhp * .1).length > mine.length / 2 ? -1 : 4;
      if (k.includes('pop')) { const n = foes.filter(f => f.st.burn).length; v = n >= Math.min(3, foes.length) ? 6 : -1; } if (a.t === 'foes' && hits && !k.includes('pop')) v = foes.length >= 2 ? 3.5 + foes.length * .2 : 1; if (a.fx.some(f => f.low)) v = foes.some(f => f.hp < f.mhp * .5) ? 5 : 1.5; if (v > best[1]) best = [i, v]; });
    const i = best[1] > 0 ? best[0] : 0, a = u.def.kit[i], T = this.targets(u, i); if (!T.length) return [i, null]; if (a.t === 'ally') return [i, a.fx.some(f => f.k === 'heal') ? T.slice().sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0] : T.filter(x => x !== u).sort((x, y) => y.atk - x.atk)[0] || u];
    if (focus && T.includes(focus)) return [i, focus]; const x = a.fx.find(f => f.x), S = t => t.hp / t.mhp * 1.2 + t.hp / u.atk * .08 - t.atk / u.atk * .35 - (t.st.mark ? .5 : 0) - (t.st.crack ? .2 : 0) - (x && t.st[x.x.s] ? .35 : 0) + (t.st.guard ? .3 : 0) + (u.side ? this.rnd() * .7 : 0); return [i, T.slice().sort((p, q) => S(p) - S(q))[0]];
  }
}
L.Fight = Fight;
L.auto = (a, b, seed) => { const f = new Fight(a, b, seed); while (!f.over) { const u = f.next(); if (u && !f.over) { const [i, t] = f.pick(u); f.act(u, i, t); } } f.log = []; return f; };
// ---------- chapter one. get: who joins. sh: whose shards it gives on later wins. bg: backdrop ----------
L.MAP = [
  { n: 'Dockside Trouble', bg: 'port', lv: 1, e: ['trooper', 'trooper', 'trooper'], get: 'six' },
  { n: 'Customs Check', bg: 'port', lv: 2, e: ['trooper', 'riot', 'trooper', 'trooper'], get: 'tinker' },
  { n: 'The Long Bar', bg: 'port', lv: 3, e: ['scout', 'riot', 'trooper', 'scout'], get: 'nim' },
  { n: 'Siege Walker', bg: 'port', lv: 4, e: ['walker', 'trooper', 'trooper'], get: 'foreman', boss: 1 },
  { n: 'Scrapyard Gate', bg: 'yard', lv: 6, e: ['officer', 'riot', 'trooper', 'trooper', 'medic'], get: 'coil' },
  { n: 'Crusher Floor', bg: 'yard', lv: 8, e: ['trooper', 'riot', 'scout', 'medic', 'riot'], get: 'hush' },
  { n: 'Smoke Signals', bg: 'yard', lv: 10, e: ['officer', 'scout', 'scout', 'riot', 'trooper'], get: 'tull' },
  { n: 'Two Walkers', bg: 'yard', lv: 11, e: ['walker', 'walker'], get: 'vey', boss: 1 },
  { n: 'Temple Steps', bg: 'temple', lv: 14, e: ['officer', 'riot', 'medic', 'scout', 'trooper'], get: 'ash' },
  { n: 'The Bell Tower', bg: 'temple', lv: 16, e: ['officer', 'riot', 'riot', 'scout', 'medic'], get: 'oru' },
  { n: 'Boarding Party', bg: 'ship', lv: 18, e: ['officer', 'walker', 'medic', 'scout'], sh2: 'tally' },
  { n: 'Warden Krail', bg: 'ship', lv: 20, e: ['warden', 'riot', 'medic', 'trooper', 'scout'], boss: 1, sh2: 'moss' },
];
L.START = ['tally', 'moss', 'doc', 'bulwark', 'pim'];
const SH = [['six', 'tally'], ['tinker', 'doc'], ['nim', 'moss'], ['foreman', 'bulwark'], ['coil', 'tinker'], ['hush', 'foreman'], ['tull', 'pim'], ['vey', 'coil'], ['ash', 'nim'], ['oru', 'tull'], ['tally', 'doc', 'hush'], ['moss', 'bulwark', 'pim']];
L.shards = i => SH[i]; L.HARD = 9; // hard mode adds this many levels
L.TUNE = [1.3,1.5,1.7,2.7,2.4,2.7,2.1,1.9,2.3,2.4,1.94,1.84]; L.TUNE2 = [3,3,3.1,3.2,3,3.2,2.8,2.29,3.3,3.2,2.21,2.03]; // how much tougher the Dominion are in each fight
L.foes = (i, hard) => { const M = L.MAP[i], lv = Math.min(30, M.lv + (hard ? L.HARD : 0)), g = 1 + (lv >= 6) + (lv >= 12) + (lv >= 19) + (lv >= 26); return M.e.map(id => ({ id, lv, g, s: hard ? 3 : 1 + (lv > 9), x: (hard ? L.TUNE2 : L.TUNE)[i] })); };
L.prize = (i, hard, first) => { const lv = L.MAP[i].lv + (hard ? L.HARD : 0); return { cr: Math.round((170 + lv * 95) * (first ? 1.8 : 1)), parts: Math.round((5 + lv * .9) * (first ? 1.8 : 1)), sh: hard ? 8 : 5 }; };
root.L = L; if (typeof module !== 'undefined') module.exports = L;
})(typeof window === 'undefined' ? {} : window);
