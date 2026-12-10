// Emberwake: relationship scenes. Painted stills (and two short films) for the lead with Bram, Wren and Isolde,
// played as cinematics when a bond forms (bond) and when it reaches Loyal (loyal). Seen scenes go in Memories.
// when: 'bond' plays straight after the bond moment talk; 'loyal' is offered at camp once trust reaches 85.
// bonds: which bond kinds it belongs to. night: only with strong language on; Softened plays soft instead.
// Two voices. text (strong language on): physical and reactive, quick to spark, possessive and jealous, banter
// and swearing; scent, touch, heat. soft (Softened): slow and aching, fatalistic, devoted, older and more formal
// speech, light and awe over bodies; the fire eating his years is the danger. Night scenes have no soft lines:
// Softened plays their stand-in scene, written in the soft voice. Text lines use {name}.
// Pacing: cinematics speak one line at a time (cine.js), so lines are short and spoken. Each still is used for
// several shots, cutting between framings of it (cam: a point in % of the picture and a zoom). A shot whose lines
// exist in only one voice is dropped in the other; a shot with no lines in either is a quiet beat.
(function (root) {
'use strict';
const A = n => 'art/scene_' + n + '.webp', V = n => 'art/video_' + n + '.mp4';
const q = (who, said) => `<b>${who}:</b> ${said}`;
// Frame a point of the picture (px, py in %) at zoom s, kept inside the picture's edges.
const cam = (px, py, s) => { const lim = (s - 1) * 50, c = v => Math.round(Math.max(-lim, Math.min(lim, v)) * 10) / 10;
  return [s, c((50 - px) * s), c((50 - py) * s)]; };
// A shot on a still: camera from a to b ([px, py, s]), plus anything else.
const at = (bg, a, b, o) => Object.assign({ bg: A(bg), from: cam(...a), to: cam(...b) }, o);

root.SCENES = [
  { id: 'bram_forge', hero: 'bram', when: 'bond', bonds: ['kin', 'rival'], title: 'The Forge', hint: 'Grow close to Bram', thumb: A('bram_forge'),
    shots: rel => {
      const f = (a, b, o) => at('bram_forge', a, b, Object.assign({ fx: ['embers'], fxo: { density: .5 }, flicker: [56, 47], glow: [{ x: 56, y: 47, r: 16 }] }, o));
      return [
        f([50, 45, 1.06], [53, 45, 1.15], {
          text: ['The keep\'s asleep.', 'The forge isn\'t.', 'It stinks of coal smoke, hot iron and two men who haven\'t washed in a week.'],
          soft: ['The keep sleeps.', 'The forge keeps its own hours, and tonight it keeps them for two.'] }),
        f([30, 34, 1.4], [28, 30, 1.48], {
          text: ['Bram\'s had {name} on the bellows for an hour.', 'Sweat in his eyes. Shoulders screaming.', 'He\'d sooner die than say so.'],
          soft: ['Bram has set {name} to the bellows.', 'The fire breathes when he breathes. He has stopped noticing which of them leads.'] }),
        f([72, 34, 1.45], [70, 37, 1.52], {
          text: [q('Bram', 'Steady, you useless bastard. Like you mean it.'), q('{name}', 'I do mean it. My arms are meaning it right off.'), q('Bram', 'Your arms are soft as butter. We\'ll fix that.')],
          soft: [q('Bram', 'Steady. Iron can tell when the hand is afraid.'), q('{name}', 'Then the iron knows more than I do.'), q('Bram', 'Most iron does. It has had longer to think.')] }),
        f([63, 58, 1.6], [61, 60, 1.7], { fxo: { density: 1.1 }, glow: [{ x: 64, y: 60, r: 9, t: 1.2 }],
          text: ['A spark spits off the anvil and lands on {name}\'s bare arm.', 'He doesn\'t flinch any more.', 'Bram clocks it, and grins.'],
          soft: ['The sparks rise like a small, brief sky, and go out.', '{name} no longer flinches from them.', 'Bram sees, and says nothing, which is how Bram says the most.'] }),
        f([36, 70, 1.5], [36, 66, 1.58], {
          text: [q('Bram', 'That iron on your wrist. Who made it?'), q('{name}', 'Gaol smith. Never met him.'), q('Bram', 'Shite work. I could do better pissed.'), q('Bram', 'One day I\'ll cut it off you. Not yet. You\'d only miss it.')],
          soft: [q('Bram', 'The iron on your wrist. Do you know who made it?'), q('{name}', 'A gaol smith. I never saw his face.'), q('Bram', 'Poor work, by a man who never cared who wore it.'), q('Bram', 'One day I will strike it off you. When you are ready to be someone without it.')] }),
        f([56, 47, 1.25], [56, 47, 1.14], {
          text: [q('Bram', 'My da said you know a man by whether he comes back to the forge the morning after it burns him.')].concat(rel === 'rival'
            ? [q('Bram', 'You keep coming back, you stubborn shit.'), q('Bram', 'Doesn\'t mean I like you. Pump.')]
            : [q('Bram', 'You keep coming back.'), q('Bram', 'So you\'re family now, God help you. Don\'t argue. Pump.')]),
          soft: [q('Bram', 'My father said a man is known by whether he returns to the forge after it has burned him.')].concat(rel === 'rival'
            ? [q('Bram', 'You return.'), q('Bram', 'I have not decided what that makes you. Keep returning, and I will.')]
            : [q('Bram', 'You return.'), q('Bram', 'So the forge is yours as much as mine. That is what family means here.')]) }),
        f([30, 28, 1.36], [30, 26, 1.42], {
          text: ['{name} pumps.', 'The fire roars up, and for a moment the two of them are the brightest thing in Emberwake.'],
          soft: ['{name} bends to the bellows again.', 'The fire rises, and for a while the night outside does not matter at all.'] }),
        f([50, 45, 1.12], [50, 45, 1.03], { dur: 4500 }),
      ];
    } },
  { id: 'bram_dawn', hero: 'bram', when: 'loyal', bonds: ['kin', 'rival'], title: 'First Light', hint: 'Bram, once he\'s Loyal', thumb: A('bram_dawn'),
    shots: () => {
      const f = (a, b, o) => at('bram_dawn', a, b, Object.assign({ fx: ['motes', 'fog'], fxo: { mote: '255,220,160', fog: '230,220,200' }, glow: [{ x: 67, y: 17, r: 22, c: '255,200,120', t: 4 }] }, o));
      return [
        f([50, 42, 1.04], [52, 38, 1.1], {
          text: ['They climb the broken wall before the others wake.', 'Bram\'s brought a flask. He swears it\'s for the cold.', 'It isn\'t.'],
          soft: ['They climb the broken wall before the world wakes.', 'Neither of them says why. Neither of them needs to.'] }),
        f([45, 30, 1.32], [58, 26, 1.38], { fx: ['fog'],
          text: ['Ashby\'s somewhere under that mist.', 'So is the cart road. {name} doesn\'t look at that bit.'],
          soft: ['Below them the mist lies over Ashby and the cart road alike,', 'as if the land had decided to forgive both.'] }),
        f([66, 20, 1.5], [67, 17, 1.58], { glow: [{ x: 67, y: 17, r: 26, c: '255,200,120', t: 4 }],
          text: [q('{name}', 'Does it ever stop looking like that?'), q('Bram', 'Like what?'), q('{name}', 'Like it\'s worth it.')],
          soft: [q('{name}', 'Does it always look like this, in the mornings?'), q('Bram', 'Every one of them. Most men sleep through it.'), q('{name}', 'I will not. Not now I know how few I have.')] }),
        f([50, 36, 1.5], [50, 39, 1.56], {
          text: [q('Bram', 'When this shit\'s done there\'s a bed at the forge with your name carved on it.'), q('Bram', 'Badly. I did it myself, half pissed.'), q('{name}', 'Badly how?'), q('Bram', 'Spelled it wrong. Twice. Shut up and drink.')],
          soft: [q('Bram', 'When this is over there will be a bed at the forge with your name cut above it.'), q('Bram', 'I carved the letters myself. They are crooked. I will not be redoing them.'), '{name} does not trust his voice.', 'Some things are better kept in the chest, where they stay warm.'] }),
        f([48, 42, 1.42], [48, 44, 1.48], {
          text: [q('Bram', 'Anyone tries to take you off me, they\'ll be picking their teeth out of the road.'), q('{name}', 'You\'d do that for me?'), q('Bram', 'I\'d do it for the flask. You\'re a bonus.')],
          soft: [q('Bram', 'You are my brother now. I do not say it lightly, and I will not say it twice.'), q('{name}', 'Once is enough. I will remember it.')] }),
        f([55, 32, 1.14], [55, 32, 1.03], { glow: [{ x: 67, y: 17, r: 28, c: '255,200,120', t: 4 }],
          text: ['His arm stays heavy round {name}\'s shoulders until the sun is all the way up.'],
          soft: ['Neither of them knows how many mornings the fire will leave him.', 'Bram\'s arm stays where it is until the sun has climbed clear of the mist, as if he could hold the hours still.'] }),
      ];
    } },

  { id: 'wren_roof', hero: 'wren', when: 'bond', bonds: ['kin', 'rival'], title: 'The Rafters', hint: 'Grow close to Wren', thumb: A('wren_roof'),
    shots: rel => {
      const f = (a, b, o) => at('wren_roof', a, b, Object.assign({ fx: ['embers', 'motes'], fxo: { density: .35, mote: '200,220,255' }, flicker: [42, 90], glow: [{ x: 42, y: 90, r: 10 }] }, o));
      return [
        f([50, 45, 1.05], [52, 42, 1.12], {
          text: ['He finds her up in the broken rafters, one boot swinging.', 'She only climbs that high when she wants to be found.'],
          soft: ['He finds her among the broken rafters, a shape against the stars.', 'She only climbs so high when she hopes someone will follow.'] }),
        f([66, 20, 1.55], [66, 17, 1.62], {
          text: [q('Wren', 'Took you long enough.'), q('Wren', 'I\'ve been up here an hour looking mysterious and freezing my arse off.')],
          soft: [q('Wren', 'You came.'), q('Wren', 'I wasn\'t sure you would. I\'m not used to people coming.')] }),
        f([42, 84, 1.5], [42, 87, 1.56], {
          text: [q('{name}', 'How the hell did you get up there?'), q('Wren', 'Climbed. Come on. Unless you\'re shitting yourself.'), 'He is. He climbs anyway, swearing at every beam.'],
          soft: [q('Wren', 'Come up. It\'s quieter here.'), q('Wren', 'You can hear yourself think. Sometimes you wish you couldn\'t.'), 'He climbs. The beams complain beneath him, and she laughs, softly, at each one.'] }),
        f([62, 36, 1.36], [60, 39, 1.42], {
          text: ['Her knee presses against his when he sits.', 'She doesn\'t move it. Neither does he.', q('Wren', 'Don\'t read into that. It\'s a narrow beam.')],
          soft: ['She makes room for him on the beam.', 'For a long while they only watch the dark, and none of the rest seems to matter.'] }),
        f([55, 12, 1.4], [48, 10, 1.46], { fx: ['motes'], glow: null, flicker: null,
          text: [q('Wren', 'My mam used to say the stars were holes where the dead look through.'), q('{name}', 'That\'s grim.'), q('Wren', 'She was grim. I\'m grim. Keep up.')],
          soft: [q('Wren', 'My mother said the stars were the dead, keeping watch.'), q('{name}', 'Then they have a great deal to watch tonight.'), q('Wren', 'Let them. I\'m not afraid of being seen. Not by you.')] }),
        f([66, 20, 1.46], [66, 22, 1.4], {
          text: rel === 'rival' ? [q('Wren', 'Race you down. Loser takes first watch for a week.'), q('Wren', 'And you will fucking lose.')]
            : [q('Wren', 'Anyone comes for you, they come through me first.'), q('Wren', 'And I bite. Don\'t make it weird.')],
          soft: rel === 'rival' ? [q('Wren', 'Tomorrow I\'ll beat you at something.'), q('Wren', 'Tonight I\'ll allow you the view.')]
            : [q('Wren', 'Whatever comes for you will have to come through me.'), q('Wren', 'I\'ve decided. You don\'t get a say.')] }),
        f([50, 45, 1.12], [50, 45, 1.03], { dur: 4500 }),
      ];
    } },
  { id: 'wren_kiss', hero: 'wren', when: 'bond', bonds: ['love'], title: 'By the Fire', hint: 'Wren, if it becomes more', thumb: A('wren_kiss'),
    shots: () => {
      const f = (a, b, o) => at('wren_kiss', a, b, Object.assign({ fx: ['embers'], fxo: { density: .4 }, flicker: [64, 75], glow: [{ x: 64, y: 75, r: 12 }] }, o));
      return [
        { bg: A('wren_kiss'), video: V('wren_kiss'), vrate: .75, from: [1, 0, 0], to: [1, 0, 0], dur: 27500, textAt: 1500, fx: ['embers'], fxo: { density: .3 },
          text: ['The others are asleep.', 'The fire\'s low, and Wren has been staring at his mouth for an hour.', q('Wren', 'You looked at someone else twice tonight. I counted.'), q('Wren', 'If you\'re going to do it, fucking do it.'), 'So he does.', 'She kisses him back like a fight she means to win. Teeth and woodsmoke and pine.'],
          soft: ['The others sleep.', 'The fire has burned low, and the night has gone very still, as if it were listening.', q('Wren', 'I have wanted this since the rafters. Maybe longer.'), q('Wren', 'I hate that you know it.'), 'He kisses her as though she might vanish,', 'and she lets him.'] },
        f([30, 84, 1.5], [32, 81, 1.56], { glow: [{ x: 33, y: 78, r: 5, c: '255,90,40', t: 1.8 }],
          text: ['Her hand finds the chain on his wrist.', 'She drags him closer by it, and doesn\'t let go.'],
          soft: ['Her fingers close round the chain on his wrist,', 'gently, as if it were a part of him she meant to keep.'] }),
        f([47, 26, 1.5], [47, 28, 1.56], {
          text: [q('Wren', 'Took you long enough.'), 'She bites his lip, not gently, and grins when he swears.', q('Wren', 'Mine now.'), q('Wren', 'Tell anyone and I\'ll deny it. Look at anyone and I\'ll know.')],
          soft: [q('Wren', 'Took you long enough.'), q('{name}', 'I was afraid of what it would cost you.'), q('Wren', 'Everything costs. I\'d rather pay for this than for anything else.')] }),
        f([64, 74, 1.42], [64, 71, 1.48], {
          text: ['The fire cracks.', 'Somewhere in the dark Dace says something filthy. Wren throws a boot at him without looking.'],
          soft: ['The fire settles into coals.', 'She rests her forehead against his, and neither of them speaks for a long time.'] }),
        f([50, 45, 1.1], [50, 45, 1.02], { dur: 4500 }),
      ];
    } },
  { id: 'wren_night', hero: 'wren', when: 'loyal', bonds: ['love'], night: true, soft: 'wren_soft', title: 'The Tent', hint: 'Wren, together and Loyal', thumb: A('wren_night'),
    shots: () => {
      const f = (a, b, o) => at('wren_night', a, b, Object.assign({ flicker: [60, 40] }, o));
      return [
        f([16, 40, 1.5], [20, 38, 1.56], { bgFilter: 'brightness(.55)',
          text: ['The tent\'s too small for two.', 'That\'s the point.'] }),
        f([40, 28, 1.5], [44, 30, 1.56], { bgFilter: 'brightness(.5)',
          text: [q('Wren', 'Shirt off.'), q('Wren', 'No, I\'m not asking.')] }),
        { bars: true, text: ['Her hands are cold. His skin is hot.', 'She laughs at the noise he makes.', 'The lamp gutters. Neither of them reaches to fix it.'] },
        { bars: true, text: ['Outside, the camp tries very hard not to listen.', 'Dace whistles loudly every time he walks past. It doesn\'t help.'] },
        f([60, 45, 1.08], [62, 42, 1.16], { glow: [{ x: 60, y: 37, r: 9, c: '255,90,40', t: 2.2 }],
          text: ['Much later, tangled in the blanket, she traces the brand down his chest with one finger.', 'Her hair smells of his smoke.'] }),
        f([72, 34, 1.5], [72, 36, 1.56], {
          text: [q('Wren', 'Does it hurt?'), q('{name}', 'Not when it\'s you.'), q('Wren', 'Good.'), q('Wren', 'Because I\'m nowhere near done with you.')] }),
        f([50, 50, 1.5], [52, 48, 1.56], {
          text: [q('Wren', 'And if I catch you looking at anyone else the way you looked at me tonight,'), q('Wren', 'I\'ll take that chain and tie you to the tent pole.'), q('{name}', 'Is that meant to put me off?')] }),
        f([60, 45, 1.14], [60, 45, 1.04], { dur: 4500 }),
      ];
    } },
  { id: 'wren_soft', hero: 'wren', standIn: true, title: 'By the Fire, Later', thumb: A('wren_soft'),
    shots: () => {
      const f = (a, b, o) => at('wren_soft', a, b, Object.assign({ fx: ['embers'], fxo: { density: .4 }, flicker: [66, 67], glow: [{ x: 66, y: 67, r: 13 }, { x: 48, y: 31, r: 5, c: '255,90,40', t: 1.8 }] }, o));
      return [
        f([55, 45, 1.05], [55, 45, 1.14], {
          text: ['They do not sleep.', 'They talk instead, of nothing and of everything, and the fire listens.'] }),
        f([40, 28, 1.5], [40, 30, 1.56], {
          text: [q('Wren', 'Every morning you are a little older.'), q('Wren', 'I lie awake counting the grey. Don\'t tell me not to.')] }),
        f([66, 66, 1.5], [66, 64, 1.56], {
          text: [q('{name}', 'Then count them. I would rather be counted than forgotten.'), q('Wren', 'I could never forget you. That is the whole trouble.')] }),
        f([45, 40, 1.3], [45, 40, 1.2], {
          text: ['She falls asleep against him before the fire does.', 'He stays awake a long time, keeping watch over the one thing the fire has not taken from him.'] }),
        f([55, 45, 1.12], [55, 45, 1.03], { dur: 4500 }),
      ];
    } },

  { id: 'isolde_fire', hero: 'isolde', when: 'bond', bonds: ['kin', 'rival'], title: 'The Stone', hint: 'Grow close to Isolde', thumb: A('isolde_fire'),
    shots: rel => {
      const f = (a, b, o) => at('isolde_fire', a, b, Object.assign({ fx: ['embers'], fxo: { density: .45 }, flicker: [63, 75], glow: [{ x: 35, y: 35, r: 7, c: '255,150,60', t: 1.6 }, { x: 63, y: 75, r: 12 }] }, o));
      return [
        f([50, 52, 1.05], [52, 54, 1.12], {
          text: ['The stone shakes in Isolde\'s hands whenever he sits near.', 'Tonight she doesn\'t bother hiding it.'],
          soft: ['The stone trembles in Isolde\'s hands whenever he is near,', 'like a bird that knows the way home.'] }),
        f([36, 27, 1.55], [36, 29, 1.6], {
          text: ['Her face is flushed, and it isn\'t the fire.', q('Isolde', 'It\'s never done this for anyone else. Not once.')],
          soft: [q('Isolde', 'It has never done this for anyone.'), q('Isolde', 'Not for my master. Not for me.')] }),
        f([35, 36, 1.7], [35, 36, 1.78], { glow: [{ x: 35, y: 35, r: 8, c: '255,150,60', t: 1.2 }],
          text: [q('Isolde', 'Feel that? It\'s warm. It\'s been cold since the night you came.'), q('{name}', 'That\'s not creepy at all.')],
          soft: [q('Isolde', 'It went cold the night you came to us.'), q('Isolde', 'I thought it had died. Now I think it was only listening for you.')] }),
        f([82, 52, 1.5], [84, 50, 1.56], { glow: [{ x: 85, y: 46, r: 8, c: '255,80,40', t: 1.6 }],
          text: ['His brand answers.', 'A slow red pulse under the skin, like something waking up hungry.', q('{name}', 'Does it scare you?'), q('{name}', 'Because it scares the shit out of me.')],
          soft: ['His brand answers, a slow red pulse beneath the skin, in time with the stone.', 'As if one heart were kept in two places.', q('{name}', 'Are you afraid of me?')] }),
        f([63, 74, 1.5], [63, 71, 1.56], {
          text: ['The fire spits. Neither of them looks at it.'],
          soft: ['The fire leans towards them both, the way flowers lean to the sun.'] }),
        f([36, 26, 1.46], [36, 28, 1.4], {
          text: rel === 'rival' ? [q('Isolde', 'Everything about you frightens me.'), q('Isolde', 'That\'s why I\'m watching you. And I won\'t stop.')]
            : [q('Isolde', 'Yes.'), q('Isolde', 'Sit closer anyway. If it burns, it burns us both.')],
          soft: rel === 'rival' ? [q('Isolde', 'I am afraid of what you might become.'), q('Isolde', 'So I will stay close enough to see it.')]
            : [q('Isolde', 'I am afraid of a great many things.'), q('Isolde', 'You are not one of them. Sit closer.')] }),
        f([50, 52, 1.12], [50, 52, 1.03], { dur: 4500 }),
      ];
    } },
  { id: 'isolde_kiss', hero: 'isolde', when: 'bond', bonds: ['love'], title: 'The Lake', hint: 'Isolde, if it becomes more', thumb: A('isolde_kiss'),
    shots: () => {
      const f = (a, b, o) => at('isolde_kiss', a, b, Object.assign({ fx: ['motes'], fxo: { mote: '255,190,120' }, glow: [{ x: 37, y: 32, r: 8, c: '255,150,60', t: 1.8 }] }, o));
      return [
        { bg: A('isolde_kiss'), video: V('isolde_kiss'), vrate: .75, from: [1, 0, 0], to: [1, 0, 0], dur: 14000, textAt: 1200,
          text: ['The lake is still enough to hold the stars.', 'She pulls him down by the collar before he can think better of it.'],
          soft: ['The lake holds the stars so still', 'that the sky seems to go on beneath their feet.'] },
        f([70, 64, 1.4], [76, 64, 1.46], { glow: null,
          text: ['Cold water laps at their boots. Neither of them cares.', 'The stone flares hot between them, her heartbeat hammering against his hand.'],
          soft: ['Somewhere a fish rises, and the stars shiver and mend.', 'The stone glows between them, soft as breath.'] }),
        f([39, 35, 1.7], [39, 35, 1.78], {
          text: [q('Isolde', 'There.'), q('Isolde', 'It stopped shaking.'), q('{name}', 'I bloody haven\'t.')],
          soft: [q('Isolde', 'There. It has stopped shaking.'), q('Isolde', 'It knows where it belongs.')] }),
        f([41, 25, 1.55], [41, 27, 1.6], {
          text: ['She laughs against his mouth and twists her fist tighter in his shirt.', q('Isolde', 'I\'ve wanted to do that since Thornwood.'), q('Isolde', 'Don\'t you dare look so pleased with yourself.')],
          soft: [q('{name}', 'The fire will take my years, Isolde.'), q('Isolde', 'Then I will be there for every one of them.'), q('Isolde', 'Every single one. I mean to keep count.')] }),
        f([45, 50, 1.1], [45, 50, 1.02], {
          text: ['They don\'t go back to camp for a long time.'],
          soft: ['For once, neither of them is afraid of the fire.'] }),
      ];
    } },
  { id: 'isolde_night', hero: 'isolde', when: 'loyal', bonds: ['love'], night: true, soft: 'isolde_soft', title: 'The Window', hint: 'Isolde, together and Loyal', thumb: A('isolde_night'),
    shots: () => {
      const f = (a, b, o) => at('isolde_night', a, b, Object.assign({ fx: ['rain'], fxo: {}, flicker: [52, 72], glow: [{ x: 52, y: 72, r: 14 }] }, o));
      return [
        f([52, 68, 1.5], [52, 66, 1.56], { bgFilter: 'brightness(.6)',
          text: ['Rain has kept them in the old gatehouse room.', 'Nobody came looking. Nobody had better.'] }),
        f([38, 30, 1.55], [38, 32, 1.6], { bgFilter: 'brightness(.7)',
          text: ['She lets the cloak slip from her shoulder.', 'She watches him watch her.'] }),
        f([78, 38, 1.5], [78, 40, 1.56], { bgFilter: 'brightness(.7)',
          text: [q('Isolde', 'Well? I\'ve been patient long enough.'), q('Isolde', 'Don\'t make me ask twice.')] }),
        { bars: true, text: ['The fire burns down to coals.', 'Neither of them notices for a long time.'] },
        f([24, 50, 1.6], [24, 48, 1.66], { glow: [{ x: 23, y: 51, r: 6, c: '255,150,60', t: 1.6 }],
          text: ['Afterwards she stands at the window in nothing but his cloak.', 'The stone is warm at her throat. It has never been warm.'] }),
        f([50, 45, 1.1], [50, 45, 1.02], {
          text: [q('{name}', 'Come back to bed.'), q('Isolde', 'In a minute.'), q('Isolde', 'I want to remember every bit of this. Then I want to do it again.')] }),
      ];
    } },
  { id: 'isolde_soft', hero: 'isolde', standIn: true, title: 'The Window', thumb: A('isolde_soft'),
    shots: () => {
      const f = (a, b, o) => at('isolde_soft', a, b, Object.assign({ fx: ['embers'], fxo: { density: .3 }, glow: [{ x: 50, y: 50, r: 12, c: '255,150,60', t: 1.6 }, { x: 83, y: 33, r: 7, c: '255,80,40', t: 2 }] }, o));
      return [
        f([50, 50, 1.05], [50, 50, 1.15], {
          text: ['She takes his hand, the one with the brand,', 'and folds the stone into it.'] }),
        f([52, 50, 1.5], [52, 50, 1.58], { glow: [{ x: 50, y: 50, r: 14, c: '255,150,60', t: 1.3 }],
          text: ['It does not burn either of them.', 'In all the long years of the fire, that has never happened before.'] }),
        f([82, 36, 1.5], [84, 34, 1.56], {
          text: [q('Isolde', 'I have watched the fire take from everyone it touched.'), q('Isolde', 'I will not watch it take you alone.')] }),
        f([50, 50, 1.3], [50, 50, 1.2], {
          text: [q('Isolde', 'Stay. Whatever it costs. Whatever it takes from you.'), q('Isolde', 'Stay.'), 'He does.'] }),
      ];
    } },
];
})(typeof window !== 'undefined' ? window : globalThis);
