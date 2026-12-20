# Marchline

An army runner for one player on a phone, separate from Emberwake. Everything is drawn in code (no image files beyond the icon). Built from the Emberwake road runner idea, but with its own rules and no Emberwake story or art.

Player's brief (17 December 2026): Emberwake got samey because choices stopped mattering. Here every choice should be a trade: picking one thing means losing another, and you don't know the road in advance, so some bets pay and some don't. Grinding should make it easier over time, but early choices matter most.

## Files

- rules.js (ML): all rules, no DOM, so node can run whole runs for balance. Run class: step(dt, steer) moves the column, applies gates and clashes, storms the fort. ML.bank adds the coins to the save.
- game.js: canvas drawing (pseudo-3D road, stick men with walk cycles, gates, squads, chests, fort, particles), the camp screen and the sheets. window.__ml for tests.
- Save in localStorage key marchline.v1 (save.v 1).
- sw.js caches the files. Bump VERSION when files change.

## How it plays

- A run: the column marches by itself; drag to steer. Rows of gate pairs (blue: +men, x2 or x3, +archers, veterans; red: minus men, divide) and red squads (middle ones can't be dodged; side ones can, but guard chests). Gates further than the sight range show "?"; mystery gates stay purple until passed. Archers shoot the next squad, then the fort's defenders as the column closes in, then the wall's archers during the race (each archer cuts the wall's fire, ML.COVER). At the end: defenders, then the wall race (below).
- Each attempt has a random seed, so the road can't be learned.
- Orders before each run (three offered from eight, ML.ORDERS), each with an upside and a downside.
- Camp: 3 plots, more at forts 4, 8 and 13 (max 6). Ten buildings (Palisade added with Hold the line) (ML.BUILD), ten tiers: 1 to 5 any time, 6 to 10 open at forts 10, 14, 18, 22 and 26 (ML.TIER_FORT). Six plots for ten buildings, so you can never have everything. Pulling one down refunds half. Tiers 6 to 10 show as fiery pips and a glow.
- Ranks (17 December 2026, player: veterans looked like a one-off, wanted a ladder up to war hero and beyond). army.r holds counts by rank (ML.RANKS: Recruit 1, Veteran 2.5, Sergeant 4.5, Elite 7.5, Champion 12, Hero 20, War Hero 33, Legend 55 recruits' worth). Promote gates lift 40% of every rank one step, up to save.rank. The Hall of Ranks (gold star button at the camp) unlocks the next rank for coins once you reach its fort (Sergeant 500 at fort 5 up to Legend 60,000 at fort 25). Drill yard adds +5% per tier to every ranked soldier. Each rank has its own look (RANK_LOOK in game.js: helmets, plumes, sash, shield, capes, crowns, glow). Losses take recruits first, then archers, then ranks from the lowest.
- Coins: kills, chests and a win bonus; a loss keeps 60%.
- The wall race (17 December 2026, player's idea: the wall was a pointless wait). Once the defenders fall, archers on the battlements start shooting (ML.wallFire men a second) while the column batters (power x siege x ML.BATTER a second). Tapping swings the ram (run.ram(): power x siege x ML.RAM a tap, up to about 11 taps a second). Break it within ML.FAST seconds (1.5, 3.5) for coins x2 or x1.5 on the whole run (run.speed2, shown on the win screen). A tiny army usually dies at the wall unless siege and forge are built up.

## Hold the line (19 December 2026, reworked 20 December 2026)

The player asked for the other side of these ads: the horde comes to you. Second mode, same camp, coins and Hall of Ranks. Unlocks at fort 5 (ML.HOLD_AT). Progress in save.hold (night); the first night played starts at 75% of the best fort (ML.holdStart).

Rework (player, 20 December 2026): both sides moving at you was muddled. Now one side stands still and the other is the horde, on a wider road so it's clear which side you're on.
- The road is split by a low wall (camera(true) in game.js: wider, flatter road). Three columns (ML.HCOL): champion and boosts on the left (still), the horde on the right. Tap a column to move there (holdColAt maps the tap to the road); every arrow goes into the column you stand in. On the horde side, 7 lanes spread across the half, spare lanes fire at the nearest foe.
- Boosts: a seeded queue (ML.HBOOSTS: reinforcements, fire arrows, second volley, promotion, ballista; no two the same in a row). You see the front one and the next two. Each costs ML.H.BC x health scale x ML.H.BG^n (14, 1.45). Fire and volley add 25% of the starting value (additive, so they don't snowball).
- The champion: a stone statue on a plinth. His price is the larger of 170 x health scale and 14 seconds of your current fire (ML.H.CC, CT), x2.6 each time; it tracks your firepower until you first hit him, then locks, so he is cheapest early. He strides into the horde half and holds the front (ML.H.CHAMP_AT): foes stop at him and trade blows. Not the warlord. Stats from your best rank, forge, shrine and siege (champStats).
- The warlord and giant (21 December 2026, player: boss and champion far too easy at night 22, stakes too low): both are sized to your line when they spawn (at least ML.H.BOSS_T 12 / GIANT_T 4 seconds of your full fire, ballista and siege counted). The warlord walks through the champion, smashing him, calls up guards every 6 seconds (shields, brutes from night 8) and charges at 1.7x under 40% health. If he reaches the line the night is lost.
- Stakes: a lost or abandoned night drops save.hold by one and keeps 40% of coins (ML.H.KEEP). save.holdStreak adds 10% coins per night held in a row, up to double (ML.streakBonus).
- Gates and crates from the first version are gone.
- Every building works on the line (ML.HOLD_FX). Shrine now makes boosts and the champion cheaper and stronger.
- Balance (scratchpad hsim2.js, htune2.js, ctune.js): health scale 4 x 1.15^(night-1). Tier 3s with Sergeant hold to about night 12 to 13; tier 5s with Elite to about 18; tier 8s with Hero to about 21 to 22. With no boosts at all, tier 3s fall at night 6 to 8, so the boost side matters. Rushing the champion before any boosts loses badly; for the bot he is roughly neutral when timed well, so for a person he's a comeback and boss tool. Losses usually come early, when the first waves outpace you.

## Balance (scratchpad sim.js, bot that steers well but is wrong 15% of the time, random orders, buys cheapest upgrades)

- With ranks and ten tiers (bot taps 5 a second, buys ranks as soon as it can): forts 1 to 9 about 50 to 60%, 11 to 19 about 30 to 35%, 21 about 20%, 23 to 25 about 10%, then a long grind (fort 29 about 2%). Roughly 90 runs to reach fort 25 for the bot. Winners break the wall in about 1 to 2 seconds; x2 is common with a big army, x1 is rare.
- Barracks, forge and archery is the strongest plain build; drill, siege and infirmary builds are weaker on average but change how runs play. Treasury trades power for faster growth.
- Muster and Bowmen orders are the strongest; Drill and Shield wall the weakest. Watch this if he says one order is always right.

## Ideas for later

- More gate kinds (swap archers for men, mercenaries for coins), obstacles, boss squads, side paths.
- Unit types beyond men, veterans and archers (cavalry, shields).
- Sound (he usually plays muted, so low priority).
