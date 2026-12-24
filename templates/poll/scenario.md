---
source_sha256: 9ea5ec2b051853a283e7c20c02f8a14d2088fcf23a3d56e57e1ab7fee77ceba2
manual: passed
---

# Poll: manual scenario

The browser test proves that votes are counted. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js poll` starts the page with no votes and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is asked (where to have lunch on Friday) and what to press. Vote is the only filled button. | One look was enough: lunch on Friday, pizza, ramen or salad, press Vote. Vote is the one solid button, dark green in light and mint in dark; "View results" is only outlined. At 1280 px the card is 520 px wide in the middle of a calm, empty ground. |
| 2 | Reload and watch the plate at the top. | It bobs once, for about a second. Nothing else moves and nothing jumps when the number of votes arrives. | Plate, fork and knife rose a little, leaned left, then right, and lay still about 1.1 s after the reload; it happened once. "0 votes so far" came into its own free line, and title, card and that line kept their pixels in all four combinations. |
| 3 | Pick each of the three options in turn, pressing the name, not the circle. | The whole row answers at once: it is tinted, its dish tilts, and the row picked before lets go. | I pressed the names Pizza place, Ramen bar, Salad corner: each time the whole row got its tint, a strong frame and a filled circle, and its dish grew and tipped, while the row before went plain in the same quarter of a second. In dark the mint frame tells it more than the faint tint. |
| 4 | Press Vote and watch the card. | It turns green, the bar grows from the left while the percent counts up, and a strong line below the name shows how long the bar is. No line runs through a name. The card keeps its height: the buttons below the options stay where they were. | White turned to pale green (deep green in dark), "Your vote is in" stood at the top right. The Ramen bar row filled from the left while 13, 30, 45, 65, 82, 94, 100% ran by, with a strong line along the bottom of the row, under the name. Card and buttons stayed on their pixels at both widths. |
| 5 | Press Change vote, pick another option, press Save my vote. | Your old choice was already picked. The notice names the new option, a small "changed" rises over its number, easy to read on the border of the row, and is gone within a second. | Ramen bar was still picked and the button said "Save my vote". Then "Vote changed to Pizza place." came down over the upper half of the plate, a small orange "changed" sat on the upper edge of the row, readable in both themes, a "−1" under Ramen bar, and both marks were gone after 0.9 s. |
| 6 | Double-press Change vote, then double-press Cancel. | The options stay open after the first, you are back at your results after the second, and your vote is still in. | Two presses 0.12 s apart: the options stayed open with "Save my vote" and "Cancel". Two on Cancel: back at Pizza place, 100%, 1 vote, "Your vote is in". "Remove vote" lay under the pointer by then and did not go off. |
| 7 | Become a second visitor and vote for a different option than the first one. | A small "+1" rises beside the number of votes, clear of the buttons. Two equal bars at 50%, no "Top pick" on either; your own option has a tick, the others keep their dish. | A small "+1" rose to the right of "2 votes so far", one line below the buttons, and a second one at the number of my row. Pizza place and Salad corner stopped at 50% with bars of one length, nobody was "Top pick"; Salad corner had the tick, the two others their dish. |
| 8 | Become a third visitor, vote like the first one, then become the second one again. | You can tell your own option (tick) from the leading one ("Top pick"), and the percent from the number of votes (in a pill), in dark as easily as in light. | Back as the second visitor: tick and strong frame at Salad corner, 33%, 1 in a green pill; "Top pick" at Pizza place, 67%, 2 in a grey pill. Not to be mixed up, in dark just as well. At 375 px the bar of Pizza place ends behind the "Top pick" label, which stays readable; at 1280 px it ends before it. |
| 9 | Become the author, find the votes, go offline and press Remove on one of them. Go online and press it again. | The strip at the top and the block "All votes" clearly do not belong to the visitors' page. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block, the number of votes in the card drops by one. | A solid "Author view" strip on top, a framed and tinted "Only you" block under the card. Offline "Couldn't reach BrewPage. Check your connection and try again." stood whole in the Salad corner row I had pressed. Online that row went, 3 votes became 2, "Removed." stood under the last row; in a window 800 px high at 1280 px its lower half was cut off. |
| 10 | Open the "Framed" address. | At 375 px the question, all options, the buttons and the number of votes are visible without scrolling, and nothing looks squeezed. | At 375 px question, three rows, both buttons and "2 votes so far" end at 393 of 640 px, even the footer fits and nothing touches. At 1280 px the number of votes ends at 482 px; the page is 4 px longer than the frame. Dark the same. |
