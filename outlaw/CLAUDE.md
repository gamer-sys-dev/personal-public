# Outlaw Sky (outlaw folder)

A squad collecting RPG in space: build a five, turn-based fights, upgrade, unlock. In the spirit of the big hero collectors but with its own world. Never use characters, names or looks from an existing film, comic or game. For one player on a phone, upright or sideways.

## Agreed

- No energy, timers, paid packs or random pulls. Someone new joins after most fights. Losing costs nothing and still pays a little.
- No server, so no live guilds or PvP. Swapping squad codes with a friend is an idea for later.
- Fights first: this version is 15 characters, three factions and one chapter, to find out whether the fights are fun.
- Show, don't tell. Story is a fight name and a character joining.

## Files

- logic.js (L): characters (L.C), statuses (L.ST), growing, the fight engine (L.Fight), the chapter (L.MAP), rewards. No drawing. A move is a list of small effects (hit, put, heal, shield, tm for turn meter, help for allies joining in). p is what a character always does, lead is the leader skill. Both get told about every event.
- art.js (ART): every character and place drawn in code. man() is the shared body, big or odd ones have their own drawing. A new character needs a D entry, a FACE entry and maybe TALL.
- fight.js (PLAY, SND): plays back the engine's log and takes orders. Anything the engine changes must be in the log or the screen drifts from the truth.
- app.js: pages and the save (localStorage outlaw.v1).
- sw.js: bump VERSION on every release and list new files.

## Balance

- Scrap beat Drifters, Drifters beat Kindled, Kindled beat Scrap. L.TUNE and L.TUNE2 set how tough each fight is.
- node tools/sim.js plays the chapter on auto, faction against faction and random squads. Aim for characters between 0.43 and 0.65, and chapter wins from about 1.0 falling to 0.65 at the last boss. node tools/sim.js tune suggests new numbers.

## Checking

Serve the repo root on 8811, then node tools/play.js chapter, chapter2, hands or edge with a device name and an optional folder for pictures. hands checks the screen against the engine at every turn.

## Next

- Hear whether the fights are fun before adding people. Then: chapter two, a raid boss, characters who need a certain squad to unlock, squad codes.
