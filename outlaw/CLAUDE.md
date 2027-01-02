# Outlaw Sky (outlaw folder)

A squad collecting RPG in space: build a five, turn-based fights, upgrade each person, unlock more. In the spirit of the big hero collectors but with its own world. Never use characters, names or looks from an existing film, comic or game. For one player on a phone, upright or sideways.

## Agreed

- Energy, but no paid packs and nothing to buy. Campaign fights cost it. It refills one every 5 minutes up to 60, and arena wins pay it (up to 150 saved). Losing or leaving a campaign fight gives it back.
- Upgrades belong to one person at a time. Never add a button that upgrades the whole squad. Levels cost gems and coins. Six pieces of gear cost coins and parts, and a full six moves them up a gear tier. Shards make them rarer.
- No squad should be the best at everything. Weaknesses per fight, campaigns with entry rules, crew bonuses and bonuses for mixed squads all push against using the same five.
- The opening is five lessons: Tally alone for three, then Moss, then Doc. By hand only, no energy. Each is followed by one upgrade lesson.
- Signatures (L.SIG) are the late game: a full five all at gear 5 opens a crew signature, and ten characters have their own once Rare (3 stars), working at three of a kind and much bigger at five. They must change what happens in a fight, not just add a percentage. New ones need a kind, not just one squad.
- Skills: each of the three moves has five levels (L.SK, L.SKX). 2 and 4 make it stronger, 3 adds something, 5 is the big one. They cost skill chips and coins, and gear sets the limit (L.SKG). Chips come from the four crew campaigns and the arena and can always be earned again, so anyone can be maxed. Choosing who comes first is the strategy.No refunds.
- Second stages (x on each L.SIG): a crew signature steps up once all five have a level 5 skill, a character's own once all three of theirs are level 5.
- Strange Company is the signature for squads with all three crews and no five of a kind. Some level 5 skills need all three crews too (mix: 1), so mixed squads stay worth building.
- After The Long Run: the Needle (six floors a day, each character can fight on one floor only) and No Safe Port (one five, ten stops, health and cooldowns carry over, camps after 3, 6 and 9). Any squad, no energy, eight difficulties each. A loss uses people up. Each step pays once a day.
- Legends (leg on a character): Rook and The Foundry from the Needle, Ashmaw and Nobody from No Safe Port. 80 shards, only from there, and they join at level 30, gear 5, Rare. L.CORE is everyone else, and arena squads, chests and balance use that. Nobody counts as every crew, kind and side (any: 1).
- The Ghostlight (fac ghost, L.GHOST): a crew of five only from those two modes, any of them chosen as the shards you're after, 40 each. Captain Lull is free for finishing either mode once. Not in L.CORE either. Dead Reckoning lives in Fight.ghost() and down(): a ghost is a status, and running out of it is the real death. dr and dt on a hit are healing from damage. Echo copies from Fight.last.
- The roster keeps growing: new crews of five get added regularly and never wait for the player to collect everyone. Each has its own campaign next to the others, open to any squad (crews.js). They don't have to come early: after on the campaign says how many Long Run fights open it.
- Short Fuse (fac fuse), the first of them: bombs are a status with an owner and a size (u.bomb). Fight.blow sets one off, down() passes it on, fire sets it off (Cook Off). Tonics are the same idea for healing (Fight.drink).
- Past Legendary (peaks.js, L.PEAK): Mythic (level 40, gear 6), Immortal (45, gear 7) and Outlaw (50, gear 8), a perk each. Shards, coins and novas (S.nv), which come from Off the Map bosses and the last step of the Needle and No Safe Port. The stat bump is small, the perk is the point: it changes what happens in a fight. A leader's Immortal perk is always a far better leader skill. The first six people are meant to have the best ones, so the starters are worth going back to. Sixpence's stops anybody being brought back (gone) and shuts their signatures (g.off). Full revives are once a fight.
- Done so far: the first six and every leader. Add a few more people each time a new crew is built, until everyone has them. Until then squads with more perks win at the very top, which is known.
- Off the Map (CAMP.off): 18 fights after The Long Run against the Brood, three bosses, each paying legend shards once (ex). Tuned with squads near the top (L.offO). Brood health scales harder than other enemies (xh).
- Arena pay follows what a level costs at your rank (worth, L.LX), chests fill in what the arena squad's short of (short), and ranks in L.MILE pay a one-off prize with a character of your choice. Stars are worth 20% each. After a loss, behind() names whoever's furthest off the gear or level the fight's built for.
- Still standing: arena wins against Even or Hard pay 5% more coins and gems per person left up (L.STAND, L.standing, ghosts don't count). All five up also adds 5% to the next chest's shards and chips (S.ar.cl). Always an extra, never a cut, so squads built on going down aren't punished.
- Rules and how-it-works text go behind an i button (INFO in app.js), never on the page. The page shows names, numbers and buttons.
- Levels 2 and 4 of a move say what they do in numbers (L.gain, written from the move itself). Never "stronger".
- Find shards (findSheet, goTo) on every character lists all the places theirs come from. Locked places can be tapped and land on the map with the spot marked and what it takes to get there. Gear materials use goTo too.
- Filling a squad (not in the lessons): Best five (L.bestFive) plays a few hundred quick fights against these very enemies, a few milliseconds at a time. Teams lists saved teams (S.teams, edited on the five page) and a five for each bonus (L.fiveOf). Only people allowed in are ever used.
- Back: a page is in the trail once at most, and browser history is kept as deep as the trail (sync), so the phone's back does what the button does, closes a sheet or pauses a fight.
- Every effect shows its turns left, and Pause explains everything in play.
- Arena is made-up squads. No server, so no live guilds or PvP. Swapping squad codes with a friend is an idea for later.
- Show, don't tell. Story is a fight name and a character joining.

## Files

- logic.js (L): characters (L.C), tags (TAG: kind, side, damage type), statuses (L.ST), squad bonuses (L.SYN), team-ups (L.DUO), combos, costs, the fight engine (L.Fight), campaigns (L.CAMP), energy, arena. No drawing. A move is a list of small effects. p is what a character always does (gear 3), lead is the leader skill.
- crews.js: every crew added since, a block each. Loaded straight after logic.js.
- peaks.js: perks past Legendary, a block per person. Loaded after crews.js.
- tune.js: how tough each campaign fight is. Written by tools/sim.js, not by hand.
- art.js (ART): every character and place drawn in code. A new character needs a D entry, a FACE entry and maybe TALL.
- fight.js (PLAY, SND): plays back the engine's log and takes orders. Anything the engine changes must be in the log or the screen drifts from the truth.
- coach.js (COACH): the pointing finger. It must never wait on something that can't be pressed.
- Crew page: one drop-down (teams()) picks who is shown, by saved squad, squad bonus, role, damage type or team-up. The choice is saved, and a character opened from it can step to the next in the same list.
- app.js: pages, upgrades, lessons and the save (localStorage outlaw.v2, version 1 saves are ignored).
- sw.js: bump VERSION on every release and list new files.

## A new crew

1. Give it one idea of its own that changes how a fight's played. Any new status needs L.ST, an ICON in fight.js and an engine hook that logs everything it does.
2. Add one L.crew({...}) block to crews.js, copying Short Fuse: five people covering all five roles, a mixture of kinds, sides and damage types, three moves each with their own level 3 and 5, a bonus, a crew signature with a second stage, one signature of somebody's own, a team-up each and a ten fight campaign that hands over all five.
3. Draw them in art.js (D, TALL, FACE, FC). Check nobody looks like a character from anywhere else.
4. node tools/sim.js tune 0 to 3 with the campaign's name after it, side by side, then tune join. Nothing else needs tuning again: L.CORE is the fixed twenty that balance uses, L.POOL is that plus newer crews, and arena squads, chests and rank prizes use L.POOL.
5. Balance with teams, teams late, teams max and legends (add the crew to S in sim.js), then sigs.js. Add what's new about them to sigs.js. Make the fuse mode in play.js cover it too.
6. Give all five their three perks in peaks.js, and do the same for five people already in the game who haven't got any. Check each one in sigs.js and run node tools/peaks.js. Nobody's perk should pass 0.2 on its own unless they're one of the first six.

## Arena

5,000 ranks, five leagues of 1,000, brackets of 100. On a new day you drop to the bottom of your bracket and never lower, however long you've been away. A chest every ten fights.

## Balance

- node tools/sim.js teams (characters, aim for 0.42 to 0.60), best (which squads come top, should be a mixture), days (plays the whole game a day at a time, a maxed five should take about a month).
- node tools/sigs.js checks the signatures do what they say.
- teams max and best max do it with everything maxed. Kindled are the weakest full crew against other full crews, Hired the strongest.
- teams late and best late do the same with signatures on. The Long Run is tuned without signatures so any squad can finish it. The four entry campaigns are tuned with them.
- After changing characters or bonuses, run tune 0, 1, 2 and 3 side by side, then tune join, and the same with off and deep.
- legends compares the legends with everyone else. They should be a bit better, not a must.

## Checking

Serve the repo root on 8811, then node tools/play.js with opening, opening2, middle, arena, crew, edge, practice, sigs, skills, needle, run, ghost, off, prize, back, finds, teams, fuse, past or pages, a device name (or side) and an optional folder for pictures. Run them side by side, four at most.

## Next

- Hear how the opening and the pace feel. Then: a raid boss, squad codes.
