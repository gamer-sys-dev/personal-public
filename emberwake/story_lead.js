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
    ['wren', 'Two days with them on his heels, and he walks straight up to our door. Bloody marvellous. Thank you.'],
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
    ['hero', 'I didn\'t ask for any of this shit.'],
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


// Lines for him woven into chapter one: before or after the scene of the same key. Only used when he's in the roster.
root.LEAD_ADD = {
  thornwood_in: { after: [
    ['hero', 'I can walk. I don\'t need carrying.'],
    ['wren', 'Nobody offered. Stay behind Bram and try not to bleed on anything, for Christ\'s sake.'],
  ] },
  thornwood_boss: { after: [
    ['hero', 'That thing could go through a wall.'],
    ['bram', 'Then don\'t be a wall. Get round the side of it and hit it where it\'s soft.'],
  ] },
  thornwood_out: { after: [
    ['', 'While the figure on the ridge was watching, {name} had both arms wrapped round his left wrist. He hasn\'t let go yet.'],
    ['isolde', '{name}? Your hand.'],
    ['hero', 'It\'s nothing. Old burn. It does that sometimes.'],
    ['', 'It has never done that before.'],
  ] },
  surge1: { after: [
    ['', 'For {name} it isn\'t warm. It goes through his wrist like a hot nail, and for a moment the brand shows red through the iron.'],
    ['isolde', 'You felt it too. More than us. Didn\'t you?'],
    ['hero', 'I said it\'s fucking nothing.'],
  ] },
  camp_thorn: { after: [
    ['', '{name} was lying awake. He heard every word.'],
    ['hero', 'Wren. For what it\'s worth. Nobody hangs you for being stupid once. They hang you for being caught.'],
    ['wren', 'Is that prison wisdom?'],
    ['hero', 'It\'s the only kind I\'ve got.'],
  ] },
  millroad_boss: { after: [
    ['', 'Rook\'s eyes slide past Wren and stop on {name}\'s wrist. He laughs out loud.'],
    ['rook', 'And you brought one of the Warden\'s wicks with you. The last cart, is it? He\'ll pay double for that.'],
    ['hero', 'One of his what?'],
  ] },
  wren_choice: { before: [
    ['rook', 'Wicks, lad. Gaol scrapings with a mark on their wrist, carted north to the tower. Never heard of one coming back.'],
    ['rook', 'Ask the girl. Her master kept the books.'],
    ['', 'Isolde doesn\'t answer. She doesn\'t look at {name} either.'],
  ] },
  wren_forgiven: { after: [
    ['hero', 'For what it\'s worth, I\'d have sold a lot more than news for forty silver. Once.'],
    ['wren', '...You\'re not helping, {name}.'],
    ['', 'But later, on the road back, she walks beside him instead of behind him.'],
  ] },
  wren_banished: { after: [
    ['hero', 'She told the truth when she didn\'t have to. That\'s more than I did.'],
    ['bram', 'Leave it, {name}. Not tonight.'],
  ] },
  raid_warn: { after: [
    ['', 'Maud takes one look at the thin stranger by the fire and puts a bowl of stew in his hands before anyone can introduce him.'],
    ['maud', 'Eat. You look like a coat hanger somebody stopped using.'],
    ['hero', 'I\'m not... I haven\'t...'],
    ['maud', 'I didn\'t ask what you were. I asked you to eat. Bram, he needs boots. Find him some boots.'],
    ['bram', 'Yes, Mam.'],
    ['', '{name} eats two bowls. Nobody has fed him without wanting something since he was a child.'],
  ] },
  barrows_out: { after: [
    ['', 'Isolde turns the page. She reads the next lines twice, very slowly, and then she closes the book and does not read them aloud.'],
    ['hero', 'What else does it say?'],
    ['isolde', 'Nothing that matters. Old notes. Let\'s go home.'],
  ] },
  dream_1: { after: [
    ['', 'Across the fire, {name} wakes at the same moment, gasping. There is frost on his blanket too, but only over the brand.'],
    ['', '"Two little sparks," the cold says, very softly, to neither of them. "How interesting."'],
  ] },
  the_raid: { after: [
    ['', 'The Hand\'s helm turns.'],
    ['hand', 'And the marked one. The Warden wants the wick back as well. Alive, if it can be managed.'],
  ] },
  raid_after: { after: [
    ['hero', 'They came for me. You heard it. The wick. If I hadn\'t walked up your hill...'],
    ['bram', 'They came for the stone long before you. And they took my mam, not you. So you can stop that.'],
    ['bram', 'You want to help? Help me get her back.'],
    ['hero', 'All right. All right.'],
  ] },
  fenmire_out: { after: [
    ['', 'Before the light leaves him, the knight\'s eyes find the brand on {name}\'s wrist.'],
    ['drowned', 'He found one that lived, then. Gods help you, boy. Every one before you burned out in a night.'],
  ] },
  morwen_meet: { after: [
    ['morwen', 'And you, sweetheart. You\'re on fire. Has nobody mentioned it?'],
    ['hero', 'I\'m not on fire.'],
    ['morwen', 'Not where they can see it.'],
  ] },
  tower_in: { after: [
    ['hero', 'This is where the cart was going. Wasn\'t it.'],
    ['isolde', '...Yes.'],
    ['hero', 'You knew. Since the barrows. You read it and you knew.'],
    ['isolde', 'I didn\'t know how to tell you. I still don\'t.'],
  ] },
  tower_boss: { after: [
    ['', 'Then he sees {name}, and for the first time the black iron is still.'],
    ['warden', 'You. The last wick. The only one it took.'],
    ['', 'He sounds almost proud.'],
    ['warden', 'It was supposed to go into you and stay there, boy. That was the whole point of you.'],
    ['hero', 'You did this to me, you bastard.'],
    ['warden', 'I did it to save her. Ask her what the stone has been doing to her. Ask her why it went cold the night you burned.'],
  ] },
  hale_redeemed: { after: [
    ['', 'Before the end, the old man finds {name}\'s hand and grips it, hard.'],
    ['hale', 'It eats years. I\'m sorry. I\'m so sorry. Don\'t fight it alone. Fire was never meant to have one heart.'],
  ] },
  hale_ended: { after: [
    ['hero', 'He had answers. About me. About this.'],
    ['isolde', 'Then we\'ll find them somewhere else. Together. I promise.'],
  ] },
  warden_end_dark: { after: [
    ['hero', 'He knew what this is. He knew what it\'s doing to me.'],
    ['isolde', 'I know. I\'m sorry. I\'m so sorry, {name}.'],
  ] },
  war_begins: { after: [
    ['hero', 'If they\'re marching for the stone, they\'re marching for me as well.'],
    ['bram', 'Then they\'ll have to come through the rest of us first. Same as always.'],
  ] },
};
// Trust that a scene earns him when it plays with him there.
root.LEAD_TRUST = {
  camp_thorn: { wren: 10 },
  wren_forgiven: { wren: 20 },
  raid_warn: { bram: 10 },
  raid_after: { bram: 10 },
  morwen_meet: { morwen: 10 },
  tower_in: { isolde: 10 },
  hale_ended: { isolde: 10 },
  hale_redeemed: { isolde: 15 },
};
// What each hero says about him at camp once trust is high enough. Plays at a camp when nothing else does.
root.LEAD_CAMP = {
  bram: [
    ['bram', 'Mam asked me if you were staying. I said I hoped so. Don\'t make a liar of me, {name}.'],
    ['hero', 'I\'m not going anywhere.'],
  ],
  wren: [
    ['wren', 'I used to sleep with my knife because of you.'],
    ['hero', 'And now?'],
    ['wren', 'Now I sleep with it because of everything else. Don\'t let it go to your head.'],
  ],
  isolde: [
    ['isolde', 'Can I see it? The brand.'],
    ['', 'He holds out his wrist. She lays the stone beside it, not quite touching. Both of them glow, and both of them stop shaking.'],
    ['isolde', 'It\'s quieter. When we\'re close. Have you noticed that?'],
    ['hero', 'I\'ve noticed.'],
  ],
  hesk: [
    ['hesk', 'The animals like you. That bothers me. They don\'t like anyone.'],
    ['hero', 'Maybe they can smell what I am.'],
    ['hesk', 'That\'s what bothers me.'],
  ],
  dace: [
    ['dace', 'Two old gaolbirds round one fire. My mam would be so proud.'],
    ['hero', 'What were you in for?'],
    ['dace', 'Being better at stealing than the people I stole from. You?'],
    ['hero', 'I\'ll tell you when I know.'],
  ],
  aldric: [
    ['aldric', 'In my day, a man with a brand was a man to watch.'],
    ['hero', 'And now?'],
    ['aldric', 'Now I have watched. I have seen enough. You may call me friend, if you wish it.'],
  ],
  morwen: [
    ['morwen', 'It\'s growing, you know. Whatever you\'re carrying. Every time you let it out it gets a little bigger and you get a little smaller.'],
    ['hero', 'Can you stop it?'],
    ['morwen', 'No, sweetheart. But I can tell you when it\'s about to happen. That\'s worth something.'],
  ],
};


// Chapter two with him in it.
Object.assign(root.LEAD_ADD, {
  c2_day2: { after: [
    ['hero', 'Waiting to be told by who?'],
    ['', 'Nobody answers him. The brand itches all day.'],
  ] },
  c2_prisoner: { after: [
    ['', 'But before it goes, its head turns once more, slowly, away from the stone and towards {name}. It stays there, the way a moth stays at a lamp.'],
    ['hero', 'Why did it look at me like that?'],
    ['isolde', 'I don\'t know. Yes, I do. I\'ll tell you when I\'m sure.'],
  ] },
  c2_kindle_dream: { after: [
    ['', 'Down the hall, {name} sits up with his wrist clamped in his other hand. The brand is so hot the blanket has scorched.'],
    ['hero', 'Every time you open your hand. It comes through me first. Did you know that?'],
    ['isolde', 'I guessed. I hoped I was wrong.'],
  ] },
  kindle_first: { after: [
    ['hero', 'Do it, if we need it. Just know where it comes from.'],
    ['isolde', 'I know where it comes from. That\'s what frightens me.'],
  ] },
  c2_one_down: { after: [
    ['hero', 'Something made them. Something like what\'s in me.'],
    ['bram', 'Nothing in you is like them. I\'ve watched you.'],
  ] },
  c2_ash_hands: { after: [
    ['', 'Across the yard, {name} turns his own hand over. The grey on his fingertips has been there for a year. He has stopped washing it.'],
  ] },
  cinder_corner: { after: [
    ['', 'Then her burning eyes find {name}, and she claps her hands like a child at a fair.'],
    ['cinder', 'And the wick! Hale\'s last little candle. How tall you\'ve grown. How grey.'],
  ] },
  cinder_dies: { after: [
    ['hero', 'One more fire. That\'s all she was to him. That\'s all I was meant to be.'],
    ['isolde', 'You\'re not his. You never were. You\'re ours.'],
  ] },
  saint_dies: { after: [
    ['isolde', '{name}. Every time I kindled it, it went through you first. And I kept doing it.'],
    ['hero', 'You kept us alive doing it.'],
    ['isolde', 'Don\'t forgive me that quickly. I haven\'t.'],
  ] },
  gate_open: { after: [
    ['hero', 'It isn\'t just the stone he wants. Is it.'],
    ['isolde', 'No. It never was.'],
  ] },
  vael_meet: { after: [
    ['', 'And then the king\'s empty eyes move past her, and settle on {name}, and the cinders of his face do something that might once have been a smile.'],
    ['vael', 'And here is the rest of me, walking about on two legs. Hale\'s wick. You have most of my fire, boy. And it has been spending your years for you.'],
    ['hero', 'Then take it back. Take it out of me.'],
    ['vael', 'Gladly. It only hurts the once.'],
  ] },
  vael_choice: { before: [
    ['', 'The brand on {name}\'s wrist is burning white. Whatever happens to the stone, the fire in him is still there.'],
  ] },
  end_out: { after: [
    ['', 'The stone is gone. The brand is not. {name} feels what\'s left of the fire settle in his wrist, warm and patient, still hungry.'],
    ['hero', 'It\'s still in me. Most of it. It was always most of it.'],
    ['isolde', 'Then we\'ll find a way. We always find a way.'],
    ['', 'Neither of them believes it. Neither of them says so.'],
  ] },
  end_crown: { after: [
    ['hero', 'Isolde. Come home.'],
    ['', 'For a long moment she looks at him as if she can\'t remember who he is. Then she does.'],
  ] },
});
Object.assign(root.LEAD_TRUST, {
  kindle_first: { isolde: 5 }, c2_kindle_dream: { isolde: 5 }, cinder_dies: { isolde: 10 }, saint_dies: { isolde: 10 }, gate_open: { isolde: 5 }, c2_one_down: { bram: 5 },
});
Object.assign(X.STORY5, {
  end_shared: [
    ['', 'Isolde doesn\'t break it. She doesn\'t keep it. She turns to {name} and holds the stone out to him.'],
    ['isolde', 'It was never mine. And it was never meant to be yours on your own. Fire was never meant to have one heart.'],
    ['hero', 'If you take half of it, it starts eating you as well.'],
    ['isolde', 'Then it eats half as much. And we find out together what it does next.'],
    ['', 'She presses the stone against the brand. For a moment there is no hall, no king and no war. Just two people holding one fire between them.'],
    ['', 'The light goes into both of them. It settles. For the first time since the cart, it stops being hungry.'],
    ['', 'Vael reaches for it, and it does not come to him. He falls into cinders with his hand still out.'],
    ['', 'All across the north, the Hollow stop where they stand.', 'flag:toll_low'],
    ['', 'Some fall to ash. Some, here and there, sit down in the road and weep, because they remember their names.', 'flag:toll_low'],
    ['', 'All across the north, the Hollow stop where they stand, and lie down, and sleep.', '!flag:toll_low'],
    ['hero', 'It\'s quiet. In my head. It\'s never been quiet.'],
    ['isolde', 'Mine too.'],
    ['', 'He is thirty-five, with grey in his beard and a brand on his wrist. He will be thirty-six next year, and not one day sooner.'],
    ['bram', 'Right. Home, then. Mam will want to feed you both.'],
  ],
});
// The ending he can only reach if Isolde trusts him completely.
if (X.CHOICES.vael_choice) X.CHOICES.vael_choice.choices.push({
  label: 'Share it. Isolde takes half the fire, and it stops eating him.', need: 'isolde_bound', locked: 'Isolde would have to trust {name} completely.',
  flags: { ember_fate: 'shared', ember_out: true, fire_shared: true }, scene: 'end_shared',
});


// Side quests: one per hero, offered at the keep once they trust him (Trusting). A talk, a fight, a talk, a reward.
root.LEAD_QUESTS = {
  bram: { name: 'A Smith\'s Work', area: 'thornwood', foes: ['wolf', 'wolf', 'wolf'], reward: 'smiths_bracer',
    intro: [
      ['bram', 'That manacle. It\'s rubbing you raw. Let me cut it off, {name}. Two minutes with a cold chisel.'],
      ['hero', 'No.'],
      ['bram', 'Fair enough. Then let me make it something worth wearing. I need wolf sinew for the binding. Thornwood\'s full of it.'],
    ],
    after: [
      ['', 'Bram works through the night. In the morning there is a bracer of dark leather and iron, built round the manacle instead of in place of it, with Ashby\'s mark stamped on the inside.'],
      ['bram', 'My dad would have liked you. He liked anyone who wouldn\'t let go of a thing.'],
    ] },
  wren: { name: 'Forty Silver', area: 'millroad', foes: ['cutthroat', 'archer', 'cutthroat'], reward: 'lucky_arrowhead',
    intro: [
      ['wren', 'Rook had a bookkeeper. Lame Petra. She wrote down everyone who ever owed him.'],
      ['wren', 'My name\'s in that book. So might yours be. Want to find out what you were sold for?'],
      ['hero', 'Do you?'],
      ['wren', 'No. Let\'s go anyway.'],
    ],
    after: [
      ['', 'Petra\'s ledger has Wren\'s forty silver in it, crossed out in red. Two lines below, in the same hand: one wick, Kingsbridge gaol, to the tower. Paid in full.'],
      ['wren', 'He sold you before he ever met you. Same as me.'],
      ['wren', 'Here. My lucky arrowhead. It never once brought me luck. Maybe it was waiting for you.'],
    ] },
  isolde: { name: 'The Cold Page', area: 'barrows', foes: ['wight', 'skeleton', 'skeleton'], reward: 'last_page',
    intro: [
      ['isolde', 'In the barrows. There was a page I didn\'t read to you. I hid it in the Shade\'s coffin so I\'d never have to look at it again.'],
      ['isolde', 'You should have it. I should have given it to you then.'],
    ],
    after: [
      ['', 'The page is cold, as if it has been lying in snow. She holds it out without looking at it.'],
      ['', '"Day forty-one. The wick must live through the binding, or the fire goes back to the stone. None have lived. If one ever does, it will want what it lost. I have stopped telling the girl."'],
      ['hero', 'If I die, it goes back to you.'],
      ['isolde', 'I know. I\'ve known for a long time. I need you to know I don\'t want it. Not like that. Not ever.'],
      ['', 'He keeps the page. When he carries it, the brand hurts less.'],
    ] },
  hesk: { name: 'Scent of Fire', area: 'thornwood', foes: ['hound', 'hound', 'hound'], reward: 'hesk_whistle',
    intro: [
      ['hesk', 'There\'s a pack in Thornwood that follows your scent. Only yours. They stand at the treeline at night and watch the keep.'],
      ['hero', 'What do they want?'],
      ['hesk', 'Same as everything else, I think. To be near the fire. Come on. Let\'s ask them.'],
    ],
    after: [
      ['hesk', 'They weren\'t hunting you. They were waiting for you to come out. Like dogs waiting for their master.'],
      ['hesk', 'Take my whistle. If anything wild ever comes for you again, it\'ll hear that first and think twice.'],
    ] },
  dace: { name: 'Old Gaol Friends', area: 'millroad', foes: ['cutthroat', 'cutthroat', 'archer'], reward: 'gaol_key',
    intro: [
      ['dace', 'Some of Rook\'s lot did time in Kingsbridge. Same gaol as you. Same months.'],
      ['dace', 'One of them\'s camped on the Mill Road. Says he remembers the day they branded you. Says it\'ll cost you.'],
      ['hero', 'Everything costs me. Every bloody thing.'],
      ['dace', 'Not this. I\'ll pay. In knives.'],
    ],
    after: [
      ['', 'The man talks fast once Dace has a knife at his ear. They took six from the cells that week. Five screamed when the brand went on. One didn\'t.'],
      ['dace', 'Guess which one you were.'],
      ['dace', 'Here. The key to the cells. He kept it as a souvenir. You should be the one who has it.'],
    ] },
  aldric: { name: 'Oath for a Thief', area: 'barrows', foes: ['skeleton', 'skeleton', 'skeleton'], reward: 'knights_sash',
    intro: [
      ['aldric', 'In my king\'s day a man could be knighted on the field, whatever he had been before.'],
      ['aldric', 'There is a chapel in the barrows. My king\'s dead still guard it. If you can stand there with me, I will make the oath.'],
      ['hero', 'I was a prisoner. They were taking me to hang.'],
      ['aldric', 'And I was a corpse. We are neither of us what we were.'],
    ],
    after: [
      ['', 'Aldric lays the flat of his old sword on each shoulder and speaks words nobody has said in a hundred years.'],
      ['aldric', 'Rise, Sir {name}. The sash was mine. It has waited long enough for someone to wear it.'],
    ] },
  morwen: { name: 'What the Water Shows', area: 'fenmire', foes: ['lurker', 'hag', 'slime'], reward: 'fen_mirror',
    intro: [
      ['morwen', 'There\'s a pool out past the weir that shows you yourself. Not now. Later.'],
      ['morwen', 'I think you should look in it. I think you should know how much is left.'],
      ['hero', 'How much of what?'],
      ['morwen', 'Of you, sweetheart.'],
    ],
    after: [
      ['', 'The water shows a man with grey in his beard and the brand all the way up his throat. He is tired. He is not alone. Someone is holding his hand.'],
      ['hero', 'Who is that? With me?'],
      ['morwen', 'The water never says. That bit\'s up to you.'],
      ['', 'She gives him a sliver of the pool\'s ice, set in silver, that never melts.'],
    ] },
};

// People who speak but aren't heroes. Portrait: art/npc_<id>.webp when it exists, else their battle painting.
root.NPCS = {
  maud: { name: 'Maud' }, rook: { name: 'Rook the Red', foe: 'rook' }, tilly: { name: 'Tilly' }, hale: { name: 'Magister Hale' },
  hand: { name: 'Morvane\'s Hand', foe: 'hand' }, warden: { name: 'Warden Morvane', foe: 'warden' }, drowned: { name: 'The Drowned Knight', foe: 'drowned' },
  cinder: { name: 'Lady Cinder', foe: 'cinder' }, sable: { name: 'Sable', foe: 'sable' }, vael: { name: 'Vael', foe: 'vael' }, grieve: { name: 'Marshal Grieve', foe: 'grieve' }, saint: { name: 'The Drowned Saint', foe: 'saint' },
};

// The rival. Sable meets him four times (RIVAL). Lines spoken by 'sable'.
root.RIVAL = [
  // duel: ends when either side is broken (30%); solo: him alone; lvl: over the party's average; hpx/pow: Sable holding back (bot tuned)
  { id: 'rival_1', area: 'barrows', when: 'millroad', duel: true, lvl: 2 },
  { id: 'rival_2', area: 'fenmire', when: 'barrows', duel: true, solo: true, lvl: 0, hpx: 0.35, pow: 0.6 },
  { id: 'rival_3', area: 'tower', when: 'fenmire', duel: true, lvl: 2 },
  { id: 'rival_4', area: 'kingsbridge_town', when: 'tower', solo: true, lvl: 1, hpx: 0.5, pow: 0.7, final: true },
];
Object.assign(X.STORY5, {
  rival_1: [
    ['', 'Mist on the barrow road. A man sits on a standing stone, eating an apple, as if he has been waiting a long time.'],
    ['', 'Grey coat. Hair gone white too early. A gloved left hand he keeps very still.'],
    ['sable', 'There you are. The last cart. Do you know how much ground I covered looking for you?'],
    ['hero', 'Who are you?'],
    ['sable', 'Sable. I collect things for people who can\'t collect them themselves. You, today.'],
    ['bram', 'You\'ll have to get past us.'],
    ['sable', 'That\'s generally how it goes.'],
  ],
  rival_1_won: [
    ['', 'Sable steps back, breathing hard, and laughs. Frost has crept up his sleeve to the elbow.'],
    ['sable', 'Better than I was told. Much better. Keep it up, {name}. I hate an easy job.'],
    ['', 'He\'s gone into the mist before anyone can follow.'],
  ],
  rival_1_lost: [
    ['', 'Sable stands over {name} with his blade at his throat, and then, unaccountably, puts it away.'],
    ['sable', 'No. Not like this. They\'d pay me, but they wouldn\'t mean it. Get stronger, {name}. I\'ll come back when you\'re worth it.'],
    ['isolde', 'Why did he let you go?'],
    ['hero', 'I don\'t know. I don\'t like it.'],
  ],
  rival_2: [
    ['', 'On a causeway in the fen, {name} goes ahead to scout. When he looks back, the mist has closed behind him.'],
    ['sable', 'Just us this time. I asked the fog nicely.'],
    ['hero', 'What do you want from me?'],
    ['sable', 'To see what you are when nobody\'s holding you up.'],
    ['', 'He pulls the glove off his left hand. Under it, burned into the wrist, is a brand like a closed eye. It is white, and the skin around it is blue with cold.'],
    ['hero', 'That\'s...'],
    ['sable', 'Yes. Draw.'],
  ],
  rival_2_won: [
    ['sable', 'Fire beats ice. Always did. He told me that, you know. Hale. When it went into me wrong.'],
    ['hero', 'You were a wick.'],
    ['sable', 'I was the one before you. It took. Halfway. I got the cold end of it.'],
    ['', 'The mist lifts. The others are running up the causeway, shouting his name. Sable is gone.'],
  ],
  rival_2_lost: [
    ['sable', 'Still leaning on them. I can tell. You fight like a man looking over his shoulder.'],
    ['sable', 'I was the one before you, {name}. Hale\'s first wick. It took halfway, and I got the cold end of it.'],
    ['', 'The mist lifts. The others are running up the causeway. Sable is gone.'],
  ],
  rival_3: [
    ['', 'Halfway up the tower, someone is sitting on the stair with his sword across his knees.'],
    ['sable', 'He\'s up there. Your Warden. He says if I bring you to him, he\'ll take the cold out of me.'],
    ['hero', 'Do you believe him?'],
    ['sable', 'No. But I\'m freezing, {name}. I\'ve been freezing for six years. You\'d try anything too.'],
    ['isolde', 'There\'s another way. There has to be.'],
    ['sable', 'Then show me. Up those stairs, through me.'],
  ],
  rival_3_lost: [
    ['sable', 'Not good enough. Not yet. He\'d eat you alive up there.'],
    ['sable', 'Go home, {name}. Get stronger. I\'ll still be cold when you come back.'],
    ['', 'When they look up, the stair is empty.'],
  ],
  rival_4_lost: [
    ['', 'Sable stands over {name}, sword raised, and can\'t bring it down. His arm has frozen solid at the elbow.'],
    ['sable', 'Look at that. Even now. Go away, {name}. Come back when you can finish it.'],
  ],
  rival_3_won: [
    ['', 'Sable goes down on one knee. Frost runs off his coat in a thin white smoke.'],
    ['sable', 'Go on, then. Go and ask him. Ask him how many of us there were.'],
    ['hero', 'Come with us.'],
    ['sable', 'And be the one in the cold at your fire? No. Not yet.'],
    ['', 'When they look back from the next landing, the stair is empty.'],
  ],
  rival_4: [
    ['', 'In the middle of the burning bridge, there is one patch of frost that will not melt.'],
    ['', 'Sable is sitting in it. The cold has taken his left side up to the jaw. His breath doesn\'t steam any more.'],
    ['sable', 'Took you long enough, {name}. Look at us. You\'re burning up and I\'m freezing to death, and we\'re the same mistake.'],
    ['sable', 'The king says he can take the cold out of me. All he wants is you.'],
    ['hero', 'You don\'t believe him either.'],
    ['sable', 'No. So let\'s finish it properly. One of us walks off this bridge.'],
  ],
});
Object.assign(X.CHOICES, {
  rival_end: {
    lines: [
      ['', 'Sable is on his back on the frozen stones. His sword is out of reach. He doesn\'t reach for it.'],
      ['sable', 'Well. There it is.'],
    ],
    prompt: 'Sable is beaten. What does {name} do?',
    choices: [
      { label: 'Put out his hand. "Get up. The fire\'s warm. Come and sit by it."', flags: { sable_spared: true }, trust: { isolde: 5, bram: 5 }, scene: 'rival_spared' },
      { label: 'End it. "I\'m sorry."', flags: { sable_dead: true }, scene: 'rival_ended' },
    ],
  },
});
Object.assign(X.STORY5, {
  rival_spared: [
    ['', 'Sable looks at the hand for a long time. Then he takes it. Where their brands touch, there is a hiss like water on a forge.'],
    ['sable', 'That\'s... warm. I\'d forgotten.'],
    ['sable', 'I won\'t fight beside you. I\'m too far gone, and I\'d slow you down. But I\'ll be around, {name}. When it matters, look for the frost.'],
    ['', 'He presses something into {name}\'s hand: a shard of ice in a silver setting that will not melt. Then he walks off the bridge into the smoke.'],
  ],
  rival_ended: [
    ['', 'It\'s quick. {name} makes sure of that.'],
    ['', 'Where Sable fell, the frost on the bridge melts at last. In the water there\'s a shard of ice that doesn\'t.'],
    ['hero', 'Every one of us. Every single one he made.'],
    ['isolde', 'You didn\'t make him.'],
    ['hero', 'No. But I\'m the one who finished him.'],
  ],
});
// Sable turns up at the very end if he was spared.
Object.assign(root.LEAD_ADD, {
  vael_meet: Object.assign(root.LEAD_ADD.vael_meet || {}, { after: (root.LEAD_ADD.vael_meet ? root.LEAD_ADD.vael_meet.after : []).concat([
    ['', 'And from the cold side of the hall, where nobody saw him come in, a grey figure with a white-gloved hand steps out of the frost.', 'flag:sable_spared'],
    ['sable', 'Told you, {name}. When it matters. Look for the frost.', 'flag:sable_spared'],
  ]) }),
});


// Him inside the chapter two places.
Object.assign(root.LEAD_ADD, {
  greyfort_keep_in: { after: [
    ['hero', 'The cart was meant to stop here. Greyfort. For water. The guards talked about it the whole way.'],
    ['bram', 'Then you\'re only two years late.'],
    ['hero', 'Two years. Is that all it\'s been?'],
    ['', 'Nobody answers. They all know what it\'s been for him.'],
  ] },
  camp_greyfort: { after: [
    ['hero', 'Do you think they feel it? Being kept going after they should have stopped?'],
    ['isolde', 'Don\'t.'],
    ['hero', 'I only asked.'],
    ['isolde', 'You weren\'t asking about them.'],
  ] },
  greyfort_keep_out: { after: [
    ['', '{name} picks up the militia token and turns it over. Then he gives it to Bram without a word.'],
    ['bram', 'Thanks. I\'ll take it home.'],
  ] },
  kingsbridge_town_in: { after: [
    ['hero', 'It\'s not the same as yours. It\'s the same as mine.'],
    ['', 'He\'s right. The brand is drinking the heat out of the air. The fires nearest him are leaning towards him, the way grass leans in wind.'],
    ['isolde', 'Stay back from the worst of it. Please. I mean it, {name}.'],
  ] },
  camp_kingsbridge: { after: [
    ['hero', 'My mam baked. Before. I think. I can\'t remember her face any more.'],
    ['isolde', 'Since when?'],
    ['hero', 'Since the barrows. It goes a bit each time. The brand takes the years, and it doesn\'t care which ones.'],
    ['', 'Isolde doesn\'t say anything. She just moves closer to the fire, and to him.'],
  ] },
  kingsbridge_town_out: { after: [
    ['hero', 'I was going to be one of those. A fire somebody needed.'],
    ['bram', 'You weren\'t. You won\'t be.'],
  ] },
  drowned_temple_in: { after: [
    ['', 'At the top of the stairs {name} stops. Steam is coming off the water where his shadow falls on it.'],
    ['hero', 'I\'ll go first. Whatever\'s down there, it won\'t like me.'],
  ] },
  camp_temple: { after: [
    ['hero', 'If you could take it off me. Would you?'],
    ['isolde', 'Take what?'],
    ['hero', 'You know what.'],
    ['isolde', 'Not if it killed you. Not if it meant that. Ask me something else.'],
  ] },
  drowned_temple_out: { after: [
    ['hero', 'Every time you kindled it, it came through me. That\'s how many I\'ve burned too.'],
    ['isolde', 'No. That\'s how many we carried. There\'s a difference. There has to be.'],
  ] },
  hollow_court_in: { after: [
    ['', '{name} looks at the one lit window for a long time.'],
    ['hero', 'Thirty-five. I was eighteen on the cart. I want you all to remember that, whatever happens in there.'],
    ['bram', 'We\'ll remember. You\'ll remember too. You\'re coming home.'],
  ] },
  camp_court: { after: [
    ['hero', 'Bram. If it\'s me or the stone in there. Let it be me.'],
    ['bram', 'No.'],
    ['hero', 'You don\'t get to decide that.'],
    ['bram', 'I decided it at the gate, the morning you fell over in it. Go to sleep.'],
  ] },
});
Object.assign(root.LEAD_TRUST, { camp_greyfort: { isolde: 5 }, camp_kingsbridge: { isolde: 10 }, camp_temple: { isolde: 5 }, camp_court: { bram: 10 }, greyfort_keep_out: { bram: 5 } });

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
