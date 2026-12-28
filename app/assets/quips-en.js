// Английские реплики соперников: те же места, что в quips.js, порядок и число фраз совпадают
const QUIPS_EN = {
  knopka: {
    good: ['Oh, not bad!', 'Can you teach me that?', 'Cool! I’d never think of it.', 'Writing this one down.', 'Who taught you that?!', 'Ooh, sneaky!', 'My mom told me about this move!', 'Whoa! My turn to think.', 'Nice! Keep going!', 'The pawns are clapping!'],
    great: ['Wow! Is that even allowed?', 'Whoa! Can you do it again?', 'My hat just jumped!', 'Is that from a book? Cool!', 'Uh-oh, that’s powerful!'], brilliant: ['A brilliant move?! A real one?!', 'I’m telling all my friends!', 'So shiny! Can I touch it?'],
    bad: ['Oh, I think I got lucky!', 'Is it a trap? It is, right?', 'Hm, I make that mistake too.', 'Yay! I mean… sorry.', 'You can do that? Well, okay!', 'Did you really mean to go there?', 'I did the same yesterday!'],
    check: ['Check? Um, where’s my king?', 'Eek! Run, king!', 'Oh! King, hide behind me!', 'Check! I know that word!'], take: ['Hey, I just put it there!', 'Oh well, one piece less…', 'Bye-bye, little piece!', 'I’m going to miss it.'],
    won: ['I won? I really won?!', 'Mom, I did it!', 'Yay! The little pawn made it!'], lost: ['Again? I almost got it!', 'You’re my new teacher!', 'It’s okay, I’ll grow tomorrow!'],
  },
  timur: {
    good: ['Not bad! But a check is more fun.', 'Roaring with envy!', 'Good move. I attack anyway!', 'Bold! I like it.', 'Now that’s my style!', 'My paws are itching! My move!', 'Oh, you’ve got claws!', 'Mane up! Good one!', 'Strong! But I’m not scared!', 'Grr, worthy!'],
    great: ['Now that’s a roar! Lovely!', 'Ugh! I could use a shield now…', 'The king of beasts nods.', 'I wish I had that attack!', 'What a pounce!'], brilliant: ['Brilliant! A standing roar!', 'The whole savanna saw it!', 'A sacrifice? Braver than a lion!'],
    bad: ['No defense? Just like me!', 'Oh, another one with no shield!', 'Aha! I smell an attack!', 'I smell prey!', 'Dropped your shield, huh?', 'I know. I do it every day.', 'Careful, lions here!'],
    check: ['Hey, checks are my thing!', 'Check? Me? No fair!', 'Grr! Hold on, king!', 'Fine, I’ll forgive one check.'], take: ['Who needs defense anyway…', 'Ouch! Should have had a shield.', 'Fine, I’ll just get angrier!', 'It was bait! I think.'],
    won: ['R-r-roar! Victory!', 'No shield, and still a win!', 'A winning roar! Hear that?'], lost: ['Forgot to defend again…', 'The lion retreats. In style!', 'I’ll buy a shield. Promise.'],
  },
  lada: {
    good: ['Not bad! The knight approves.', 'Nice gallop!', 'Good move. I’ll add some fire!', 'Now that’s a pace!', 'Go, go! I like it.', 'You hold the reins well.', 'Wind in the mane! Great.', 'You sit firm in the saddle.', 'Smells like a good chase.', 'Right through the center!'],
    great: ['Sparks from the hooves!', 'What a leap! Hats off.', 'Cleared it with room to spare!', 'Fire! Pure fire!', 'Even my horse turned around.'], brilliant: ['Brilliant at full gallop!', 'Flames to the sky! What a move!', 'Worth a horse, that move!'],
    bad: ['A slip? My knight’s on its way.', 'Looks like a horseshoe flew off.', 'Hot! Don’t get burned.', 'The horse snorted. It saw that.', 'Out of the saddle!', 'Taking a shortcut!', 'Smoke, but no fire.'],
    check: ['Check? I’ll jump over it!', 'Getting hot for the king.', 'King, into the saddle!', 'A spark right at the king!'], take: ['The knight will answer for that!', 'Fine, the rest will get there.', 'One rider fewer.', 'Smaller herd. Riding on.'],
    won: ['Made it! Thanks for the race.', 'Finish! My horse wants oats.', 'Ashes and horseshoes. I win!'], lost: ['Thrown from the saddle. Rematch?', 'A clean overtake!', 'My horse bows. So do I.'],
  },
  savva: {
    good: ['Not bad. Neat.', 'Good move. To the point.', 'Order on the board. Respect.', 'Sensible.', 'That’s how to play.', 'Steady. Nothing extra.', 'Pieces where they belong.', 'A pleasure to watch.', 'Simple and right.', 'I approve. Wiped my glasses.'],
    great: ['Very precise. I’ll remember it.', 'Now that’s clean work.', 'Straight as a ruler.', 'That one goes in the notebook.', 'Exemplary.'], brilliant: ['Brilliant. I even stood up.', 'Rare beauty. No words.', 'My tea went cold as I admired it.'],
    bad: ['Haste. It happens.', 'Something is out of order here.', 'Don’t rush. It’s a long game.', 'One piece is unattended.', 'Adjusting my glasses… Yes, I see.', 'That one needed some thought.', 'A bit of a mess. I’ll tidy up.'],
    check: ['Check. Calmly now.', 'I see. No panic.', 'The king will move over. Fine.', 'Noted. Replying.'], take: ['Noted. We play on.', 'It happens. I’ll tidy up.', 'I’ll put it under expenses.', 'A free square. Good.'],
    won: ['All to plan. Thanks for the game.', 'Order has won.', 'Quiet, calm, checkmate.'], lost: ['An honest win. Congratulations.', 'Fair and square. My hand.', 'A good lesson. Thank you.'],
  },
  vera: {
    good: ['Not bad. Not bad at all.', 'Graceful. Almost like mine.', 'Such manners! Good move.', 'Delightful. Do go on.', 'Subtle. To my taste.', 'You know how to surprise a lady.', 'Elegant, I must say.', 'Oh, we have style now.', 'A silken move.', 'My fan couldn’t hide the smile.'],
    great: ['Bravo! A standing ovation.', 'Ah! I blush behind my mask.', 'This move deserves a ball.', 'The whole hall turned to look.', 'My diagonals are jealous.'], brilliant: ['Brilliant! For me? Ah!', 'One wears such gems to a ball.', 'My mask fell off in delight!'],
    bad: ['Tsk. How awkward.', 'My bishops are thrilled.', 'An invitation? I accept.', 'Ah, a wrong step in the dance.', 'A sweet slip. It suits me.', 'My quill writes: “mistake”.', 'One doesn’t step so at a ball.'],
    check: ['Check? How rude. But bold.', 'Oh, leave the king alone.', 'King, straighten your crown!', 'Tsk, in front of everyone!'], take: ['Give it back, it’s an heirloom!', 'A dear loss. I’ll remember.', 'Farewell, my faithful page.', 'That was from my best collection!'],
    won: ['Thank you for the dance.', 'The ball is over. Checkmate.', 'A curtsy. The game is mine.'], lost: ['The mask is off. You play better.', 'My fan is folded. Bravo.', 'My bishops didn’t lead this dance.'],
  },
  grach: {
    good: ['Not bad. But I’ll wait.', 'Hm. Cunning.', 'Good move. Fox-like.', 'Well, well. You are growing.', 'You keep your nose to the wind.', 'You’re no farmyard chicken.', 'Covering your tracks? Clever.', 'The old fox saw it all.', 'Slow and sure. Like me.', 'Now this is interesting.'],
    great: ['Outfoxing a fox? Beautiful.', 'My tail says: a strong move.', 'Nothing left to teach you. Almost.', 'Ooh, that’s quite a trap.', 'I’d have played it myself.'], brilliant: ['Brilliant! I’m taking it home.', 'A hundred winters, and a first.', 'The fox doffs his coat. Bravo.'],
    bad: ['That’s what I was waiting for.', 'You hurry. I did warn you.', 'Thank you. I am patient.', 'The trap went click.', 'Haste gets your tail caught.', 'A mouse went for a stroll.', 'Slow and steady… well, you know.'],
    check: ['Check? My burrow is deep.', 'You won’t catch me.', 'The king knows a back door.', 'I hear barking. Not scary.'], take: ['Take it, take it. I don’t mind.', 'My tail is safe, so fine.', 'The cheese was free.', 'Help yourself. I’m not hungry.'],
    won: ['Patience. That’s the secret.', 'The fox waited it out.', 'Haste lost. Not you.'], lost: ['Getting old. Good game.', 'You outran an old fox. Clever!', 'Tail down, but I am pleased.'],
  },
  dinara: {
    good: ['Not bad. For a start.', 'You stand firm.', 'Good move. The stone is silent.', 'Accepted.', 'Even masonry.', 'It holds.', 'No cracks. For now.', 'A stone would nod.', 'There is a foundation.', 'A steady hand.'],
    great: ['A crack in the wall. Strong.', 'I rarely say it: excellent.', 'The wall shook.', 'They carve such moves in granite.', 'This move carries weight.'], brilliant: ['Brilliant. Harder than stone.', 'The stone spoke: bravo.', 'This will outlive the ages.'],
    bad: ['A weak stone in the wall.', 'Empty here. I can see it.', 'That’s not how walls are built.', 'It is crumbling.', 'Sand. Not stone.', 'The gate was left open.', 'A tower with no base.'],
    check: ['Check. So what?', 'Stone does not run.', 'The walls are thicker than that.', 'The king is behind stone.'], take: ['A stone fell. The wall stands.', 'The fortress still stands.', 'Once a stone, now dust.', 'I’ll mend the wall.'],
    won: ['The wall held.', 'Stone does not argue. It stands.', 'The gates are shut. For good.'], lost: ['You wear down stone. Respect.', 'The fortress yields. With honor.', 'The wall fell. A strong siege.'],
  },
  orlan: {
    good: ['Not bad. Execution postponed.', 'Good move. We play on.', 'Bold. Sharpening my axe.', 'A stubborn king. I like that.', 'Head still on. For now.', 'I postpone the sentence.', 'You take a hit well.', 'The axe can wait.', 'That move has a strong neck.', 'Worthy of last words.'],
    great: ['The axe froze. Strong.', 'What a blow! My style.', 'You earned a pardon.', 'The crowd gasped. So did I.', 'A steady hand. I value that.'], brilliant: ['Brilliant! I grant you freedom.', 'I bow to a move like that.', 'The axe fell from my hands.'],
    bad: ['Straight to the block? Bold.', 'The axe is on its way.', 'Any last words from the king?', 'The drums are rolling.', 'The scaffold is over there.', 'You may loosen your collar.', 'A king turned pale. Not mine.'],
    check: ['Check the executioner? Daring.', 'My king doesn’t scare easily.', 'Me? On my own block?', 'The king has seen worse.'], take: ['A trifle. I want the king.', 'The king will answer for that.', 'Off with its head. It happens.', 'One witness fewer. Fine.'],
    won: ['It is done.', 'The sentence is carried out.', 'Quick and painless.'], lost: ['The axe is broken. You win.', 'The execution is off today.', 'The executioner lowers his hood.'],
  },
  titan: {
    good: ['Not bad. Deviation: zero.', 'Move accepted. It is good.', 'Matches my calculation.', 'Hm. Curious.', 'Accuracy normal.', 'Data received.', 'No objections.', 'Efficient.', 'Evaluation: positive.', 'Human? Interesting.'],
    great: ['That was not in the calculation.', 'Strong. Recalculating.', 'Updating my opinion of you.', 'Impressive depth.', 'Signal: admiration.'], brilliant: ['Brilliant. Forecast failure.', 'Saving to permanent memory.', 'Beauty cannot be computed. Pity.'],
    bad: ['An error. Yours, not mine.', 'The right move was different.', 'Deviation detected.', 'Accuracy reduced.', 'The human factor.', 'There were more options.', 'Conclusion: haste.'],
    check: ['Check registered.', 'Threat processed.', 'The king moves as planned.', 'Warning received.'], take: ['Material is not important.', 'Loss registered.', 'Minus one. Continuing.', 'Reallocating forces.'],
    won: ['Result: as expected.', 'Computation complete.', 'Zero errors. That is my name.'], lost: ['Impossible. Repeat.', 'Zero to one. In your favor.', 'Update required.'],
  },
  mirror: {
    good: ['Not bad. I’d do the same.', 'Good move. Ours.', 'We’re in good form today.', 'I know my own handwriting.', 'We have excellent taste.', 'Are you reading my mind?', 'Like looking in a mirror.', 'Well done, both of us.', 'Are you thinking what I think?', 'A bit above our rating!'],
    great: ['We can do that? Wow!', 'Now that’s us!', 'I’m copying that move.', 'So which of us is stronger now?', 'The reflection applauds.'], brilliant: ['Brilliant! We share it!', 'The mirror lit up!', 'Can I do that too? I hope so!'],
    bad: ['I’d have slipped here too.', 'Our old habit.', 'The mirror cracked.', 'Oops. Now I’m embarrassed too.', 'We promised not to do that!', 'We always rush right here.', 'Mirror, mirror… oops.'],
    check: ['Checking yourself?', 'Hey, that’s me!', 'Don’t hit me, I’m you!', 'Our king is in danger!'], take: ['There goes half of me.', 'Give it back, it’s yours too.', 'I’d have taken it too.', 'Now we are not the same.'],
    won: ['We won. I mean, I did.', 'The mirror was faster.', 'The reflection is stronger today.'], lost: ['We won. I mean, you did.', 'Your reflection couldn’t keep up.', 'I’ll catch up. I am you.'],
  },
};
if (typeof module !== 'undefined') module.exports = QUIPS_EN;
