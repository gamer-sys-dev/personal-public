// Emberwake: how a bond is pushed and turned. Spend time at camp is a choice now: keep them company (towards
// family), flirt (towards love, romance heroes only) or needle them (towards rivals). Played in order per hero
// (S.timeIx[id + '_flirt'], [id + '_needle']). TURN_SAY is what each one says when the bond turns into a kind.
// Romance lines carry a Softened version as the fourth item; everything else is one voice with tame() for swearing.
(function (root) {
'use strict';
root.FLIRT = {
  wren: [
    [['', `{name} steals her whetstone and won't give it back until she asks nicely.`], ['wren', `Nicely? I'll show you nicely, you thieving sod.`, null, `Give it back. Please. There, I said it. Now come here and give it back properly.`],
      ['', `She gets it back in the end. It takes a while.`, null, `She gets it back in the end. Neither of them hurries.`]],
    [['', `He tells her she's the best shot he's ever seen. Then he says it again, slower.`], ['wren', `Are you flirting with me? Badly? By the fire, in front of Bram?`, null, `Say it again. Slower. I want to be sure I heard it right.`]],
    [['', `They share a blanket on watch, because it's cold. That's the only reason. Obviously.`], ['wren', `Your hands are freezing. Give them here. Don't read anything into it.`, null, `Your hands are cold. Here. Don't say anything, you'll spoil it.`]],
  ],
  isolde: [
    [['', `{name} asks her to show him how she reads the stars. He isn't really looking at the stars.`], ['isolde', `You're not looking at the sky, are you.`, null, `You're not looking at the sky. I can feel where you're looking. It's very warm.`]],
    [['', `He makes her laugh until she spills her tea.`], ['isolde', `Stop it. I'm a scholar. I have a reputation.`, null, `Stop. I haven't laughed like that in years. Don't stop.`]],
    [['', `Their hands brush passing a cup. Neither of them moves away first.`], ['isolde', `The stone does that when you're near. So does my pulse, apparently.`, null, `Something in me goes bright when you're near. I'd stopped believing it could.`]],
  ],
  hesk: [
    [['', `{name} helps her brush down the hounds and gets more hair on himself than they lose.`], ['hesk', `You look like a wolf's bed. Hold still.`, null, `Hold still. Let me. You've got half a hound on your collar.`],
      ['', `She picks it off him piece by piece, slower than she needs to.`]],
    [['', `He brings her the best cut from the pot before anyone else is served.`], ['hesk', `Feeding me first. That's courting, where I come from. You know that?`, null, `Where I come from, that means something. I think you know that.`]],
    [['', `He asks her to teach him to track. He's hopeless at it, and stays close anyway.`], ['hesk', `You walk like a cart. I like it. Means I always know where you are.`, null, `You walk like a cart. I find I don't mind. I always know where you are.`]],
  ],
  morwen: [
    [['', `{name} asks her to read his palm. She takes far longer than any reading needs.`], ['morwen', `Long life line. Terrible taste in company. You're blushing.`, null, `A long line. And a warm hand. I'll keep hold of it a while, for accuracy.`]],
    [['', `He brings her a bunch of marsh marigolds, a bit squashed.`], ['morwen', `Flowers. For a witch. You're either very brave or very stupid.`, null, `No one has brought me flowers in thirty years. I don't know what to do with my hands.`]],
    [['', `He tells her the fen smells of home now. She says nothing for a long time.`], ['morwen', `Careful. Say things like that and a witch might keep you.`, null, `Careful. A witch could hear that and decide to keep you.`]],
  ],
};
root.NEEDLE = {
  bram: [
    [['', `{name} tells Bram his sword work looks like he's chopping logs.`], ['bram', `It's worked so far, hasn't it? Cheeky sod.`]],
    [['', `He beats Bram at cards and makes sure the whole camp hears about it.`], ['bram', `Best of three. No. Best of five. Sit down.`]],
    [['', `He calls Maud's stew "filling" in a tone that isn't a compliment.`], ['bram', `Say that to her face. Go on. I'll watch.`]],
  ],
  wren: [
    [['', `{name} points out she missed a rabbit at twenty paces.`], ['wren', `The wind moved. Shut your face.`]],
    [['', `He bets he can outshoot her. He can't, so he says she cheated.`], ['wren', `Cheated? I'll cheat you into the river.`]],
    [['', `He tells her she snores.`], ['wren', `I do not. You fucking liar. I'm getting a witness.`]],
  ],
  isolde: [
    [['', `{name} asks if the College taught her anything useful, or just long words.`], ['isolde', `It taught me patience. You're testing it.`]],
    [['', `He corrects her reading of an old inscription. He's wrong.`], ['isolde', `That's not what that says. That's not even a word. Sit down.`]],
    [['', `He says the fire likes him better.`], ['isolde', `Then let it cook your dinner. I'm done.`]],
  ],
  hesk: [
    [['', `{name} says the hounds like him more than her now.`], ['hesk', `They like anyone who drops food. Don't get proud.`]],
    [['', `He calls her hut "cosy" in a way that means filthy.`], ['hesk', `It's a hut. In a forest. What did you want, curtains?`]],
    [['', `He races her back to camp, and cheats.`], ['hesk', `Next time I set the dogs on you. Fair warning.`]],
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
    [['', `{name} tells Morwen her curses smell like boiled socks.`], ['morwen', `They're meant to. Want to smell one up close?`]],
    [['', `He asks if the eels are her family.`], ['morwen', `Some of them. The others are better company than you.`]],
    [['', `He hides her favourite spoon.`], ['morwen', `I know where it is. I always know. Sleep lightly.`]],
  ],
};
// What each says as the bond turns. A love line has its Softened version second.
root.TURN_SAY = {
  bram: { kin: [`You're my brother. Whatever we've been playing at, that's what's under it.`], rival: [`Right. Gloves off. Every fight from now on, I'm counting. And I'm winning.`] },
  wren: { kin: [`Fine. You're family. Annoying family. The worst kind.`], love: [`Shut up. Just shut up and come here.`, `Don't say anything. Just stay.`], rival: [`Right. You want a fight, you've got one. Every day. Starting now.`] },
  isolde: { kin: [`Whatever this is, it's family. I'd rather have that than lose you.`], love: [`I've spent long enough pretending I don't want this.`, `I have been afraid of this for so long. I'm tired of being afraid.`], rival: [`Then let's see which of us the fire really listens to.`] },
  hesk: { kin: [`Pack. That's what you are. Pack doesn't leave.`], love: [`Come here, stray. I'm done waiting.`, `I'm done waiting. Come here, and stay.`], rival: [`Fine. I'll hunt you for sport. You'll enjoy it.`] },
  dace: { kin: [`You're the closest thing to a brother I've had. Don't tell anyone.`], rival: [`Every pocket, every bet, every job. I'm beating you at all of it.`] },
  aldric: { kin: [`Then I name you kin, and I will stand where you cannot.`], rival: [`Then I will hold you to a higher standard than anyone. Expect it.`] },
  morwen: { kin: [`Family, then. Witches don't have many. I'll keep this one.`], love: [`I saw this in the water a year ago. Took you long enough.`, `I saw this in the water a long time ago. I waited. I'm glad I did.`], rival: [`Good. A rival keeps a witch sharp. Try to keep up.`] },
};
// Endings. When a romance ends she says so, in the two voices. left: he chose someone else ({other} is her name);
// strikes: the third time she caught him flirting; trust: it wore away. cooled / soured: her line when a turning point
// takes it from love to family or rivals (full, Softened).
root.BREAKUP = {
  wren: {
    left: [
      ['', `Wren finds him before he can find her. She's been crying, and she'd kill anyone who said so.`, null, `Wren is waiting for him by the gate, very still, the way she stands when she's aiming.`],
      ['wren', `{other}. Course it's fucking {other}. I counted every look, you know. I just didn't think I'd lose count.`, null, `{other}. I think I knew before you did. I watched it happen and told myself I was imagining it.`],
      ['hero', `Wren, I...`],
      ['wren', `Don't. Don't you dare be kind about it. Just let me be angry for a bit.`, null, `Don't be gentle with me. I can't bear it from you. Not tonight.`],
      ['', `She walks off into the dark. An hour later her arrows are still hitting the same post, over and over.`, null, `She walks away without hurrying. Out past the fire she starts to cry, very quietly, and doesn't stop for a long time.`],
    ],
    strikes: [
      ['wren', `Three times. I told you I count. I warned you. Twice.`, null, `That is three times. I told you once that I count. I wish I didn't.`],
      ['wren', `I'm not doing this, {name}. I'm not sitting by the fire watching you look at someone else. I've had enough of being the one left watching.`, null, `I won't spend my life watching you look elsewhere. I love you too much to do it, and not enough to bear it.`],
      ['', `She takes her bedroll to the far side of the camp. It's the longest twenty yards in the world.`],
    ],
    trust: [
      ['wren', `I don't even know you any more. Whatever we had, you've pissed it away.`, null, `I don't recognise you any more. Whatever we were, it's gone somewhere I can't follow.`],
      ['', `She says it flatly, without any heat. That's the worst part.`, null, `She says it softly, as if to someone already gone. That is the worst part.`],
    ],
    cooled: [`Fine. Family. I'll be your bloody family. Just don't expect me to like it for a while.`, `Family, then. I'll learn to be glad of it. Give me time.`],
    soured: [`You want a fight? After all that? Fine. You've got one. Every fucking day.`, `So that is what we are now. Very well. I was always better at fighting you than losing you.`],
  },
  isolde: {
    left: [
      ['', `Isolde is by the lamp with a book open. She hasn't turned a page in an hour.`, null, `Isolde sits by the lamp with a book open in her lap. She hasn't turned a page since sunset.`],
      ['isolde', `{other}. I suppose I should have seen it. I see everything else. I just didn't want to look.`, null, `{other}. I am not surprised. I am only... I had let myself think there would be time.`],
      ['isolde', `The fire still pulls towards you. That's the cruel part. Half of me is tied to you whether I like it or not.`, null, `The fire still turns towards you when you come in. It does not know. I shall have to teach it.`],
      ['hero', `I never meant to hurt you.`],
      ['isolde', `No. You never do. That's what makes it so hard to hate you. Go on. Go to her.`, null, `I know. Go to her, {name}. I would rather you were happy somewhere else than unhappy here with me.`],
    ],
    strikes: [
      ['isolde', `I'm not a fool, {name}. Three times. I gave you the benefit of every doubt I had.`, null, `I gave you every kindness I could think of, three times over. I have none left to give.`],
      ['isolde', `I spent years being lied to by a man I loved. I won't do it again. Not even for you.`, null, `I was lied to once by someone I loved, for years. I promised myself I would never stand still for it again. Not even for you.`],
    ],
    trust: [
      ['isolde', `Something's gone between us. I keep reaching for it and my hand closes on nothing.`, null, `Something has gone out between us, like a lamp at the end of its oil. I keep reaching for it in the dark.`],
    ],
    cooled: [`Family. Yes. That's... sensible. I'm very good at sensible. I'll be fine.`, `Then we shall be family. It is not nothing. I will hold on to it.`],
    soured: [`Then let's be honest for once. I'm furious with you, and I'm tired of hiding it.`, `Then let us stop pretending to be gentle with each other. It was always the hardest part.`],
  },
  hesk: {
    left: [
      ['', `Hesk is out with the hounds, past the edge of the firelight, where he has to go and find her.`, null, `Hesk has gone out among the hounds, beyond the firelight. The dogs move aside to let him through.`],
      ['hesk', `{other}. Wolves pick once. I keep forgetting people don't.`, null, `{other}. A wolf chooses once. I had forgotten that people are not wolves.`],
      ['hesk', `Don't stand there looking sorry. I can smell it on you. Go back to the fire. I'll come in when I'm ready.`, null, `You don't have to say it. I can smell sorrow on you. Go back to the fire. I'll come in when I can.`],
      ['', `She doesn't come in that night. The hounds sleep in a ring around her.`],
    ],
    strikes: [
      ['hesk', `Third time, stray. A dog that keeps wandering, you stop leaving the gate open.`, null, `Three times. A hound that keeps straying, you stop calling it home. It breaks your heart to do it, but you do.`],
    ],
    trust: [
      ['hesk', `You've gone wrong somewhere. I don't know where. I just know you don't smell like mine any more.`, null, `You don't smell of home to me any more. I don't know when that happened.`],
    ],
    cooled: [`Pack, then. Fine. Pack's not nothing. Pack's everything, where I come from.`, `Pack, then. Where I come from, that is the oldest kind of love. I'll keep it.`],
    soured: [`Right. Then I'll stop being gentle with you. You never deserved it anyway.`, `Then I'll stop being gentle with you. It was costing me more than you knew.`],
  },
  morwen: {
    left: [
      ['', `Morwen is stirring something over a small green fire. She doesn't look up when he comes.`, null, `Morwen sits by a small green fire, stirring something slowly. She knows he is there. She does not look up.`],
      ['morwen', `{other}. I saw it in the water a week ago. I told myself the water was wrong. First time I ever lied to myself.`, null, `{other}. The water showed me a week ago. I told it it was mistaken. I have never argued with the water before.`],
      ['morwen', `Don't worry. I'm not going to curse you. I thought about it. I've thought about very little else.`, null, `I am not going to curse you. I thought of it, and found I couldn't. That frightened me more than anything.`],
      ['', `She tips whatever was in the pot into the fire. It goes up blue and smells of violets, and then of nothing at all.`],
    ],
    strikes: [
      ['morwen', `Three. I keep a ledger, remember? You've run out of credit, {name}.`, null, `Three. I keep a ledger. For the first time, I wish I didn't.`],
    ],
    trust: [
      ['morwen', `The water stopped showing your hand in mine. I should have known before it did.`, null, `The water no longer shows my hand in yours. I keep looking anyway.`],
    ],
    cooled: [`Family. Witches don't get many. I'll take it, and sulk about the rest.`, `Family, then. It's more than most witches are given. I will be grateful, eventually.`],
    soured: [`Oh, good. Rivals. I'm much better at being your enemy. Far less practice needed.`, `Then I shall be your rival. It is easier than loving you was, and I am tired.`],
  },
};
// Winning her back, from camp once it's over: open, then yes (another chance: needs trust 60 and spark 5),
// friends (family instead) or no (he leaves it).
root.WINBACK = {
  wren: {
    open: [['', `Wren is on the roof again. She sees him coming up the ladder and doesn't tell him to go away. That's something.`], ['wren', `What do you want, {name}?`, null, `What is it, {name}? Say it plainly. I can't do riddles tonight.`]],
    yes: [['hero', `You. It was always you. I was a fool.`], ['wren', `You were. A massive fucking fool.`, null, `You were. You were such a fool.`],
      ['', `She grabs him by the collar, and doesn't let go.`, null, `She looks at him a long time, then reaches for his hand, as if she isn't sure it's still allowed.`],
      ['wren', `Last chance. I mean it. I'm counting.`, null, `This is the last time I let you in this far. Please don't make me regret it.`]],
    friends: [['wren', `Friends. Yeah. I can do that. Probably.`], ['', `She punches his arm, not quite as hard as usual.`]],
    no: [['wren', `Right. Then piss off and let me watch the road.`, null, `Then go, please. I'd rather watch the road alone.`]],
  },
  isolde: {
    open: [['', `Isolde lets him sit with her by the lamp. She closes her book first, which she never does.`], ['isolde', `You came to say something. You've been carrying it all day. I can tell.`, null, `You have something to say. You have carried it all day. I felt it every time you passed.`]],
    yes: [['hero', `I want to try again. If you'll let me.`], ['isolde', `I've spent far too long being sensible about you.`, null, `I have been sensible for so long. I don't want to be sensible any more.`],
      ['', `She leans in and kisses him, carefully, as if checking the fire is still there. It is.`, null, `She rests her forehead against his. Between them, very faintly, the fire wakes and turns towards them both.`]],
    friends: [['isolde', `Friends. Yes. I'd like that more than I can say. And less.`, null, `Friends. Yes. I would like that more than I can say. And less.`]],
    no: [['isolde', `Then I'll get back to my book. Goodnight, {name}.`, null, `Then goodnight, {name}. I'll be here if you change your mind. I always am.`]],
  },
  hesk: {
    open: [['', `Hesk lets him sit among the hounds. The big grey one puts its head on his knee, the traitor.`], ['hesk', `Well? Say it before the dogs decide for me.`, null, `You've come to say something. The dogs already know what. I'd like to hear it from you.`]],
    yes: [['hero', `I wandered. I'm done wandering. I want to come home.`], ['hesk', `Strays always say that.`],
      ['hesk', `Come here, then. Last time I open the gate.`, null, `Come here, then. I'll leave the gate open one more time. Only once more.`]],
    friends: [['hesk', `Pack, then. Pack's good. I'll take pack.`]],
    no: [['hesk', `Then go on. The dogs'll miss you. Don't tell them I said so.`]],
  },
  morwen: {
    open: [['', `Morwen has set a second cup by the green fire before he gets there. She doesn't explain how she knew.`], ['morwen', `Sit. You've come to grovel, I expect. Go on, I've been looking forward to it.`, null, `Sit down. You've come to ask me something. I already know what. I'd like to hear you say it.`]],
    yes: [['hero', `I was wrong. I want you. If the water will still have me.`],
      ['morwen', `The water's been showing your hand in mine again for three nights. I was hoping you'd catch up.`, null, `The water has shown your hand in mine for three nights now. I have been waiting for you to see it too.`],
      ['', `She takes his hand across the fire and doesn't let it go.`]],
    friends: [['morwen', `Friends. With a witch. Bold of you. All right.`]],
    no: [['morwen', `Then drink your tea and go. It's not poisoned. Probably.`]],
  },
};
})(this);
