// Ground Up: the story. Jobs are in the same order as LEVELS.story (made by tools/gen.js). In a job:
// t the title, note what the card says, pay [patched, proper], pre and post are lines of [who, text]. {name} fills in.
(function (root) {
'use strict';
const WHO = { you: '{name}', bev: 'Bev', tash: 'Tash', idris: 'Idris', dog: 'Crumb' };
const JOBS = [
  // the arches
  { ch: 0, at: [110, 330], t: 'Clear a dry spot', note: 'Shift the rubbish under the arch', pay: [0, 0],
    pre: [['tash', 'That end\u2019s dry. It\u2019s just full of rubbish. Nobody\u2019s bothered shifting it.'], ['you', 'I\u2019ve got nothing else on.']],
    post: [['tash', 'Look at that. You can see the floor.'], ['tash', 'I\u2019m Tash. That\u2019s Crumb. He\u2019s not mine, he just turned up.'], ['dog', 'Wuff.']] },
  { ch: 0, at: [45, 300], t: 'Get the tap running', note: 'The standpipe\u2019s all in bits', pay: [10, 15],
    pre: [['tash', 'There\u2019s a tap on that wall. Hasn\u2019t worked since they shut the stables.']],
    post: [['tash', 'Clean water. Do you know how far I walk for that?'], ['bev', 'Was that you? I\u2019ve been filling buckets off that wall for years. Here, take this. I mean it.']] },
  { ch: 0, at: [165, 335], t: 'Build a windbreak', note: 'Sort the old pallets into something', pay: [0, 0],
    pre: [['you', 'Those pallets would keep the wind off, if they were stood up right.']],
    post: [['tash', 'You\u2019ve done this before.'], ['you', 'Site work. Eleven years. Then the firm went, and the flat went with it.'], ['tash', 'It\u2019s always two things at once, isn\u2019t it.']] },
  { ch: 0, at: [130, 190], t: 'Bring the light back', note: 'The arch lamp\u2019s dead', pay: [0, 0],
    pre: [['tash', 'There\u2019s power to that lamp. It just needs somebody who won\u2019t electrocute themselves.']],
    post: [['bev', 'I can see my own back step! First time in two winters.'], ['bev', 'You\u2019re handy. I\u2019ve a storeroom I can\u2019t get in. I\u2019d pay you. Properly, not in tea. Well, in tea as well.']] },
  { ch: 0, at: [238, 320], t: 'Bev\u2019s storeroom', note: 'Bev can\u2019t get the door open', pay: [40, 60],
    pre: [['bev', 'Everything I own is behind that door, and all of it\u2019s in front of everything else.']],
    post: [['bev', 'There\u2019s my good urn! I thought that had been nicked.'], ['you', 'It was behind the other urn.']] },
  { ch: 0, at: [330, 270], t: 'Paint the caf\u00e9', note: 'Bev wants her front smartened up', pay: [45, 70],
    pre: [['bev', 'It was blue once. People walk straight past. Would you?']],
    post: [['bev', 'Oh, that\u2019s lovely. That\u2019s stopped me in my tracks, that has.'], ['bev', 'My cousin Idris has the scrapyard round the corner. He\u2019s always moaning he can\u2019t get staff. Tell him I sent you.'], ['tash', 'Go on. I\u2019ll mind your spot.']] },
  // the yard
  { ch: 1, at: [120, 335], t: 'Unblock the yard', note: 'Idris can\u2019t move for cars', pay: [60, 90],
    pre: [['idris', 'So you\u2019re Bev\u2019s painter. Can you shift cars without denting them? Not that you\u2019d notice on these.']],
    post: [['idris', 'Hm. Not bad.'], ['you', 'What\u2019s that at the back?'], ['idris', 'The van? Dead. Been dead since before my knees went. \u00a3150 and she\u2019s your problem.'], ['you', 'Can I work on it here?'], ['idris', 'If you make the tea.']] },
  { ch: 1, at: [200, 300], t: 'Dig the van out', note: 'It\u2019s buried in scrap', pay: [0, 0],
    pre: [['idris', 'She\u2019s in there somewhere. I use her as a shelf.']],
    post: [['dog', 'Wuff!'], ['idris', 'Whose dog is that?'], ['you', 'Nobody\u2019s. He just turned up.']] },
  { ch: 1, at: [120, 335], t: 'Get some wheels on', note: 'Pull four good ones out of the racks', pay: [0, 0],
    pre: [['idris', 'Wheels are on the long racks. They only slide the one way, so don\u2019t force them.']],
    post: [['idris', 'Four wheels. Nearly the same size, too.']] },
  { ch: 1, at: [312, 262], t: 'Rewire it', note: 'Mice have had the wiring', pay: [0, 0],
    pre: [['you', 'Mice. They\u2019ve had the lot.'], ['idris', 'There\u2019s a drum of cable in the shed. Take what you need.']],
    post: [['you', 'Lights. We\u2019ve got lights!'], ['idris', 'Turn them off, you\u2019ll flatten my battery.']] },
  { ch: 1, at: [180, 265], t: 'Rip out the floor', note: 'Rotten boards, half of them nailed down', pay: [0, 0],
    pre: [['you', 'Floor\u2019s gone. Some of these boards won\u2019t budge till the others are out.']],
    post: [['tash', 'Bev said you\u2019d got a van. I thought she meant a toy one.'], ['tash', 'You\u2019re really doing this, aren\u2019t you?']] },
  { ch: 1, at: [325, 300], t: 'Stop the leaks', note: 'It loses water faster than you can pour it', pay: [0, 0],
    pre: [['idris', 'Cooling and heater, keep them apart. Mix those up and you\u2019ll cook the engine and freeze yourself.']],
    post: [['idris', 'Dry as a bone. I\u2019d have given you a job, you know. Ten years back, when there were jobs.']] },
  { ch: 1, at: [180, 250], t: 'Fit it out', note: 'Bed, shelf, stove. Some of it has to wait its turn', pay: [0, 0],
    pre: [['bev', 'I\u2019ve brought curtains. Don\u2019t argue. And a kettle. Don\u2019t argue about that either.']],
    post: [['you', 'A door that shuts. I\u2019d forgotten what that sounds like.']] },
  { ch: 1, at: [230, 225], t: 'Give it a coat', note: 'Pick a colour and roll it on', pay: [0, 0], paint: 1,
    pre: [['idris', 'I\u2019ve four tins that never got used. Pick one. Not that I care what colour it is.']],
    post: [['idris', 'Hm. Suits her.'], ['tash', 'He\u2019s going to cry. Idris, are you crying?'], ['idris', 'It\u2019s the fumes.']] },
  { ch: 1, at: [370, 320], t: 'Clear the way out', note: 'There\u2019s a jam by the gates', pay: [40, 60],
    pre: [['idris', 'You\u2019ll want to get out of the gates. So do I, most days.']],
    post: [['idris', 'Here. For the cars. And don\u2019t say no, I\u2019ll only put it through the window.']] },
  { ch: 1, at: [70, 330], t: 'Load up and go', note: 'Everything you own, and what they\u2019ve given you', pay: [0, 0], last: 1,
    pre: [['you', 'Last job. If this all fits, we\u2019re off.'], ['tash', 'We?'], ['you', 'There\u2019s work out there for two. If you want it.'], ['tash', 'Crumb\u2019s coming though.']],
    post: [['bev', 'Sandwiches. In the glovebox. Go on, before I start.'], ['idris', 'If she breaks down, ring somebody else.'], ['tash', 'Turn the key, then.']] },
];
const CH = [
  { name: 'The arches', open: [['', 'It\u2019s raining. The flat went with the job. The sofas went one friend at a time, and nobody said anything unkind.'], ['', 'You\u2019ve got \u00a33, a good coat and two hands that know how to fix things.'], ['tash', 'You\u2019ll want to get out of that. There\u2019s room under here.']] },
  { name: 'The yard', cost: 150, open: [['', 'Monday morning. The rain\u2019s stopped, for once.'], ['idris', 'You\u2019re late.'], ['you', 'You didn\u2019t say a time.'], ['idris', 'Hm. Fair.']] },
];
const END = [['', 'It starts on the third go. Nobody breathes until it does.'], ['', 'Forty minutes out of town there\u2019s a house with a tree growing through the kitchen, and a sign that\u2019s been up so long the phone number\u2019s faded.'], ['tash', 'Who\u2019d buy that?'], ['you', 'Stop the van.']];
const PAINT = [['Sky', '#4f9fd6'], ['Mustard', '#e2ab33'], ['Moss green', '#5b9a62'], ['Brick', '#cc5a43']];
root.STORY = { WHO, JOBS, CH, END, PAINT };
})(this);
