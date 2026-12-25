---
source_sha256: 3a5a223dea64f80b5949d99413eb63fb1b90e4beb9c4f0cf5af09402f3b5a147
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
| 1 | Open the page, look for three seconds, look away. | You can say whose wedding it is, on which day, and that they want a wish from you. The two names are the largest thing on the page, Sign the book is the only filled button. | 'Ana & Tomás', 'Saturday, 12 June 2027' and 'Leave us a wish' read in one look, the names by far the largest. Sign the book is the only filled button: wine red in light, pink in dark. |
| 2 | Watch the top of the page for half a minute without touching it. | Single petals drift down slowly behind the text and are gone before the end of the form. You can read every line while one passes. | Up to five small petals, rose and gold, drifted down behind the words and faded beside the form. Each line stayed readable while one passed; in dark the rose ones are fainter. |
| 3 | Type your name and a wish of two sentences, press Sign the book. | Three bursts of fireworks and some confetti from the button, over in about a second and a half. It feels like a small celebration, not like an obstacle: you could go on typing at once. | Three bursts and a handful of confetti from the button, gone after about a second and a half. The next wish could be typed while they still flew, the words stayed readable under them. |
| 4 | Look at the wall right after that. | Your wish has landed as a card in slanted book letters, signed with your name and a small heart. The count beside "Wishes" beats once. | The wish lay on the wall in slanted book letters, signed '— Clara' with a small heart. The pill '1 wish' grew once, with '+1' beside it. |
| 5 | Sign four more times: one word, a very long name, two lines with an empty one between, a wish longer than the field takes. | The page says that the field is full before you wonder where the end went. Every card stays whole: lines stay as typed, the signature stands at the foot, with a long name the time moves under it. | 'This field is full: 280 characters fit.' stood at the top and under the button at the 280th character. The empty line was kept, signatures at the foot, the time under the long name. A double press left one card. |
| 6 | Become a second visitor, sign once and look at the wall as a whole. Then stay in another tab for two minutes and come back. | You find your own card at a glance by its rosy tint and "you". The names in gold are easy to read on every card, in dark too. Back in the tab, no card says "just now" any more. | Otto's card was the only rosy one and said 'you'; in dark the tint is softer but still found first. Gold names were easy to read in both. After two minutes all cards said '2 min ago'. With the page's clock 40 minutes on, a mouse resting on the wall, they said '42 min ago' within five seconds. |
| 7 | Switch on "reduce motion" in the system or the browser, reload and sign once more. | No petals, no fireworks, no landing card, and the page still tells you clearly that your wish is in the book. | No petal, no firework, the card simply stood there. 'Thank you, Otto! Your wish is in the book.' showed at the top and the count went from 7 to 8. |
| 8 | Become the author, find the wishes and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "All wishes" clearly do not belong to the guests' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row and its card, "Removed." shows in the notice at the top, the count drops by one. | A filled strip 'Author view' on top and a framed block 'Only you' below the wall. A double press only asked 'Sure?', after five seconds it said Remove again. Then the row and its card went, 'Removed.' showed at the top, 8 wishes became 7. |
| 9 | Sign until the wall holds more than 20 wishes, reload, scroll down and press Show more. | The button is where you look for older wishes. They join at the end, nothing you were reading moves, and your first wish is there. | With 25 wishes, 20 showed and Show more stood under the last one. Five more joined at the end, the page did not move, the first wish 'We laughed until midnight' came last. |
| 10 | Open the "Framed" address. | At 375 px the names, the date, both fields and the button are visible without scrolling. It still looks festive, not squeezed. | At 375 px rings, names, date, both fields and the button fit into the frame, also 'Wishes' and the first card. It keeps rings, line and heart. At 1280 px the button is visible too, the wall starts below the edge. |
