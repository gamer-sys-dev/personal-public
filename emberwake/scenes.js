// Emberwake: relationship scenes. Painted stills for the lead with Bram, Wren and Isolde, played as cinematics
// when a bond forms (bond) and when it reaches Loyal (loyal). Seen scenes go in Memories.
// when: 'bond' plays straight after the bond moment talk; 'loyal' is offered at camp once trust reaches 85.
// bonds: which bond kinds it belongs to.
// Romance is comedy and drama, never heat (player, 11 December): nothing sexual or sensual in pictures or words.
// Two voices: text (strong language on) is comic and foul-mouthed; soft (Softened) is the same joke with clean
// insults. A shot with no soft lines uses text in both voices. Text lines use {name}.
// Pacing: cinematics speak one line at a time (cine.js), so lines are short and spoken. Each still is used for
// several shots, cutting between framings of it (cam: a point in % of the picture and a zoom).
(function (root) {
'use strict';
const A = n => 'art/scene_' + n + '.webp';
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
        f([50, 45, 1.02], [50, 45, 1.1], {
          text: ['The others are asleep. Allegedly.', q('Wren', 'You looked at that pie woman in Brightwater three times. I counted.'), q('{name}', 'She was selling pies.'), q('Wren', 'She was selling something, you daft fucking pillock.')],
          soft: ['The others are asleep. Allegedly.', q('Wren', 'You looked at that pie woman in Brightwater three times. I counted.'), q('{name}', 'She was selling pies.'), q('Wren', 'She was selling something, you daft pillock.')] }),
        f([30, 84, 1.5], [32, 81, 1.56], { glow: [{ x: 33, y: 78, r: 5, c: '255,90,40', t: 1.8 }],
          text: ['She grabs him by the chain on his wrist and yanks him closer.', 'Too hard. He trips over the log and lands face first in her lap.', q('Wren', 'Smooth. Really fucking smooth.')],
          soft: ['She grabs him by the chain on his wrist and yanks him closer.', 'Too hard. He trips over the log and lands face first in her lap.', q('Wren', 'Smooth. Really smooth.')] }),
        f([47, 26, 1.5], [47, 28, 1.56], {
          text: [q('Wren', 'Right. Listen. I like you. Don\'t make it weird.'), 'They both go in for the kiss at once.', 'Their foreheads meet with a crack like two pans.', q('{name}', 'Ow. Fuck. Ow.'), q('Wren', 'Hold still, you bastard, I\'m doing it properly this time.')],
          soft: [q('Wren', 'Right. Listen. I like you. Don\'t make it weird.'), 'They both go in for the kiss at once.', 'Their foreheads meet with a crack like two pans.', q('{name}', 'Ow. Ow. Ow.'), q('Wren', 'Hold still, you plank, I\'m doing it properly this time.')] }),
        f([64, 74, 1.42], [64, 71, 1.48], {
          text: ['She does. It lasts about a second.', 'Then Dace, who has been awake the whole time, starts a slow clap.', 'Wren throws a boot at him without looking. It hits. So does the second one.', q('Dace', 'Worth it.')] }),
        f([50, 45, 1.1], [50, 45, 1.02], { dur: 4500, text: [q('Wren', 'Tell anyone and I\'ll break your fucking nose. Again.')], soft: [q('Wren', 'Tell anyone and I\'ll break your nose. Again.')] }),
      ];
    } },
  { id: 'wren_soft', hero: 'wren', when: 'loyal', bonds: ['love'], title: 'By the Fire, Later', hint: 'Wren, together and Loyal', thumb: A('wren_soft'),
    shots: () => {
      const f = (a, b, o) => at('wren_soft', a, b, Object.assign({ fx: ['embers'], fxo: { density: .4 }, flicker: [66, 67], glow: [{ x: 66, y: 67, r: 13 }, { x: 48, y: 31, r: 5, c: '255,90,40', t: 1.8 }] }, o));
      return [
        f([55, 45, 1.05], [55, 45, 1.14], {
          text: ['A quiet night. Wren has decided to be nice to him.', 'It\'s unsettling. Bram has hidden the knives just in case.'] }),
        f([40, 28, 1.5], [40, 30, 1.56], {
          text: [q('Wren', 'You\'re getting greyer.'), q('{name}', 'Thanks.'), q('Wren', 'I like it. You look less like a startled fucking goose.'), 'Somewhere in the dark, a goose takes offence.'],
          soft: [q('Wren', 'You\'re getting greyer.'), q('{name}', 'Thanks.'), q('Wren', 'I like it. You look less like a startled goose.'), 'Somewhere in the dark, a goose takes offence.'] }),
        f([66, 66, 1.5], [66, 64, 1.56], {
          text: [q('{name}', 'Is this you being romantic?'), q('Wren', 'This is me being honest. Romantic\'s for wankers.'), 'The goose arrives. It goes straight for his ankles.', 'Wren laughs so hard she falls off the log and takes him with her.'],
          soft: [q('{name}', 'Is this you being romantic?'), q('Wren', 'This is me being honest. Romantic\'s for prats.'), 'The goose arrives. It goes straight for his ankles.', 'Wren laughs so hard she falls off the log and takes him with her.'] }),
        f([45, 40, 1.3], [45, 40, 1.2], {
          text: ['They end up back on the log, damp and pecked.', 'She falls asleep on his shoulder and snores like a forge bellows.', 'He doesn\'t dare move. The goose is still watching.'] }),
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
        f([50, 50, 1.02], [50, 50, 1.1], {
          text: ['Isolde has brought him to the lake to explain something.', 'She has prepared notes. Eleven pages. Double sided.'] }),
        f([70, 64, 1.4], [76, 64, 1.46], { glow: null,
          text: [q('Isolde', 'Item one. The stone behaves strangely near you. Item two. So do I.'), q('Isolde', 'Item three. This is deeply inconvenient and I hold you entirely responsible.'), 'A gust of wind takes pages four to nine into the lake.'] }),
        f([39, 35, 1.7], [39, 35, 1.78], {
          text: [q('{name}', 'I\'ll get them.'), q('Isolde', 'Don\'t you dare go in that water, you absolute...'), 'He goes in the water. It is very cold and much deeper than it looked.', q('Isolde', 'Oh, for fuck\'s sake.')],
          soft: [q('{name}', 'I\'ll get them.'), q('Isolde', 'Don\'t you dare go in that water, you absolute...'), 'He goes in the water. It is very cold and much deeper than it looked.', q('Isolde', 'Oh, for pity\'s sake.')] }),
        f([41, 25, 1.55], [41, 27, 1.6], {
          text: ['She hauls him out by the collar. He has saved one page. It is page ten.', q('Isolde', 'Page ten says "kiss him and see".'), 'She does. He\'s dripping on her boots. The stone steams between them like a kettle.', q('Isolde', 'Hm. Satisfactory.')] }),
        f([45, 50, 1.1], [45, 50, 1.02], {
          text: ['They walk back to camp, him squelching at every step.', 'She reads him page eleven, on his faults, from memory. It takes the whole way.'] }),
      ];
    } },
  { id: 'isolde_soft', hero: 'isolde', when: 'loyal', bonds: ['love'], title: 'The Stone, Shared', hint: 'Isolde, together and Loyal', thumb: A('isolde_soft'),
    shots: () => {
      const f = (a, b, o) => at('isolde_soft', a, b, Object.assign({ fx: ['embers'], fxo: { density: .3 }, glow: [{ x: 50, y: 50, r: 12, c: '255,150,60', t: 1.6 }, { x: 83, y: 33, r: 7, c: '255,80,40', t: 2 }] }, o));
      return [
        f([50, 50, 1.05], [50, 50, 1.15], {
          text: ['Isolde takes his branded hand and puts the stone in it.', 'Very carefully. Like a sample. She is wearing oven gloves, just in case.'] }),
        f([52, 50, 1.5], [52, 50, 1.58], { glow: [{ x: 50, y: 50, r: 14, c: '255,150,60', t: 1.3 }],
          text: [q('Isolde', 'It doesn\'t burn you. Interesting.'), q('{name}', 'Is this an experiment?'), q('Isolde', 'Everything is an experiment. You are my longest running one.'), 'The stone gets excited and sets fire to one of her gloves.'] }),
        f([82, 36, 1.5], [84, 34, 1.56], {
          text: ['She puts it out in his tea. He was drinking that.', q('{name}', 'And the results?'), q('Isolde', 'Inconclusive. Infuriating. I\'m extending the study indefinitely.')] }),
        f([50, 50, 1.3], [50, 50, 1.2], {
          text: [q('Isolde', 'That means I\'m keeping you, you absolute bloody idiot.'), q('Isolde', 'And you owe me a glove.')],
          soft: [q('Isolde', 'That means I\'m keeping you, you absolute idiot.'), q('Isolde', 'And you owe me a glove.')] }),
      ];
    } },
];
})(typeof window !== 'undefined' ? window : globalThis);
