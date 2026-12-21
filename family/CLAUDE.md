# My Family (family folder)

A life game for a child, played on an iPad. She makes herself as the mum, has babies and looks after them in a big five storey house. Everyone walks around, she drives them into town, buys things and earns money at jobs. Children grow one month for every real day. No fail states: needs run low and faces go grumpy, but nobody is ever ill, taken away or lost.

Version 2 (December 2026) was rebuilt from her feedback: move around, look after the kids, drive them anywhere, bath, feed and bed them, a five storey house with eight bedrooms (her own big one), buy clothes, earn money, a toy superstore, a supermarket and a burger place, grow a month a day.

## Hard rules

- No ads, purchases, accounts, chat, external links or network calls. The page has a Content Security Policy with connect-src 'none'. No external fonts, images or scripts.
- Nothing that identifies the child goes in this repo. Every name is typed in and kept in localStorage (key fam.v2, imported once from fam.v1) on the device only.
- Characters are original. No real shop brands in the code. Shops have generic names and she can rename the signs herself on her device (Settings, or the pencil in each shop). Those names live only in her localStorage.

## Files

- people.js draws every person as an SVG string (viewBox 0 0 200 300, feet at y 292). Stage comes from age in years.
- data.js holds the house layout (5 floors, 17 rooms, lift in the middle), the town map and places, shop stock, clothes and the little SVG drawings for items.
- house.js draws the house side on as two SVG layers: back (rooms, furniture, wall and shelf items) and front (bath fronts, duvets, cot bars, table, floor toys) so people can sit in baths and lie in beds.
- app.js holds state, the house screen (people DOM layer, movement queues, lift rides, carrying babies, actions), menus, the editor, the town (canvas, drive with a finger or tap a place) and places, shops and the two jobs (burger builder, supermarket till).
- house3d.js (window.House3D) draws the house in 3D as a doll's house with the front off (1 house unit = 0.02 m, a storey is 3.2 m, rooms 7 m deep). It only draws and reads thumbs: app.js still runs the people through rt (floor f, x) plus rt.z for how far forward they stand. Name tags, need icons, speech and effects are the same .pp elements, moved to each head's screen position (House3D.screen).
- world.js (window.Walk) is the 3D Walk about mode, built on three.min.js (Three.js r149, MIT, copied in so nothing loads from outside). Both load only when Walk opens. `window.Walk` has state, setStick, jump, look, teleport and coinAt for tests.
- shop3d.js (window.Shop3D) draws every place in 3D: shops with shelves, baskets, trolleys and a till, the clothes shop with mannequins and a mirror, the food places with a counter and menu board, the park, pool, school and hospital. She walks round with the left thumb and the buttons for whatever she's standing by show at the bottom (stations: door, carrier, till, item, menu, work, fun, mirror, baby). app.js place3D() runs the screen and still does all the buying, so the money and basket rules are the same as the flat version. Jobs stay flat. The Settings flat toggle switches places back to the old screens too.
- sw.js caches the files for offline use. Bump VERSION when files change.

## How it works

- The house is 3D by default (Settings switches to the flat house, which is also the fallback if WebGL fails). Left thumb walks whoever is picked, drag on the right turns the view, a quick tap picks someone (generous hit area for babies) or sends them to that spot on the floor. Standing in the lift shows floor buttons. Tap a room's name sign for its wall colour and beds, tap a toy to play or move it, tap the car to go out.
- Flat house: tap a person to select them, tap a room to send them there. Actions in the panel walk them to the right room and do the thing. Babies under a year are carried by a grown-up.
- Needs (food, sleep, clean, fun, love) drop each real hour, capped at 12 hours of catch-up.
- Age: one month per real day from the born timestamp. Birthday party modal every 12 days. Payday £15 on the first open each day.
- Go out: pick who comes (a grown-up has to drive). Anyone left behind stays where they are. Children can be left at school and picked up later.
- Hospital: mum has a new baby there.
- Shops with a basket (RETAIL in app.js: toys, home shop, supermarket, bargain store, clothes): choose a basket (8) or trolley (30) at the door, tap to pick up, tap in the basket to put back, Pay at the till. Food places (burger, pizza, sweets, café) are tap to buy for everyone there. Every sign can be renamed, and the clothes shop's designer range has its own nameable label (S.signs.brand).
- Walk (house screen, or Walk outside from any place): the town in 3D at a tenth of the 2D map's size (1 map px = 0.1 m). Left thumb is a floating stick (push far to run), drag on the right to look, big jump button, run toggle. Walkers have p.at = 'walk' and follow her trail; babies ride on mum. A Go in button shows by each door and opens the usual place screen (arrive(id, 'walk')). Trampolines by five shops bounce you on to the roofs. 25 £1 coins a day (S.walkCoins). Anyone still 'walk' or 'car' when the game reopens is put back home. If the game opens with nobody home it opens where they are, and the house panel shows a button to go to them (the old dead end was "Nobody here").
- Help: the ❓ button and tapping the money explain how to earn, with a Show me mode (tutTick) that highlights each button from the house to a burger shift.

## Decisions to revisit with her

- The name.
- Whether the children should marry and have babies of their own again (v1 did this, v2 dropped it for now).

## Ideas for later

- Pets, a dad or partner, holidays, more jobs.
- 3D next steps: drive the car in the 3D town, more things to climb and do in the park, swimming. Walk about stage 1 (the town outside) was built 21 December 2026, the 3D house and 3D shops the same day.
