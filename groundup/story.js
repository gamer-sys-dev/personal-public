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
  { ch: 1, at: [230, 225], t: 'Give it a coat', pay: [0, 0], paint: 1, say: ['idris', 'I\u2019m not crying.'] },
  { ch: 1, at: [370, 320], t: 'Clear the gates', pay: [40, 60], say: ['tash', 'Where are we going?'] },
  { ch: 1, at: [70, 330], t: 'Load up and go', pay: [0, 0], last: 1 },
];
const CH = [{ name: 'The arches', say: ['tash', 'It\u2019s dry under here.'] }, { name: 'The yard', cost: 150, say: ['idris', 'Shift that lot first.'] }, { name: 'The house', say: ['van', 'Stop the van!'] }];
const PAINT = [['Sky', '#4f9fd6'], ['Mustard', '#e2ab33'], ['Moss green', '#5b9a62'], ['Brick', '#cc5a43']];
root.STORY = { JOBS, CH, PAINT };
})(this);
