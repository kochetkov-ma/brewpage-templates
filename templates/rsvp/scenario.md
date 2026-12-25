---
source_sha256: 4b26f3d65ce76e0b98d72f810a0c2dcab0f70cfa269f69334d57985f64657b1d
manual: passed
---

# Event RSVP: manual scenario

The browser test proves that replies are saved and counted. These steps judge what it cannot: look, feel, wording and the mood of the invitation.

## Setup

1. `node tests/fixtures.js rsvp` starts the page with no replies and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what you are invited to (a rooftop party) and when (Saturday at 7 pm), and you feel like going. Send reply is the only filled button. | "You're invited", "Rooftop party" and "Saturday at 7 pm" are the first and largest things on the card. Send reply is the only filled button. |
| 2 | Look at the drawing. | Light shows a sunset, dark a night with lit windows, both on purpose. The string of lights crosses no word. | In light a low sun behind pink houses, in dark a moon and lit windows. The string of lights hangs below the last line of text and crosses no word. |
| 3 | Press Yes, Maybe and Can't come in turn with your thumb. | Only the pressed one is filled, at once. With Can't come the list "People with you" fades and cannot be opened; with the other two it is back. | Only the pressed answer was filled, at once. With Can't come "People with you" went pale and could not be opened; with Yes and Maybe it was back. |
| 4 | Reload, type your name and press Send reply without an answer. | The message stands right under the three buttons and names them exactly as they are written. | "Pick Yes, Maybe or Can't come first." stood 4 px under the three buttons, in the same words as on them, and the focus went to Yes. |
| 5 | Pick Yes and +2, press Send reply and watch the drawing. | The lights run along the string and the two glasses touch, once. The card turns green, a small +1 rises beside the number over "yes", and the drawing keeps its place. | The lights ran along the string and the glasses touched once. The card turned green, "+1" rose beside the 1 over "yes" for under a second, and the drawing kept its size and place. |
| 6 | Read the line with the tick and the three totals as if you saw them for the first time. | The line repeats who comes and with how many, and that you can change it. You can tell your own answer among the totals, and it is clear that they count replies, not guests. | "Ann: You're coming with 2 guests. Change it above." Below it 1 yes, 0 maybe, 0 can't, the own answer in colour, and "1 reply in all, guests not counted." |
| 7 | Change to Can't come, wait, reload, then press Update my reply. | Until you press it the card is not green and says that your change is not saved, in the place of the line with the tick; nothing below moves. After it no party this time: the drawing stays still. A small −1 beside "yes" and a +1 beside "can't" show what moved, both readable, and the line sounds friendly, not offended. | The card went back to white and "Your change is not saved yet: press Update my reply." took the place of the line with the tick, also after the reload; the totals below did not move. After the press the drawing stayed still, "−1" stood beside yes and "+1" beside can't, and the line read "Ann: You can't come this time. Change it above." |
| 8 | Become a second visitor and reply Maybe with nobody else. | Nothing tells you who the first guest was. "Just me" is clear without an explanation. | The second visitor saw one reply in the totals and no name. "Just me" was already chosen, and the answer was "Ben: You might come. Change it above." |
| 9 | Become the author, find the guest list, press Remove on one reply, wait, then press it twice with a short pause. | The strip at the top and the block "Guest list" clearly do not belong to the visitors' page. You can read off how many people surely come and see that this is another number than the replies above. The first press only asks "Sure?", and the question goes away by itself; after the second press the row goes and the notice at the top says "Removed." | The filled strip "Author view" and the framed block "Only you" stand apart from the page. "People coming: 0" stands above two replies, one maybe and one can't. The first press only asked "Sure?", which went away by itself; after the second the row was gone and the notice said "Removed." |
| 10 | Open the "Framed" address. | At 375 px the invitation and the whole form with Send reply are visible without scrolling, and nothing looks squeezed. | At 375 px the invitation, the name, the three answers, the list and Send reply fit into the frame, and "Replies so far" begins at the lower edge. |
