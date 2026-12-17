# Marchline

An army runner for one player on a phone, separate from Emberwake. Everything is drawn in code (no image files beyond the icon). Built from the Emberwake road runner idea, but with its own rules and no Emberwake story or art.

Player's brief (17 December 2026): Emberwake got samey because choices stopped mattering. Here every choice should be a trade: picking one thing means losing another, and you don't know the road in advance, so some bets pay and some don't. Grinding should make it easier over time, but early choices matter most.

## Files

- rules.js (ML): all rules, no DOM, so node can run whole runs for balance. Run class: step(dt, steer) moves the column, applies gates and clashes, storms the fort. ML.bank adds the coins to the save.
- game.js: canvas drawing (pseudo-3D road, stick men with walk cycles, gates, squads, chests, fort, particles), the camp screen and the sheets. window.__ml for tests.
- Save in localStorage key marchline.v1 (save.v 1).
- sw.js caches the files. Bump VERSION when files change.

## How it plays

- A run: the column marches by itself; drag to steer. Rows of gate pairs (blue: +men, x2 or x3, +archers, veterans; red: minus men, divide) and red squads (middle ones can't be dodged; side ones can, but guard chests). Gates further than the sight range show "?"; mystery gates stay purple until passed. Archers shoot the next squad. At the end: defenders, then the wall, whose archers wear the column down while it batters.
- Each attempt has a random seed, so the road can't be learned.
- Orders before each run (three offered from eight, ML.ORDERS), each with an upside and a downside.
- Camp: 3 plots, more at forts 4, 8 and 13 (max 6). Nine buildings (ML.BUILD), five tiers, so you can never have everything. Pulling one down refunds half.
- Coins: kills, chests and a win bonus; a loss keeps 60%.

## Balance (scratchpad sim.js, bot that steers well but is wrong 15% of the time, random orders, buys cheapest upgrades)

- Fort 1 about 40 to 45%, forts 2 to 12 about 30 to 50% per try, fort 15 onwards a grind (under 20%).
- Barracks, forge and archery is the strongest plain build; drill, siege and infirmary builds are weaker on average but change how runs play. Treasury trades power for faster growth.
- Muster and Bowmen orders are the strongest; Drill and Shield wall the weakest. Watch this if he says one order is always right.

## Ideas for later

- More gate kinds (swap archers for men, mercenaries for coins), obstacles, boss squads, side paths.
- Unit types beyond men, veterans and archers (cavalry, shields).
- Sound (he usually plays muted, so low priority).
