---
source_sha256: 9b91a92e62fc86a65caf3f94f57eea8349049150aaed283f7498a0e6d40b96e2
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
| 1 | Open the page, look for three seconds, look away. | You can say what you are invited to (a rooftop party) and when (Saturday at 7 pm), and you feel like going. Send reply is the only filled button. | "You're invited", "Rooftop party", "Saturday at 7 pm", "Music, snacks and a sunset view" over a drawn roof with lights, speaker and two glasses: it looks like a good evening. Send reply is the only filled button; at 1280 px the invitation stands left and the form right of it. |
| 2 | Look at the drawing. | Light shows a sunset, dark a night with lit windows, both on purpose. The string of lights crosses no word. | Light: orange sky, low sun, violet houses. Dark: deep blue night, a pale moon and lit windows. The string hangs from two poles below the last line of text and touches no word at either width. |
| 3 | Press Yes, Maybe and Can't come in turn with your thumb. | Only the pressed one is filled, at once. With Can't come the list "People with you" fades and cannot be opened; with the other two it is back. | The pressed answer alone was filled at once, the two others stayed pale. With Can't come label and list "People with you" went pale and the list was locked; with Yes and Maybe it could be used again. |
| 4 | Reload, type your name and press Send reply without an answer. | The message stands right under the three buttons and names them exactly as they are written. | "Pick Yes, Maybe or Can't come first." stood 4 px under the three buttons, in their exact words; the name was still there. |
| 5 | Pick Yes and +2, press Send reply and watch the drawing. | The lights run along the string and the two glasses touch, once. The card turns green, a small +1 rises beside the number over "yes", and the drawing keeps its place. | The bulbs travelled along the string, the two glasses leaned together, touched and stood straight again after about half a second, once. Card green, "+1" rose at the upper right of the 1 over "yes"; at 375 px the totals lie just below the window, so it shows only after scrolling. The drawing did not move. |
| 6 | Read the line with the tick and the three totals as if you saw them for the first time. | The line repeats who comes and with how many, and that you can change it. You can tell your own answer among the totals, and it is clear that they count replies, not guests. | "Ada: You're coming with 2 guests. Change it above." The own part is tinted and reads "yes" with a tick, the others 0; below stands "1 reply in all, guests not counted." |
| 7 | Change to Can't come, wait, reload, then press Update my reply. | Until you press it the card is not green and says that your change is not saved, in the place of the line with the tick; nothing below moves. After it no party this time: the drawing stays still. A small −1 beside "yes" and a +1 beside "can't" show what moved, both readable, and the line sounds friendly, not offended. | With Can't come picked the card was white and said "Your change is not saved yet: press Update my reply." on the spot of the line with the tick, after the reload too; nothing below moved. After the press the drawing stayed still, "−1" beside yes and "+1" beside can't, then "Ada: You can't come this time. Change it above." |
| 8 | Become a second visitor and reply Maybe with nobody else. | Nothing tells you who the first guest was. "Just me" is clear without an explanation. | The second visitor saw only 0 yes, 0 maybe, 1 can't and an empty form, no name. "Just me" was already chosen under "People with you"; after sending "Ben: You might come." and 2 replies in all. |
| 9 | Become the author, find the guest list, press Remove on one reply, wait, then press it twice with a short pause. | The strip at the top and the block "Guest list" clearly do not belong to the visitors' page. You can read off how many people surely come and see that this is another number than the replies above. The first press only asks "Sure?", and the question goes away by itself; after the second press the row goes and "Removed." stands in the block. | Filled strip "Author view" on top, framed block "Only you" at the end. "People coming: 4" for Cleo, coming +3, while the totals above say 1 yes, "guests not counted". One press or a quick double press on Ben only asked "Sure?", back to Remove after 4 seconds; the second press after a pause took the row away, "Removed." stood in the block and People coming stayed 4. In a window of 1280 x 800 px "Removed." lay over the first letters of the first row, as this page is longer than the window. |
| 10 | Open the "Framed" address. | At 375 px the invitation and the whole form with Send reply are visible without scrolling, and nothing looks squeezed. | At 375 px the invitation with its drawing and the form with Send reply end at 537 of 640 px, nothing cut. At 1280 px the two columns of the page itself. |
