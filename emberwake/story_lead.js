// Emberwake: the lead's story. {name} is replaced with whatever the player calls him at the gate.
// Speaker 'hero' is him. Adds to STORYX (story.js) so scene() finds these like any other.
(function (root) {
'use strict';
const X = root.STORYX || (root.STORYX = { STORY5: {}, CHOICES: {} });

Object.assign(X.STORY5, {
  // At the gate of Emberwake, before anyone knows his name. Ends with Bram asking it.
  lead_gate: [
    ['', 'Grey dawn. A broken gate on a hill. He doesn\'t remember deciding to climb it.'],
    ['wren', 'Bram. Bram, don\'t. Look at his wrists. That\'s gaol iron.'],
    ['bram', 'I can see what it is. He\'s also about to fall over.'],
    ['hero', 'Hollow. On the road. Behind me. I think. I don\'t know any more.'],
    ['isolde', 'How far behind?'],
    ['hero', 'Two days. I stopped counting.'],
    ['wren', 'Two days with them on his heels, and he walks straight up to our door. Lovely. Thank you.'],
    ['', 'Isolde has gone very still. One hand is closed tight round something in her pocket, as if it has started to burn.'],
    ['bram', 'Have you got a name?'],
  ],
  lead_irons_truth: [
    ['bram', 'Then you\'re no worse than the rest of us. Sit down before you fall down.'],
    ['wren', 'Wonderful. A mystery. Just what we were short of.'],
  ],
  lead_irons_lie: [
    ['wren', 'Debts. Right.'],
    ['wren', 'You\'re a terrible liar, {name}. I almost like you for trying.'],
    ['bram', 'Leave him be, Wren.'],
  ],
  lead_irons_brand: [
    ['', 'He turns his left wrist over. Under the iron, burned deep into the skin, is a mark like a closed eye.'],
    ['isolde', 'Where did you get that?'],
    ['hero', 'Gaol. The day before the cart. They never said what it was for.'],
    ['isolde', 'Cover it up. Please.'],
    ['bram', 'Isolde?'],
    ['isolde', 'It\'s nothing. I\'m tired. We\'re all tired.'],
  ],
  lead_settle: [
    ['', 'Bram sits him by the fire and puts a bowl in his hands. Nobody asks him anything else that night.'],
    ['wren', 'I\'m sleeping with my knife, {name}. Just so you know.'],
    ['', 'Later, when the others are asleep, Isolde takes the stone out of her pocket and looks at it for a long time.'],
    ['isolde', 'It went cold. Three nights ago. For the first time since my master gave it to me, it went cold.'],
    ['isolde', 'And now it won\'t stop shaking.'],
    ['', 'For the first time in three days, {name} sleeps.'],
  ],
  lead_morning: [
    ['bram', 'Something\'s been killing the sheep in Thornwood. We need food, and we need to know we can fight. You\'re coming with us, {name}.'],
    ['wren', 'He can barely stand.'],
    ['bram', 'Then he\'ll learn to stand on the way.'],
    ['hero', 'I didn\'t ask for any of this.'],
    ['bram', 'Nobody here did. Get your chain.'],
  ],
});

Object.assign(X.CHOICES, {
  lead_irons: {
    lines: [
      ['hero', '{name}.'],
      ['bram', 'Bram. That\'s Wren. She bites. And Isolde.'],
      ['wren', 'And this is the bit where you tell us what you did, {name}. Nobody gets carted off in irons for being nice.'],
    ],
    prompt: 'What does {name} tell them?',
    choices: [
      { label: 'The truth. "I don\'t know. Nobody ever told me."', trust: { bram: 10, isolde: 5, wren: -5 }, flags: { irons: 'truth' }, scene: 'lead_irons_truth' },
      { label: 'A lie. "Debts. Nothing worse."', trust: { wren: 8, bram: -5 }, flags: { irons: 'lie' }, scene: 'lead_irons_lie' },
      { label: 'Nothing. He shows them the brand instead.', trust: { isolde: -15, bram: 5, wren: -5 }, flags: { irons: 'brand' }, scene: 'lead_irons_brand' },
    ],
  },
});

// Words for the cinematics around him.
root.LEAD_TEXT = {
  // when the brand wakes further: what happened, then the cost
  stage: {
    2: ['He let it out to keep them alive.', 'It took its price on the way back in.'],
    3: ['The tower burned from the inside.', 'So did he.'],
    4: ['Kingsbridge was already on fire.', 'He walked into it anyway.'],
  },
};
})(this);
