---
source_sha256: 5aad302a247afe3043fd116f960e503b1774ac0b0c5e806d9cf216e49ac843cf
manual: passed
---

# Wedding guest book: manual scenario

The browser test proves that wishes are saved, shared and removed. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js wedding-guestbook` starts the page with an empty book and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say whose wedding it is, on which day, and that they want a wish from you. The two names are the largest thing on the page, Sign the book is the only filled button. | 'Ana & Tomás', 'Saturday, 12 June 2027' and 'Leave us a wish.' under two gold rings: whose day, when and what to do. The names are by far the largest words, Sign the book is the only filled button, wine red in light and pink in dark. |
| 2 | Watch the top of the page for half a minute without touching it. | Single petals drift down slowly behind the text and are gone before the end of the form. You can read every line while one passes. | In half a minute single petals, pink and gold, sank slowly beside and between the lines, always behind the letters, and faded out over the form. No line was hard to read. In dark the pink ones are a muted plum. |
| 3 | Type your name and a wish of two sentences, press Sign the book. | Three bursts of fireworks and some confetti from the button, over in about a second and a half. It feels like a small celebration, not like an obstacle: you could go on typing at once. | Three bursts one after the other around the names and a handful of confetti above the button, all gone after about a second and a half. The form did not move, and the wish field was empty at once for the next text. Pressed twice, or reloaded right after signing, the wish was in the book once. |
| 4 | Look at the wall right after that. | Your wish has landed as a card in slanted book letters, signed with your name and a small heart. The count beside "Wishes" beats once. | The wish faded in as a rosy card in slanted book letters, signed 'Ada' in gold with a small heart, 'just now · you' opposite. The pill swelled once to '1 wish' with a small '+1' beside it. |
| 5 | Sign four more times: one word, a very long name, two lines with an empty one between, a wish longer than the field takes. | The page says that the field is full before you wonder where the end went. Every card stays whole: lines stay as typed, the signature stands at the foot, with a long name the time moves under it. | At 280 letters 'This field is full: 280 characters fit.' stood under the button and at the top. 'Congratulations!', the empty line in Cleo's wish and Dora's long one are whole, the names stand at the foot. The 40-letter name takes two lines, the time moved under it. |
| 6 | Become a second visitor, sign once and look at the wall as a whole. | You find your own card at a glance by its rosy tint and "you". The names in gold are easy to read on every card, in dark too. | Emil's card was the only rosy one and says 'just now · you', the others are white. In dark his is a warm plum among darker cards, clearly his too. The gold names read easily on all of them. |
| 7 | Switch on "reduce motion" in the system or the browser, reload and sign once more. | No petals, no fireworks, no landing card, and the page still tells you clearly that your wish is in the book. | With reduced motion there were no petals, no fireworks and no drop. 'Thank you, Emil! Your wish is in the book.' stood at the top, the card was simply there as the first one and the count said '7 wishes'. |
| 8 | Become the author, find the wishes and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "All wishes" clearly do not belong to the guests' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row and its card, "Removed." is in sight, the count drops by one. | The filled strip 'Author view' and the framed block with the badge 'Only you' are plainly not for guests. The first press turned the button into a filled 'Sure?', five seconds later it said 'Remove' again and all 7 wishes were there. The second time the row and its card went, 'Removed.' stood in sight at the lower edge, 6 wishes were left. While the question stood another guest signed: no row moved, and the right one went. |
| 9 | Sign until the wall holds more than 20 wishes, reload, scroll down and press Show more. | The button is where you look for older wishes. They join at the end, nothing you were reading moves, and your first wish is there. | With 27 wishes 20 cards showed and Show more stood centred under the last one. Seven more joined at the end, Ada's first wish the very last, the button went, the cards in view did not move. |
| 10 | Open the "Framed" address. | At 375 px the names, the date, both fields and the button are visible without scrolling. It still looks festive, not squeezed. | At 375 px the rings, the names, the date, both fields, the button and the first lines of the newest wish are in view, with air around them. At 1280 px everything down to the button fits. Dark the same. |
