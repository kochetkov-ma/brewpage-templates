---
source_sha256: 4e76fd659dbf33ff5a4940529f42d426b54cca22f3a30d82965b95e19e38a6f5
manual: passed
---

# Bring list: manual scenario

The browser test proves that entries are saved, shared and taken back. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js bring-list` starts the page with an empty list and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is planned (a picnic on Saturday) and what is wanted from you (say what you bring). Every row says "Still needed". | "Saturday picnic: who brings what?" on a picnic cloth with a basket. Six rows say "Still needed", each with a filled "I'll bring it". |
| 2 | Without typing a name press "I'll bring it" in the last row, Plates and cups. | You notice at once what is missing: the cursor stands in the name field, which is in view, and "Add your name first." stands right under it (at 1280 px right beside it). | The page went to the name field with the cursor in it. "Add your name first." stood right under it at 375 px and beside it at 1280 px. |
| 3 | Type your name, press "I'll bring it" beside Bread and keep your eyes on the row. | The row answers where you pressed: it is tinted, a tick pops onto the bread, a small +1 shows on it for a moment, your name stands beside it. All other rows stay where they were. | The Bread row was tinted, a tick landed on the bread with a small "+1" for under a second, and "Ann (you)" stood in the row. No other row moved. |
| 4 | Press Remove in that row, then "I'll bring it" again. | Taking back is as easy as bringing. The row goes back to "Still needed" and forth again without a jump, and no question is asked in between. | Remove made the row "Still needed" again and the next press brought the name back, without a question and without a jump of the rows. The button takes the next press about half a second after Remove. |
| 5 | Add two things of your own, one short and one of 60 letters. | They stand under "Something else" and look like yours, and removing the lower one does not move the page. The long one wraps inside its row, Remove keeps its size and place. | Both stood under "Something else" in the tint of the own rows. The one of 60 letters took more lines inside its row, and Remove kept its size and column. Removing the lower one left the page where it was; only at the very end of the page it followed the shorter page. |
| 6 | Become a second visitor and bring Bread and Fruit. | Three kinds of rows tell apart without reading: still needed (dashed line, filled button), brought by somebody else, yours (tinted, with a tick), in dark as easily as in light. | Still needed is a dashed line with a filled button, somebody else's a plain line with an outlined button, the own one tinted with a tick. The three are as different in dark as in light. |
| 7 | Read the Bread row as if you planned the picnic. | It is clear that two people bring bread, who they are, and that you can still join in or step back. | "Bread 2" with the names Ann and Ben. Somebody who brings none sees "I'll bring it" there, Ann and Ben see Remove, and after one of them stepped back the count was 1. |
| 8 | Become the author, find the entries and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "Everything on the list" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row, "Removed." shows in the notice at the top, the list above shows the thing without that name. | The strip "Author view" and the framed block with one row for each thing and name. "Sure?" went away by itself. The second press took the row, the notice said "Removed.", and Bread stood in the list without Ben. |
| 9 | Open the "Framed" address. | At 375 px the question, the name field and the first four rows are visible without scrolling; the row cut at the lower edge tells you that the list goes on. | At 375 px the question, the name field and four rows were whole and the fifth was cut at the lower edge. At 1280 px all six were in sight. |
