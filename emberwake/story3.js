// Emberwake, chapter three: the Hush. Adds to STORYX (story.js) like story_lead.js.
// Lines for heroes who might not be there carry 'has:id'. fate_* flags are set from ember_fate when the chapter begins.
(function (root) {
'use strict';
const X = root.STORYX || (root.STORYX = { STORY5: {}, CHOICES: {} });

Object.assign(root.NPCS || (root.NPCS = {}), {
  rime: { name: 'Mother Rime', foe: 'mother_rime' }, hush: { name: 'The Hush', foe: 'the_hush' }, provost: { name: 'The Provost', foe: 'provost' },
});

Object.assign(X.STORY5, {
  c3_begins: [
    ['', 'Six weeks after the Hollow Court, on the longest day of the year, it snows.'],
    ['', 'Not on the hills. In the yard. Fat white flakes out of a clear blue sky, settling on the forge and the washing and the bread on Tilly\'s board.'],
    ['bram', 'That\'s not right. It\'s midsummer.'],
    ['isolde', 'My hand\'s been cold since the hall. I thought it was the stone going. It wasn\'t the stone.', 'flag:fate_broken'],
    ['isolde', 'The fire\'s restless. Both halves of it. Like a dog that\'s smelled something on the wind.', 'flag:fate_shared'],
    ['isolde', 'The Hollow woke last night. All of them, everywhere, at the same moment. They\'re facing north. They\'re frightened, Bram. I didn\'t know they could be.', 'flag:fate_kept'],
    ['hero', 'The brand hurts. Not hot. It\'s never hurt cold before.', 'has:hero'],
    ['', 'A grey figure comes up the hill road with snow on his shoulders. Half his face is white with frost now, not just the hand.', 'flag:sable_spared'],
    ['sable', 'Told you I\'d come when it mattered. It\'s spreading, {name}. Not just in me. The lakes up north froze in a night, with the boats still on them.', 'flag:sable_spared'],
    ['', 'A carter comes up the hill road at a walk, his horse steaming. The lakes in the north froze in a single night, he says, with the boats still on them and the fishermen still in the boats.', '!flag:sable_spared'],
    ['', '"They\'re not dead," he says. "That\'s the thing. Their eyes follow you."', '!flag:sable_spared'],
    ['wren', 'Oh, for fuck\'s sake. We kill the cold king and the cold comes anyway.', 'has:wren'],
    ['morwen', 'The fen froze last night too. The eels are standing in the ice like nails.', 'has:morwen'],
    ['bram', 'Then we go north. Again.'],
  ],
  stillwater_in: [
    ['', 'The Stillwater was a lake. It still is, if a lake can stop halfway through a wave. The ice stands in ridges, crests and all, and under it the fish hang where they were swimming.'],
    ['', 'There are boats out on it, and people in the boats, white to the eyebrows. Mid-cast. Mid-word.'],
    ['isolde', 'They\'re alive. Look at their eyes.'],
    ['hero', 'They\'re looking at me. All of them.', 'has:hero'],
    ['bram', 'Stay off the thin bits. And stay close.'],
  ],
  camp_stillwater: [
    ['', 'You make a fire in the lee of a frozen boat. A fisherman sits in the bow with a hand to his mouth, about to shout something to someone four hundred years ago.'],
    ['hero', 'If you thawed him. What would he say?', 'has:hero'],
    ['isolde', 'Whatever he was about to say. Then he\'d be four hundred years old all at once.'],
    ['bram', 'Don\'t.'],
    ['hero', 'I wasn\'t going to.', 'has:hero'],
    ['', 'Nobody sleeps on that side of the fire.'],
  ],
  stillwater_boss: [
    ['', 'In the middle of the lake stands a cottage with its smoke frozen above the chimney. An old woman sits on the step, combing a girl\'s hair. The girl is ice. So is the comb.'],
    ['rime', 'Shh. You\'ll wake them. Nobody\'s been woken here for four hundred years.'],
    ['isolde', 'You did this. You froze them.'],
    ['rime', 'The king\'s fire was coming. It took the next village and the one after that. I asked the cold to keep mine safe, and it did. Nobody here has died since. Nobody\'s grown old. Nobody\'s lost anybody.'],
    ['rime', 'And then you come walking over my lake with that thing on your wrist, and they start to drip.'],
    ['hero', 'I\'m not here to hurt them.', 'has:hero'],
    ['rime', 'You don\'t have to mean it, boy. You only have to be warm.'],
  ],
  stillwater_out: [
    ['', 'Mother Rime folds down onto her step like a coat with nobody in it. The girl\'s hair is wet now. Only a little.'],
    ['rime', 'It wants you, you know. The cold. Every year that fire took off you, it was listening.'],
    ['rime', 'Go and ask it what it wants. It\'s in the wood, where the stag is. It only ever wants the one thing.'],
    ['', 'Behind you, all across the lake, the ice begins to tick.'],
    ['bram', 'What\'s that noise?'],
    ['isolde', 'Thaw. Not much. Just enough for them to feel it.'],
    ['', 'In the boathouse Bram finds a sledge of black northern iron. Tilly will have rimeforged steel on her stall by the time you\'re home.'],
  ],
  hoarwood_in: [
    ['', 'Past the lake the pines are glass. Every needle, every cone. Snow falls in the Hoarwood, but it falls upward, slowly, as if the sky is breathing in.'],
    ['hesk', 'No tracks. Not one. Nothing\'s walked in here for a long time.', 'has:hesk'],
    ['wren', 'Something has. Look at the bark. Antler marks, as high as a roof.', 'has:wren'],
    ['bram', 'Antlers that high. I don\'t want to meet the rest of it.'],
  ],
  camp_hoarwood: [
    ['', 'The fire won\'t catch at first. When it does, the glass trees ring with it, one long note, like a wet finger round the rim of a cup.'],
    ['isolde', 'It\'s singing back. The wood doesn\'t know what fire is.'],
    ['bram', '{name}. Before the cart. Did you have a fire at home?', 'has:hero'],
    ['hero', 'A hearth. Mam cooked on it. I can\'t remember her face any more. I remember the hearth.', 'has:hero'],
    ['bram', 'Then you remember the important bit.', 'has:hero'],
  ],
  hoarwood_boss: [
    ['', 'The stag is the size of a barn. Its antlers are a whole winter tree, and every branch is ice. Where it breathes, the air stops moving.'],
    ['hesk', 'Oh, you beauty. Don\'t you dare make me kill you.', 'has:hesk'],
    ['', 'It lowers its head at {name}. When the voice comes, it isn\'t a stag\'s voice. It is quiet and very patient, and it speaks from every glass tree at once.', 'has:hero'],
    ['', 'It lowers its head. When the voice comes, it isn\'t a stag\'s voice. It is quiet and very patient, and it speaks from every glass tree at once.', '!has:hero'],
    ['hush', 'There you are.'],
  ],
  hoarwood_out: [
    ['', 'The stag kneels. Snow goes on falling upward round it, and then it is only ice, in the shape of a stag, in a wood of glass.'],
    ['', 'The voice stays.'],
    ['hush', 'You don\'t have to keep doing this. Spending. Burning. You were eighteen, and it has taken seventeen years from you, and it will take the rest.', 'has:hero'],
    ['hush', 'I keep things. That is all I have ever done. Let me keep you. Let me give back what it took.', 'has:hero'],
    ['hush', 'Go home, little fires. Sit by your hearths while you still have them.', '!has:hero'],
  ],
  gift_taken: [
    ['', 'The cold goes into the brand like water into sand. And {name} feels it: the years running back, the grey going out of his beard, the ache out of his knees. Seventeen years, undone in one breath.'],
    ['', 'He looks down at his hands. They\'re the hands from the cart.'],
    ['bram', '...{name}?'],
    ['isolde', 'Give it back. Whatever it gave you, give it back. Nothing gives anything away.'],
    ['hero', 'I feel good, Isolde. I haven\'t felt good since the cage.'],
    ['', 'The brand on his wrist has gone white at the edges. Nobody mentions it. Everybody sees it.'],
  ],
  gift_refused: [
    ['hero', 'No. They were mine. I didn\'t choose how they got spent, but they were mine, and I\'m not taking them back from you.'],
    ['hush', 'You will want them. When the rest are going, you will want them very much. I can wait. I am very good at waiting.'],
    ['', 'The voice goes out of the trees. The snow starts falling the right way again, a little.'],
    ['isolde', 'Thank you.'],
    ['hero', 'For what?'],
    ['isolde', 'For being thirty-five. For still being you.'],
  ],
  lantern_college_in: [
    ['', 'On a headland above a frozen sea stands a college of grey stone, a lamp in every window and not one of them lit. Snow has drifted against a door carved with a flame and a snowflake, side by side, joined at the root.'],
    ['isolde', 'The Lantern College. Master Hale studied here. He never talked about it. Not once.'],
    ['sable', 'He talked about it to me. In the tower, while the brand was cooling. He said it was where they learned to cut a god in half.', 'flag:sable_spared'],
    ['bram', 'Cut a what?'],
  ],
  camp_college: [
    ['', 'You camp in a lecture hall. The students are still in their seats, white, pens raised. On the slate at the front, in a careful hand: The Hearth is one thing. Fire spends the year. Cold keeps it. Between them, the year turns.'],
    ['isolde', 'There was never an Ember. Not on its own. There was a Hearth, and they split it.'],
    ['hero', 'So the fire in me is half of something.', 'has:hero'],
    ['isolde', 'And the cold out there is the other half. Looking for the rest of itself. Like the fire was always looking for you.'],
    ['morwen', 'Two halves of one thing, each wanting to be whole. The fen has stories like that. None of them end at a wedding.', 'has:morwen'],
  ],
  lantern_college_boss: [
    ['', 'In the great library, at a desk of ice, a very old man is writing. His ink froze centuries ago. He writes anyway.'],
    ['provost', 'Late. You are all late. The binding was due four hundred years ago.'],
    ['provost', 'We cut the Hearth so a king could have a fire to win his war. The fire went south with him. The cold stayed here with us, and it was so lonely, and so patient.'],
    ['provost', 'Hale understood. Hale tried to put them back together. One wick to hold the fire and one to hold the cold, joined at the brand.'],
    ['sable', 'That was me. The other wick. He didn\'t say joined. He said tested.', 'flag:sable_spared'],
    ['provost', 'And the cold one lived. How nice. Come here, boy. Stand by your brother. We\'ll finish it properly this time.', 'flag:sable_spared'],
    ['sable', 'No. I\'ve got a fire to sit by now.', 'flag:sable_spared'],
    ['provost', 'The cold one did not live. But the cold keeps what it is given, and it gave him to me.', '!flag:sable_spared'],
    ['', 'Something steps out from between the shelves. A grey coat. A white glove. A face last seen closing its eyes on the bridge at Kingsbridge, open now, and full of frost.', '!flag:sable_spared'],
    ['hero', 'Sable.', '!flag:sable_spared'],
    ['sable', 'Cold, {name}. It\'s so cold. Make it warm.', '!flag:sable_spared'],
  ],
  lantern_college_out: [
    ['', 'The Provost lays down his pen. For the first time in four hundred years, the ink on it is wet.'],
    ['provost', 'The heart of it is under the sea, where the ice is oldest. Walk out far enough and you will find it, or it will find you.'],
    ['provost', 'Whatever you do, do not let it have the fire. Whole, it would be a god again, and it would keep everything. Nothing would ever happen again.'],
    ['sable', 'I\'m coming with you. Don\'t argue. I\'m the only one here who knows what it feels like from the inside.', 'flag:sable_spared'],
    ['', 'Sable goes down with frost on his eyelashes. This time {name} closes his eyes for him, and this time they stay closed.', '!flag:sable_spared'],
    ['hero', 'Rest. Somewhere warm.', '!flag:sable_spared'],
  ],
  still_heart_in: [
    ['', 'You walk out onto the frozen sea. After a mile the coast is a grey line. After five there is nothing but white, and the wind has stopped, and your own footsteps sound far away.'],
    ['', 'Under the ice, a long way down, something glows blue. Slowly. Like a heartbeat with all the time in the world.'],
    ['isolde', 'There. That\'s it.'],
    ['bram', 'Whatever happens out here, we walk back together. All of us.'],
  ],
  camp_heart: [
    ['', 'There is nothing on the ice to burn. {name} holds out his hand, and the brand burns, and that is the fire.', 'has:hero'],
    ['', 'Isolde holds hers out beside it. Two small fires, one light.', 'flag:fate_shared'],
    ['isolde', 'Does it hurt?', 'has:hero'],
    ['hero', 'Always. You stop noticing. Then you notice again.', 'has:hero'],
    ['wren', 'If you two are going to be noble at the end, I want it written down that I was against it.', 'has:wren'],
    ['dace', 'Noted.', 'has:dace'],
  ],
  still_heart_boss: [
    ['', 'The blue light rises. The ice opens round it like a flower, and the Hush stands up out of the sea.'],
    ['', 'It has a face. It has borrowed one. It is {name}\'s face at eighteen, the morning of the cart.', 'has:hero'],
    ['hush', 'I could keep everything. Every summer. Every face. Your mother\'s face, {name}. I have it. I keep everything I am ever given.', 'has:hero'],
    ['hush', 'Give me the fire, and nothing will ever be lost again.'],
    ['bram', 'And nothing\'ll ever happen again either.'],
    ['hush', 'Yes. Isn\'t that a kindness?'],
  ],
  gift_reclaimed: [
    ['hush', 'And I will have back what I lent.'],
    ['', 'The years come back all at once, and they bring interest. {name} staggers, grey at the temples, thirty-five again in the space of a breath, and the brand roars white and red.'],
    ['hero', 'Shit. Should have listened to her. Nothing gives anything away.'],
  ],
  still_heart_out: [
    ['', 'The Hush comes apart the way ice does in spring: all at once, after a long time of nothing happening.'],
    ['', 'But the light under the sea doesn\'t go out. It hangs there, cold and patient, waiting for its other half.'],
    ['isolde', 'It isn\'t dead. It can\'t die. It\'s half of the year.'],
    ['hero', 'Then something has to hold it. Like the Ember did. Something warm, out here, for good.', 'has:hero'],
  ],
  end_hearths: [
    ['hero', 'It was never meant to have one heart. Isolde said that. It wasn\'t meant to have two, either.'],
    ['', 'He kneels and lays his branded hand flat on the ice, and calls them, one by one, everyone who ever trusted him. They put their hands over his.'],
    ['', 'The fire goes out of him the way water goes out of a cracked jug. Into each of them, a spark each. And then on, south, down every road they ever walked.'],
    ['', 'To Emberwake, to Ashby, to Brightwater and Kingsbridge and the fen. Into every hearth and oven and lamp. Nobody carries all of it. Nobody carries much at all.'],
    ['', 'Out on the ice, the Hush reaches for the fire and finds ten thousand small ones instead, none of them worth the taking. It settles under the sea and sleeps, and becomes winter again. The ordinary kind, that comes and goes.'],
    ['bram', 'How do you feel?'],
    ['hero', 'Cold. Tired. Thirty-five.'],
    ['hero', 'I think I\'m going to be thirty-six. Next year. Like anybody.'],
    ['', 'They walk back across the sea together. All of them.'],
    ['', 'In the autumn, at Emberwake, Maud lights the kitchen fire. It catches first time, and burns, and costs nobody anything.'],
  ],
  end_lighthouse: [
    ['hero', 'Go home. All of you. I\'ll stay.'],
    ['bram', 'No.'],
    ['hero', 'Somebody has to be warm out here. It was always going to be whoever had the fire, and I\'ve got most of it.'],
    ['isolde', 'Then I\'ll stay too.', 'flag:fate_shared'],
    ['hero', 'You\'ve got half. Carry it home. Light the forge with it. Tell Maud.', 'flag:fate_shared'],
    ['', 'He walks out to where the blue light is brightest and sits down on the ice, cross-legged, the way he sat in the cage. The brand burns. The Hush draws back from it, and back, until it is only a glow far under the sea.'],
    ['', 'The cold can\'t take his years. The fire can\'t spend them. Out here, between the two, nothing moves at all.'],
    ['', 'He is thirty-five. He will be thirty-five for a very long time.'],
    ['', 'Every midsummer a sledge goes out across the ice from the north shore with bread and news, and somebody sits with him for a day beside the only fire on the frozen sea.'],
  ],
  end_hollow_wall: [
    ['isolde', 'No. Not you. Me.'],
    ['isolde', 'The Hollow are the people the fire burned. They\'re mine now. They\'re frightened, and they\'re cold, and they\'re owed something better than forever.'],
    ['', 'She calls them, and they come: out of the north, down from the Court, up from the fens. Ten thousand grey figures walk out onto the ice and turn to face the light under the sea, shoulder to shoulder, a wall of embers.'],
    ['', 'Isolde stands at the front. Her eyes are coals. She smiles at Bram anyway.'],
    ['isolde', 'Visit. Bring bread.'],
    ['bram', 'Every week.'],
    ['', 'He does.'],
  ],
  chapter3_end: [
    ['', 'End of Chapter Three. Every place stays open for training, taming and treasure.'],
  ],
});

Object.assign(X.CHOICES, {
  hush_offer: {
    lines: [['', 'The brand is cold on {name}\'s wrist, and for the first time in years it doesn\'t hurt.']],
    prompt: 'The Hush offers {name} his years back.',
    choices: [
      { label: 'Take them. Be eighteen again.', flags: { hush_gift: true }, trust: { isolde: -10, bram: -5 }, act: 'hush_gift', scene: 'gift_taken' },
      { label: 'No. They were mine to spend.', flags: { hush_refused: true }, trust: { isolde: 10, bram: 10, wren: 5 }, scene: 'gift_refused' },
    ],
  },
  c3_choice: {
    lines: [['', 'The light under the ice beats once, very slowly. The Hush will be back. Something has to hold it.']],
    prompt: 'What do you do with the fire?',
    choices: [
      { label: 'Give it away. A spark to every hearth in the land.', need: 'hearths', locked: 'Four of them would have to trust {name} with a piece of it.', flags: { c3_end: 'hearths' }, scene: 'end_hearths' },
      { label: 'Stay out here, burning, and hold it back.', flags: { c3_end: 'lighthouse' }, scene: 'end_lighthouse' },
      { label: 'Let Isolde take the Hollow north.', need: 'fate_kept', flags: { c3_end: 'hollow' }, scene: 'end_hollow_wall' },
    ],
  },
});
// What each hero thinks of him after the big beats.
if (root.LEAD_TRUST) Object.assign(root.LEAD_TRUST, { camp_stillwater: { isolde: 5, bram: 5 }, camp_hoarwood: { bram: 10 }, camp_college: { isolde: 10 }, camp_heart: { isolde: 5, wren: 5, dace: 5 } });
})(this);
