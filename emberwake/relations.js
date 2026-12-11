// Emberwake: how a bond is pushed and turned. Spend time at camp is a choice now: keep them company (towards
// family), flirt (towards love, romance heroes only) or needle them (towards rivals). Played in order per hero
// (S.timeIx[id + '_flirt'], [id + '_needle']). TURN_SAY is what each one says when the bond turns into a kind.
// Romance lines carry a Softened version as the fourth item; everything else is one voice with tame() for swearing.
(function (root) {
'use strict';
root.FLIRT = {
  wren: [
    [['', `{name} steals her whetstone and won't give it back until she asks nicely.`], ['wren', `Nicely? Give it here, you thieving little shit, or I'll sharpen my knife on your fucking teeth.`, null, `Nicely? Give it here, you thieving little rat, or I'll sharpen my knife on your teeth.`],
      ['', `She gets it back in the end. He gets a dead arm, a kick in the shin and, while he's hopping, a quick kiss on the forehead like a mum checking for fever. She says it was an accident.`, null, `She gets it back in the end. He gets a dead arm, a kick in the shin and, while he's hopping, a quick kiss on the forehead like a mum checking for fever. She says it was an accident.`]],
    [['', `He tells her she's the best shot he's ever seen. Then he says it again, slower, and winks.`], ['wren', `Did you just wink at me? In front of Bram? You look like you've had a fucking stroke.`, null, `Did you just wink at me? In front of Bram? You look like you've got a fly in your eye.`],
      ['', `Bram asks if he's feeling all right. He isn't.`, null, `Bram asks if he's feeling all right. He isn't.`]],
    [['', `It's cold on watch, so they share a blanket. That's the only reason. Obviously.`], ['wren', `Your hands are like dead fish. Touch me with them again and I'll snap your fucking fingers off.`, null, `Your hands are like dead fish. Touch me with them again and I'll snap your fingers off.`],
      ['', `He keeps his hands to himself. Five minutes later she grabs one, shoves it in her coat pocket with hers and glares at him until dawn.`, null, `He keeps his hands to himself. Five minutes later she grabs one, shoves it in her coat pocket with hers and glares at him until dawn.`]],
  ],
  isolde: [
    [['', `{name} asks her to show him how she reads the stars. He isn't really looking at the stars.`], ['isolde', `That one is the Lamp. That one is the Plough. And that one is you, staring at me like a dog at a sausage. Look up, you gormless fucking oaf.`, null, `That one is the Lamp. That one is the Plough. And that one is you, staring at me like a dog at a sausage. Look up, you gormless oaf.`]],
    [['', `He makes her laugh until she spills her tea down her front.`], ['isolde', `Stop it. I am a scholar. I have a reputation. I have tea in my ear.`, null, `Stop it. I am a scholar. I have a reputation. I have tea in my ear.`],
      ['', `She throws the rest of the cup at him. It's still hot. He deserves it.`, null, `She throws the rest of the cup at him. It's still hot. He deserves it.`]],
    [['', `He tries to take her hand as she passes him a cup. He misjudges it and grabs the cup, her hand and most of her sleeve.`], ['isolde', `The stone glows when you're near. So does my temper. Let go of my sleeve, you clumsy shit, or I'll set fire to your eyebrows. Both of them.`, null, `The stone glows when you're near. So does my temper. Let go of my sleeve, you clumsy pillock, or I'll set fire to your eyebrows. Both of them.`]],
  ],
  hesk: [
    [['', `{name} helps her brush down the hounds and gets more hair on himself than they lose.`], ['hesk', `You look like the floor of a kennel. Hold still, you daft bastard, before the dogs claim you.`, null, `You look like the floor of a kennel. Hold still, you daft lump, before the dogs claim you.`],
      ['', `She picks it off him like she's deloused a mangy pup, and cuffs him round the ear every time he moves.`, null, `She picks it off him like she's deloused a mangy pup, and cuffs him round the ear every time he moves.`]],
    [['', `He brings her the best cut from the pot before anyone else is served.`], ['hesk', `Feeding me first. That's courting, where I come from.`, null, `Feeding me first. That's courting, where I come from.`],
      ['hesk', `It's also how you train a dog. So I'll be watching to see who's training who, you crafty shit.`, null, `It's also how you train a dog. So I'll be watching to see who's training who, you crafty git.`]],
    [['', `He asks her to teach him to track. He's hopeless at it.`], ['hesk', `You walk like a cart full of pans. Every deer in the forest has gone home to tell its mates. Fucking hopeless.`, null, `You walk like a cart full of pans. Every deer in the forest has gone home to tell its mates. Hopeless.`],
      ['hesk', `Stay close anyway. Somebody's got to stop you falling in a bog.`, null, `Stay close anyway. Somebody's got to stop you falling in a bog.`]],
  ],
  morwen: [
    [['', `{name} asks her to read his palm.`], ['morwen', `Long life line. Short temper line. And this says you'll die in a ditch, shouting at a goose. Oh, no, hang on. That's dirt.`, null, `Long life line. Short temper line. And this says you'll die in a ditch, shouting at a goose. Oh, no, hang on. That's dirt.`],
      ['morwen', `Wash your fucking hands before you give them to a witch.`, null, `Wash your hands before you give them to a witch.`]],
    [['', `He brings her a bunch of marsh marigolds, a bit squashed.`], ['morwen', `Flowers. For a witch. You're either very brave or very fucking stupid.`, null, `Flowers. For a witch. You're either very brave or very stupid.`],
      ['', `She eats one, looking him dead in the eye. He still isn't sure if it was a hex.`, null, `She eats one, looking him dead in the eye. He still isn't sure if it was a hex.`]],
    [['', `He tells her the fen smells of home now.`], ['morwen', `The fen smells of eels and bad decisions. If that's home to you, you poor bastard, it explains a lot.`, null, `The fen smells of eels and bad decisions. If that's home to you, you poor lamb, it explains a lot.`],
      ['morwen', `Careful. Say things like that and a witch might keep you. In a jar. On a high shelf.`, null, `Careful. Say things like that and a witch might keep you. In a jar. On a high shelf.`]],
  ],
};
root.NEEDLE = {
  bram: [
    [['', `{name} tells Bram his sword work looks like he's chopping logs.`], ['bram', `It's worked so far, hasn't it? Cheeky sod. Stand still and I'll show you a log.`]],
    [['', `He beats Bram at cards and makes sure the whole camp hears about it.`], ['bram', `Best of three. No. Best of five. Sit down, you smug bastard.`]],
    [['', `He calls Maud's stew "filling" in a tone that isn't a compliment.`], ['bram', `Say that to her face. Go on. I'll watch. I'll bring a chair.`]],
  ],
  wren: [
    [['', `{name} points out she missed a rabbit at twenty paces.`], ['wren', `The wind moved. Shut your fucking face.`]],
    [['', `He bets he can outshoot her. He can't, so he says she cheated.`], ['wren', `Cheated? I'll cheat you into the river, you sore-losing shit.`]],
    [['', `He tells her she snores.`], ['wren', `I do not. You fucking liar. I'm getting a witness. Bram! BRAM!`]],
  ],
  isolde: [
    [['', `{name} asks if the College taught her anything useful, or just long words.`], ['isolde', `It taught me patience. You are testing it. Loudly. With your mouth open.`]],
    [['', `He corrects her reading of an old inscription. He's wrong.`], ['isolde', `That's not what that says. That's not even a word. You've read a crack in the stone. Sit down.`]],
    [['', `He says the fire likes him better.`], ['isolde', `Then let it cook your dinner. And wash your socks. I'm done.`]],
  ],
  hesk: [
    [['', `{name} says the hounds like him more than her now.`], ['hesk', `They like anyone who drops food. You drop a lot. Don't get proud.`]],
    [['', `He calls her hut "cosy" in a way that means filthy.`], ['hesk', `It's a hut. In a forest. What did you want, curtains? Doilies?`]],
    [['', `He races her back to camp, and cheats.`], ['hesk', `Next time I set the dogs on you. Fair warning. They're faster than you and they cheat better.`]],
  ],
  dace: [
    [['', `{name} counts the spoons out loud in front of Dace.`], ['dace', `All there, are they? Shame. Wasn't me this time.`]],
    [['', `He picks Dace's pocket while Dace is in the middle of boasting.`], ['dace', `Give that back. That's mine. I stole it fair and square.`]],
    [['', `He tells Dace he'd have been caught inside a week without him.`], ['dace', `A week? Rude. Ten days, minimum.`]],
  ],
  aldric: [
    [['', `{name} asks Aldric if his armour squeaks on purpose.`], ['aldric', `It does not squeak. It sings. Quietly. Of the oil it has been denied.`]],
    [['', `He swears loudly and often, mostly to watch Aldric's jaw.`], ['aldric', `You do that to provoke me. It works. I would like it noted that I am not amused.`]],
    [['', `He asks what a hundred years by a door was really like, and grins.`], ['aldric', `Quieter than this. I am beginning to miss it.`]],
  ],
  morwen: [
    [['', `{name} tells Morwen her curses smell like boiled socks.`], ['morwen', `They're meant to. Want to smell one up close? From the inside?`]],
    [['', `He asks if the eels are her family.`], ['morwen', `Some of them. The others are better company than you, and they've got more spine.`]],
    [['', `He hides her favourite spoon.`], ['morwen', `I know where it is. I always know. Sleep lightly. Sleep with your boots on.`]],
  ],
};
// What each says as the bond turns. A love line has its Softened version second.
root.TURN_SAY = {
  bram: { kin: [`You're my brother. Whatever we've been playing at, that's what's under it.`], rival: [`Right. Gloves off. Every fight from now on, I'm counting. And I'm winning.`] },
  wren: { kin: [`Fine. You're family. Annoying family. The worst kind.`], love: [`Oh, for fuck's sake. Fine. Come here, you useless bastard. Tell Bram and I'll kill you.`, `Oh, for pity's sake. Fine. Come here, you useless pillock. Tell Bram and I'll flatten you.`], rival: [`Right. You want a fight, you've got one. Every day. Starting now.`] },
  isolde: { kin: [`Whatever this is, it's family. I'd rather have that than lose you.`], love: [`I have run every calculation and you are a terrible idea. Fuck it. Fine. Yes.`, `I have run every calculation and you are a terrible idea. Oh, hang it. Fine. Yes.`], rival: [`Then let's see which of us the fire really listens to.`] },
  hesk: { kin: [`Pack. That's what you are. Pack doesn't leave.`], love: [`Right, stray. You're mine now. Name on the kennel and everything. Run off and I'll fucking hunt you down.`, `Right, stray. You're mine now. Name on the kennel and everything. Run off and I'll hunt you down.`], rival: [`Fine. I'll hunt you for sport. You'll enjoy it.`] },
  dace: { kin: [`You're the closest thing to a brother I've had. Don't tell anyone.`], rival: [`Every pocket, every bet, every job. I'm beating you at all of it.`] },
  aldric: { kin: [`Then I name you kin, and I will stand where you cannot.`], rival: [`Then I will hold you to a higher standard than anyone. Expect it.`] },
  morwen: { kin: [`Family, then. Witches don't have many. I'll keep this one.`], love: [`I saw this in the water a year ago. Took you long enough, you slow bastard. It's in the ledger now. No refunds.`, `I saw this in the water a year ago. Took you long enough, you slowcoach. It's in the ledger now. No refunds.`], rival: [`Good. A rival keeps a witch sharp. Try to keep up.`] },
};
// Endings. When a romance ends she says so, in the two voices. left: he chose someone else ({other} is her name);
// strikes: the third time she caught him flirting; trust: it wore away. cooled / soured: her line when a turning point
// takes it from love to family or rivals (full, Softened).
root.BREAKUP = {
  wren: {
    left: [
      ['', `Wren finds him before he can find her. She's got her bow. She hasn't strung it yet, which is the nicest thing she's done all day.`, null, `Wren finds him before he can find her. She's got her bow. She hasn't strung it yet, which is the nicest thing she's done all day.`],
      ['wren', `{other}. Course it's fucking {other}. I counted every look, you know. Turns out I can't count that high.`, null, `{other}. Course it's {other}. I counted every look, you know. Turns out I can't count that high.`],
      ['hero', `Wren, I...`],
      ['wren', `Don't. Don't you dare be nice about it, you two-faced wanker. One kind word and I'll put an arrow through your foot and let you hop to her.`, null, `Don't. Don't you dare be nice about it, you two-faced weasel. One kind word and I'll put an arrow through your foot and let you hop to her.`],
      ['', `She walks off into the dark. An hour later her arrows are still hitting the same post. Someone has drawn his face on it. Badly. The nose is enormous.`, null, `She walks off into the dark. An hour later her arrows are still hitting the same post. Someone has drawn his face on it. Badly. The nose is enormous.`],
    ],
    strikes: [
      ['wren', `Three times. Three. I told you I count, you thick bastard. I warned you twice. I don't do a third warning. I do a third arrow.`, null, `Three times. Three. I told you I count, you thick plank. I warned you twice. I don't do a third warning. I do a third arrow.`],
      ['wren', `I'm not sitting by the fire watching you make eyes at anything with a pulse. You're dumped. Finished. Go and flirt with a fucking tree, see if it'll have you.`, null, `I'm not sitting by the fire watching you make eyes at anything with a pulse. You're dumped. Finished. Go and flirt with a tree, see if it'll have you.`],
      ['', `She takes her bedroll to the far side of the camp, then comes back for his blanket too, out of spite.`, null, `She takes her bedroll to the far side of the camp, then comes back for his blanket too, out of spite.`],
    ],
    trust: [
      ['wren', `I don't even know you any more. Whatever we had, you've pissed it up the wall. Well done, you prick.`, null, `I don't even know you any more. Whatever we had, you've chucked it down the well. Well done, you prat.`],
      ['', `She says it flatly, then shakes his hand like they've just sold a horse. That's the worst part.`, null, `She says it flatly, then shakes his hand like they've just sold a horse. That's the worst part.`],
    ],
    cooled: [`Fine. Family. I'll be your bloody sister. I'll still punch you, mind. Sisters punch harder.`, `Fine. Family. I'll be your sister. I'll still punch you, mind. Sisters punch harder.`],
    soured: [`You want a fight? After all that? Fine. Every fucking day, you bastard, and I'm keeping score.`, `You want a fight? After all that? Fine. Every single day, you rotter, and I'm keeping score.`],
  },
  isolde: {
    left: [
      ['', `Isolde is by the lamp with a book open. She hasn't turned a page in an hour. The book is upside down.`, null, `Isolde is by the lamp with a book open. She hasn't turned a page in an hour. The book is upside down.`],
      ['isolde', `{other}. I suppose I should have seen it. I see everything else. I once spotted a forged seal from across a hall, and I didn't spot you being a complete and utter shit.`, null, `{other}. I suppose I should have seen it. I see everything else. I once spotted a forged seal from across a hall, and I didn't spot you being a complete and utter toad.`],
      ['isolde', `The fire still pulls towards you. Half of me is tied to you whether I like it or not. I have never hated half of myself so precisely.`, null, `The fire still pulls towards you. Half of me is tied to you whether I like it or not. I have never hated half of myself so precisely.`],
      ['hero', `I never meant to hurt you.`],
      ['isolde', `No. You never mean anything. That's your whole problem. Go to her. Take your face with you. Fuck off, {name}.`, null, `No. You never mean anything. That's your whole problem. Go to her. Take your face with you. Goodnight, {name}.`],
    ],
    strikes: [
      ['isolde', `I am not a fool, {name}. Three times. I gave you the benefit of every doubt I had, and you spent them like a drunk at a fair.`, null, `I am not a fool, {name}. Three times. I gave you the benefit of every doubt I had, and you spent them like a drunk at a fair.`],
      ['isolde', `I spent years being lied to by a man I loved. I am not doing it again for a man who can't spell "loyal". You're a lying bastard, and I'm done.`, null, `I spent years being lied to by a man I loved. I am not doing it again for a man who can't spell "loyal". You're a lying weasel, and I'm done.`],
    ],
    trust: [
      ['isolde', `Something's gone between us. I keep reaching for it and finding nothing there. Rather like your conversation.`, null, `Something's gone between us. I keep reaching for it and finding nothing there. Rather like your conversation.`],
    ],
    cooled: [`Family. Yes. That's sensible. I'm very good at sensible. I'll be fine. I'll be absolutely fucking fine.`, `Family. Yes. That's sensible. I'm very good at sensible. I'll be fine. I'll be absolutely, perfectly fine.`],
    soured: [`Then let's be honest for once. I'm furious with you, I'm tired of hiding it, and I will win every argument we have until you die, you insufferable shit.`, `Then let's be honest for once. I'm furious with you, I'm tired of hiding it, and I will win every argument we have until you die, you insufferable prat.`],
  },
  hesk: {
    left: [
      ['', `Hesk is out with the hounds, past the edge of the firelight, where he has to go and find her. The hounds growl at him. All of them. On purpose.`, null, `Hesk is out with the hounds, past the edge of the firelight, where he has to go and find her. The hounds growl at him. All of them. On purpose.`],
      ['hesk', `{other}. Wolves pick once. Turns out you're no wolf. You're a fucking stray that goes home with anyone who rattles a bowl.`, null, `{other}. Wolves pick once. Turns out you're no wolf. You're a stray that goes home with anyone who rattles a bowl.`],
      ['hesk', `Don't stand there looking sorry. Get back to the fire before I set the dogs on you. I'll count to three. I'm not going to count to three.`, null, `Don't stand there looking sorry. Get back to the fire before I set the dogs on you. I'll count to three. I'm not going to count to three.`],
      ['', `She doesn't come in that night. The hounds sleep in a ring around her, and in the morning the big grey one pisses in his boots.`, null, `She doesn't come in that night. The hounds sleep in a ring around her, and in the morning the big grey one does something unforgivable in his boots.`],
    ],
    strikes: [
      ['hesk', `Third time, stray. A dog that keeps wandering, you stop leaving the gate open. You leave it out for the fucking wolves.`, null, `Third time, stray. A dog that keeps wandering, you stop leaving the gate open. You leave it out for the wolves.`],
    ],
    trust: [
      ['hesk', `You've gone wrong somewhere. I don't know where. You've gone shifty, like a fox round a henhouse. Piss off.`, null, `You've gone wrong somewhere. I don't know where. You've gone shifty, like a fox round a henhouse. Clear off.`],
    ],
    cooled: [`Pack, then. Fine. Pack's not nothing. Pack still gets bitten when it's being a prick.`, `Pack, then. Fine. Pack's not nothing. Pack still gets bitten when it's being a pillock.`],
    soured: [`Right. Then I'll stop going easy on you. You never fucking deserved it anyway.`, `Right. Then I'll stop going easy on you. You never deserved it anyway.`],
  },
  morwen: {
    left: [
      ['', `Morwen is stirring something over a small green fire. She doesn't look up when he comes. The pot hisses his name.`, null, `Morwen is stirring something over a small green fire. She doesn't look up when he comes. The pot hisses his name.`],
      ['morwen', `{other}. I saw it in the water a week ago. I told myself the water was wrong. First time I've ever lied to myself, and I did it for a shit like you.`, null, `{other}. I saw it in the water a week ago. I told myself the water was wrong. First time I've ever lied to myself, and I did it for a worm like you.`],
      ['morwen', `Don't worry. I'm not going to curse you. I've put it in the ledger instead. The interest is terrible. Sleep well, you faithless bastard.`, null, `Don't worry. I'm not going to curse you. I've put it in the ledger instead. The interest is terrible. Sleep well, you faithless toad.`],
      ['', `She tips the pot into the fire. It goes up blue and smells of violets, then of his socks, then of nothing at all.`, null, `She tips the pot into the fire. It goes up blue and smells of violets, then of his socks, then of nothing at all.`],
    ],
    strikes: [
      ['morwen', `Three. I keep a ledger, remember? You've run out of fucking credit, {name}. The bailiffs are toads, and they bite.`, null, `Three. I keep a ledger, remember? You've run out of credit, {name}. The bailiffs are toads, and they bite.`],
    ],
    trust: [
      ['morwen', `The water stopped showing your hand in mine. Even the water's sick of you. Take your miserable face and piss off.`, null, `The water stopped showing your hand in mine. Even the water's sick of you. Take your miserable face and go.`],
    ],
    cooled: [`Family. Witches don't get many. I'll take it, and I'll sulk, and I'll hex your porridge once a month for the rest of your fucking life.`, `Family. Witches don't get many. I'll take it, and I'll sulk, and I'll hex your porridge once a month for the rest of your life.`],
    soured: [`Oh, good. Rivals. I'm much better at being your enemy. Less practice needed, and I can finally use the big curses, you two-faced bastard.`, `Oh, good. Rivals. I'm much better at being your enemy. Less practice needed, and I can finally use the big curses, you two-faced weasel.`],
  },
};
// Winning her back, from camp once it's over: open, then yes (another chance: needs trust 60 and spark 5),
// friends (family instead) or no (he leaves it).
root.WINBACK = {
  wren: {
    open: [['', `Wren is on the roof again. She sees him coming up the ladder and doesn't kick it over. That's something.`], ['wren', `What the fuck do you want, {name}? Quick. My foot's getting twitchy.`, null, `What do you want, {name}? Quick. My foot's getting twitchy.`]],
    yes: [['hero', `You. It was always you. I was a fool.`], ['wren', `You were. A massive fucking fool. They'll sing songs about how thick you were.`, null, `You were. A massive great fool. They'll sing songs about how thick you were.`],
      ['', `She grabs him by the collar, pulls him close and flicks him hard on the nose.`, null, `She grabs him by the collar, pulls him close and flicks him hard on the nose.`],
      ['wren', `Last chance. You're carrying my quiver for a month, you're on latrine duty till spring, and I'm counting, you bastard.`, null, `Last chance. You're carrying my quiver for a month, you're on latrine duty till spring, and I'm counting, you pillock.`]],
    friends: [['wren', `Friends. Yeah. Fine. Friends still get punched, mind, you daft shit. Hold still.`, null, `Friends. Yeah. Fine. Friends still get punched, mind, you daft git. Hold still.`], ['', `She punches his arm, not quite as hard as usual.`]],
    no: [['wren', `Right. Then piss off down that ladder before I help you down it. Head first.`, null, `Right. Then get down that ladder before I help you down it. Head first.`]],
  },
  isolde: {
    open: [['', `Isolde lets him sit with her by the lamp. She closes her book first, which she never does, and keeps a finger in it, which she always does.`], ['isolde', `You came to say something. You've been carrying it round all day like a cat with a dead bird. Go on.`, null, `You came to say something. You've been carrying it round all day like a cat with a dead bird. Go on.`]],
    yes: [['hero', `I want to try again. If you'll let me.`], ['isolde', `I've spent far too long being sensible about you. Sensible me thinks you're a fucking disaster. Sensible me has been outvoted.`, null, `I've spent far too long being sensible about you. Sensible me thinks you're a walking disaster. Sensible me has been outvoted.`],
      ['', `She kisses him on the cheek, very quickly, the way you'd seal a contract. Then she hands him her conditions. Two pages. Both sides.`, null, `She kisses him on the cheek, very quickly, the way you'd seal a contract. Then she hands him her conditions. Two pages. Both sides.`]],
    friends: [['isolde', `Friends. Yes. I'd like that more than I can say. And less. Mostly less. Pass the salt.`, null, `Friends. Yes. I'd like that more than I can say. And less. Mostly less. Pass the salt.`]],
    no: [['isolde', `Then I'll get back to my book. It has a better plot than you. Goodnight, {name}.`, null, `Then I'll get back to my book. It has a better plot than you. Goodnight, {name}.`]],
  },
  hesk: {
    open: [['', `Hesk lets him sit among the hounds. The big grey one puts its head on his knee, the traitor.`], ['hesk', `Well? Spit it out before the dogs decide for me. They're leaning towards biting.`, null, `Well? Spit it out before the dogs decide for me. They're leaning towards biting.`]],
    yes: [['hero', `I wandered. I'm done wandering. I want to come home.`], ['hesk', `Strays always fucking say that.`, null, `Strays always say that.`],
      ['hesk', `Come here, then. Last time I open the gate. Wander again and I'll have your guts for a dog lead. And you're in the kennel for a month.`, null, `Come here, then. Last time I open the gate. Wander again and I'll have your guts for a dog lead. And you're in the kennel for a month.`]],
    friends: [['hesk', `Pack, then. Pack's good. Pack still eats last, mind. You're on scraps.`, null, `Pack, then. Pack's good. Pack still eats last, mind. You're on scraps.`]],
    no: [['hesk', `Then piss off. The dogs'll miss you. I won't.`, null, `Then clear off. The dogs'll miss you. I won't.`]],
  },
  morwen: {
    open: [['', `Morwen has set a second cup by the green fire before he gets there. She doesn't explain how she knew.`], ['morwen', `Sit. You've come to grovel, I expect. Go on, I've been looking forward to it. Lower. Lower than that.`, null, `Sit. You've come to grovel, I expect. Go on, I've been looking forward to it. Lower. Lower than that.`]],
    yes: [['hero', `I was wrong. I want you. If the water will still have me.`],
      ['morwen', `The water's been showing your hand in mine again for three nights. I was waiting for you to catch up, you slow bastard.`, null, `The water's been showing your hand in mine again for three nights. I was waiting for you to catch up, you slow lummox.`],
      ['', `She takes his hand across the fire. With the other she writes in the ledger for a very long time. He asks how much he owes. She just laughs.`, null, `She takes his hand across the fire. With the other she writes in the ledger for a very long time. He asks how much he owes. She just laughs.`]],
    friends: [['morwen', `Friends. With a witch. Bold of you. All right. You still owe me.`, null, `Friends. With a witch. Bold of you. All right. You still owe me.`]],
    no: [['morwen', `Then drink your tea and go. It's not poisoned. Probably.`, null, `Then drink your tea and go. It's not poisoned. Probably.`]],
  },
};
})(this);
