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
// what a character is: a crew (fac), a kind and a side. Campaigns and squad bonuses go by these
L.KIND = { people: { n: 'People', one: 'Person', c: '#f0c49a' }, machine: { n: 'Machines', one: 'Machine', c: '#a9c4e8' }, creature: { n: 'Creatures', one: 'Creature', c: '#a8d977' } };
L.SIDE = { sworn: { n: 'Sworn', c: '#7fd0ff', d: 'Good at heart' }, lawless: { n: 'Lawless', c: '#ff7f8f', d: 'Wanted everywhere' }, hired: { n: 'Hired', c: '#ffd76a', d: 'Works for whoever pays' } };
L.TY = { shot: { n: 'Shots', c: '#ffcf6a' }, strike: { n: 'Strikes', c: '#e8e0ff' }, fire: { n: 'Fire', c: '#ff8a3c' }, shock: { n: 'Shock', c: '#4fd0ff' } };
const TAG = { tally: 'people hired shot', moss: 'creature hired strike', six: 'people lawless shot', doc: 'people sworn shot', nim: 'creature lawless strike', dice: 'machine hired shot', foreman: 'machine hired shot', bulwark: 'machine sworn strike', tinker: 'machine sworn shock', coil: 'machine lawless shock', hush: 'machine lawless strike', marrow: 'people lawless shock', gristle: 'creature lawless strike', oru: 'people sworn fire', vey: 'people lawless fire', tull: 'creature sworn strike', pim: 'people sworn fire', ash: 'creature hired fire', bell: 'machine sworn strike', moth: 'creature hired fire', trooper: 'people - shot', riot: 'people - strike', medic: 'people - shot', scout: 'people - shot', officer: 'people - strike', walker: 'machine - shot', warden: 'people - shock' };
// ---------- ability pieces. to: t chosen, foes, self, allies, low (most hurt ally), fac (own faction) ----------
const hit = (m, o) => ({ k: 'hit', m, n: 1, to: 't', ...o }), put = (s, n, to, ch) => ({ k: 'put', s, n, to: to || 't', ch: ch == null ? 1 : ch }), heal = (m, to) => ({ k: 'heal', m, to: to || 'low' }), shield = (m, to) => ({ k: 'shield', m, to: to || 'self' }), tm = (v, to) => ({ k: 'tm', v, to: to || 'self' }), clean = to => ({ k: 'clean', to: to || 'allies' }), strip = to => ({ k: 'strip', to: to || 't' }), help = (n, fac) => ({ k: 'help', n, fac });
const A = (n, d, v, cd, t, fx, after) => ({ n, d, v, cd, t, fx, after });
const isF = f => u => u.def.fac === f;
// p: what a character always does. lead: what they add when they're the leader. Both are told about everything that happens.
const C = L.C = {
  // ----- Drifters -----
  tally: { n: 'Tally Voss', role: 'Leader', fac: 'drift', hp: 980, atk: 122, df: 34, spd: 118, crit: .25, kit: [
    A('Quick Draw', 'Two shots.', 'shot', 0, 'foe', [hit(.58, { n: 2 })]), A('Trick Shot', 'Cracks the target, then shoots it.', 'shot', 3, 'foe', [put('crack', 2), hit(1.15)]), A('All Together', 'Three shots, then two allies join in on the same target.', 'shot', 5, 'foe', [hit(.55, { n: 3 }), help(2)])],
    pt: ['Lucky', 'Each crit moves Tally forward 10%.'], p(b, u, e) { if (e.e === 'hit' && e.u === u && e.crit) b.tm(u, .1); },
    lt: 'Drifters start 5% forward. When one crits, they move forward 4%.', lead(b, u, e) { if (e.e === 'start') b.live(u.side).filter(isF('drift')).forEach(a => b.tm(a, .05)); if (e.e === 'hit' && e.crit && e.u.side === u.side && isF('drift')(e.u) && !e.react) b.tm(e.u, .04); } },
  moss: { n: 'Moss', role: 'Tank', fac: 'drift', hp: 1680, atk: 105, df: 62, spd: 96, crit: .1, kit: [
    A('Haymaker', 'A heavy punch that may leave them weak.', 'smash', 0, 'foe', [hit(1), put('weak', 1, 't', .5)]), A('Come On Then', 'Taunts for two turns behind a guard, and heals.', 'roar', 4, 'self', [put('taunt', 2, 'self'), put('guard', 2, 'self'), heal(.15, 'self')]), A('Table Flip', 'Hits everyone and slows them.', 'quake', 5, 'foes', [hit(.6, { to: 'foes' }), put('slow', 2, 'foes', .6)])],
    pt: ['Don\u2019t Touch Them', 'When an ally drops below half health, Moss taunts for a turn. Once each.'], p(b, u, e) { if (e.e === 'hit' && e.t.side === u.side && e.t !== u && e.t.hp > 0 && e.t.hp < e.t.mhp / 2 && !(u.mem.seen || (u.mem.seen = {}))[e.t.uid]) { u.mem.seen[e.t.uid] = 1; b.put(u, u, 'taunt', 1); } } },
  six: { raw: 1, n: 'Sixpence', role: 'Attacker', fac: 'drift', hp: 880, atk: 188, df: 26, spd: 108, crit: .3, kit: [
    A('Paid Shot', 'One clean shot. Much stronger on a marked target.', 'snipe', 0, 'foe', [hit(1.05, { x: { s: 'mark', m: 1.35 } })]), A('Name on a List', 'Marks a target and shoots it.', 'snipe', 3, 'foe', [put('mark', 3), hit(.9)]), A('Long Goodbye', 'A huge shot. A kill makes it ready again.', 'snipe', 5, 'foe', [hit(2.5, { low: .4, lm: 1.4 })], (b, u, t, r) => { if (r.kills) u.cd[2] = 0; })],
    pt: ['Bounty', 'Shots go straight through shields. Any marked enemy going down gives Sixpence a full turn.'], p(b, u, e) { if (e.e === 'down' && e.t.side !== u.side && e.marked) b.tm(u, 1); } },
  doc: { n: 'Doc Halloran', role: 'Healer', fac: 'drift', hp: 1080, atk: 100, df: 36, spd: 112, crit: .1, kit: [
    A('Sharp Scratch', 'A dart. Heals the most hurt ally a little.', 'dart', 0, 'foe', [hit(.85), heal(.07)]), A('Patch Up', 'Heals the whole squad and clears what\u2019s hurting them.', 'heal', 4, 'allies', [clean(), heal(.24, 'allies')]), A('Something Stronger', 'One ally hits harder, runs quicker and moves forward half a turn.', 'buff', 4, 'ally', [put('up', 2), put('quick', 2), tm(.5, 't')])],
    pt: ['House Call', 'The first ally to drop below 30% gets healed for 25%.'], p(b, u, e) { if (e.e === 'hit' && !u.mem.used && e.t.side === u.side && e.t.hp > 0 && e.t.hp < e.t.mhp * .3) { u.mem.used = 1; b.heal(u, e.t, .25); } } },
  nim: { n: 'Nim', role: 'Attacker', fac: 'drift', hp: 940, atk: 164, df: 24, spd: 132, crit: .28, kit: [
    A('Light Fingers', 'A stab that steals 15% of their turn.', 'slash', 0, 'foe', [hit(.92), tm(-.15, 't'), tm(.15)]), A('Smoke Pellet', 'Hides, and blinds two turns of every enemy\u2019s aim.', 'smoke', 5, 'self', [put('hide', 2, 'self'), put('blind', 1, 'foes', .65)]), A('Finders Keepers', 'Steals everything good from the target, then stabs twice.', 'slash', 4, 'foe', [{ k: 'steal', to: 't' }, hit(.85, { n: 2 })])],
    pt: ['From the Shadows', 'Hits from hiding always crit.'], p() { }, sure: u => !!u.st.hide },
  dice: { n: 'Dice', role: 'Support', fac: 'drift', hp: 1020, atk: 128, df: 38, spd: 115, crit: .2, kit: [
    A('Roll', 'A shot with one bad effect picked at random.', 'shot', 0, 'foe', [hit(.95), { k: 'rand', to: 't', good: 0 }]), A('Double or Nothing', 'Even odds: a huge hit or a feeble one.', 'shot', 3, 'foe', [{ k: 'gamble', a: 2.6, b: .7 }]), A('House Rules', 'A random bad effect for every enemy and a good one for every ally.', 'smoke', 5, 'foes', [{ k: 'rand', to: 'foes', good: 0 }, { k: 'rand', to: 'allies', good: 1 }])],
    pt: ['Loaded', 'Each crit moves Dice forward 20%.'], p(b, u, e) { if (e.e === 'hit' && e.u === u && e.crit) b.tm(u, .2); } },
  // ----- Scrap -----
  marrow: { n: 'Marrow', role: 'Support', fac: 'scrap', hp: 1080, atk: 140, df: 38, spd: 109, crit: .15, kit: [
    A('Live Spanner', 'A whack that may shock.', 'smash', 0, 'foe', [hit(1), put('shock', 2, 't', .5)]), A('Jump Start', 'Shields one ally and moves them forward 40%.', 'buff', 3, 'ally', [shield(.18, 't'), tm(.4, 't')]), A('Full Voltage', 'Hits everyone and slows them.', 'zap', 5, 'foes', [hit(.75, { to: 'foes' }), put('slow', 2, 'foes', .75)])],
    pt: ['Salvage', 'When any shield breaks, Marrow powers up for two turns.'], p(b, u, e) { if (e.e === 'break') b.put(u, u, 'up', 2); } },
  gristle: { n: 'Gristle', role: 'Attacker', fac: 'scrap', hp: 930, atk: 160, df: 30, spd: 114, crit: .2, kit: [
    A('Bite', 'May crack. Harder on anyone under half health.', 'slash', 0, 'foe', [hit(1, { low: .5, lm: 1.3 }), put('crack', 1, 't', .35)]), A('Go for the Legs', 'A bite that slows.', 'slash', 3, 'foe', [put('slow', 2), hit(1.15)]), A('Off the Leash', 'Three bites, harder on anyone under half health.', 'slash', 5, 'foe', [hit(.8, { n: 3, low: .5, lm: 1.4 })])],
    pt: ['Scent of Blood', 'Moves forward half a turn when an enemy goes down.'], p(b, u, e) { if (e.e === 'down' && e.t.side !== u.side) b.tm(u, .5); } },
  foreman: { n: 'Foreman 9', role: 'Leader', fac: 'scrap', hp: 1600, atk: 182, df: 52, spd: 110, crit: .12, kit: [
    A('Rivet Gun', 'A rivet that usually shocks.', 'shot', 0, 'foe', [hit(1), put('shock', 2, 't', .75)]), A('Safety First', 'Shields the whole squad.', 'shield', 4, 'allies', [shield(.17, 'allies')]), A('Overtime', 'Scrap allies hit harder and move forward 30%.', 'buff', 5, 'allies', [put('up', 2, 'fac'), tm(.3, 'fac')])],
    pt: ['Union Rules', 'Takes 25% less damage while shielded.'], p() { }, tough: u => u.sh > 0 ? .75 : 1,
    lt: 'Scrap start with a shield worth 16% of their health. When one breaks, the attacker is shocked and slowed.', lead(b, u, e) { if (e.e === 'start') b.live(u.side).filter(isF('scrap')).forEach(a => b.shield(u, a, .16)); if (e.e === 'break' && e.t.side === u.side && isF('scrap')(e.t) && e.u && e.u.side !== u.side) { b.put(u, e.u, 'shock', 2); b.put(u, e.u, 'slow', 1); } } },
  bulwark: { n: 'Bulwark', role: 'Tank', fac: 'scrap', hp: 1760, atk: 116, df: 72, spd: 94, crit: .08, kit: [
    A('Shield Bash', 'A bash that slows.', 'smash', 0, 'foe', [hit(.95), put('slow', 1, 't', .6)]), A('Plant Feet', 'Shields itself and taunts for two turns.', 'shield', 4, 'self', [shield(.28), put('taunt', 2, 'self')]), A('Wide Load', 'Rams everyone. May stun.', 'quake', 5, 'foes', [hit(.55, { to: 'foes' }), put('stun', 1, 'foes', .3)])],
    pt: ['Spare Plating', 'Gains a small shield at the start of each turn.'], p(b, u, e) { if (e.e === 'turn' && e.u === u) b.shield(u, u, .06); } },
  tinker: { n: 'Tinker', role: 'Healer', fac: 'scrap', hp: 980, atk: 92, df: 40, spd: 114, crit: .1, kit: [
    A('Spot Weld', 'A spark that may shock. Shields the most hurt ally.', 'zap', 0, 'foe', [hit(.8), put('shock', 1, 't', .4), shield(.07, 'low')]), A('Running Repairs', 'Heals everyone, then keeps them mending.', 'heal', 5, 'allies', [heal(.11, 'allies'), put('regen', 2, 'allies')]), A('Off and On Again', 'Brings a fallen ally back with 35% health. If nobody\u2019s down, a big heal.', 'revive', 6, 'allies', [{ k: 'raise', m: .35 }])],
    pt: ['Spare Parts', 'Each time a shield breaks, Tinker moves forward 10%.'], p(b, u, e) { if (e.e === 'break') b.tm(u, .1); } },
  coil: { n: 'Coil', role: 'Attacker', fac: 'scrap', hp: 900, atk: 178, df: 30, spd: 107, crit: .2, kit: [
    A('Static', 'A bolt that shocks. Hits shocked enemies harder.', 'zap', 0, 'foe', [hit(.95, { x: { s: 'shock', m: 1.3 } }), put('shock', 2, 't', .7)]), A('Chain Lightning', 'Hits everyone, harder if they\u2019re shocked.', 'zap', 4, 'foes', [hit(.72, { to: 'foes', x: { s: 'shock', m: 1.45 } })]), A('Overload', 'A massive jolt. Stuns if they were shocked.', 'zap', 5, 'foe', [{ k: 'putif', s: 'stun', if: 'shock', n: 1, to: 't' }, hit(2.1)])],
    pt: ['Live Wire', 'Anyone who hits Coil is shocked.'], p(b, u, e) { if (e.e === 'hit' && e.t === u && !e.react) b.put(u, e.u, 'shock', 1); } },
  hush: { n: 'Hush', role: 'Attacker', fac: 'scrap', hp: 950, atk: 192, df: 32, spd: 120, crit: .24, kit: [
    A('Wrist Blade', 'A cut. Harder if they have nothing good on them.', 'slash', 0, 'foe', [hit(1, { bare: 1.25 })]), A('Mute', 'Strips everything good and shocks.', 'slash', 4, 'foe', [strip(), put('shock', 2), hit(1.1)]), A('Decommission', 'Double damage on anyone under half health.', 'slash', 5, 'foe', [hit(1.55, { low: .5, lm: 2 })])],
    pt: ['No Witnesses', 'A kill hides Hush for a turn and moves it forward 40%.'], p(b, u, e) { if (e.e === 'down' && e.u === u) { b.put(u, u, 'hide', 1); b.tm(u, .4); } } },
  // ----- the Kindled -----
  oru: { n: 'Abbot Oru', role: 'Leader', fac: 'kin', hp: 1380, atk: 150, df: 46, spd: 104, crit: .12, kit: [
    A('Censer', 'A swing that always burns.', 'fire', 0, 'foe', [hit(.95), put('burn', 2)]), A('Ring the Bell', 'Kindled allies attack the target with him.', 'fire', 5, 'foe', [hit(.95), help(4, 'kin')]), A('Last Sermon', 'Burns everyone twice over and weakens them.', 'firestorm', 5, 'foes', [hit(.45, { to: 'foes' }), put('burn', 3, 'foes'), put('weak', 2, 'foes', .5)])],
    pt: ['Steady Flame', 'Can\u2019t be burned or stunned.'], p() { }, immune: ['burn', 'stun'],
    lt: 'Whenever a burn hurts an enemy, every Kindled ally heals 3%.', lead(b, u, e) { if (e.e === 'burn' && e.t.side !== u.side) b.live(u.side).filter(isF('kin')).forEach(a => b.heal(u, a, .03, 1)); } },
  vey: { n: 'Sister Vey', role: 'Attacker', fac: 'kin', hp: 860, atk: 158, df: 28, spd: 122, crit: .26, kit: [
    A('Twin Flames', 'Two cuts, harder on anyone burning.', 'flameslash', 0, 'foe', [hit(.52, { n: 2, x: { s: 'burn', m: 1.35 } })]), A('Light Them Up', 'A cut that burns for three turns and cracks.', 'flameslash', 3, 'foe', [hit(.9), put('burn', 3), put('crack', 2)]), A('Dance of Embers', 'Cuts everyone, harder on anyone burning.', 'flameslash', 5, 'foes', [hit(.8, { to: 'foes', x: { s: 'burn', m: 1.5 } })])],
    pt: ['Fed by Fire', 'Moves forward 6% each time an enemy burns.'], p(b, u, e) { if (e.e === 'burn' && e.t.side !== u.side) b.tm(u, .06); } },
  tull: { n: 'Brother Tull', role: 'Tank', fac: 'kin', hp: 1500, atk: 100, df: 60, spd: 94, crit: .1, kit: [
    A('Hot Iron', 'A hammer blow that may burn.', 'smash', 0, 'foe', [hit(1), put('burn', 2, 't', .5)]), A('Try Me', 'Taunts and hits back for two turns.', 'roar', 4, 'self', [put('taunt', 2, 'self'), put('riposte', 2, 'self'), put('guard', 1, 'self')]), A('Forge Breath', 'Burns everyone. Heals for each enemy burning.', 'firestorm', 5, 'foes', [hit(.5, { to: 'foes' }), put('burn', 2, 'foes', .7)], (b, u) => b.heal(u, u, .06 * b.live(1 - u.side).filter(e => e.st.burn).length))],
    pt: ['Scalding', 'Anyone who hits Tull may catch fire.'], p(b, u, e) { if (e.e === 'hit' && e.t === u && !e.react && b.rnd() < .4) b.put(u, e.u, 'burn', 2); } },
  pim: { n: 'Novice Pim', role: 'Support', fac: 'kin', hp: 1040, atk: 118, df: 36, spd: 118, crit: .12, kit: [
    A('Spark', 'A small flame. Moves the ally with the least turn forward 15%.', 'fire', 0, 'foe', [hit(.85), { k: 'tmlow', v: .15 }]), A('Deep Breath', 'The squad hits harder and heals a bit.', 'buff', 4, 'allies', [put('up', 2, 'allies'), heal(.1, 'allies')]), A('Second Wind', 'Heals one ally for half, and their moves are ready a turn sooner.', 'heal', 4, 'ally', [heal(.5, 't'), { k: 'cool', to: 't' }])],
    pt: ['Learning', 'Hits 5% harder after every turn, up to double.'], p(b, u, e) { if (e.e === 'turn' && e.u === u) u.mem.grow = Math.min(1, (u.mem.grow || 0) + .05); }, more: u => 1 + (u.mem.grow || 0) },
  ash: { n: 'Ashwing', role: 'Attacker', fac: 'kin', hp: 900, atk: 146, df: 28, spd: 110, crit: .18, kit: [
    A('Peck', 'A burning bite.', 'fire', 0, 'foe', [hit(.95), put('burn', 2, 't', .6)]), A('Fly Over', 'Burns every enemy.', 'firestorm', 4, 'foes', [hit(.55, { to: 'foes' }), put('burn', 2, 'foes')]), A('Flashpoint', 'Every burn goes off at once.', 'boom', 5, 'foes', [{ k: 'pop', m: .95 }])],
    pt: ['From the Ashes', 'Comes back once with 35% health.'], p(b, u, e) { if (e.e === 'down' && e.t === u && !u.mem.rose) { u.mem.rose = 1; b.raise(u, u, .35); } } },
  bell: { n: 'Old Bell', role: 'Tank', fac: 'kin', hp: 1600, atk: 104, df: 62, spd: 97, crit: .08, kit: [
    A('Toll', 'A blow that nudges the whole squad forward 6%.', 'smash', 0, 'foe', [hit(1), tm(.06, 'allies')]), A('Answer Me', 'Taunts for two turns and shields itself.', 'roar', 4, 'self', [put('taunt', 2, 'self'), shield(.2)]), A('Stand Together', 'Clears bad effects and guards the squad.', 'shield', 5, 'allies', [clean(), put('guard', 2, 'allies')])],
    pt: ['Echo', 'Heals the most hurt ally for 5% each turn.'], p(b, u, e) { if (e.e === 'turn' && e.u === u) b.who(u, null, 'low').forEach(a => b.heal(u, a, .05, 1)); } },
  moth: { n: 'Sister Moth', role: 'Healer', fac: 'kin', hp: 1060, atk: 120, df: 34, spd: 118, crit: .12, kit: [
    A('Lamp Dust', 'Glowing dust that may burn.', 'fire', 0, 'foe', [hit(.85), put('burn', 2, 't', .5)]), A('Soft Wings', 'Heals one ally for a third and clears what\u2019s hurting them.', 'heal', 3, 'ally', [clean('t'), heal(.33, 't')]), A('Moonlight', 'Heals the squad and keeps them mending.', 'heal', 5, 'allies', [heal(.13, 'allies'), put('regen', 2, 'allies')])],
    pt: ['Drawn to Light', 'Moves forward 5% whenever an enemy burns.'], p(b, u, e) { if (e.e === 'burn' && e.t.side !== u.side) b.tm(u, .05); } },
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
for (const k in C) { const [a, b, c] = TAG[k].split(' '); Object.assign(C[k], { kind: a, side: b, ty: c }); }
const at = (id, x) => { const c = C[id]; return c.fac === x || c.kind === x || c.side === x || c.role === x || c.ty === x; }; L.is = at;
// ---------- squad bonuses. n: how many it takes, is: who counts, f: what each unit gets ----------
const cnt = (T, x) => T.filter(id => at(id, x)).length;
L.SYN = [
  { n: 'Drifter crew', is: 'drift', at: [3, 5], d: ['Everyone 2% faster', 'Everyone 4% faster'], f: (u, k) => { u.spd *= 1 + .02 * k; } },
  { n: 'Scrap line', is: 'scrap', at: [3, 5], d: ['Start with a 5% shield', 'Start with a 9% shield'], f: (u, k, b) => b.shield(u, u, k > 1 ? .09 : .05) },
  { n: 'Kindled choir', is: 'kin', at: [3, 5], d: ['Burns do 25% more', 'Burns do 50% more'], f: (u, k) => { u.burnX = 1 + .25 * k; } },
  { n: 'Networked', is: 'machine', at: [3, 5], d: ['Everyone takes 6% less damage', 'Everyone takes 11% less damage'], f: (u, k) => { u.take *= k > 1 ? .89 : .94; } },
  { n: 'Pack', is: 'creature', at: [3, 5], d: ['Everyone hits 8% harder', 'Everyone hits 14% harder'], f: (u, k) => { u.dmg *= k > 1 ? 1.14 : 1.08; } },
  { n: 'Old hands', is: 'people', at: [3, 5], d: ['Healing works 15% better', 'Healing works 30% better'], f: (u, k) => { u.healX = 1 + .15 * k; } },
  { n: 'Sworn together', is: 'sworn', at: [3, 5], d: ['Everyone has 15% more health and hits 5% harder', 'Everyone has 30% more health and hits 12% harder'], f: (u, k) => { u.mhp = u.hp = Math.round(u.mhp * (k > 1 ? 1.3 : 1.15)); u.dmg *= k > 1 ? 1.12 : 1.05; } },
  { n: 'Most wanted', is: 'lawless', at: [3, 5], d: ['Crits land and hit 10% more', 'Crits land and hit 20% more'], f: (u, k) => { u.critX += .16 * k; u.crit += .1 * k; } },
  { n: 'Paid up front', is: 'hired', at: [3, 5], d: ['Start 10% of a turn ahead', 'Start 20% of a turn ahead'], f: (u, k) => { u.tm += .1 * k; } },
  { n: 'All-out attack', is: 'Attacker', at: [3, 4], d: ['Everyone hits 12% harder and starts 10% ahead', 'Everyone hits 22% harder and starts 20% ahead'], f: (u, k) => { u.dmg *= k > 1 ? 1.22 : 1.12; u.tm += .1 * k; } },
  { n: 'Full set', roles: ['Tank', 'Healer', 'Attacker', 'Support'], d: ['A tank, healer, attacker and support: everyone hits 15% harder with 15% more health'], f: u => { u.dmg *= 1.15; u.mhp = u.hp = Math.round(u.mhp * 1.15); } },
];
// which bonuses a squad has. next: how many more would start or grow it
L.syn = ids => L.SYN.map(S => { if (S.roles) { const miss = S.roles.filter(r => !ids.some(id => C[id].role === r || r === 'Support' && C[id].role === 'Leader')); return { S, k: miss.length ? 0 : 1, miss }; } const c = cnt(ids, S.is), k = S.at.filter(a => c >= a).length; return { S, k, c, next: S.at[k] ? S.at[k] - c : 0 }; });
// team-ups: when a uses their second move and b is in the squad, b joins in
L.DUO = [['tally', 'six', 'Called Shot', 'mark'], ['moss', 'nim', 'Under the Table', 'weak'], ['six', 'gristle', 'Fetch', 'slow'], ['doc', 'tull', 'Bedside Manner', 'burn'], ['nim', 'hush', 'Two Knives', 'crack'], ['dice', 'tally', 'Side Bet', 'blind'], ['foreman', 'marrow', 'Shift Change', 'shock'], ['bulwark', 'pim', 'Behind the Shield', 'burn'], ['tinker', 'bell', 'Fine Tuning', 'slow'], ['coil', 'ash', 'Hot Wire', 'burn'], ['hush', 'coil', 'Dead Quiet', 'stun'], ['marrow', 'foreman', 'Heavy Lifting', 'crack'], ['gristle', 'moss', 'Good Dog', 'crack'], ['oru', 'moth', 'Evensong', 'burn'], ['vey', 'ash', 'Fan the Flames', 'burn'], ['tull', 'bulwark', 'Hammer and Anvil', 'slow'], ['pim', 'oru', 'Lesson One', 'weak'], ['ash', 'vey', 'Firebird', 'crack'], ['bell', 'doc', 'Last Orders', 'weak'], ['moth', 'nim', 'By Moonlight', 'blind']].map(([a, b, n, s]) => ({ a, b, n, s }));
L.duos = ids => L.DUO.filter(d => ids.includes(d.a) && ids.includes(d.b));
L.COMBO = [['Overheat', 'Fire on a shocked enemy hits 50% harder and uses up the shock.'], ['Short Out', 'Shock on a burning enemy stuns them and uses up the burn.'], ['Shatter', 'A strike on a slowed enemy hits 50% harder and uses up the slow.'], ['Pierce', 'Shots go straight through a cracked enemy\u2019s shield.']];
// ---------- growing: level, six pieces of gear a tier, and stars ----------
L.MAXLV = 50; L.MAXG = 8; L.MAXS = 5; L.JOIN = 20;
L.RARE = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary']; L.RC = ['', '#b9b0d4', '#6fdc8c', '#5fb4ff', '#c58bff', '#ffc24a']; L.GC = ['', '#a59bbd', '#6fdc8c', '#46c7b4', '#5fb4ff', '#8f8bff', '#c58bff', '#ff8ac0', '#ffc24a'];
L.need = s => [L.JOIN, 25, 45, 70, 100][s] || 0; L.starCost = s => [0, 400, 2500, 9000, 25000][s] || 0;
L.lvCost = l => ({ coins: 30 + l * 16 + Math.round(l * l * 5), gems: 4 + l * 2 + Math.round(l * l * .5) });
L.MAT = [['Steel', '#b9c3d6'], ['Wire', '#e59a4f'], ['Fibre', '#8fcf7a'], ['Powder', '#ff7a5a'], ['Crystal', '#7fd8ff'], ['Core', '#d79bff']]; L.GRADE = ['', '', 'Fine ', 'Prime ']; L.SLOT = ['Weapon', 'Helmet', 'Body', 'Gloves', 'Boots', 'Charm'];
const PAIR = [[3, 0], [4, 1], [0, 2], [2, 3], [1, 4], [5, 0]], ROT = { Leader: 0, Tank: 1, Attacker: 2, Healer: 3, Support: 4 }; L.grade = g => g <= 3 ? 1 : g <= 6 ? 2 : 3; L.gearLv = g => (g - 1) * 6;
// what one piece costs: { coins, m: { 'material+grade': how many } }
L.piece = (id, g, i) => { const k = ROT[C[id].role], [a, b] = PAIR[i], mv = m => m === 5 ? g < 3 ? 1 : 5 : (m + k) % 5, A1 = mv(a), B1 = mv(b) === A1 ? (A1 + 1) % 5 : mv(b), q = L.grade(g), base = 2 + Math.round(g * .8); return { coins: 60 * g * g + 40, m: { [A1 + '' + q]: A1 === 5 ? 1 + Math.floor(g / 3) : base, [B1 + '' + q]: Math.ceil(base / 2) } }; };
// what each piece mostly adds, so they aren't all the same
L.ADD = [[0, .04], [.025, .01], [.04, 0], [0, .04], [.02, .01], [.025, .025]];
L.grow = o => { const lv = 1 + .06 * (o.lv - 1), st = 1 + .12 * (o.s - 1); let h = 1 + .15 * (o.g - 1), a = h; (o.p || []).forEach((on, i) => { if (on) { h += L.ADD[i][0]; a += L.ADD[i][1]; } }); return [lv * st * h, lv * st * a]; };
L.stats = (id, o) => { const c = C[id], [h, a] = L.grow(o), x = o.x || 1; return { hp: Math.round(c.hp * h * Math.pow(x, .4)), atk: Math.round(c.atk * a * x), df: c.df, spd: c.spd + (o.g - 1) * 2, crit: c.crit }; };
L.power = (id, o) => { const s = L.stats(id, o), c = C[id]; return Math.round((s.hp * (1 + s.df / 100) * .28 + s.atk * 3.2) * (.6 + c.spd / 250) * (o.g < 2 ? .9 : o.g < 3 ? .97 : 1) / 5); };
L.moves = (id, o) => o.n || (C[id].foe || o.all || o.g >= 2 ? 3 : 2); L.always = (id, o) => !!(C[id].foe && !o.n || o.all || o.g >= 3);
// ---------- the fight ----------
class Fight {
  constructor(a, b, seed, mod) { this.mod = mod || {}; this.later = []; this.seed = seed || 1; this.log = []; this.over = 0; this.n = 0; this.u = []; [a, b].forEach((T, side) => T.forEach((o, i) => { const d = C[o.id], s = L.stats(o.id, o); const kit = d.kit.slice(0, L.moves(o.id, o)), pas = L.always(o.id, o); this.u.push({ kit, pas, q: pas ? d : {}, o, dmg: 1, take: 1, critX: 1.6, healX: 1, burnX: 1, uid: side * 10 + i, id: o.id, def: d, side, slot: i, lv: o.lv, mhp: s.hp, hp: s.hp, atk: s.atk, df: s.df, spd: s.spd, crit: s.crit, tm: this.rnd() * .1, sh: 0, st: {}, cd: kit.map((k, j) => j ? Math.max(0, Math.min(2, k.cd - 3)) : 0), mem: {}, dead: 0, lead: i === 0 && !!d.lead && !o.n }); })); [0, 1].forEach(z => { const T = this.u.filter(u => u.side === z); L.syn(T.map(u => u.id)).forEach(y => { if (y.k) T.forEach(u => y.S.f(u, y.k, this)); }); }); this.tell({ e: 'start' }); this.log = []; }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; let x = this.seed; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; }
  live(s) { return this.u.filter(u => u.side === s && !u.dead); }
  say(e) { this.log.push(e); }
  tell(e) { if (this.deep > 6) return; this.deep = (this.deep || 0) + 1; for (const u of this.u) { if (u.dead && e.t !== u) continue; if (u.pas) u.def.p(this, u, e); if (u.lead && !u.dead) u.def.lead(this, u, e); } this.deep--; }
  speed(u) { return u.spd * (u.st.quick ? 1.3 : 1) * (u.st.slow ? .7 : 1); }
  tm(u, v) { if (u.dead) return; u.tm = Math.max(0, Math.min(1.5, u.tm + v)); if (Math.abs(v) >= .1) this.say({ e: 'tm', t: u, v }); }
  put(u, t, s, n) { if (t.dead) return; const S = L.ST[s]; if (S.good && t.st.shock) return; if (t.q.immune && t.q.immune.includes(s)) return this.say({ e: 'no', t, s: 'Immune' }); if (s === 'stun' && t.mem.stun === this.n && this.n) return; t.st[s] = Math.max(t.st[s] || 0, n + (t === this.cur ? 1 : 0)); this.say({ e: 'put', t, s, n: t.st[s] }); }
  shield(u, t, m) { if (t.dead || t.st.shock) return; t.sh = Math.min(t.mhp * .6, t.sh + t.mhp * m); this.say({ e: 'shield', t, sh: t.sh }); }
  heal(u, t, m, quiet) { if (t.dead) return; const v = Math.round(Math.min(t.mhp - t.hp, t.mhp * m * t.healX * (t.st.shock ? .5 : 1))); t.hp += v; if (v > 0) this.say({ e: 'heal', t, v, hp: t.hp, quiet }); }
  clean(t) { let k = 0; for (const s in t.st) if (!L.ST[s].good) { delete t.st[s]; k++; } if (k) this.say({ e: 'clean', t }); }
  lose(u, t, v, o) { o = o || {}; let left = v; if (t.sh > 0 && !o.raw) { const s = Math.min(t.sh, left); t.sh -= s; left -= s; if (t.sh <= 0) { t.sh = 0; this.say({ e: 'break', t }); this.later.push({ e: 'break', t, u }); } } t.hp = Math.max(0, t.hp - left); }
  down(u, t) { if (t.dead || t.hp > 0) return; const marked = !!t.st.mark; t.dead = 1; t.st = {}; t.sh = 0; t.tm = 0; this.say({ e: 'down', t, u }); this.tell({ e: 'down', t, u, marked }); }
  raise(u, t, m) { if (!t.dead) return; t.dead = 0; t.hp = Math.round(t.mhp * m); t.tm = 0; t.st = {}; this.say({ e: 'raise', t, hp: t.hp }); }
  strike(u, t, f, react) {
    if (t.dead || u.dead) return 0; if (u.st.blind && this.rnd() < .5) { this.say({ e: 'miss', u, t }); return 0; }
    let m = 1.6 * (1 + Math.max(0, this.n - 45) * .015) * f.m * u.atk * (u.st.up ? 1.4 : 1) * (u.st.weak ? .65 : 1) * (t.st.guard ? .65 : 1) * (t.st.crack ? 1.35 : 1) * (.93 + this.rnd() * .14) * 100 / (100 + t.df);
    m *= u.dmg * t.take; if (u.q.more) m *= u.q.more(u); if (t.q.tough) m *= t.q.tough(t); const ty = u.def.ty, Z = this.mod, w = t.side && Z.weak === ty ? 1 : t.side && Z.tough === ty ? -1 : 0; if (w) m *= w > 0 ? 1.4 : .65; let co = '', raw = f.raw || u.q.raw; const use = (s, n) => { delete t.st[s]; this.say({ e: 'fade', t, s }); co = n; };
    if (ty === 'fire' && t.st.shock) { use('shock', 'Overheat'); m *= 1.5; } else if (ty === 'strike' && t.st.slow) { use('slow', 'Shatter'); m *= 1.5; } else if (ty === 'shock' && t.st.burn) { use('burn', 'Short Out'); } else if (ty === 'shot' && t.st.crack && t.sh > 0) { raw = 1; co = 'Pierce'; } if (f.x && t.st[f.x.s]) m *= f.x.m; if (f.low && t.hp < t.mhp * f.low) m *= f.lm; if (f.bare && !Object.keys(t.st).some(s => L.ST[s].good) && !t.sh) m *= f.bare;
    const crit = u.q.sure && u.q.sure(u) || this.rnd() < u.crit + (t.st.mark ? .25 : 0); if (crit) m *= u.critX; const v = Math.max(1, Math.round(m)); this.lose(u, t, v, { raw }); this.say({ e: 'hit', u, t, v, crit, hp: t.hp, sh: t.sh, w, co }); if (co === 'Short Out') this.put(u, t, 'stun', 1); this.tell({ e: 'hit', u, t, v, crit, react }); this.flush(); const was = t.dead; this.down(u, t); return !was && t.hp <= 0 ? 2 : 1;
  }
  flush() { while (this.later.length) this.tell(this.later.shift()); }
  who(u, t, to) { const mine = this.live(u.side); return to === 't' ? [t] : to === 'self' ? [u] : to === 'foes' ? this.live(1 - u.side) : to === 'allies' ? mine : to === 'fac' ? mine.filter(a => a.def.fac === u.def.fac) : to === 'low' ? [mine.slice().sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]] : []; }
  // who u may pick for ability a
  targets(u, i) { const a = u.kit[i]; if (a.t === 'ally') return this.live(u.side); if (a.t !== 'foe') return []; const F = this.live(1 - u.side), T = F.filter(f => f.st.taunt), V = F.filter(f => !f.st.hide || f.st.mark); return T.length ? F.filter(f => f.st.taunt || f.st.mark) : V.length ? V : F; }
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
      else if (f.k === 'rand') W.forEach(w => { const P = f.good ? ['up', 'guard', 'quick', 'regen'] : ['burn', 'shock', 'slow', 'weak', 'crack', 'blind']; this.put(u, w, P[Math.floor(this.rnd() * P.length)], 2); });
      else if (f.k === 'gamble') { if (this.strike(u, t, { m: this.rnd() < .5 ? f.a : f.b }, react) === 2) r.kills++; }
      else if (f.k === 'pop') this.live(1 - u.side).forEach(w => { const n = w.st.burn; if (!n) return; delete w.st.burn; this.say({ e: 'fade', t: w, s: 'burn' }); if (this.strike(u, w, { m: f.m + n * .3 }, react) === 2) r.kills++; });
      else if (f.k === 'help') { let H = this.live(u.side).filter(x => x !== u && !x.st.stun && (!f.fac || x.def.fac === f.fac)).sort((x, y) => y.atk - x.atk).slice(0, f.n); if (!H.length && !f.fac) H = [u]; for (const h of H) { if (t.dead) break; const b = h.kit[0]; this.say({ e: 'cast', u: h, a: b, t, help: 1 }); this.run(h, b, t, 1); } }
    }
    if (a.after && !u.dead) a.after(this, u, t, r); return r;
  }
  // moves time on to whoever acts next. Gives back that unit, or null if they lost their turn
  next() {
    const L0 = this.u.filter(u => !u.dead); let w = L0.filter(u => u.tm >= 1).sort((a, b) => b.tm - a.tm || this.speed(b) - this.speed(a))[0];
    if (!w) { let best = 1e9; for (const u of L0) { const d = (1 - u.tm) / this.speed(u); if (d < best) { best = d; w = u; } } for (const u of L0) u.tm = u === w ? 1 : Math.min(.9999, u.tm + best * this.speed(u)); }
    this.n++; w.tm = 0; this.cur = null; this.say({ e: 'turn', u: w }); w.cd = w.cd.map(c => Math.max(0, c - 1));
    if (w.st.burn) { const v = Math.round(w.mhp * (w.def.boss ? .025 : .04) * Math.max(1, ...this.live(1 - w.side).map(x => x.burnX))); this.lose(null, w, v, { raw: w.def.fac !== 'scrap' }); this.say({ e: 'burnt', t: w, v, hp: w.hp, sh: w.sh }); this.tell({ e: 'burn', t: w }); this.down(null, w); this.end(); if (w.dead) { return null; } } if (w.st.regen) this.heal(w, w, .06);
    this.cur = w; this.tell({ e: 'turn', u: w }); if (w.st.stun) { w.mem.stun = this.n; this.say({ e: 'stunned', t: w }); this.done(w); return null; } return w;
  }
  done(u) { if (!u.dead) for (const s in u.st) if (--u.st[s] <= 0) { delete u.st[s]; this.say({ e: 'fade', t: u, s }); } this.say({ e: 'sync', t: u, st: { ...u.st } }); this.cur = null; this.end(); }
  act(u, i, t) {
    const a = u.kit[i], ok = this.targets(u, i); if (a.t === 'foe' || a.t === 'ally') { if (!ok.includes(t)) t = ok[0]; } else t = a.t === 'self' ? u : null; u.cd[i] = a.cd ? a.cd : 0; this.say({ e: 'cast', u, a, t, i }); this.run(u, a, t);
    if (a.t === 'foe' && t && !t.dead && t.st.riposte && !u.dead) { const b = t.kit[0]; this.say({ e: 'cast', u: t, a: b, t: u, help: 1, back: 1 }); this.run(t, b, u, 1); }
    if (i === 1 && !u.dead) for (const d of L.DUO) if (d.a === u.id) { const p = this.live(u.side).find(x => x.id === d.b && x !== u); if (!p || p.st.stun) continue; const F = this.live(1 - u.side), q = a.t === 'foe' && t && !t.dead ? t : F.filter(x => !x.st.hide).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0]; if (!q) break; this.say({ e: 'duo', u, p, n: d.n }); this.say({ e: 'cast', u: p, a: p.kit[0], t: q, help: 1 }); this.run(p, p.kit[0], q, 1); this.put(p, q, d.s, 1); }
    this.flush(); this.done(u);
  }
  end() { if (this.over) return; if (!this.live(1).length) this.over = 1; else if (!this.live(0).length) this.over = 2; else if (this.n > 400) this.over = 2; }
  // the computer's choice: specials when they'd do something, then the best target
  pick(u, focus) {
    const mine = this.live(u.side), foes = this.live(1 - u.side), hurt = mine.filter(m => m.hp < m.mhp * .62).length, low = Math.min(...mine.map(m => m.hp / m.mhp)), dead = this.u.some(x => x.side === u.side && x.dead); let best = [0, -1];
    u.kit.forEach((a, i) => { if (!i || u.cd[i]) return; const k = a.fx.map(f => f.k), hits = k.includes('hit') || k.includes('pop'); let v = 2 + i * .3;
      if (k.includes('raise')) v = dead ? 9 : low < .4 ? 5 : -1; else if (!hits && k.includes('heal')) v = a.t === 'self' ? 4 : hurt >= 2 || low < .42 ? 7 : k.includes('put') && a.v === 'buff' ? 2.5 : -1; else if (a.fx.some(f => f.s === 'taunt')) v = u.st.taunt || u.hp < u.mhp * .15 ? -1 : 5; else if (k.includes('shield')) v = mine.filter(m => m.sh > m.mhp * .1).length > mine.length / 2 ? -1 : 4;
      if (k.includes('pop')) { const n = foes.filter(f => f.st.burn).length; v = n >= Math.min(3, foes.length) ? 6 : -1; } if (a.t === 'foes' && hits && !k.includes('pop')) v = foes.length >= 2 ? 3.5 + foes.length * .2 : 1; if (a.fx.some(f => f.low)) v = foes.some(f => f.hp < f.mhp * .5) ? 5 : 1.5; if (v > best[1]) best = [i, v]; });
    const i = best[1] > 0 ? best[0] : 0, a = u.kit[i], T = this.targets(u, i); if (!T.length) return [i, null]; if (a.t === 'ally') return [i, a.fx.some(f => f.k === 'heal') ? T.slice().sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0] : T.filter(x => x !== u).sort((x, y) => y.atk - x.atk)[0] || u];
    if (focus && T.includes(focus)) return [i, focus]; const x = a.fx.find(f => f.x), S = t => t.hp / t.mhp * 1.2 + t.hp / u.atk * .08 - t.atk / u.atk * .35 - (t.st.mark ? .5 : 0) - (t.st.crack ? .2 : 0) - (x && t.st[x.x.s] ? .35 : 0) + (t.st.guard ? .3 : 0) + (u.side ? this.rnd() * .7 : 0); return [i, T.slice().sort((p, q) => S(p) - S(q))[0]];
  }
}
L.Fight = Fight;
L.auto = (a, b, seed, mod) => { const f = new Fight(a, b, seed, mod); while (!f.over) { const u = f.next(); if (u && !f.over) { const [i, t] = f.pick(u); f.act(u, i, t); } } f.log = []; return f; };
// ---------- campaigns. only: who's allowed in. Each fight: name, enemies, weak to, tough against, whose shards ----------
const E = { a: 'trooper', b: 'riot', c: 'medic', d: 'scout', e: 'officer', W: 'walker', K: 'warden' }, sq = t => t.split(' ').map(x => E[x] || x), LV = [8, 11, 14, 18, 22, 27, 32, 38, 44];
const camp = (n, only, d, bg, rows, lv) => ({ n, only, d, open: only ? 3 : 0, f: rows.map(([t, e, weak, tough, sh], i) => ({ n: t, e: sq(e), weak, tough, sh, lv: (lv || LV)[i], bg: bg[Math.floor(i / rows.length * bg.length)], boss: only ? i % 3 === 2 : i > 5 && i % 3 === 2 })) });
L.CAMP = {
  main: camp('The Long Run', '', 'Anyone can come', ['port', 'yard', 'temple', 'ship'], [
    ['Wrong Dock', 'a a', '', '', 'tally'], ['Thick Skin', 'b a', '', '', 'moss'], ['Bad Medicine', 'e a', '', '', 'moss'], ['Big Friend', 'b a d', '', '', 'doc'], ['House Call', 'e a a', '', '', 'pim'], ['Dock Six', 'a b a c', 'fire', '', 'bulwark'],
    ['Paid in Lead', 'd a b d', 'strike', 'shot', 'six'], ['Night Market', 'e a a c', 'shot', '', 'pim'], ['Siege Walker', 'W a a', 'shock', 'shot', 'bulwark'], ['Scrap Prices', 'a b b c d', 'fire', 'strike', 'tinker'], ['Crane Yard', 'e d d a c', 'strike', '', 'six'], ['Guard Dogs', 'gristle W c', 'shock', '', 'gristle'],
    ['Pickpockets', 'nim nim e a c', 'fire', '', 'nim'], ['Loaded Table', 'dice b a a d', 'strike', 'shot', 'dice'], ['Two Walkers', 'W W c', 'shock', 'fire', 'tinker'], ['Temple Steps', 'e b c d a', 'shot', 'fire', 'vey'], ['Lamplight', 'e nim d b c', 'fire', '', 'nim'], ['Storm Drain', 'coil coil b b c', 'strike', 'shock', 'coil'],
    ['The Forge', 'tull b e c d', 'shock', 'fire', 'tull'], ['Strike Breakers', 'foreman b b c d', 'fire', 'shot', 'foreman'], ['House of Cards', 'W dice e c', 'shock', '', 'dice'], ['Moth Season', 'moth vey e b d', 'shot', 'fire', 'moth'], ['Silent Running', 'hush hush e b c', 'strike', '', 'hush'], ['Warden Krail', 'K b c a d', 'fire', 'shock', 'oru']],
    [1, 2, 3, 4, 5, 6, 7, 9, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 31, 34, 37, 40, 44, 48]),
  sworn: camp('The Oath', 'sworn', 'For people who mean well', ['temple', 'port'], [['Open the Gates', 'a a b c', 'shot', '', 'bulwark'], ['Soup Kitchen', 'e a a d', 'strike', '', 'pim'], ['Broken Promise', 'W c a', 'shock', 'fire', 'tinker'], ['Field Hospital', 'e d d b c', 'fire', '', 'doc'], ['Hot Metal', 'six gristle b a c', 'strike', 'shot', 'tull'], ['The Old Bell', 'W hush c', 'shock', '', 'bell'], ['Ring Twice', 'vey vey e b c', 'shot', 'fire', 'bell'], ['No Mercy', 'hush nim six e c', 'strike', 'shock', 'oru'], ['Keep Your Word', 'K vey b c d', 'fire', 'shot', 'tull']]),
  lawless: camp('Most Wanted', 'lawless', 'No good deeds', ['port', 'ship'], [['Bounty Board', 'a a d c', 'shot', '', 'six'], ['Dog Fight', 'b a a c', 'strike', '', 'gristle'], ['The Vault', 'W b c', 'shock', 'strike', 'nim'], ['Payday', 'e b a d c', 'fire', '', 'marrow'], ['Burn Notice', 'bulwark doc e a d', 'shock', 'shot', 'vey'], ['Prison Break', 'W W c', 'strike', 'fire', 'coil'], ['Double Cross', 'tally six e b c', 'fire', '', 'marrow'], ['Lights Out', 'oru pim tull e c', 'shock', 'fire', 'hush'], ['Wanted Dead', 'K tull b c d', 'strike', 'shot', 'vey']]),
  machine: camp('Machine War', 'machine', 'Bolts only', ['yard', 'ship'], [['Factory Reset', 'a b a c', 'shock', '', 'tinker'], ['Assembly Line', 'bulwark a a c', 'strike', '', 'bulwark'], ['Heavy Plant', 'W tinker a', 'shock', 'shot', 'dice'], ['Blackout', 'coil coil b c a', 'strike', 'shock', 'coil'], ['Bell Metal', 'bell b e c d', 'shot', '', 'bell'], ['Night Shift', 'W foreman c', 'shock', 'strike', 'foreman'], ['Kill Switch', 'hush hush coil b c', 'shot', 'shock', 'hush'], ['Union Busting', 'foreman marrow b e c', 'strike', 'shot', 'foreman'], ['Scrap Heap', 'K W tinker', 'shock', '', 'coil']]),
  wild: camp('Wild Space', 'creature', 'Fur, horns and feathers', ['temple', 'yard'], [['Long Grass', 'a a c d', 'strike', '', 'moss'], ['Feeding Time', 'gristle a a c', 'fire', '', 'gristle'], ['Big Game', 'W d d', 'strike', 'shot', 'nim'], ['Night Wings', 'moth e a b d', 'strike', 'fire', 'moth'], ['The Nest', 'ash ash b c a', 'strike', 'fire', 'ash'], ['Trappers', 'W e d c', 'fire', '', 'tull'], ['Moonrise', 'moth moth nim e b', 'fire', 'strike', 'moth'], ['Red in Tooth', 'gristle gristle tull e c', 'fire', 'strike', 'ash'], ['Top of the Chain', 'K ash moss c', 'strike', 'fire', 'ash']]),
};
L.START = ['tally']; L.TUT = 5; // the first five fights are the lesson: by hand, no energy
L.JOINS = { 2: 'moss', 3: 'doc', 4: 'pim', 5: 'bulwark', 6: 'six' }; // main fights that hand somebody over
const tier = lv => Math.min(8, 1 + Math.floor(lv / 6.5)), star = lv => Math.min(5, 1 + Math.floor(lv / 11)); L.tierAt = tier; L.starAt = star;
L.foes = (c, i) => { const M = L.CAMP[c].f[i], x = (root.TUNE || L.TUNE || {})[c + i] || 1; return M.e.map(id => ({ id, lv: M.lv, g: c === 'main' && i < 5 ? 1 : tier(M.lv), s: star(M.lv), all: 1, x, ...(c === 'main' && i < 5 ? { n: [1, 2, 1, 2, 2][i] } : {}) })); };
L.cost = (c, i, again) => c === 'main' ? i < L.TUT && !again ? 0 : i < L.TUT ? 5 : L.CAMP[c].f[i].boss ? 8 : 6 : L.CAMP[c].f[i].boss ? 10 : 8;
// what a win pays. mats come in the grade the fight's at, two sorts a fight, and bosses drop cores
L.prize = (c, i, first) => { const M = L.CAMP[c].f[i], k = first ? 2.5 : 1, q = M.lv < 16 ? 1 : M.lv < 33 ? 2 : 3, a = (i * 2 + (c === 'main' ? 0 : 1)) % 5, m = { [a + '' + q]: Math.round(7 * k), [(a + 1) % 5 + '' + q]: Math.round(6 * k) }; if (M.boss) m['5' + q] = first ? 6 : 3; return { coins: Math.round((90 + M.lv * 34 + M.lv * M.lv * .5) * k), gems: Math.round((9 + M.lv * 1.5) * k), m, sh: M.sh, shn: first ? L.JOINS[i] && c === 'main' ? 20 : 8 : M.boss ? 4 : 2 }; };
// the squad power a fight's tuned for: an ordinary squad at the fight's own level
L.want = (c, i) => { const M = L.CAMP[c].f[i], n = c === 'main' ? [1, 1, 1, 2, 3][i] || 5 : i < 2 ? 3 : i < 5 ? 4 : 5, o = c === 'main' && i < 5 ? { lv: M.lv, g: 1, s: 1 } : { lv: M.lv, g: tier(M.lv), s: Math.max(1, star(M.lv) - (M.lv > 15)), p: [1, 1, 1] }; return Math.round(n * L.HEROES.reduce((t, id) => t + L.power(id, o), 0) / L.HEROES.length); };
L.find = (key) => { const O = []; for (const c in L.CAMP) L.CAMP[c].f.forEach((f, i) => { if (L.prize(c, i).m[key]) O.push([c, i]); }); return O; }; L.findSh = id => { const O = []; for (const c in L.CAMP) L.CAMP[c].f.forEach((f, i) => { if (f.sh === id) O.push([c, i]); }); return O; };
// ---------- energy ----------
L.EN = 60; L.ENMAX = 150; L.ENMIN = 5; // full bar, the most you can save up from arena, minutes for one point
// ---------- arena: 5,000 ranks, five leagues of ten brackets. A new day drops you to the bottom of your bracket, never below it ----------
L.LEAGUE = [['Bronze', '#d98a4f'], ['Silver', '#c9d3de'], ['Gold', '#ffc24a'], ['Platinum', '#7fe0d0'], ['Diamond', '#8fc4ff']];
L.league = r => Math.min(4, Math.floor((5000 - r) / 1000)); L.floor = r => Math.min(5000, Math.ceil(r / 100) * 100); L.jump = [[18, 34, 60], [12, 24, 42], [8, 16, 29], [5, 11, 20], [3, 7, 13]]; L.ARE = [7, 10, 14];
const N1 = ['Rusty', 'Quiet', 'Lucky', 'Old', 'Grim', 'Neon', 'Salty', 'Mad', 'Velvet', 'Iron', 'Dusty', 'Sly', 'Cold', 'Loud', 'Tiny', 'Royal'], N2 = ['Kestrel', 'Magpie', 'Badger', 'Comet', 'Anchor', 'Razor', 'Fox', 'Moon', 'Pilgrim', 'Socket', 'Viper', 'Barrel', 'Ghost', 'Lantern', 'Hornet', 'Wrench'];
L.bot = (r, seed, k) => { let z = (r * 7919 + seed * 104729 + 17) >>> 0; const R = n => { z = (Math.imul(z ^ (z >>> 15), 2246822519) + 1013904223) >>> 0; return ((z ^ (z >>> 13)) >>> 0) % n; }; R(9); const p = Math.max(0, (5000 - r) / 5000), size = p < .015 ? 3 : p < .05 ? 4 : 5, lv = Math.max(2, Math.round(3 + 47 * Math.pow(p, .85))), g = tier(lv), pool = L.HEROES.slice(), theme = R(100) < 30 + p * 60 ? ['drift', 'scrap', 'kin', 'machine', 'creature', 'people', 'sworn', 'lawless', 'hired', 'Attacker'][R(10)] : 0, T = []; let th = theme ? pool.filter(i => at(i, theme)) : pool; while (T.length < size) { const P = T.length < 4 && th.length ? th : pool, id = P[R(P.length)]; if (!T.includes(id)) T.push(id); th = th.filter(i => i !== id); }
  T.sort((a, b) => (C[b].lead ? 1 : 0) - (C[a].lead ? 1 : 0)); return { r, n: N1[R(16)] + N2[R(16)] + (R(3) ? R(99) + 1 : ''), t: T.map(id => ({ id, lv, g, s: star(lv), x: k || 1 })) }; };
L.rivals = (r, seed) => { const J = L.jump[L.league(r)]; return [0, 1, 2].map(i => { const to = Math.max(1, r - J[i] + (seed * (i + 3)) % 5 - 2); return { ...L.bot(Math.max(1, r - J[i] * 3), seed + i * 31, [.72, .92, 1.12][i]), to, i }; }); };
L.arenaPay = (r, i, won) => { const l = L.league(r), lv = 3 + (5000 - r) / 5000 * 47; return won ? { en: L.ARE[i], coins: Math.round((60 + lv * 16) * [1, 1.3, 1.7][i]), gems: Math.round((4 + lv * .5) * [1, 1.3, 1.7][i]) } : { en: 3, coins: Math.round(30 + lv * 5), gems: 2 }; };
L.chest = (r, wins, rnd) => { const l = L.league(r), lv = 3 + (5000 - r) / 5000 * 47, q = l < 1 ? 1 : l < 3 ? 2 : 3, w = .5 + wins / 20, m = {}; for (let i = 0; i < 3; i++) { const k = Math.floor(rnd() * 5) + '' + q; m[k] = (m[k] || 0) + Math.round((16 + l * 4) * w); } m['5' + q] = Math.round((5 + l) * w); const id = L.HEROES[Math.floor(rnd() * L.HEROES.length)]; return { coins: Math.round((500 + lv * 110) * w), gems: Math.round((30 + lv * 4) * w), m, sh: id, shn: Math.round((6 + l * 3) * w) }; };
L.daily = r => { const l = L.league(r), b = (5000 - r) / 5000; return { coins: Math.round(400 + b * 9000), gems: Math.round(20 + b * 220), en: 20 + l * 5 }; };
root.L = L; if (typeof module !== 'undefined') module.exports = L;
})(typeof window === 'undefined' ? {} : window);
