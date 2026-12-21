# Barrow to Mayor (barrow folder)

A walk-about tycoon played like the Emberwake farm. You steer the lad with a thumb joystick, buy flour and fillings at the crates, feed the oven, carry the pies on your back to the counter and scoop the cash. Stand on a price pad to pour money into the next thing. Starts at Nan's barrow by the clock in Kettlewick, then a market stall, then a shop. Modern, its own world.

## Files

- rules.js (window.B) holds every number and rule and runs in node for bot sims: the map and zones, crates, ovens, pies, pads, stages, staff AI and traits, weather, the day clock, bills and strikes, the Crustco rival and the away events.
- game.js draws the canvas world with a camera on the lad, the HUD, Nan's tips, story cards and menus. `window.__bar` is there for tests.
- sw.js caches the files for offline. Bump VERSION when files change.
- Save is localStorage key barrow.v2.

## Design

- One tall map that opens up: clock square (barrow), market (stall), high street (shop). Locked areas are hoardings.
- One flour and one filling bake two pies. Pies go on a shelf per kind. Customers queue, take another kind if theirs runs out, and leave cross in the end.
- A day is 120 seconds of play. Bills come every Sunday (first week after a move is free). Short twice at the stall or shop and you lose it and drop a stage.
- Staff fetch, bake and stock on their own and cost wages. Traits cut both ways. Each works one place. If no oven can take what they hold they take it back to the crate; if the shelf is full they put spare pies back on an oven tray.
- Staff claim jobs: nobody heads for pies another worker is already fetching, or an oven another is feeding, and they leave alone an oven you're standing at. Each has a job (B.ROLES: all-rounder, baker, runner). Idle staff wait by their station, not in a heap.
- Pay goes with the place (B.GRADE, barrow lowest): w.base times the grade, half as much again for a manager (B.wageOf). Move anyone between places in Staff (B.moveTo); old places hold B.OLD_CAP once their site pad is built.
- Stars for days worked (B.STAR_DAYS 2, 5, 9). At three stars, promote to manager of their place (one each). A manager banks that place's takings (a share to the tin), keeps an old place nearly as busy as yours, and has a style (B.MGR): Sharp (ovens quicker, more patience), Kind (no quits or poaching, idlers work), Driver (team faster, 15% chance a week someone walks out).
- Saves carry v: 3 and load() accepts v 2 or above (a v 2 check lost every new game on reopen from d7eacf4 until 21 December 2026).
- Old places keep trading once you hire someone onto them (the barrow and stall pads). Each place has its own shelf, queue and cash pile (S.sites). Its worker buys only from that area's crates and pays from its float, set in Staff. Takings top the float up first, the rest waits on that place's pile for you to collect.
- Ingredient ids differ from pie ids (dairy, poultry, apples, spuds) so B.isPie can tell them apart. Old saves are migrated in B.fix.
- Bills tin (S.pot) by each counter: only pays bills, and Sunday takes from it first, then the bank. A share of each scooped pile (S.aside, 25% by default) goes in until the week is covered. A pad that would leave the bills short within 3 days stops once and warns. The place bar in the HUD opens the Bills sheet.
- Dwell (B.DWELL): crates, bin and tin start after 1 second stood on them, pads after 2, with a filling ring, so walking past never spends.
- Every place has its own crate for every pie it sells (the shop has its own poulterer and greengrocer), and a place only sells pies whose filling its own crates have (B.siteKinds). Staff only use their own place's crates, so nobody walks back to an old place for stock. Dropping back a stage drops those pies.
- Job adverts (ad0 to ad2, adsite0/1, repeat pads): show whenever a paid-for job is empty (poached, quit, let go) and never count as built. Jobs where you are = hire pads built up to this stage (B.slots).
- Pies wear coloured name tags (PIE_TAG in game.js) on shelves and in bubbles. Shelves go amber when low and pulse red when empty and wanted.
- Away: staff trade for up to two days of play with the clock frozen, then one luck roll per 4 hours.
- Skills: luck, charm, hustle, baking, nous. One point a level.
- Bot sim (sharp play): stall about 30 minutes, shop about 2.5 hours. The van pad is the end of what's built.

## Next

- The high street with several sites run by managers, then the town, Crustco's takeover and the race for mayor. The chain should come from sites, reputation and civic pads, not just money.
