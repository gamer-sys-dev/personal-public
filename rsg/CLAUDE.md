# RSG (rsg folder)

A squish maker for a child, played mostly on an iPad. She designs squishes (shape, ears, colour, tummy patch, pattern, eyes, mouth, cheeks, an extra), names them and keeps them on a shelf. No fail states: nothing is timed and nothing can be lost by playing.

## Hard rules

- No ads, purchases, accounts, chat, external links or network calls. The page has a Content Security Policy with connect-src 'none' to enforce this. No external fonts, images or scripts.
- Nothing that identifies the child goes in this repo. Her name is typed in on first open and kept in localStorage (key rsg.v1) on the device only.
- No characters from real brands or films. Squishes are original.

## How it works

- art.js draws every squish as an SVG string from shapes (no image files). Parts tables live there with `at`: how many squishes she has made before that option unlocks. Locked options show "N more".
- app.js holds state, screens (welcome, shelf, maker, detail, settings) and sounds made with Web Audio.
- S.made counts squishes ever made, so saying goodbye to one never relocks anything. S.seen is the highest count already celebrated with the unlock popup.
- Each squish has a random "About me" (loves, is, dreams), each line reshuffled with its dice.
- December only: fairy lights on the shelf and falling snow.
- Backup (Settings, For grown-ups) saves a .txt file through the share sheet, or downloads it. Loading a backup adds squishes, never replaces.
- sw.js caches the files for offline use. Bump VERSION when files change.

## Ideas for later (grow from what she enjoys)

- Dress-up for squishes (outfits), then a room to decorate, then a party for them.
- Drag to rearrange the shelf.
