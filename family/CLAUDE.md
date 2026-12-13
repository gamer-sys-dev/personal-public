# My Family (family folder)

A life game for a child, played on an iPad. She makes herself as the mum, has as many babies as she likes and looks after them in a house until they are 100. Her children grow up, marry and have babies of their own, so the family grows into grandchildren and great-grandchildren. No fail states: needs run low and faces go grumpy, but nobody is ever ill, taken away or lost.

## Hard rules

- No ads, purchases, accounts, chat, external links or network calls. The page has a Content Security Policy with connect-src 'none'. No external fonts, images or scripts.
- Nothing that identifies the child goes in this repo. Every name is typed in (or picked from the built in list) and kept in localStorage (key fam.v1) on the device only.
- Characters are original.

## How it works

- people.js draws every person as an SVG string (viewBox 0 0 200 300, feet at y 292). Stage comes from age: baby under 1, toddler under 4, child under 13, teen under 20, adult under 65, elder under 100, then 100 forever. Hair goes grey as an elder and white at 100, with a walking stick from 85.
- rooms.js draws the five rooms (kitchen, bathroom, bedroom, living room, garden) as SVG backgrounds, with night versions.
- app.js holds the state, screens (make mum, new baby, wardrobe, house, settings) and sounds made with Web Audio.
- Needs: food, sleep, fun, clean and love. Each action costs an hour and changes needs. Actions depend on the room and the person's age. Winter only actions show in December to February.
- Goodnight ends the day. Birthdays come every 1, 2 or 3 nights (Settings). A year a birthday under 20, then 5 years a birthday, so a life takes about 36 birthdays.
- Milestones (MS in app.js) at 1, 2, 4, 6, 8, 11, 13, 16, 18, 20, 25, 30, 40, 45, 65, 80 and 100. At 25 they can marry. At 30 and 45 they can have a baby, which becomes a grandchild (pendingBabies queue so it waits until all birthdays are done). At 100 there is a card from the King and they stay forever.
- Each person keeps a life story, shown from the Life story button.
- sw.js caches the files for offline use. Bump VERSION when files change.

## Decisions to revisit with her

- What happens at 100 (now: party, card from the King, stay forever).
- The name.

## Ideas for later

- Pets, a dad or partner who lives in the house, more rooms, school and work trips, holidays as places to visit.
