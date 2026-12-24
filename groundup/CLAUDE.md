# Ground Up (groundup folder)

A puzzle game where each puzzle is a repair. The plan: start with nothing, fix up a van, then a house, then buy, do up, sell or rent, with the story and the people alongside. Right now it's only a test bench of ten puzzles so the player can say which are fun. No story, money or repairs yet.

## Agreed with the player

- Story first, then choices from the first house (what to buy, how far to do it up, sell or rent). The puzzles stay the whole game; money only decides which ones come next.
- Gentle failing: retry free, no lives, no timers, no ads. A clean finish earns a better repair.
- Its own look and its own levels. Don't copy a particular existing game.
- The opening (street to finished van) uses the puzzles that survive testing. New areas bring new types.

## Files

- logic.js (window.L, runs in node too): the rules of every puzzle and the solvers. No drawing.
- levels.js: ten levels of each, made by tools/gen.js. Don't edit by hand.
- puzzles.js (window.PUZ): drawing and touch for each puzzle on a 400 x 600 board. make(lv, api) gives draw, down, move, up, snap, load, info.
- app.js: menu, undo, win and fail sheets, sound, ratings. Save is localStorage groundup.v1. `window.__gu` is for tests.
- tools/gen.js [puzzle]: makes levels, several at once (`sort` puts block gates in order of length). tools/solutions.json holds the answers, not loaded by the game.
- tools/play.js [puzzle] [device]: plays every level with real drags in a browser. Serve the repo on 8811 first. Run it after any change to rules or touch.
- sw.js caches for offline. Bump VERSION when files change.

## The puzzles

- Block gates: fewest drags found by search. Moves limited to about 1.6 times that.
- Screws and planks: covered screws show as a dashed ring, so nothing is a guess. Toolboxes take three, spare holes are limited. Difficulty is how often a hasty player wins (level 1 always, level 10 about 1 in 30).
- Car park jam: cars wait at the kerb for the driver line. Same hasty player measure (level 1 7 in 10, level 10 about 1 in 15).
- Load the van: every level packs with no gaps. Pieces turn from level 5.
- Pipe turn: hot and cold from level 4. Any leak free layout wins.
- Wire match: one answer only, every square used.
- One line paint, Untangle (bolted plugs from level 6), Gear train (one layout works, spare cogs from level 4), Room planner (clues give one answer).
- Every colour has its own mark, so nothing depends on telling colours apart.

## Next

- Read the player's notes (My notes, Copy notes), drop or change puzzles, then build the opening.
