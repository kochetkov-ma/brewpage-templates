---
source_sha256: 02eef61a6dae1b1aac63b6ecf83986fc08294ec1ba2abf740e86a6a53cefe6dd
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
| 1 | Open the page, look for three seconds, look away. | You can say what is asked (where to have lunch on Friday) and what to press. Vote is the only filled button. | "Team lunch poll" and "Where should we go for lunch on Friday?" over three dishes in rows. Vote was the only filled button, in light and in dark. |
| 2 | Reload and watch the plate at the top. | It bobs once, for about a second. Nothing else moves and nothing jumps when the number of votes arrives. | The plate bobbed once, for 0.9 seconds, then stood still. Nothing else moved, also when "0 votes so far" had come. |
| 3 | Pick each of the three options in turn, pressing the name, not the circle. | The whole row answers at once: it is tinted, its dish tilts, and the row picked before lets go. | A press on the name tinted the whole row at once and its dish tilted; the row picked before was plain again. |
| 4 | Press Vote and watch the card. | It turns green, the bar grows from the left while the percent counts up, and a strong line below the name shows how long the bar is. No line runs through a name. The card keeps its height: the buttons below the options stay where they were. | The card turned green with 100% on Pizza place and "Top pick". Card and buttons kept their place to the pixel, and "Thanks! Your vote is counted." came at the top. |
| 5 | Press Change vote, pick another option, press Save my vote. | Your old choice was already picked. The notice names the new option. For a moment a "−1" stands in place of the number of your old option and a "+1" in place of the new one, then the numbers are back. | Pizza place was already picked. "Vote changed to Ramen bar." came, "−1" stood at the old option and "+1" at the new one for 0.9 seconds, then the numbers were back; still "1 vote so far". |
| 6 | Double-press Change vote, then double-press Cancel. | The options stay open after the first, you are back at your results after the second, and your vote is still in. | After the first double press the options stayed open with Save my vote. After the second the results were back, the vote still in. |
| 7 | Become a second visitor and vote for a different option than the first one. | A small "+1" rises beside the number of votes, clear of the buttons, and another stands in the number of your own option for a moment. Two equal bars at 50%, no "Top pick" on either; your own option has a tick, the others keep their dish. | "+1" rose beside "2 votes so far" and in the number of the own option, both gone within a second and covering nothing. Both bars stood at 50%, no "Top pick", the tick only on the own option. |
| 8 | Become a third visitor, vote like the first one, then become the second one again. | You can tell your own option (tick) from the leading one ("Top pick"), and the percent from the number of votes (in a pill), in dark as easily as in light. | Ramen bar had "Top pick", 67% and 2 votes; Pizza place, the own option, had the tick, 33% and 1 vote. The two marks could not be mixed up. |
| 9 | Become the author, find the votes and press Remove on one of them. Wait five seconds. Then go offline, press Remove and "Sure?". Go online and do the same again. | The strip at the top and the block "All votes" clearly do not belong to the visitors' page. The first press only asks "Sure?" in a strong colour, the button keeps its width, and the question goes away by itself. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block, the number of votes in the card drops by one. | The strip and the block "All votes" stood apart from the page. "Sure?" was filled, kept the width and went away by itself after 3.5 seconds. Offline the reason stood in the pressed row, in sight. Online the row went, "Removed." showed and 3 votes became 2. |
| 10 | Open the "Framed" address. | At 375 px the question, all options, the buttons and the number of votes are visible without scrolling, and nothing looks squeezed. | At 375 px the question, the three options, both buttons and the number of votes ended at 393 of 640 px. Nothing was squeezed. |
