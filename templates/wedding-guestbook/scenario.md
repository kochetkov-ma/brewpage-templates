---
source_sha256: c99f2c03fedec28410b1674eb2d473e816071132f1015f411c14a829706bc913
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
| 1 | Open the page, look for three seconds, look away. | You can say whose wedding it is, on which day, and that they want a wish from you. The two names are the largest thing on the page, Sign the book is the only filled button. | "Our wedding guest book", "Ana & Tomás" as the largest words, "Saturday, 12 June 2027" and "Leave us a wish." Sign the book was the only filled button. |
| 2 | Watch the top of the page for half a minute without touching it. | Single petals drift down slowly behind the text and are gone before the end of the form. You can read every line while one passes. | Five petals drifted behind the text and were gone well above the end of the form. Every line stayed readable. |
| 3 | Type your name and a wish of two sentences, press Sign the book. | Three bursts of fireworks and some confetti from the button, over in about a second and a half. It feels like a small celebration, not like an obstacle: you could go on typing at once. | Three bursts and confetti for 1.4 seconds. Typing into the wish field went on while they flew, and no letter was lost. |
| 4 | Look at the wall right after that. | Your wish has landed as a card in slanted book letters, signed with your name and a small heart. The count beside "Wishes" beats once. | The card landed with the fireworks, in slanted book letters, signed "Ann" with a small heart. The count showed "+1" and beat once. |
| 5 | Sign four more times: one word, a very long name, two lines with an empty one between, a wish longer than the field takes. | The page says that the field is full before you wonder where the end went. Every card stays whole: lines stay as typed, the signature stands at the foot, with a long name the time moves under it. | "This field is full: 280 characters fit." stood under the button. The cards stayed whole, the empty line was kept, and with the long name the time moved under it. |
| 6 | Become a second visitor, sign once and look at the wall as a whole. Then stay in another tab for two minutes and come back. | You find your own card at a glance by its rosy tint and "you". The names in gold are easy to read on every card, in dark too. Back in the tab, no card says "just now" any more. | The own card was tinted and said "you"; in dark the tint is fainter but visible. The gold names read well. After two minutes in another tab every card said "2 min ago". |
| 7 | Switch on "reduce motion" in the system or the browser, reload and sign once more. | No petals, no fireworks, no landing card, and the page still tells you clearly that your wish is in the book. | No petals, no fireworks, no landing card. The notice said "Thank you, Ben! Your wish is in the book." |
| 8 | Become the author, find the wishes and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "All wishes" clearly do not belong to the guests' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row and its card, "Removed." shows in the notice at the top, the count drops by one. | The strip and the framed block "Only you" stood apart from the page. "Sure?" went away by itself. Then the row and its card went, "Removed." showed, and the count dropped from 7 to 6. |
| 9 | Sign until the wall holds more than 20 wishes, reload, scroll down and press Show more. | The button is where you look for older wishes. They join at the end, nothing you were reading moves, unless you stand at the very end of the page, and your first wish is there. | Twenty wishes with Show more below them, at both widths, light and dark. The first wish joined at the end and had the focus, and the cards above kept their place to the pixel. Only from the very end of the page at 1280 px did they move down by 56 px, because the button goes. |
| 10 | Open the "Framed" address. | At 375 px the names, the date, both fields and the button are visible without scrolling. It still looks festive, not squeezed. | At 375 px the names, the date, both fields and the button were whole in the frame, and it still looked festive. |
