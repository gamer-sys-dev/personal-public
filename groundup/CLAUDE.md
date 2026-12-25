# Ground Up (groundup folder)

A puzzle game where each puzzle is a repair. Start with £3 under the arches, get a dry spot, do up a van, then a house, then buy, do up, sell or rent. The opening (16 jobs, street to finished van) and the first house (21 jobs, room by room, then sell or rent) are built. More houses are next.

## Agreed with the player

- Story first, then choices from the first house (what to buy, how far to do it up, sell or rent). The puzzles stay the whole game; money only decides which ones come next.
- Gentle failing: retry free, no lives, no timers, no ads. A clean finish earns a better repair.
- Its own look and its own levels. Don't copy a particular existing game.
- From testing on 24 December 2026: block gates loved (all ten done), pipes, wires, paint and cars alright. Screws, van packing, untangle, gears and room planner dropped and removed. So block gates carry half the jobs with a new twist each time and the others fill in.

## Files

- logic.js (window.L, runs in node too): the rules of every puzzle and the solvers. No drawing.
- levels.js: ten practice levels of each, plus `story` (one a job, { p: puzzle, lv }), made by tools/gen.js. Don't edit by hand.
- story.js (window.STORY): the jobs, pay, one speech bubble each, chapters. Job order must match STORY in tools/gen.js and the drawings in fix.js.
- fix.js (window.FIX): every repair up close, 400 x 240. draw(g, job, p, q, t, paint) with p from 0 broken to 1 mended, each part changing on its own.
- scene.js (window.SCENE): the three places drawn as they stand (each job 0 not done, 1 patched, 2 proper), the van and the faces.
- house.js (window.HOUSE): the house. One 400 x 240 picture a room that takes four or five jobs, and the whole house cut open using the same pictures small. ROOMS there sets how many jobs each room has, in the order of STORY.JOBS from 16.
- puzzles.js (window.PUZ): drawing and touch for each puzzle on a 400 x 600 board. make(lv, api) gives draw, down, move, up, snap, load, info.
- app.js: home, the story screen, practice menu, undo, win and fail sheets, sound, ratings. Save is localStorage groundup.v1. `window.__gu` is for tests.
- tools/gen.js [puzzle]: makes levels, several at once (`sort` puts block gates in order of length, `house` makes only the house's story levels and keeps the rest). tools/solutions.json holds the answers, not loaded by the game.
- tools/play.js [puzzle, story, house or house2] [device] [screenshot folder]: plays every level, and the story through its own screens, with real drags in a browser. Serve the repo on 8811 first. Run it after any change to rules or touch.
- sw.js caches for offline. Bump VERSION when files change.

## The puzzles

- Block gates: fewest drags found by search. Moves limited to about 1.6 times that. Twists: d (rails, slides one way), hold (nailed till n blocks are out), shut (gate shuttered till n are out), c2 (two colours: the first gate only takes the outer colour off, then it needs the second).
- Car park jam: cars wait at the kerb for the driver line. Difficulty is how often a hasty player wins (level 1 7 in 10, level 10 about 1 in 15).
- Pipe turn: hot and cold from level 4. Any leak free layout wins.
- Wire match: one answer only, every square used.
- One line paint: every square once. lv.col sets the paint colour.
- Every colour has its own mark, so nothing depends on telling colours apart.

## Story rules

- A clean finish is 'done properly' (2), anything else 'patched' (1): it looks rougher and pays less. Redo a patched job any time for the difference.
- Never stuck: free retries, take back a move, or Get a hand (counts as patched).
- The van costs £150 after the first yard job. All patched, the arches and that job leave £158, so it's always affordable. Keep it that way if pay changes.
- Show, don't tell. The first version (24 December 2026) had dialogue before and after every job and the player said it was too text driven and didn't show what was being fixed. Now: a picture of the broken thing on the card, the same picture mending above the board as the puzzle goes, then before and after. Words are a title and one short bubble. Don't bring dialogue back.
- People: you, Tash, Bev, Idris and Crumb the dog. Dry and warm, never pitying.
- 'Before' shows the place before any repairs. Start over on the front page resets the story only.
- Every new job needs its own fix.js drawing with at least five parts that change one at a time, and a patched look.

## The house

- £1, like the council schemes that sell wrecks to people who'll do them up. The tree (job 16) comes out first, then any room in any order: tap it in the picture or use Another room.
- One colour choice a room (STORY.PICK, saved in story.style). Each job adds val to the price, more if done properly. A finished room is shown against how it was found.
- All done: sell (the lot, about £58,000 patched to £93,000 proper) or rent (first month paid now). story.deal keeps the choice for the next chapter. Rent doesn't come in again yet because nothing after it is built.

## Next

- Read the notes. Then more houses: buy with real money, choose between places, rent coming in while you work, bigger jobs.
