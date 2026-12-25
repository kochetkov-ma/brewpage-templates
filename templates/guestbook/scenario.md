---
source_sha256: 51b9170f485b4abe5fe6068195956d3144429bc23c63e04d051e8e8841806530
manual: passed
---

# Guestbook: manual scenario

The browser test proves that messages are saved, shared and removed. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js guestbook` starts the page with an empty book and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for (leave your name and a few kind words) and what to press. Sign is the only filled button. | Garland, 'Guestbook', 'Leave your name and a few kind words.' and two fields read in one look. Sign is the only filled button: brick red in light, orange in dark. |
| 2 | Reload and watch the garland. | The flags with WELCOME swing once, for about a second, and hang still. Nothing below them moves when "No messages yet" arrives. | The seven flags swung for about a second and hung still. With the server's answer held back, 'No messages yet' came later and the form, the wall and the footer stayed in place at both widths. |
| 3 | Type your name and a message of two sentences, press Sign and keep your eyes on the wall. | The note drops onto the wall with one small bounce, the flags swing again, a small "+1" shows beside the count. The form keeps its place and height. | The yellow note was on the wall at once and settled with a small move, the flags swung, a green '+1' stood left of '1 message' for under a second. The form kept its place and height. At 375 px the notice covers the upper half of the flags meanwhile. |
| 4 | Read the notice at the top while it shows. | It thanks you by name, covers no field and no button, and leaves by itself after about three seconds. | 'Thanks, Clara! Your message is in the guestbook.' covered only the garland and left 2.7 seconds after the press; two lines at 375 px, one at 1280 px. |
| 5 | Sign four more times: one word, a very long name, two lines with an empty one between, a message longer than the field takes. | The page says that the field is full before you wonder where the end went. The notes read as paper on a wall: tape on top, a slight tilt. Lines stay as typed, nothing sticks out, the time stands at the foot of each. | 'This field is full: 280 characters fit.' stood at the top and under Sign at the 280th character. Tape, slight tilt, the empty line kept, the long name on two lines, the time at each foot, nothing sticking out. A double press on Sign left one note. |
| 6 | Become a second visitor, sign once and look at the wall as a whole. Then stay in another tab for two minutes and come back. | You find your own note at a glance: it alone is yellow and says "you". The others differ in tint, and each is easy to read, in dark too. Back in the tab, no note says "just now" any more. | Only Otto's note was yellow with 'you', dark olive in dark; the others were green, blue, lilac and peach, all easy to read. After two minutes all seven said '2 min ago'. With the page's clock 40 minutes on, a mouse resting on the wall, they said '42 min ago' within five seconds, after an hour the date. |
| 7 | With a mouse, move over the notes. By touch, scroll through them with one thumb. | Under the mouse a note straightens and lifts a little, its neighbours stay. By touch nothing flickers or sticks. | The note under the mouse stood straight and 2 px higher, its neighbours kept their tilt. A swipe by touch moved the page smoothly, no note lifted or stayed lifted. |
| 8 | Become the author, find the messages and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "All messages" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row and its note, "Removed." shows in the notice at the top, the count drops by one. | A filled strip 'Author view' on top and a framed block 'Only you' below the wall. A double press only asked 'Sure?', after five seconds it said Remove again. Then the row and its note went, 'Removed.' showed at the top, 7 messages became 6. |
| 9 | Sign until the wall holds more than 20 messages, reload, scroll down and press Show more. | The button is where you look for older messages. They join at the end, nothing you were reading moves, and your first message is there. | With 25 messages, 20 showed and Show more stood under the last one. Five more joined at the end, the page did not move, the first message 'We laughed until midnight' came last. |
| 10 | Open the "Framed" address. | At 375 px the garland, both fields, Sign and the title of the wall are visible without scrolling, and nothing looks squeezed. | At 375 px garland, both fields, Sign, 'Messages' and the first note fit into the frame, with room around them. At 1280 px it looks like the page itself. |
