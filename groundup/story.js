// Ground Up: the jobs, in the same order as LEVELS.story (made by tools/gen.js) and the drawings in fix.js.
// t the title, pay [patched, proper], at where it is in the scene, say what somebody says once it's fixed (short, in a bubble).
// The pictures tell the story. Keep words to a title and one bubble.
(function (root) {
'use strict';
const JOBS = [
  { ch: 0, at: [110, 330], t: 'Clear a dry spot', pay: [0, 0], say: ['tash', 'Room for two, that.'] },
  { ch: 0, at: [45, 300], t: 'Fix the tap', pay: [10, 15], say: ['bev', 'Clean water!'] },
  { ch: 0, at: [165, 335], t: 'Build a windbreak', pay: [0, 0], say: ['dog', 'Wuff!'] },
  { ch: 0, at: [130, 190], t: 'Fix the lamp', pay: [0, 0], say: ['bev', 'You\u2019re handy, you are.'] },
  { ch: 0, at: [238, 320], t: 'Sort Bev\u2019s storeroom', pay: [40, 60], say: ['bev', 'There\u2019s my good urn!'] },
  { ch: 0, at: [330, 270], t: 'Paint the caf\u00e9', pay: [45, 70], say: ['bev', 'Go and see Idris.'] },
  { ch: 1, at: [120, 335], t: 'Unblock the yard', pay: [60, 90], say: ['idris', '\u00a3150 and she\u2019s yours.'] },
  { ch: 1, at: [200, 300], t: 'Dig out the van', pay: [0, 0], say: ['dog', 'Wuff!'] },
  { ch: 1, at: [120, 335], t: 'Fit four wheels', pay: [0, 0], say: ['idris', 'Nearly a van.'] },
  { ch: 1, at: [312, 262], t: 'Rewire it', pay: [0, 0], say: ['you', 'Lights!'] },
  { ch: 1, at: [180, 265], t: 'Lay a new floor', pay: [0, 0], say: ['tash', 'You\u2019re really doing it.'] },
  { ch: 1, at: [325, 300], t: 'Stop the leaks', pay: [0, 0], say: ['idris', 'Dry as a bone.'] },
  { ch: 1, at: [180, 250], t: 'Fit it out', pay: [0, 0], say: ['bev', 'I made the curtains.'] },
  { ch: 1, at: [230, 225], t: 'Give it a coat', pay: [0, 0], pick: 'van', say: ['idris', 'I\u2019m not crying.'] },
  { ch: 1, at: [370, 320], t: 'Clear the gates', pay: [40, 60], say: ['tash', 'Where are we going?'] },
  { ch: 1, at: [70, 330], t: 'Load up and go', pay: [0, 0], last: 1 },
  // the house. val is what it adds to the price [patched, proper]. The rooms and how many jobs each has are in house.js
  { ch: 2, t: 'Get the tree out', val: [4000, 6000], say: ['tash', 'Sorry, squirrel.'] },
  { ch: 2, t: 'Fix the pipes', val: [2500, 4000], say: ['you', 'Hot water!'] },
  { ch: 2, t: 'Fit the units', val: [3500, 5500], pick: 0, say: ['tash', 'Proper kitchen, that.'] },
  { ch: 2, t: 'Lay the tiles', val: [2000, 3500], col: 0, say: ['dog', 'Wuff!'] },
  { ch: 2, t: 'Wire it up', val: [2500, 4000], say: ['bev', 'Kettle\u2019s on.'] },
  { ch: 2, t: 'Clear the junk', val: [1500, 2500], say: ['tash', 'So there is a floor.'] },
  { ch: 2, t: 'Open the fireplace', val: [3000, 5000], say: ['you', 'It works!'] },
  { ch: 2, t: 'Paint the walls', val: [2000, 3500], pick: 1, say: ['bev', 'Oh, that\u2019s cosy.'] },
  { ch: 2, t: 'Furnish it', val: [2500, 4000], say: ['dog', 'Wuff!'] },
  { ch: 2, t: 'Strip it out', val: [1500, 2500], say: ['tash', 'Who chooses green?'] },
  { ch: 2, t: 'Plumb it in', val: [2500, 4000], say: ['idris', 'No drips. Good.'] },
  { ch: 2, t: 'Tile it', val: [2500, 4000], pick: 2, say: ['tash', 'Very posh.'] },
  { ch: 2, t: 'Fit the bath', val: [3500, 5500], say: ['tash', 'I\u2019m first in.'] },
  { ch: 2, t: 'Mend the ceiling', val: [3500, 5500], say: ['you', 'Bye, pigeons.'] },
  { ch: 2, t: 'Light it up', val: [2000, 3500], say: ['bev', 'Fairy lights!'] },
  { ch: 2, t: 'Paint the room', val: [2000, 3500], pick: 3, say: ['tash', 'Good choice.'] },
  { ch: 2, t: 'Make the bed', val: [2500, 4000], say: ['tash', 'A real bed.'] },
  { ch: 2, t: 'Clear the drive', val: [1500, 2500], say: ['idris', 'I\u2019ll have those.'] },
  { ch: 2, t: 'Fix the roof', val: [5000, 8000], say: ['you', 'Dry at last.'] },
  { ch: 2, t: 'Windows and door', val: [4500, 7000], pick: 4, say: ['bev', 'Now it\u2019s a house.'] },
  { ch: 2, t: 'Plant the garden', val: [3000, 5000], col: '#6fa64e', say: ['bev', 'Oh, look at it.'] },
];
const CH = [{ name: 'The arches', say: ['tash', 'It\u2019s dry under here.'] }, { name: 'The yard', cost: 150, say: ['idris', 'Shift that lot first.'] }, { name: 'The house', say: ['van', 'Stop the van!'] }];
// the colours to choose from: the van, then a set for each room
const PICK = { van: [['Sky', '#4f9fd6'], ['Mustard', '#e2ab33'], ['Moss green', '#5b9a62'], ['Brick', '#cc5a43']],
  0: [['Green', '#4f8f7a'], ['Blue', '#4a78a8'], ['Mustard', '#d9a02b'], ['Berry', '#a84a6a']], 1: [['Coral', '#d9826b'], ['Teal', '#4f9a94'], ['Plum', '#8a5f8f'], ['Gold', '#d8a845']],
  2: [['Aqua', '#5fa8b8'], ['Pink', '#e39aa6'], ['Leaf', '#7fae7c'], ['Navy', '#3f5f8a']], 3: [['Blue', '#7d86b8'], ['Sage', '#8aa88a'], ['Blush', '#dba0a0'], ['Sky', '#7db4cf']],
  4: [['Red', '#c9483f'], ['Teal', '#2c8fa8'], ['Yellow', '#e2ab33'], ['Green', '#4f8f58']] };
root.STORY = { JOBS, CH, PICK };
})(this);
