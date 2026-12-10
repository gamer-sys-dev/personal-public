// Emberwake: relationship scenes. Painted stills (and two short films) for the lead with Bram, Wren and Isolde,
// played as cinematics when a bond forms (bond) and when it reaches Loyal (loyal). Seen scenes go in Memories.
// when: 'bond' plays straight after the bond moment talk; 'loyal' is offered at camp once trust reaches 85.
// bonds: which bond kinds it belongs to. night: only with strong language on; Softened plays soft instead.
// Text lines use {name}. Shots are CINE.play shots; bg paths are filled in by game.js.
(function (root) {
'use strict';
const A = n => 'art/scene_' + n + '.webp', V = n => 'art/video_' + n + '.mp4';
const q = (who, said) => `<b>${who}:</b> ${said}`;

root.SCENES = [
  { id: 'bram_forge', hero: 'bram', when: 'bond', bonds: ['kin', 'rival'], title: 'The Forge', hint: 'Grow close to Bram', thumb: A('bram_forge'),
    shots: rel => [
      { bg: A('bram_forge'), from: [1.08, 2, 0], to: [1.18, -3, 2], fx: ['embers'], fxo: { density: .5 }, flicker: [56, 47],
        glow: [{ x: 56, y: 47, r: 16 }, { x: 64, y: 60, r: 7, t: 1.4 }],
        text: ['The keep is asleep. The forge isn\'t.', 'Bram has had {name} on the bellows for an hour.'] },
      { bg: A('bram_forge'), from: [1.3, -10, 0], to: [1.42, -14, -2], fx: ['embers'], fxo: { density: .7 }, flicker: [56, 47],
        glow: [{ x: 64, y: 60, r: 9, t: 1.2 }],
        text: [q('Bram', 'Steady. Like you mean it.'), 'Sparks jump off the anvil. {name} doesn\'t flinch any more. Bram notices.'] },
      { bg: A('bram_forge'), from: [1.16, 0, 0], to: [1.06, 0, 0], fx: ['embers'], fxo: { density: .4 }, flicker: [56, 47],
        glow: [{ x: 56, y: 47, r: 16 }],
        text: [q('Bram', 'My da said you know a man by whether he comes back to the forge the morning after it burns him.'),
          rel === 'rival' ? q('Bram', 'You keep coming back. Doesn\'t mean I like you. Pump.') : q('Bram', 'You keep coming back. That makes you family. Don\'t argue. Pump.')] },
    ] },
  { id: 'bram_dawn', hero: 'bram', when: 'loyal', bonds: ['kin', 'rival'], title: 'First Light', hint: 'Bram, once he\'s Loyal', thumb: A('bram_dawn'),
    shots: () => [
      { bg: A('bram_dawn'), from: [1.05, 0, 4], to: [1.14, -2, 1], fx: ['motes', 'fog'], fxo: { mote: '255,220,160', fog: '230,220,200' },
        glow: [{ x: 67, y: 17, r: 22, c: '255,200,120', t: 4 }],
        text: ['They climb the broken wall before the others wake.', 'Ashby is somewhere under that mist. So is the cart road.'] },
      { bg: A('bram_dawn'), from: [1.35, 6, -6], to: [1.45, 6, -9], fx: ['motes'], fxo: { mote: '255,220,160' },
        text: [q('Bram', 'When this is done there\'s a bed at the forge with your name carved on it. Badly. I did it myself.'), '{name} doesn\'t trust his voice, so he nods.'] },
      { bg: A('bram_dawn'), from: [1.12, 0, 0], to: [1.02, 0, 0], fx: ['motes', 'fog'], fxo: { mote: '255,220,160', fog: '230,220,200' },
        glow: [{ x: 67, y: 17, r: 26, c: '255,200,120', t: 4 }],
        text: ['Bram\'s arm stays where it is until the sun is all the way up.'] },
    ] },

  { id: 'wren_roof', hero: 'wren', when: 'bond', bonds: ['kin', 'rival'], title: 'The Rafters', hint: 'Grow close to Wren', thumb: A('wren_roof'),
    shots: rel => [
      { bg: A('wren_roof'), from: [1.06, 0, 4], to: [1.16, -3, 0], fx: ['embers', 'motes'], fxo: { density: .35, mote: '200,220,255' }, flicker: [42, 90],
        glow: [{ x: 42, y: 90, r: 10 }],
        text: ['He finds her up in the broken rafters. She only climbs that high when she wants to be found.', q('Wren', 'Took you long enough. I\'ve been up here an hour looking mysterious.')] },
      { bg: A('wren_roof'), from: [1.35, -5, 15], to: [1.42, -6, 17], fx: ['motes'], fxo: { mote: '200,220,255' },
        text: [q('Wren', 'Come up, then. Unless you\'re scared.'), 'He is. He climbs anyway. She doesn\'t laugh, which is how he knows it matters.'] },
      { bg: A('wren_roof'), from: [1.14, 0, 0], to: [1.04, 0, 0], fx: ['embers'], fxo: { density: .3 }, flicker: [42, 90],
        glow: [{ x: 42, y: 90, r: 10 }],
        text: [rel === 'rival' ? q('Wren', 'Race you down. Loser takes first watch for a week.') : q('Wren', 'Anyone comes for you, they come through me first. Don\'t make it weird.')] },
    ] },
  { id: 'wren_kiss', hero: 'wren', when: 'bond', bonds: ['love'], title: 'By the Fire', hint: 'Wren, if it becomes more', thumb: A('wren_kiss'),
    shots: () => [
      { bg: A('wren_kiss'), video: V('wren_kiss'), from: [1, 0, 0], to: [1, 0, 0], dur: 20500, gap: 4200, textAt: 1500, fx: ['embers'], fxo: { density: .3 },
        text: ['The others are asleep. The fire is low.', q('Wren', 'If you\'re going to do it, fucking do it.'), 'So he does.', 'Her hand finds the chain on his wrist and holds it like it\'s part of him.'] },
      { bg: A('wren_kiss'), from: [1.25, 4, 11], to: [1.32, 4, 14], fx: ['embers'], fxo: { density: .4 }, flicker: [64, 75],
        glow: [{ x: 64, y: 75, r: 12 }, { x: 33, y: 78, r: 5, c: '255,90,40', t: 1.8 }],
        text: [q('Wren', 'Took you long enough.'), 'She doesn\'t let go of the chain.'] },
    ] },
  { id: 'wren_night', hero: 'wren', when: 'loyal', bonds: ['love'], night: true, soft: 'wren_soft', title: 'The Tent', hint: 'Wren, together and Loyal', thumb: A('wren_night'),
    shots: () => [
      { bg: A('wren_night'), from: [1.5, 20, 10], to: [1.6, 22, 8], bgFilter: 'brightness(.6)', flicker: [60, 40],
        text: ['The tent is too small for two. That\'s rather the point.', q('Wren', 'Don\'t you dare go quiet on me now.'), 'She pulls him down. The lamp gutters. Neither of them reaches to fix it.'] },
      { bars: true, text: ['The camp goes about its business. Dace has started whistling every time he walks past.'], dur: 4200 },
      { bg: A('wren_night'), from: [1.05, 0, 0], to: [1.16, -4, 3], flicker: [60, 40],
        glow: [{ x: 60, y: 37, r: 9, c: '255,90,40', t: 2.2 }],
        text: ['Much later, she traces the brand on his chest with one finger.', q('Wren', 'Does it hurt?'), q('{name}', 'Not when it\'s you.')] },
    ] },
  { id: 'wren_soft', hero: 'wren', standIn: true, title: 'By the Fire, Later', thumb: A('wren_soft'),
    shots: () => [
      { bg: A('wren_soft'), from: [1.06, 0, 2], to: [1.16, 2, -1], fx: ['embers'], fxo: { density: .4 }, flicker: [66, 67],
        glow: [{ x: 66, y: 67, r: 13 }, { x: 48, y: 31, r: 5, c: '255,90,40', t: 1.8 }],
        text: ['They don\'t sleep much. They talk instead, mostly about nothing.', q('Wren', 'You\'re warm. That\'s the only reason I\'m here. Don\'t get ideas.')] },
      { bg: A('wren_soft'), from: [1.3, -2, -4], to: [1.4, -4, -6], fx: ['embers'], fxo: { density: .3 }, flicker: [66, 67],
        text: ['She falls asleep against him before the fire does.'] },
    ] },

  { id: 'isolde_fire', hero: 'isolde', when: 'bond', bonds: ['kin', 'rival'], title: 'The Stone', hint: 'Grow close to Isolde', thumb: A('isolde_fire'),
    shots: rel => [
      { bg: A('isolde_fire'), from: [1.06, 0, 6], to: [1.14, 4, 9], fx: ['embers'], fxo: { density: .45 }, flicker: [63, 75],
        glow: [{ x: 35, y: 35, r: 7, c: '255,150,60', t: 1.6 }, { x: 63, y: 75, r: 12 }],
        text: ['The stone shakes in Isolde\'s hands whenever he sits near. Tonight she doesn\'t hide it.', q('Isolde', 'It\'s never done this for anyone else.')] },
      { bg: A('isolde_fire'), from: [1.4, -18, 0], to: [1.5, -20, -2], fx: ['embers'], fxo: { density: .4 }, flicker: [63, 75],
        glow: [{ x: 85, y: 46, r: 8, c: '255,80,40', t: 1.6 }],
        text: ['His brand answers, a slow red pulse under the skin.', q('{name}', 'Does it frighten you?')] },
      { bg: A('isolde_fire'), from: [1.36, 15, 16], to: [1.44, 16, 19], fx: ['embers'], fxo: { density: .3 },
        glow: [{ x: 35, y: 35, r: 8, c: '255,150,60', t: 1.2 }],
        text: [rel === 'rival' ? q('Isolde', 'Everything about you frightens me. That\'s why I\'m watching you.') : q('Isolde', 'Yes. Sit closer anyway.')] },
    ] },
  { id: 'isolde_kiss', hero: 'isolde', when: 'bond', bonds: ['love'], title: 'The Lake', hint: 'Isolde, if it becomes more', thumb: A('isolde_kiss'),
    shots: () => [
      { bg: A('isolde_kiss'), video: V('isolde_kiss'), from: [1, 0, 0], to: [1, 0, 0], dur: 10500, gap: 3200, textAt: 1200,
        text: ['The lake is still enough to hold the stars.', 'The stone flares between them and for once neither of them pulls away.'] },
      { bg: A('isolde_kiss'), from: [1.3, 8, 13], to: [1.38, 9, 16], fx: ['motes'], fxo: { mote: '255,190,120' },
        glow: [{ x: 37, y: 32, r: 8, c: '255,150,60', t: 1.8 }],
        text: [q('Isolde', 'There. It stopped shaking.'), 'She doesn\'t let go of his shirt for a long time.'] },
    ] },
  { id: 'isolde_night', hero: 'isolde', when: 'loyal', bonds: ['love'], night: true, soft: 'isolde_soft', title: 'The Window', hint: 'Isolde, together and Loyal', thumb: A('isolde_night'),
    shots: () => [
      { bg: A('isolde_night'), from: [1.4, -14, -6], to: [1.5, -16, -8], bgFilter: 'brightness(.7)', fx: ['rain'], fxo: {}, flicker: [52, 72],
        glow: [{ x: 52, y: 72, r: 14 }],
        text: ['Rain has kept them in the old gatehouse room. Nobody came looking.', 'She lets the cloak slip from one shoulder and doesn\'t fix it.'] },
      { bars: true, text: ['The fire burns down to coals. Isolde once said that was her favourite part.'], dur: 4200 },
      { bg: A('isolde_night'), from: [1.3, 16, 0], to: [1.38, 18, -2], flicker: [52, 72],
        glow: [{ x: 23, y: 51, r: 6, c: '255,150,60', t: 1.6 }, { x: 52, y: 72, r: 12 }],
        text: ['Afterwards she stands at the window with the stone at her throat. It\'s warm. It has never been warm.', q('{name}', 'Come back to bed.'), q('Isolde', 'I will. I wanted to remember this first.')] },
    ] },
  { id: 'isolde_soft', hero: 'isolde', standIn: true, title: 'The Window', thumb: A('isolde_soft'),
    shots: () => [
      { bg: A('isolde_soft'), from: [1.05, 0, 0], to: [1.18, 0, 2], fx: ['embers'], fxo: { density: .3 },
        glow: [{ x: 50, y: 50, r: 12, c: '255,150,60', t: 1.6 }, { x: 83, y: 33, r: 7, c: '255,80,40', t: 2 }],
        text: ['She takes his hand, the one with the brand, and folds the stone into it.', 'It doesn\'t burn either of them. That has never happened before.'] },
      { bg: A('isolde_soft'), from: [1.3, 0, 0], to: [1.4, 0, 0], fx: ['embers'], fxo: { density: .25 },
        glow: [{ x: 50, y: 50, r: 14, c: '255,150,60', t: 1.3 }],
        text: [q('Isolde', 'Stay.'), 'He does.'] },
    ] },
];
})(typeof window !== 'undefined' ? window : globalThis);
