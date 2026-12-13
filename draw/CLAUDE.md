# Learn to Draw Your Imagination (draw folder)

A drawing app for a child, played on an iPad. She has no Apple Pencil and draws on paper, so paper comes first: lessons open in paper mode, and a photo of her paper drawing becomes a colouring page. She wants every style: cute, cartoony and grown up. Step by step lessons, a search with a wish list, free drawing and colouring, and a gallery. No fail states.

## Hard rules

- No ads, purchases, accounts, chat, external links or network calls. The page has a Content Security Policy with connect-src 'none'. No external fonts, images or scripts.
- Nothing that identifies the child goes in this repo. Settings live in localStorage (key ltd.v1), pictures in IndexedDB (database ltd, store art), on the device only.
- Lessons are original drawings, not copies of any brand or character.

## How it works

- lessons.js: every lesson is hand-authored SVG paths in a 400 by 400 box, grouped into steps with a short tip. A path starting with * is filled with ink, ! is filled white, ~ is a dashed guide line (shown until the last step, never in the colouring outline). Helpers: E, C, Er (rotated ellipse), arc, heart, star, mir (mirror across x = 200) and both (path plus its mirror). Each lesson has a category, a level (1 to 3 stars) and search tags.
- Search: matches name and tags, with plurals and small typos allowed. When nothing matches it shows the closest lessons and, after a pause or on Enter, adds the search to S.wish. The wish list shows in Settings so new lessons can be made from it.
- Lesson screen: the current step draws itself in pink, earlier steps in grey. "On screen" mode adds a drawing pad with the lesson as a guide underneath (Trace, Faint, Off). "On paper" mode shows the lesson big. Finishing offers: colour my drawing, colour this picture, draw again.
- pad.js: two 1024 px canvases, paint underneath and lines on top. Fill is a flood fill on the paint layer using line pixels as walls, grown 3 px under the lines so no white edge shows. Tools: pen (lines layer), paint, fill, glitter, rainbow, rubber (both layers), stickers (emoji onto the lines layer). Pencil pressure changes width. Once a pencil is used, touches are ignored so a resting hand does not draw. Undo keeps 10 steps.
- The studio autosaves to the gallery 1.2 s after each change and when the app is hidden, so nothing is lost. Gallery pictures can be reopened to keep colouring, or held down to save to Photos.
- Paper first (13 December 2026): S.mode defaults to paper (older saves are moved over once via S.m2). Lessons have "See all the steps", a grid of every step like a printed tutorial. The finish popup in paper mode offers "Colour my paper drawing".
- Photo to colouring page: a hidden file input (camera or photo library). pad.fromPhoto fits the photo in the square, then uses an adaptive threshold (a pixel is a line if it is darker than the average within 22 px, by 8, 14 or 22 for More, Normal or Fewer lines), drops specks, thickens by 1 px and ignores a 14 px band at the photo edge. The photo is only ever held in memory on the device.
- Two finger pinch zooms (up to 5x) and pans the pad. A stroke started by the first finger is undone when the second lands, and fill and stickers act on finger up so a pinch never fills. "Zoom out" button resets.
- sw.js caches the files for offline use. Bump VERSION when files change.

## Lessons (50)

Animals: squish, cat, bunny, puppy, teddy bear, panda, fox, axolotl, penguin, owl. Fantasy: unicorn, rainbow, mermaid tail, shooting star. Christmas: reindeer, tree, snowman, gingerbread, present. Food: cupcake, ice cream, doughnut, bubble tea, strawberry. Fashion and beauty: lipstick, nail varnish, handbag, party dress, crown, heart sunglasses. Faces and eyes: sparkly eye, lips, face. Artist tips: shading, make it cute.

Batch two: dragon, dinosaur, hamster, butterfly, cactus, mushroom house, sleepy moon, rose, high heels, trainer, perfume, nose, hand (mitten method), face from the side, fashion model.

## Ideas for later

- Add lessons from the wish list.
- Suggested colours for each lesson.
