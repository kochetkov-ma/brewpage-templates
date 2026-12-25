---
source_sha256: 02eef61a6dae1b1aac63b6ecf83986fc08294ec1ba2abf740e86a6a53cefe6dd
manual: todo
---

# Poll: manual scenario

The browser test proves that votes are counted. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js poll` starts the page with no votes and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is asked (where to have lunch on Friday) and what to press. Vote is the only filled button. | |
| 2 | Reload and watch the plate at the top. | It bobs once, for about a second. Nothing else moves and nothing jumps when the number of votes arrives. | |
| 3 | Pick each of the three options in turn, pressing the name, not the circle. | The whole row answers at once: it is tinted, its dish tilts, and the row picked before lets go. | |
| 4 | Press Vote and watch the card. | It turns green, the bar grows from the left while the percent counts up, and a strong line below the name shows how long the bar is. No line runs through a name. The card keeps its height: the buttons below the options stay where they were. | |
| 5 | Press Change vote, pick another option, press Save my vote. | Your old choice was already picked. The notice names the new option. For a moment a "−1" stands in place of the number of your old option and a "+1" in place of the new one, then the numbers are back. | |
| 6 | Double-press Change vote, then double-press Cancel. | The options stay open after the first, you are back at your results after the second, and your vote is still in. | |
| 7 | Become a second visitor and vote for a different option than the first one. | A small "+1" rises beside the number of votes, clear of the buttons, and another stands in the number of your own option for a moment. Two equal bars at 50%, no "Top pick" on either; your own option has a tick, the others keep their dish. | |
| 8 | Become a third visitor, vote like the first one, then become the second one again. | You can tell your own option (tick) from the leading one ("Top pick"), and the percent from the number of votes (in a pill), in dark as easily as in light. | |
| 9 | Become the author, find the votes and press Remove on one of them. Wait five seconds. Then go offline, press Remove and "Sure?". Go online and do the same again. | The strip at the top and the block "All votes" clearly do not belong to the visitors' page. The first press only asks "Sure?" in a strong colour, the button keeps its width, and the question goes away by itself. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block, the number of votes in the card drops by one. | |
| 10 | Open the "Framed" address. | At 375 px the question, all options, the buttons and the number of votes are visible without scrolling, and nothing looks squeezed. | |
