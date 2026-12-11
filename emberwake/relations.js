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
})(this);
