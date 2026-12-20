# Barrow to Mayor (barrow folder)

A pie tycoon. You start with Nan's barrow by the clock in Kettlewick and work up to a market stall, then a shop. The street, the town and the mayor's chain come later. Modern, its own world, mostly active play.

## Files

- rules.js (window.B) holds every number and rule and runs in node for bot sims: pies, stages, weather, prices, skills, upgrades, staff and traits, bills and strikes, the Crustco rival and the away events.
- game.js draws the canvas scene (street, market, shop), runs the 75 second trading day and builds the morning plan, evening sums, menus and story cards.
- sw.js caches the files for offline. Bump VERSION when files change.
- Save is localStorage key barrow.v1.

## Design

- Hard to sweep: bills come every Sunday from the stall on. Miss two weeks running and you lose the place and drop a stage. Crustco makes a move most weeks.
- While you're away: one roll per 4 hours (max 5). Luck sets the good chance (32% plus 5.5% a point). Staff sell up to 4 hours of stock.
- Skills: luck, charm, hustle, baking, nous. One point a level.
- Bot sim: stall around day 20, shop around day 65. The van (2500) is the end of what's built: "the street is next".

## Next

- The street (several units, managers), then the town, the city and the mayoral race.
