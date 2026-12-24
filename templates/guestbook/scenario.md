---
source_sha256: c2f3eb6b84c6041ad3e00d8c771f34ccd2cbe829dca4e9b613772e49c340f36f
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
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for (leave your name and a few kind words) and what to press. Sign is the only filled button. | WELCOME on seven coloured flags, 'Guestbook', 'Leave your name and a few kind words.', two empty fields and one filled button, Sign: brick red in light, orange in dark. The wall says 'No messages yet' and 'Your message will show here.' |
| 2 | Reload and watch the garland. | The flags with WELCOME swing once, for about a second, and hang still. Nothing below them moves when "No messages yet" arrives. | The flags swung to both sides once and hung still one second after the page appeared. Title, form and the heading of the wall stood in place from the first picture on, 'No messages yet' came with its dashed box, and nothing below moved later. |
| 3 | Type your name and a message of two sentences, press Sign and keep your eyes on the wall. | The note drops onto the wall with one small bounce, the flags swing again, a small "+1" shows beside the count. The form keeps its place and height. | Ada's yellow note faded in from slightly above, grew a few pixels too wide and settled within half a second. The flags swung again, a green '+1' stood beside '1 message' for not quite a second. The form did not move by a pixel, the message field was empty again, the name stayed. |
| 4 | Read the notice at the top while it shows. | It thanks you by name, covers no field and no button, and leaves by itself after about three seconds. | 'Thanks, Ada! Your message is in the guestbook.' slid in at the top and was gone after about 2.8 seconds. It lay over the garland only, clear of the title, both fields and Sign. Two lines at 375 px, one at 1280 px. |
| 5 | Sign four more times: one word, a very long name, two lines with an empty one between, a message longer than the field takes. | The page says that the field is full before you wonder where the end went. The notes read as paper on a wall: tape on top, a slight tilt. Lines stay as typed, nothing sticks out, the time stands at the foot of each. | At the last letter that fits, 'This field is full: 280 characters fit.' stood at the top and under Sign; the name field said the same with 40. The long message ends at 'be as ki', the empty line between two lines stayed, the 40-letter name wrapped onto a second line. Tape on every note, slight tilts, the time at the foot, nothing sticks out. |
| 6 | Become a second visitor, sign once and look at the wall as a whole. | You find your own note at a glance: it alone is yellow and says "you". The others differ in tint, and each is easy to read, in dark too. | Emil's note is the only yellow one, olive in dark, and ends with 'just now · you'. The other five are mint, blue, lilac and peach, in dark deep shades of the same with light text. All were easy to read. |
| 7 | With a mouse, move over the notes. By touch, scroll through them with one thumb. | Under the mouse a note straightens and lifts a little, its neighbours stay. By touch nothing flickers or sticks. | At 1280 px the note under the mouse turned straight and rose by two pixels, the others kept their tilt. At 375 px a thumb scroll ran evenly over the notes; the one under the finger straightened and nothing flickered. |
| 8 | Become the author, find the messages and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "All messages" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row and its note, "Removed." shows in the notice at the top, the count drops by one. | A filled 'Author view' strip stands above the garland and covers nothing; the block has a coloured frame and the mark 'Only you'. The first press on Dora's row turned Remove into a filled 'Sure?', after five seconds it was Remove again. The second try took the row and its note, 'Removed.' stood at the top, the count went from 6 to 5. |
| 9 | Sign until the wall holds more than 20 messages, reload, scroll down and press Show more. | The button is where you look for older messages. They join at the end, nothing you were reading moves, and your first message is there. | With 26 messages the wall ended after 20 with Show more right below the last note. The six older ones joined underneath, the notes in view did not move, the button went away, and Ada's first message was the last note. |
| 10 | Open the "Framed" address. | At 375 px the garland, both fields, Sign and the title of the wall are visible without scrolling, and nothing looks squeezed. | At 375 px the garland, both fields, Sign and 'Messages' with its count were in view, and the first note under them too. The parts are smaller but keep their distance. At 1280 px the tops of three notes show as well. |
