// Emberwake: relationship scenes. Painted stills (and two short films) for the lead with Bram, Wren and Isolde,
// played as cinematics when a bond forms (bond) and when it reaches Loyal (loyal). Seen scenes go in Memories.
// when: 'bond' plays straight after the bond moment talk; 'loyal' is offered at camp once trust reaches 85.
// bonds: which bond kinds it belongs to. night: only with strong language on; Softened plays soft instead.
// Two voices. text (strong language on): physical and reactive, quick to spark, possessive and jealous, banter
// and swearing; scent, touch, heat. soft (Softened): slow and aching, fatalistic, devoted, older and more formal
// speech, light and awe over bodies; the fire eating his years is the danger. Night scenes have no soft lines:
// Softened plays their stand-in scene, written in the soft voice. Text lines use {name}.
(function (root) {
'use strict';
const A = n => 'art/scene_' + n + '.webp', V = n => 'art/video_' + n + '.mp4';
const q = (who, said) => `<b>${who}:</b> ${said}`;

root.SCENES = [
  { id: 'bram_forge', hero: 'bram', when: 'bond', bonds: ['kin', 'rival'], title: 'The Forge', hint: 'Grow close to Bram', thumb: A('bram_forge'),
    shots: rel => [
      { bg: A('bram_forge'), from: [1.08, 2, 0], to: [1.18, -3, 2], fx: ['embers'], fxo: { density: .5 }, flicker: [56, 47],
        glow: [{ x: 56, y: 47, r: 16 }, { x: 64, y: 60, r: 7, t: 1.4 }],
        text: ['The keep is asleep. The forge isn\'t. It stinks of coal smoke, hot iron and two men who haven\'t washed in a week.', 'Bram has had {name} on the bellows for an hour. Sweat runs into his eyes. His shoulders are screaming. He\'d rather die than say so.'],
        soft: ['The keep sleeps. The forge keeps its own hours, and tonight it keeps them for two.', 'Bram has set {name} to the bellows. The fire breathes when he breathes.'] },
      { bg: A('bram_forge'), from: [1.3, -10, 0], to: [1.42, -14, -2], fx: ['embers'], fxo: { density: .7 }, flicker: [56, 47],
        glow: [{ x: 64, y: 60, r: 9, t: 1.2 }],
        text: [q('Bram', 'Steady, you useless bastard. Like you mean it.'), q('{name}', 'I am meaning it. My arms are meaning it right off.'), 'A spark spits off the anvil and lands on {name}\'s bare arm. He doesn\'t flinch any more. Bram notices.'],
        soft: [q('Bram', 'Steady. Iron can tell when the hand is afraid.'), 'Sparks rise like a small, brief sky. {name} no longer flinches from them. Bram sees, and says nothing, which is how Bram says the most.'] },
      { bg: A('bram_forge'), from: [1.16, 0, 0], to: [1.06, 0, 0], fx: ['embers'], fxo: { density: .4 }, flicker: [56, 47],
        glow: [{ x: 56, y: 47, r: 16 }],
        text: [q('Bram', 'My da said you know a man by whether he comes back to the forge the morning after it burns him.'),
          rel === 'rival' ? q('Bram', 'You keep coming back, you stubborn shit. Doesn\'t mean I like you. Pump.') : q('Bram', 'You keep coming back. So you\'re family now, God help you. Don\'t argue. Pump.')],
        soft: [q('Bram', 'My father said a man is known by whether he returns to the forge after it has burned him.'),
          rel === 'rival' ? q('Bram', 'You return. I haven\'t decided yet what that makes you.') : q('Bram', 'You return. So the forge is yours as much as mine. That is what family means here.')] },
    ] },
  { id: 'bram_dawn', hero: 'bram', when: 'loyal', bonds: ['kin', 'rival'], title: 'First Light', hint: 'Bram, once he\'s Loyal', thumb: A('bram_dawn'),
    shots: () => [
      { bg: A('bram_dawn'), from: [1.05, 0, 4], to: [1.14, -2, 1], fx: ['motes', 'fog'], fxo: { mote: '255,220,160', fog: '230,220,200' },
        glow: [{ x: 67, y: 17, r: 22, c: '255,200,120', t: 4 }],
        text: ['They climb the broken wall before the others wake. Bram brings a flask he swears is for the cold. It isn\'t.', 'The stone is wet and freezing through their breeches. Ashby is somewhere under that mist. So is the cart road.'],
        soft: ['They climb the broken wall before the world wakes.', 'Below them the mist lies over Ashby and the cart road alike, as if the land had decided to forgive both.'] },
      { bg: A('bram_dawn'), from: [1.35, 6, -6], to: [1.45, 6, -9], fx: ['motes'], fxo: { mote: '255,220,160' },
        text: [q('Bram', 'When this shit is done there\'s a bed at the forge with your name carved on it. Badly. I did it myself, half pissed.'), q('{name}', 'Badly how?'), q('Bram', 'Spelled it wrong. Twice. Shut up and drink.')],
        soft: [q('Bram', 'When this is over there will be a bed at the forge with your name carved above it. I cut the letters myself.'), '{name} does not trust his voice. Some things are better kept in the chest, where they stay warm.'] },
      { bg: A('bram_dawn'), from: [1.12, 0, 0], to: [1.02, 0, 0], fx: ['motes', 'fog'], fxo: { mote: '255,220,160', fog: '230,220,200' },
        glow: [{ x: 67, y: 17, r: 26, c: '255,200,120', t: 4 }],
        text: [q('Bram', 'Anyone tries to take you off me, they\'ll be picking their teeth out of the road.'), 'His arm stays heavy round {name}\'s shoulders until the sun is all the way up.'],
        soft: ['Neither of them knows how many mornings the fire will leave him.', 'Bram\'s arm stays where it is until the sun has climbed all the way out of the mist, as if he could hold the hours still.'] },
    ] },

  { id: 'wren_roof', hero: 'wren', when: 'bond', bonds: ['kin', 'rival'], title: 'The Rafters', hint: 'Grow close to Wren', thumb: A('wren_roof'),
    shots: rel => [
      { bg: A('wren_roof'), from: [1.06, 0, 4], to: [1.16, -3, 0], fx: ['embers', 'motes'], fxo: { density: .35, mote: '200,220,255' }, flicker: [42, 90],
        glow: [{ x: 42, y: 90, r: 10 }],
        text: ['He finds her up in the broken rafters, one boot swinging. She only climbs that high when she wants to be found.', q('Wren', 'Took you long enough. I\'ve been up here an hour looking mysterious and freezing my arse off.')],
        soft: ['He finds her among the broken rafters, a shape against the stars. She only climbs so high when she hopes someone will follow.', q('Wren', 'You came. I wasn\'t sure you would.')] },
      { bg: A('wren_roof'), from: [1.35, -5, 15], to: [1.42, -6, 17], fx: ['motes'], fxo: { mote: '200,220,255' },
        text: [q('Wren', 'Come up, then. Unless you\'re shitting yourself.'), 'He is. He climbs anyway, swearing at every beam. Her knee presses against his when he sits. She doesn\'t move it. Neither does he.'],
        soft: [q('Wren', 'Come up. It\'s quieter here. You can hear yourself think, and sometimes you wish you couldn\'t.'), 'He climbs. She makes room for him on the beam, and for a long while they only watch the dark.'] },
      { bg: A('wren_roof'), from: [1.14, 0, 0], to: [1.04, 0, 0], fx: ['embers'], fxo: { density: .3 }, flicker: [42, 90],
        glow: [{ x: 42, y: 90, r: 10 }],
        text: [rel === 'rival' ? q('Wren', 'Race you down. Loser takes first watch for a week, and you will fucking lose.') : q('Wren', 'Anyone comes for you, they come through me first. And I bite. Don\'t make it weird.')],
        soft: [rel === 'rival' ? q('Wren', 'Tomorrow I\'ll beat you at something. Tonight I\'ll allow you the view.') : q('Wren', 'Whatever comes for you will have to come through me. I\'ve decided. You don\'t get a say.')] },
    ] },
  { id: 'wren_kiss', hero: 'wren', when: 'bond', bonds: ['love'], title: 'By the Fire', hint: 'Wren, if it becomes more', thumb: A('wren_kiss'),
    shots: () => [
      { bg: A('wren_kiss'), video: V('wren_kiss'), from: [1, 0, 0], to: [1, 0, 0], dur: 20500, gap: 4200, textAt: 1500, fx: ['embers'], fxo: { density: .3 },
        text: ['The others are asleep. The fire is low and Wren has been staring at his mouth for an hour.', q('Wren', 'You looked at someone else twice tonight. I counted. If you\'re going to do it, fucking do it.'), 'So he does. She kisses him back like a fight she means to win, all teeth and woodsmoke and pine.', 'Her hand finds the chain on his wrist and drags him closer by it.'],
        soft: ['The others sleep. The fire has burned low and the night has gone very still, as if it were listening.', q('Wren', 'I\'ve wanted this since the rafters. Maybe longer. I hate that you know it.'), 'He kisses her as though she might vanish, and she lets him.', 'Her fingers close round the chain on his wrist, gently, as if it were part of him she meant to keep.'] },
      { bg: A('wren_kiss'), from: [1.25, 4, 11], to: [1.32, 4, 14], fx: ['embers'], fxo: { density: .4 }, flicker: [64, 75],
        glow: [{ x: 64, y: 75, r: 12 }, { x: 33, y: 78, r: 5, c: '255,90,40', t: 1.8 }],
        text: [q('Wren', 'Took you long enough.'), 'She bites his lip, not gently, and grins when he swears.', q('Wren', 'Mine now. Tell anyone and I\'ll deny it.')],
        soft: [q('Wren', 'Took you long enough.'), 'She rests her forehead against his and does not let go of the chain.'] },
    ] },
  { id: 'wren_night', hero: 'wren', when: 'loyal', bonds: ['love'], night: true, soft: 'wren_soft', title: 'The Tent', hint: 'Wren, together and Loyal', thumb: A('wren_night'),
    shots: () => [
      { bg: A('wren_night'), from: [1.5, 20, 10], to: [1.6, 22, 8], bgFilter: 'brightness(.6)', flicker: [60, 40],
        text: ['The tent is too small for two. That\'s the point.', q('Wren', 'Shirt off. No, I\'m not asking.'), 'Her hands are cold, his skin is hot, and she laughs at the noise he makes. The lamp gutters. Neither of them reaches to fix it.'] },
      { bars: true, text: ['Outside, the camp tries very hard not to listen. Dace whistles loudly every time he walks past. It doesn\'t help.'], dur: 4600 },
      { bg: A('wren_night'), from: [1.05, 0, 0], to: [1.16, -4, 3], flicker: [60, 40],
        glow: [{ x: 60, y: 37, r: 9, c: '255,90,40', t: 2.2 }],
        text: ['Much later, tangled in the blanket, she traces the brand down his chest with one finger. Her hair smells of his smoke.', q('Wren', 'Does it hurt?'), q('{name}', 'Not when it\'s you.'), q('Wren', 'Good. Because I\'m nowhere near done with you.')] },
    ] },
  { id: 'wren_soft', hero: 'wren', standIn: true, title: 'By the Fire, Later', thumb: A('wren_soft'),
    shots: () => [
      { bg: A('wren_soft'), from: [1.06, 0, 2], to: [1.16, 2, -1], fx: ['embers'], fxo: { density: .4 }, flicker: [66, 67],
        glow: [{ x: 66, y: 67, r: 13 }, { x: 48, y: 31, r: 5, c: '255,90,40', t: 1.8 }],
        text: ['They do not sleep. They talk instead, of nothing and of everything, and the fire listens.', q('Wren', 'Every morning you\'re a little older. I lie awake counting the grey. Don\'t tell me not to.')] },
      { bg: A('wren_soft'), from: [1.3, -2, -4], to: [1.4, -4, -6], fx: ['embers'], fxo: { density: .3 }, flicker: [66, 67],
        text: ['She falls asleep against him before the fire does.', 'He stays awake a long time, keeping watch over the one thing the fire hasn\'t taken from him.'] },
    ] },

  { id: 'isolde_fire', hero: 'isolde', when: 'bond', bonds: ['kin', 'rival'], title: 'The Stone', hint: 'Grow close to Isolde', thumb: A('isolde_fire'),
    shots: rel => [
      { bg: A('isolde_fire'), from: [1.06, 0, 6], to: [1.14, 4, 9], fx: ['embers'], fxo: { density: .45 }, flicker: [63, 75],
        glow: [{ x: 35, y: 35, r: 7, c: '255,150,60', t: 1.6 }, { x: 63, y: 75, r: 12 }],
        text: ['The stone shakes in Isolde\'s hands whenever he sits near. Tonight she doesn\'t bother hiding it. Her face is flushed and it isn\'t the fire.', q('Isolde', 'It\'s never done this for anyone else. Not once.')],
        soft: ['The stone trembles in Isolde\'s hands whenever he is near, like a bird that knows the way home.', q('Isolde', 'It has never done this for anyone. Not for my master. Not for me.')] },
      { bg: A('isolde_fire'), from: [1.4, -18, 0], to: [1.5, -20, -2], fx: ['embers'], fxo: { density: .4 }, flicker: [63, 75],
        glow: [{ x: 85, y: 46, r: 8, c: '255,80,40', t: 1.6 }],
        text: ['His brand answers, a slow red pulse under the skin, like something waking up hungry.', q('{name}', 'Does it scare you? Because it scares the shit out of me.')],
        soft: ['His brand answers, a slow red pulse beneath the skin in time with the stone, as if one heart were kept in two places.', q('{name}', 'Are you afraid of me?')] },
      { bg: A('isolde_fire'), from: [1.36, 15, 16], to: [1.44, 16, 19], fx: ['embers'], fxo: { density: .3 },
        glow: [{ x: 35, y: 35, r: 8, c: '255,150,60', t: 1.2 }],
        text: [rel === 'rival' ? q('Isolde', 'Everything about you frightens me. That\'s why I\'m watching you, and I won\'t stop.') : q('Isolde', 'Yes. Sit closer anyway. If it burns, it burns us both.')],
        soft: [rel === 'rival' ? q('Isolde', 'I am afraid of what you might become. So I will stay close enough to see it.') : q('Isolde', 'I am afraid of a great many things. You are not one of them. Sit closer.')] },
    ] },
  { id: 'isolde_kiss', hero: 'isolde', when: 'bond', bonds: ['love'], title: 'The Lake', hint: 'Isolde, if it becomes more', thumb: A('isolde_kiss'),
    shots: () => [
      { bg: A('isolde_kiss'), video: V('isolde_kiss'), from: [1, 0, 0], to: [1, 0, 0], dur: 10500, gap: 3200, textAt: 1200,
        text: ['The lake is still enough to hold the stars. She pulls him down by the collar before he can think better of it.', 'The stone flares hot between them, her heartbeat hammering against his hand, and for once neither of them pulls away.'],
        soft: ['The lake holds the stars so still that the sky seems to go on beneath their feet.', 'The stone glows between them, soft as breath. For once, neither of them is afraid of the fire.'] },
      { bg: A('isolde_kiss'), from: [1.3, 8, 13], to: [1.38, 9, 16], fx: ['motes'], fxo: { mote: '255,190,120' },
        glow: [{ x: 37, y: 32, r: 8, c: '255,150,60', t: 1.8 }],
        text: [q('Isolde', 'There. It stopped shaking.'), q('{name}', 'I bloody haven\'t.'), 'She laughs against his mouth and twists her fist tighter in his shirt.'],
        soft: [q('Isolde', 'There. It stopped shaking. It knows where it belongs.'), 'She does not let go of him for a long time. The fire will take his years. She means to be there for every one of them.'] },
    ] },
  { id: 'isolde_night', hero: 'isolde', when: 'loyal', bonds: ['love'], night: true, soft: 'isolde_soft', title: 'The Window', hint: 'Isolde, together and Loyal', thumb: A('isolde_night'),
    shots: () => [
      { bg: A('isolde_night'), from: [1.4, -14, -6], to: [1.5, -16, -8], bgFilter: 'brightness(.7)', fx: ['rain'], fxo: {}, flicker: [52, 72],
        glow: [{ x: 52, y: 72, r: 14 }],
        text: ['Rain has kept them in the old gatehouse room. Nobody came looking. Nobody had better.', 'She lets the cloak slip from her shoulder and watches him watch her.', q('Isolde', 'Well? I\'ve been patient long enough. Don\'t make me ask twice.')] },
      { bars: true, text: ['The fire burns down to coals. Neither of them notices for a long time.'], dur: 4200 },
      { bg: A('isolde_night'), from: [1.3, 16, 0], to: [1.38, 18, -2], flicker: [52, 72],
        glow: [{ x: 23, y: 51, r: 6, c: '255,150,60', t: 1.6 }, { x: 52, y: 72, r: 12 }],
        text: ['Afterwards she stands at the window in nothing but his cloak, the stone warm at her throat. It has never been warm.', q('{name}', 'Come back to bed.'), q('Isolde', 'In a minute. I want to remember every bit of this. Then I want to do it again.')] },
    ] },
  { id: 'isolde_soft', hero: 'isolde', standIn: true, title: 'The Window', thumb: A('isolde_soft'),
    shots: () => [
      { bg: A('isolde_soft'), from: [1.05, 0, 0], to: [1.18, 0, 2], fx: ['embers'], fxo: { density: .3 },
        glow: [{ x: 50, y: 50, r: 12, c: '255,150,60', t: 1.6 }, { x: 83, y: 33, r: 7, c: '255,80,40', t: 2 }],
        text: ['She takes his hand, the one with the brand, and folds the stone into it.', 'It does not burn either of them. In all the long years of the fire, that has never happened before.'] },
      { bg: A('isolde_soft'), from: [1.3, 0, 0], to: [1.4, 0, 0], fx: ['embers'], fxo: { density: .25 },
        glow: [{ x: 50, y: 50, r: 14, c: '255,150,60', t: 1.3 }],
        text: [q('Isolde', 'Stay. Whatever it costs. Whatever it takes from you. Stay.'), 'He does.'] },
    ] },
];
})(typeof window !== 'undefined' ? window : globalThis);
