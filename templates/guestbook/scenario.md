---
source_sha256: 137d6e1e4eeda14f50bba0248357f9070edb02c834ffe687fdbe063f33b99179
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
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for (leave your name and a few kind words) and what to press. Sign is the only filled button. | "Guestbook" and "Leave your name and a few kind words." under a string of flags, then two fields. Sign is the only filled button. |
| 2 | Reload and watch the garland. | The flags with WELCOME swing once, for about a second, and hang still. Nothing below them moves when "No messages yet" arrives. | The flags swung once and hung still. The form stood at the same place before and after "No messages yet" came. |
| 3 | Type your name and a message of two sentences, press Sign and keep your eyes on the wall. | The note drops onto the wall with one small bounce, the flags swing again, a small "+1" shows beside the count. The form keeps its place and height. | The note dropped onto the wall, the seven flags swung again and "+1" stood beside "1 message" for under a second. The form did not move by a pixel. |
| 4 | Read the notice at the top while it shows. | It thanks you by name, covers no field and no button, and leaves by itself after about three seconds. | "Thanks, Ann! Your message is in the guestbook." It lies over the flags, above the form, so no field or button is covered, and it left by itself after two to three seconds. |
| 5 | Sign four more times: one word, a very long name, two lines with an empty one between, a message longer than the field takes. | The page says that the field is full before you wonder where the end went. The notes read as paper on a wall: tape on top, a slight tilt. Lines stay as typed, nothing sticks out, the time stands at the foot of each. | "This field is full: 40 characters fit." and "280 characters fit." came with the last letter. The notes are slightly tilted paper with tape on top; the empty line stayed, the long name wrapped inside its note, and the time is at the foot of each. |
| 6 | Become a second visitor, sign once and look at the wall as a whole. Then stay in another tab for two minutes and come back. | You find your own note at a glance: it alone is yellow and says "you". The others differ in tint, and each is easy to read, in dark too. Back in the tab, no note says "just now" any more. | The own note was the only yellow one and said "you"; the others were green, blue, violet and peach, all easy to read, in dark as well. After two minutes in another tab the notes said "2 min ago". |
| 7 | With a mouse, move over the notes. By touch, scroll through them with one thumb. | Under the mouse a note straightens and lifts a little, its neighbours stay. By touch nothing flickers or sticks. | Under the mouse a note straightened and rose by 2 px while its neighbour stayed. By touch nothing changed on the notes while the page scrolled. |
| 8 | Become the author, find the messages and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "All messages" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row and its note, "Removed." shows in the notice at the top, the count drops by one. | The strip "Author view" and the framed block stand apart from the page. The first press only asked "Sure?" and it went away by itself. The second one took the row and the note, the notice said "Removed.", and 6 messages became 5. |
| 9 | Sign until the wall holds more than 20 messages, reload, scroll down and press Show more. | The button is where you look for older messages. They join at the end, nothing you were reading moves, unless you stand at the very end of the page, and your first message is there. | Twenty notes stood there with Show more below them, at both widths, light and dark. The older one joined at the end, the notes above kept their place to the pixel, the very first message was there and had the focus, and the button was gone. Only from the very end of the page at 1280 px did the notes move down by 56 px, because the button goes. |
| 10 | Open the "Framed" address. | At 375 px the garland, both fields, Sign and the title of the wall are visible without scrolling, and nothing looks squeezed. | At 375 px the flags, both fields, Sign and the title "Messages" were whole in the frame without scrolling. |
