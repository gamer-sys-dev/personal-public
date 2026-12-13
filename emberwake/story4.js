// Emberwake, chapter four: the Kept. Adds to STORYX (story.js) like story3.js.
// Speaker 'fetch' is whoever came onto the ice for him (S.flags.fetch). Text tokens: {fetch} their name, {k0} and {k1} the first two
// taken, {kept:area} who is held in that place. Conditions can be joined with &.
(function (root) {
'use strict';
const X = root.STORYX || (root.STORYX = { STORY5: {}, CHOICES: {} });
const not = id => '!flag:fetch_' + id;

Object.assign(X.STORY5, {
  c4_begins: [
    ['', 'Twelve years.', 'flag:c3_light'],
    ['', 'Twelve winters on the frozen sea. The Hush hasn\'t stirred once. Out here, between the fire and the cold, nothing moves, and nobody gets older except the people who visit.', 'flag:c3_light'],
    ['', 'Twelve years. The lamp at the old lighthouse on the north shore has been lit every night of them, and he\'s lit it himself.', '!flag:c3_light'],
    ['', 'Every midsummer the sledge came. Bread, news, a bottle. Bram greyer each year. Tilly with children of her own. Last midsummer, {fetch} came alone.'],
    ['', 'It isn\'t midsummer now. It\'s the dead end of winter, and a sledge is coming across the ice.'],
    ['fetch', '{name}. Thank God. You\'re still here.'],
    ['hero', 'Where else would I be? It\'s not midsummer.'],
    ['fetch', 'They\'re gone. All of them.'],
    ['hero', 'Gone where?'],
    ['fetch', 'Nobody knows. {k0} went first. Out of a locked room in the middle of the day, with the bolt still across.'],
    ['fetch', 'Then {k1}. Then the rest, one a week. Nobody saw anything. I\'m the only one left, {name}. I didn\'t know where else to go.'],
    ['hero', 'Tilly? Maud?'],
    ['fetch', 'Safe. It\'s only us it wants. Only the ones who walked with you.'],
    ['hero', 'If I get up, it wakes.', 'flag:c3_light'],
    ['fetch', 'It hasn\'t moved in twelve years. You told me so yourself last summer. It\'s asleep.', 'flag:c3_light'],
    ['fetch', 'Please, {name}. I\'m frightened. I don\'t get frightened.', 'flag:fetch_wren'],
    ['hero', 'You\'ve not sworn once since you got off that sledge.', 'flag:fetch_wren'],
    ['fetch', 'Haven\'t I? Well. It\'s bad.', 'flag:fetch_wren'],
    ['hero', 'The fire doesn\'t pull towards you any more. It always used to.', 'flag:fetch_isolde'],
    ['fetch', 'I\'ve carried my half a long time. Maybe it\'s tired of me.', 'flag:fetch_isolde'],
    ['hero', 'No bread? Maud always sends bread.', 'flag:fetch_bram'],
    ['fetch', 'There wasn\'t time.', 'flag:fetch_bram'],
    ['', 'The dogs on the sledge won\'t look at Hesk. They sit with their backs to her, shaking.', 'flag:fetch_hesk'],
    ['fetch', 'They\'ve been like that for weeks. Something\'s spooked every animal in the north.', 'flag:fetch_hesk'],
    ['hero', 'You just answered a question straight. You never answer anything straight.', 'flag:fetch_morwen'],
    ['fetch', 'There isn\'t time for riddles, love.', 'flag:fetch_morwen'],
    ['', 'Far down under the ice there\'s a shape he\'s looked at every day since midsummer and taken for his own reflection. He doesn\'t look at it now.', 'flag:c3_light'],
    ['', 'He stands up. His knees have forgotten how. The brand flares, the ice groans, and nothing rises out of the sea.', 'flag:c3_light'],
    ['fetch', 'There. See? Come on. Come home.'],
    ['', '✦ From now on every hero learns four talent trees at most: their own two and two you choose. Each carries one kind of weapon and one weight of armour. Charms suit anyone. Everything else he learned has come back to him as points. The Brand stays.'],
  ],

  // ---------- The White Road ----------
  white_road_in: [
    ['', 'The Mill Road. Last time you walked it, it was summer and full of bandits. Now it\'s white from end to end, and everyone on it has stopped where they stood.'],
    ['hero', 'Rook\'s road. Twelve years dead and I can still smell his pipe.'],
    ['fetch', 'Things have been seen on this road since the first of them went.'],
    ['hero', 'What things?'],
    ['fetch', 'Faces.'],
  ],
  camp_white_road: [
    ['', 'Under the frozen mill wheel there\'s room for a fire. {fetch} sits across from him and doesn\'t hold out a hand to it.'],
    ['hero', 'Twelve years. Tell me something. Anything.'],
    ['fetch', 'Tilly\'s eldest is apprenticed at the Ashby forge. The keep roof leaks again. Bread\'s dearer.'],
    ['hero', 'And you?'],
    ['fetch', 'Me? I\'m here, aren\'t I.'],
    ['hero', 'Your sister\'s ribbon. You\'ve always got it on your wrist.', 'flag:fetch_wren'],
    ['fetch', 'Lost it. In the snow.', 'flag:fetch_wren'],
    ['hero', 'You used to count at night. Your kindlings. Out loud. You haven\'t once.', 'flag:fetch_isolde'],
    ['fetch', 'I stopped counting. Isn\'t that good?', 'flag:fetch_isolde'],
    ['hero', 'You\'ve not eaten all day.', 'flag:fetch_bram'],
    ['fetch', 'Not hungry.', 'flag:fetch_bram'],
    ['hero', 'You\'ve been hungry every day of your life.', 'flag:fetch_bram'],
    ['', 'Something howls off in the white. Hesk doesn\'t turn her head. Once she\'d have named it, and said how far off.', 'flag:fetch_hesk'],
    ['hero', 'How old are you, Morwen?', 'flag:fetch_morwen'],
    ['fetch', 'Fifty-one.', 'flag:fetch_morwen'],
    ['hero', 'I\'ve asked you that every midsummer for twelve years and you\'ve never said.', 'flag:fetch_morwen'],
    ['fetch', 'Well. Now you know.', 'flag:fetch_morwen'],
    ['', 'Neither of them sleeps.'],
  ],
  white_road_boss: [
    ['', 'In the stockade yard a man in a red coat sits on a barrel, exactly where you left him dead twelve years ago.'],
    ['', 'Behind him, frozen side by side against the palisade: {kept:white_road}.', 'flag:kept_white_road'],
    ['hero', 'Rook.'],
    ['', 'Rook turns his head. Frost cracks off his collar. His eyes are blue all the way through.'],
    ['hush', 'Hello again, {name}. Do you like the face? You gave it to me. Everything that dies in winter comes to me in the end.'],
    ['hero', 'You. You\'re meant to be asleep.'],
    ['hush', 'I keep what I\'m given. I\'m only keeping your friends safe for you. Somebody has to.'],
    ['fetch', 'Don\'t listen to it. Get them out.'],
  ],
  white_road_out: [
    ['', 'Rook\'s face slides off the Hush like a sheet of meltwater, and there\'s nothing underneath. All along the palisade the ice starts to tick.'],
    ['hero', 'It wants fire. Hold on.'],
    ['', 'He puts the brand to the ice and pushes. It costs him. It always costs him. The ice runs, and they fall out of it into the snow.'],
    ['', '{fetch} hangs back while they thaw, and doesn\'t come near the fire.'],
    ['fetch', 'There are more. It took the others somewhere else.'],
    ['hero', 'Then we find them.'],
  ],

  // ---------- The Tower in Ice ----------
  tower_ice_in: [
    ['', 'The Hollow Tower. Ice to the top, and a lamp lit in every window.'],
    ['hero', 'Somebody\'s home.'],
    ['bram', 'I took this place apart with my hands once. I\'ll do it again.', 'has:bram&' + not('bram')],
    ['wren', 'Twelve fucking years and we\'re back at Hale\'s. I hate this tower.', 'has:wren&' + not('wren')],
    ['isolde', 'His lamps. Those are his lamps. He used to light them in that order.', 'has:isolde&' + not('isolde')],
    ['fetch', 'Up. They\'ll be at the top. Things like this always keep the best for the top.'],
  ],
  camp_tower_ice: [
    ['', 'The cell they kept Maud in. The bolt still works from the inside. {fetch} sits by the door, not the fire.'],
    ['bram', 'Has {fetch} said anything to you? About where they were when it took us?', 'has:bram&' + not('bram')],
    ['isolde', '{fetch} won\'t come near the fire. Have you noticed?', 'has:isolde&' + not('isolde')],
    ['wren', 'Is it me or is {fetch} being fucking weird?', 'has:wren&' + not('wren')],
    ['dace', 'I\'ve been robbed by people who looked at me the way {fetch} looks at you. Just saying.', 'has:dace&' + not('dace')],
    ['hero', 'Everyone\'s weird. Twelve years. Leave it.'],
    ['', 'He doesn\'t leave it. He lies awake, and every time he opens his eyes, {fetch} is already looking at him.'],
  ],
  tower_ice_boss: [
    ['', 'A man stands at the window of the Warden\'s hall with his hands behind his back. He has his own face on. Hale\'s face, the old kind one, from before the tower.'],
    ['', 'Frozen along the far wall: {kept:tower_ice}.', 'flag:kept_tower_ice'],
    ['hush', 'He gave me this one on the top stair. Do you remember? He looked so surprised.'],
    ['hush', 'I\'ve been wearing faces for twelve years, {name}. You\'d be amazed which ones.'],
    ['isolde', 'Take his face off. Take it off.', 'has:isolde&' + not('isolde')],
    ['hero', 'Gladly.'],
  ],
  tower_ice_out: [
    ['', 'Hale\'s face goes the way Rook\'s did. The lamps go out one by one, in the order he used to light them.'],
    ['', 'The brand goes to the far wall. The ice runs. The fire in him is lower after, and he can feel exactly how much lower.'],
    ['fetch', 'That\'s twice. You\'re doing so well.'],
  ],

  // ---------- The Kept Court ----------
  court_ice_in: [
    ['', 'The Hollow Court. You burned its king. Now there\'s snow on the throne and the ash has frozen where it fell.'],
    ['fetch', 'The last of them will be here. I can feel it.'],
    ['hero', 'How can you feel it?'],
    ['fetch', 'I just can. Come on.'],
  ],
  camp_court_ice: [
    ['', 'A palace kitchen with nothing in it but a hearth and a great deal of ash. Enough.'],
    ['morwen', 'I\'ve been watching {fetch}\'s breath. There isn\'t any.', 'has:morwen&' + not('morwen')],
    ['hesk', 'The dogs won\'t go near {fetch}. Dogs know.', 'has:hesk&' + not('hesk')],
    ['aldric', 'There is something wrong with our companion, {name}. I say it plainly because no one else will.', 'has:aldric&' + not('aldric')],
    ['hero', 'I know. I\'ve known since the shore.'],
    ['hero', 'If I\'m wrong, I\'ve lost them twice.'],
  ],
  court_ice_boss: [
    ['', 'On the throne sits a king made of cinders, white with frost now, sitting very still.'],
    ['', 'Kept in the ice at his feet: {kept:court_ice}.', 'flag:kept_court_ice'],
    ['hush', 'He wanted the fire. You took it off him. So in a way, {name}, this face was always going to be mine.'],
    ['hush', 'Last ones. Go on. Spend it. You\'ve come all this way.'],
  ],
  court_ice_out: [
    ['', 'Vael\'s face slides off and spatters on the steps like a dropped bucket.'],
    ['', 'He puts the brand to the ice one more time. It takes a long time. When the last of them falls out into the ash, the fire in him is a candle where there used to be a forge.'],
  ],

  thaw_bram: [
    ['bram', 'Hot. Gods, that\'s hot. {name}? You\'re off the ice.'],
    ['hero', 'You\'re welcome.'],
    ['bram', 'I was shoeing a horse. I was shoeing a horse and then I was cold.'],
    ['bram', 'My hands don\'t know anything. Thirty years with a hammer and I can feel it gone, like it was poured out of me.'],
    ['', '✦ Bram is back. Being Kept took everything beyond his own trees, Blade and Guard. The points are his to spend again. He fights with two-handed weapons in heavy armour.'],
  ],
  thaw_isolde: [
    ['isolde', 'It was so quiet. I could hear the fire counting.'],
    ['hero', 'Isolde.'],
    ['isolde', 'You came. You got up off the ice.', 'flag:c3_light'],
    ['isolde', 'Everything I knew is gone except the fire and the light. The rest was taken out like pages.'],
    ['', '✦ Isolde is back, with Fire and Light. Staves and light armour.'],
  ],
  thaw_wren: [
    ['wren', 'Fucking hell, that\'s cold. That is cold. Who did that? Point me at them.'],
    ['hero', 'Missed you.'],
    ['wren', 'Course you did.'],
    ['wren', 'Where\'s my bow? I can\'t remember how half of anything goes. Just the hunting. Just the frost.'],
    ['', '✦ Wren is back, with Hunt and Frost. Bows and medium armour.'],
  ],
  thaw_dace: [
    ['dace', 'Right. Don\'t tell me. I owed somebody money and they put me on ice.'],
    ['hero', 'Close.'],
    ['dace', 'My good knives are gone. And my hands only remember the dirty stuff now.'],
    ['', '✦ Dace is back, with Shadow and Blade. Knives and medium armour.'],
  ],
  thaw_hesk: [
    ['hesk', 'The wolves knew. They howled for a week before it took me and I didn\'t listen.'],
    ['hesk', 'Hunting and the wild. That\'s what\'s left of me. It\'s enough, mostly.'],
    ['', '✦ Hesk is back, with Wild and Hunt. Spears and medium armour.'],
  ],
  thaw_morwen: [
    ['morwen', 'Well. That was rude.'],
    ['hero', 'How long were you in there?'],
    ['morwen', 'Long enough to forget everything I didn\'t care about. Curses and cold. That\'s all a witch needs anyway.'],
    ['', '✦ Morwen is back, with Hex and Frost. Lantern staves and light armour.'],
  ],
  thaw_aldric: [
    ['aldric', 'Four hundred years in a tomb, and the cold was still worse.'],
    ['aldric', 'My oath held. My shield arm held. The rest went.'],
    ['', '✦ Aldric is back, with Oath and Guard. Sword and shield, and heavy armour.'],
  ],
  c4_unmask_burn: [
    ['', 'He puts the brand to the face. It doesn\'t scream. It laughs, and the laugh is {fetch}\'s laugh, and that\'s worse.'],
    ['hush', 'Go on. Burn it. You\'ve so little left to burn it with.'],
    ['', 'It walks out through the window into the snow, wearing {fetch}, and is gone.'],
    ['', '✦ {fetch} is gone, and can\'t fight beside him again. The Hush wears {their} face. The real one is under the ice where he sat. Where He Sat is open on the map.'],
  ],
  c4_unmask_ask: [
    ['hero', 'Where are they. Exactly.'],
    ['hush', 'Exactly where you left {them}. Under you. You sat on {fetch} from midsummer to the dead of winter and kept {them} nice and still for me.'],
    ['hush', 'Come and sit down again, {name}. It\'s quieter.'],
    ['', 'It walks out through the window into the snow, wearing {fetch}, and is gone.'],
    ['', '✦ {fetch} is gone, and can\'t fight beside him again. The Hush wears {their} face. The real one is under the ice where he sat. Where He Sat is open on the map.'],
  ],

  // ---------- Where He Sat ----------
  the_ice_in: [
    ['', 'The frozen sea. Far out there\'s a dark mark on the ice where a fire burned for twelve years.'],
    ['hero', 'I walked off it. I walked off it because it asked me to.'],
    ['bram', 'You walked off it because you thought we needed you. We did.', 'has:bram'],
    ['wren', 'And we fucking still do, so stop that.', 'has:wren'],
  ],
  camp_the_ice: [
    ['', 'A ring of stones where the midsummer sledges used to stop. Somebody left a flint. Twelve years of somebodies.'],
    ['hero', 'I looked at them every day. Every single day since midsummer. I thought it was me down there.'],
    ['isolde', 'It wanted you to.', 'has:isolde'],
    ['morwen', 'The ice shows you what you expect. That\'s its oldest trick.', 'has:morwen'],
    ['hero', 'I kissed {fetch} goodbye at midsummer. Was that {them}? Or was it already...', 'flag:fetch_love'],
    ['', 'Nobody answers that.', 'flag:fetch_love'],
  ],
  the_ice_boss: [
    ['', 'In the hollow where he sat for twelve years, something is sitting cross-legged, the way he used to. It\'s wearing {fetch}.'],
    ['hush', 'It\'s comfortable here. I see why you stayed.'],
    ['hush', 'You\'ve spent so much getting them back. There\'s hardly any fire left in you. Give me what\'s left, and I\'ll give you {fetch}. Fair?'],
    ['hero', 'You don\'t do fair. You do still.'],
    ['hush', 'Yes. Isn\'t it kind?'],
  ],
  the_ice_out: [
    ['', 'The Hush comes apart in the hollow, all at once, the way spring does. {fetch}\'s face goes last.'],
    ['', 'Under the ice, right under the hollow where he sat, there\'s someone. Eyes open. Following him.'],
  ],
  end_rescued: [
    ['', 'He lies down flat on the ice and puts the brand to it, and pushes, and keeps pushing.'],
    ['', 'It costs him more than any of the others. It costs him something he won\'t get back. The brand goes dim, and stays dim.'],
    ['', '{fetch} comes up out of the sea gasping. Alive. Warm. {Their} hands won\'t close properly, and never will again. {They} won\'t hold a weapon. {They} won\'t need to.'],
    ['hero', 'Worth it.'],
    ['', '{fetch} holds on to him with hands that don\'t close, and doesn\'t let go all the way across the ice.', 'flag:fetch_love'],
    ['', '✦ {fetch} is home, and will stay at the keep. The fire in {name} is a little less than it was, for good.'],
  ],
  end_left: [
    ['', 'He sits by the hollow a long time. Under the ice, {fetch} watches him. Kept. Not ageing. Not hurting. Not going anywhere.'],
    ['hero', 'Midsummer. Every year. Bread and news.'],
    ['', 'He gets up and walks back across the sea with the others. It\'s the hardest walk of his life, and he does it without looking back, because if he looks back he\'ll sit down again.'],
    ['', '✦ {fetch} stays Kept, under the ice. The fire in {name} is still his.'],
  ],
  chapter4_end: [
    ['', 'End of Chapter Four. Every place stays open for training, taming and treasure.'],
  ],
});

Object.assign(X.CHOICES, {
  c4_unmask: {
    lines: [
      ['', 'Everyone is back. Everyone is warm. Somebody laughs for the first time in weeks, and the sound goes round the kitchen like a bird let out.'],
      ['', '{fetch} stands at the window, not laughing.'],
      ['hero', 'That\'s all of them. Every one. We can go home.'],
      ['fetch', 'Yes. Thank you, {name}. You\'ve been so careful with it.'],
      ['hero', 'With what?'],
      ['fetch', 'The fire. Every one you thawed cost you a little. Did you feel it go? I did. It\'s so much smaller now. Small enough to hold.'],
      ['', 'The face turns round. It\'s {fetch}\'s face, and it\'s smiling, and the smile goes on a little too long. Then it slides, like meltwater down a pane.'],
      ['hush', 'I took {fetch} at midsummer, on the ice, while you sat there. You looked at {them} every day after and thought it was your own reflection.'],
      ['hero', 'You kissed me goodbye at midsummer.', 'flag:fetch_love'],
      ['hush', 'That was me. I wanted to know what it was like. It was warm.', 'flag:fetch_love'],
      ['bram', 'Get away from him.', 'has:bram&' + not('bram')],
      ['wren', 'You fucking thing. You fucking THING.', 'has:wren&' + not('wren')],
      ['hush', 'Come back to the ice, {name}. Sit down. I\'ll keep everyone. Nobody will ever go missing again.'],
    ],
    prompt: 'The Hush is wearing {fetch}.',
    choices: [
      { label: 'Burn it out of {their} face.', act: 'c4_unmask', scene: 'c4_unmask_burn' },
      { label: 'Ask where {fetch} is. Exactly.', act: 'c4_unmask', scene: 'c4_unmask_ask' },
    ],
  },
  c4_rescue: {
    lines: [
      ['', 'Far under the ice, {fetch} looks up at him. Kept since midsummer. Alive.'],
      ['isolde', 'It\'s deep. Reaching that far will take what you\'ve got left, and some you haven\'t.', 'has:isolde'],
      ['morwen', 'Thaw something that deep and it doesn\'t come back whole. {Their} hands won\'t hold a weapon again.', 'has:morwen'],
      ['', 'It\'s deep. Thawing that far down will take more of the fire than he can spare, and whatever comes up won\'t come up whole.', '!has:morwen'],
    ],
    prompt: 'What does {name} do?',
    choices: [
      { label: 'Go down after {fetch}, whatever it costs.', sub: 'He\'ll be weaker for good. {fetch} lives, but can\'t fight.', flags: { c4_rescued: true, c4_paid: true }, trust: { bram: 10, isolde: 10, wren: 10, hesk: 10, dace: 10, aldric: 10, morwen: 10 }, scene: 'end_rescued' },
      { label: 'Leave {fetch} Kept, alive and safe. Visit every midsummer.', sub: 'He keeps his strength. {fetch} stays under the ice.', flags: { c4_left: true }, scene: 'end_left' },
    ],
  },
});
if (root.LEAD_TRUST) Object.assign(root.LEAD_TRUST, { camp_tower_ice: { bram: 5, isolde: 5, wren: 5, dace: 5 }, camp_court_ice: { morwen: 5, hesk: 5, aldric: 5 }, camp_the_ice: { isolde: 5, morwen: 5 } });
})(this);
