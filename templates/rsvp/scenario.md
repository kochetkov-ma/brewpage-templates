---
source_sha256: 4b26f3d65ce76e0b98d72f810a0c2dcab0f70cfa269f69334d57985f64657b1d
manual: todo
---

# Event RSVP: manual scenario

The browser test proves that replies are saved and counted. These steps judge what it cannot: look, feel, wording and the mood of the invitation.

## Setup

1. `node tests/fixtures.js rsvp` starts the page with no replies and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what you are invited to (a rooftop party) and when (Saturday at 7 pm), and you feel like going. Send reply is the only filled button. | |
| 2 | Look at the drawing. | Light shows a sunset, dark a night with lit windows, both on purpose. The string of lights crosses no word. | |
| 3 | Press Yes, Maybe and Can't come in turn with your thumb. | Only the pressed one is filled, at once. With Can't come the list "People with you" fades and cannot be opened; with the other two it is back. | |
| 4 | Reload, type your name and press Send reply without an answer. | The message stands right under the three buttons and names them exactly as they are written. | |
| 5 | Pick Yes and +2, press Send reply and watch the drawing. | The lights run along the string and the two glasses touch, once. The card turns green, a small +1 rises beside the number over "yes", and the drawing keeps its place. | |
| 6 | Read the line with the tick and the three totals as if you saw them for the first time. | The line repeats who comes and with how many, and that you can change it. You can tell your own answer among the totals, and it is clear that they count replies, not guests. | |
| 7 | Change to Can't come, wait, reload, then press Update my reply. | Until you press it the card is not green and says that your change is not saved, in the place of the line with the tick; nothing below moves. After it no party this time: the drawing stays still. A small −1 beside "yes" and a +1 beside "can't" show what moved, both readable, and the line sounds friendly, not offended. | |
| 8 | Become a second visitor and reply Maybe with nobody else. | Nothing tells you who the first guest was. "Just me" is clear without an explanation. | |
| 9 | Become the author, find the guest list, press Remove on one reply, wait, then press it twice with a short pause. | The strip at the top and the block "Guest list" clearly do not belong to the visitors' page. You can read off how many people surely come and see that this is another number than the replies above. The first press only asks "Sure?", and the question goes away by itself; after the second press the row goes and the notice at the top says "Removed." | |
| 10 | Open the "Framed" address. | At 375 px the invitation and the whole form with Send reply are visible without scrolling, and nothing looks squeezed. | |
