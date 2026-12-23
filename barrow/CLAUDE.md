# Barrow to Mayor (barrow folder)

A walk-about tycoon played like the Emberwake farm. You steer the lad with a thumb joystick, buy flour and fillings at the crates, feed the oven, carry the pies on your back to the counter and scoop the cash. Stand on a price pad to pour money into the next thing. Starts at Nan's barrow by the clock in Kettlewick, then a market stall, then a shop on Cobbler's Lane, then the High Street (units run by managers), the race for mayor, the mayor's term with the Market Hall, branches in six towns, buying Crustco, seeing off Snapbite and turning Crustco's plant into a proper bakery. Modern, its own world.

## Files

- rules.js (window.B) holds every number and rule and runs in node for bot sims: the map and zones, crates, ovens, pies, pads, stages, staff AI and traits, weather, the day clock, bills and strikes, the Crustco rival and the away events.
- street.js (adds to B, node too: require('./street.js')) is the High Street: units, unit types, managers, problems, street pads, Crustco's street moves and the election.
- mayor.js (adds to B, node too: require('./mayor.js') loads all three) is everything after the election: the town (budget, approval, council decisions, re-election), the Market Hall and the region.
- snap.js (adds to B; require('./snap.js') loads everything) is Snapbite, the rival after Crustco.
- plant.js (adds to B; require('./plant.js') loads everything) is the old Crustco plant, turned into your bakery.
- life.js (adds to B; require('./life.js') loads everything) is Kettlewick life for a mayor: town jobs, market day, contests, scandals and Pryce's comeback.
- game.js draws the canvas world with a camera on the lad, the HUD, Nan's tips, story cards and menus. `window.__bar` is there for tests.
- sw.js caches the files for offline. Bump VERSION when files change.
- Save is localStorage key barrow.v2.

## Design

- One tall map that opens up: clock square (barrow), market (stall), high street (shop). Locked areas are hoardings.
- One flour and one filling bake two pies. Pies go on a shelf per kind. Customers queue, take another kind if theirs runs out, and leave cross in the end.
- A day is 120 seconds of play. Bills come every Sunday (first week after a move is free). Short twice at the stall or shop and you lose it and drop a stage.
- Staff fetch, bake and stock on their own and cost wages. Traits cut both ways. Each works one place. If no oven can take what they hold they take it back to the crate; if the shelf is full they put spare pies back on an oven tray.
- Staff claim jobs: nobody heads for pies another worker is already fetching, or an oven another is feeding, and they leave alone an oven you're standing at. Each has a job (B.ROLES: all-rounder, baker, runner). Idle staff wait by their station, not in a heap.
- Pay goes with the place (B.GRADE, barrow lowest): w.base times the grade, half as much again for a manager (B.wageOf). Move anyone between places in Staff (B.moveTo); old places hold B.OLD_CAP (3 at the barrow, 4 at the stall) once their site pad is built. adsite0/1 stay up at an old place until it's full, so you can hire straight onto it.
- Stars for days worked (B.STAR_DAYS 2, 5, 9). At three stars, promote to manager of their place (one each). A manager banks that place's takings (a share to the tin), keeps an old place nearly as busy as yours, and has a style (B.MGR): Sharp (ovens quicker, more patience), Kind (no quits or poaching, idlers work), Driver (team faster, 15% chance a week someone walks out).
- Saves carry v: 3 and load() accepts v 2 or above (a v 2 check lost every new game on reopen from d7eacf4 until 21 December 2026).
- Old places keep trading once you hire someone onto them (the barrow and stall pads). Each place has its own shelf, queue and cash pile (S.sites). Its worker buys only from that area's crates and pays from its float, set in Staff. Takings top the float up first, the rest waits on that place's pile for you to collect.
- Ingredient ids differ from pie ids (dairy, poultry, apples, spuds) so B.isPie can tell them apart. Old saves are migrated in B.fix.
- Bills tin (S.pot) by each counter: only pays bills, and Sunday takes from it first, then the bank. A share of each scooped pile (S.aside, 25% by default) goes in until the week is covered. A pad that would leave the bills short within 3 days stops once and warns. The place bar in the HUD opens the Bills sheet.
- Dwell (B.DWELL): crates, bin and tin start after 1 second stood on them, pads after 2, with a filling ring, so walking past never spends.
- Every pie takes one flour, so flour sacks hold twice a filling crate (B.crateCap(S, c)) and refill 3 at a time; before 22 December 2026 the shop's flour was empty 12% of the day with a full team.
- Every place has its own crate for every pie it sells (the shop has its own poulterer and greengrocer), and a place only sells pies whose filling its own crates have (B.siteKinds). Staff only use their own place's crates, so nobody walks back to an old place for stock. Dropping back a stage drops those pies.
- Job adverts (ad0 to ad2, adsite0/1, repeat pads): show whenever a paid-for job is empty (poached, quit, let go) and never count as built. Jobs where you are = hire pads built up to this stage (B.slots).
- Pies wear coloured name tags (PIE_TAG in game.js) on shelves and in bubbles. Shelves go amber when low and pulse red when empty and wanted.
- Away: staff trade for up to two days of play with the clock frozen, then one luck roll per 4 hours.
- Skills: luck, charm, hustle, baking, nous. One point a level.
- The shop holds six staff (hire5, hire6). Later shop pads keep it moving: pie of the week board (+10% shop prices), catering orders (big orders three times as often), a delivery bike (+15% people). Every pad bought gives XP (cost / 8). The van needs level 12, good name 65 and £4,000 (was 14, 70 and £5,000: players stalled at the shop for over an hour).
- Bot sim (sharp play): stall about 30 minutes, shop about 2.5 hours. Then the High Street to mayor.

## The High Street (street.js)

- The van pad (kind 'end') makes S.street. B.fix also makes it for saves that bought the van before the street existed (they were stuck at a chain of about 30% with nothing to do); those saves get the van story on Continue and Nan's arrow points at the van until the first drive. Tap the chain pill in the HUD for where the chain comes from and what's next (chainMenu). The van then sits at the top of Cobbler's Lane (B.VAN_HOME); stand by it to drive. S.where is 'town' or 'street'. Kettlewick keeps trading while you're on the street (the shop is still where you are, buying from the bank).
- Its own map (B.SW 420, B.SH 1560): Town Hall square at the top, eight units (B.UNITS) either side of the road, car park at the bottom with the van home, job centre, bills tin (B.STIN), bikes and the central bakehouse. In the units band you walk the pavements and road only.
- Units start empty, Crustco's or local (Okafor's barbers, the charity shop). Buy the lease on the pad at the door, pick a type (B.UTYPES: pie shop, bakery, café, sandwich bar; fixed for good), then a manager: one of your three-star or manager staff (they leave Kettlewick, B.placeMgr) or one from the job centre (three stars and a style). No manager, no trade.
- A unit trades on its own (B.unitRate: type, weather, time of day, footfall, fit-out, crew, manager style and traits, Crustco's pie shops, problems, the boss standing by the door x1.25). Takings pile by the door; scoop them or the manager banks them at closing (a share to the tin). Each unit roughly nets £1,000 a week after rent and wages.
- Problems (B.PROBS) turn up daily: trade halves until you stand by the door and pay; two days left costs good name. Rent and street wages go on Sunday's bills; two missed weeks loses the newest unit to Crustco first.
- Crustco on the street (B.streetRival replaces the Kettlewick moves): bid on an empty unit (three days to beat them), poach a manager, price war, smear. From four units they start pulling out of theirs.
- Story beats (beats() in game.js, on the street, one at a time): street, unit1, okafor (half price, held for you), gazette, holt, charity (frees u8), scandal (once four units and chain 50%), then crustbid, crusttook, crustout as they happen. Choices are ['choice', [{ t, fx, then }]] lines.
- The chain adds 5, 4 a unit and civic pads (B.streetChain). Stand for mayor on the Town Hall steps at chain 60%: seven campaign days, leaflets (+3 a day), a rally (+6), the hustings choice on day three, Crane's smear on day five (hurts below good name 70). The vote is B.poll plus a little luck; over 50% wins. Mayor: chain 100, unit rent halved, Crustco shut their units one by one. Lose and you can stand again after 14 days.

## After the election (mayor.js)

- Winning makes S.town (B.newTown): a town budget (business rates per occupied unit, market hall rents, less B.UPKEEP), approval, and a vote every B.TERM (6) weeks (approval plus a little luck, over 50% keeps you). Lose and the stand pad comes back after 14 days; Pryce again.
- The mayor's office is the top of the Town Hall steps (B.OFFICE). One decision a week (B.COUNCIL, picked in townWeek, held in S.town.pending). The first is always the market hall. Each option changes the budget, approval, good name or flags (bus and parking add footfall, potholes cost it, grit stops snow emptying the street). The budget can go negative; that costs approval every week.
- The Market Hall (S.where 'hall', B.HW 420, B.HH 1000): door on the left of the square (B.HALL_DOOR). Town pads (roof, lights, floor, tables, the food festival) pay from the town budget and need you to be mayor. Ten pitches: stand on an empty one to pick from three traders (rent, a quirk). Nan's old pitch is your money: she sells on her own and piles it for you to scoop. A full hall lifts approval and footfall.
- The region: Holt's second visit (holt2, two weeks in) shows the regional office pad in the car park. Its door opens the region sheet: six towns (B.TOWNS), each with a branch (three sizes), a manager (from Kettlewick or an agency), marketing pushes and a share that moves halfway to B.shareTarget each week. Crustco lose what you win and fight back for a while where it's close. Branch takings and rent land on Sunday before the bills (regionWeek runs at the top of endWeek); branch managers go on the wages.
- Lead in four towns and the board story plays; Buy Crustco (B.CRUSTCO_PRICE) on the region sheet. Their street units come up empty and cheap, rival moves stop, the title becomes Owner of Crustco. The game carries on.
- Pacing (scratchpad arc sim, a careless bot): about 20 game weeks from mayor to buying Crustco. Careless spending can lose the vote.

## Snapbite (snap.js)

- Two weeks after buying Crustco (B.SNAP_START, S.crustDay), Marcus Vale's delivery app arrives (S.snap) in the two towns where you're weakest. No shops: dark kitchens, riders and investors' money (runway B.SNAP_RUNWAY).
- Each week (B.snapWeek, which takes over w.rival once Crustco is yours): their share moves toward a target in each town they're in (cut by your share, pushes and your app), their Kettlewick share (S.snap.ket) eats street trade (B.snapFoot), they burn money (base, per town, more per town where you beat them) and make one move: a dark kitchen in a new town, poaching a manager with share options (not Kind or honest), half price week, fake reviews, adverts against the mayor. If you kept Crane on, he sometimes heads a move off.
- Counters: your own delivery app (pad in the car park, B.SNAP_PAD), branch upgrades and pushes, and two council decisions (refuse the dark kitchen licence, fine the riders).
- Runway gone: one top-up from the investors (B.SNAP_TOPUP) if they're still ahead in two more towns than you beat them in, otherwise they fold. Then you can buy their app for B.SNAP_APP. Title: Pie baron.
- Pacing (arc sim, bot fights hard): Snapbite fold 9 to 13 weeks after they arrive. By then the bot has £150,000 or more and nothing to spend it on.

## The plant (plant.js)

- Buying Crustco makes S.plant. A bus in the High Street car park (B.PLANT_DOOR) goes there; S.where 'plant', its own map (B.PW 420, B.PH 1100). The first visit names the company (S.brand: Grandad's Pies, The Kettlewick Pie Company or Barrow Bakeries).
- Four lines (B.LINES: pies, bread, pastry, fillings), each level 0 (still frozen) to 3, paid on the pad at the left of the line (B.LINE_COST 12k, 22k, 38k). Each level of a line lifts the street units it feeds by 6% (B.plantBoost) and every branch by 3% (B.plantRegion). Running costs go on the wages (B.plantCosts, halved by solar).
- A plant manager (pad, from Kettlewick or new) sets output: none 0.7, Kind 1.05, Sharp 1.15 and fewer breakdowns, Driver 1.25 and more. Old machines break (10% a line a day, 5% with the maintenance crew): half output and no boost until you stand at the red marker and pay.
- Contracts board in the old office: three offers a week (B.BUYERS), take any the line has room for. They pay every Sunday before the bills if the line can make them; short means no pay and good name -2.
- Other pads: canteen, maintenance crew, factory shop (cash pile daily), solar, apprentices (good name and approval), electric vans (branch share).
- Stories: plantnote, plant1 (the name), line1, plantopen (all four running), award (every line at 3 and 12 contracts done: Best Bakery in the North, title Master baker).
- Pacing (plantsim in the scratchpad): about 10 to 12 weeks and £200,000 of spending to the award. Contracts bring about £7,000 a week once it's full.

## Kettlewick life (life.js)

- Town jobs (B.JOBK, B.JOB_SPOTS): two or three a day on the square, pavements, road and car park (S.town.jobs, at most five). Stand on one to sort it: a little approval, some cost the town budget, Pryce loses a little. Left two days, they go, and each one left costs a sliver of approval. On Friday night three hall jobs appear for market day.
- Market day: every Saturday once the hall roof is mended. Nan's pitch sells double, the hall fills, and one contest runs (pie-eating and bake-off on alternate weeks, both on a festival day). Contest pads B.CPADS in the hall.
- Pie-eating (pieEat in game.js): tap the pie for 8 seconds, beat B.pieTarget (34, plus 3 a win, up to 62). Bake-off: the judge of the week (B.JUDGES) gives a hint; the pie they like adds 25, the right trick (B.TECHS) 15. A win: approval +3, good name, a trophy, high street +15% for three days.
- Scandals (B.SCANDALS): a quarter of weeks that aren't election weeks, each once. Some choices come back a week or two later (bite).
- Pryce's comeback: from week 9 (then 12 weeks after each vote he's in), power 8, a move a week (rallies, leaflets, the Gazette, petitions). It takes power x 0.5 off your vote. Jobs and contests knock him back; the Gazette debate the week before the vote is a choice. He drops out at the vote either way.
- Town budget help (23 December 2026, a player with a full hall was still in the minus): paid jobs halved, market day stall fees (£25 a let pitch each Saturday), the weekly sheet shows fees and job spending, and under £1,000 the office lets you put your own money in (£1k, £5k, £10k).
- High approval drifts back above 70. Sim (life_sim.js in the scratchpad, 30 weeks, 40 runs): never sort anything, 36 of 40 lose a vote; sort one job every other day and do half the contests, 6 of 40; sort two a day and every contest, none.

## Next

- A second Market Hall, a third rival or a national chain.
