---
source_sha256: 5f2f04090f191fa962c4e5332a624dcd29cbc270769ebf43664cdb3cfa723791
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
| 1 | Open the page, look for three seconds, look away. | You can say what is planned (a picnic on Saturday) and what is wanted from you (say what you bring). Every row says "Still needed". | A red checked cloth with a basket, "Saturday picnic: who brings what?" and "Pick something from the list or add your own." All six rows had a dashed line, "Still needed" and a filled button "I'll bring it". At 1280 px they stand in two columns. |
| 2 | Without typing a name press "I'll bring it" in the last row, Plates and cups. | You notice at once what is missing: the cursor stands in the name field, which is in view, and "Add your name first." stands right under it (at 1280 px right beside it). | The name field was in view with the cursor and a green ring, and "Add your name first." stood on a yellow strip and in the notice at the top. At 375 px the strip is right under the field, at 1280 px right beside it, on the same line, in the place of the hint. |
| 3 | Type your name, press "I'll bring it" beside Bread and keep your eyes on the row. | The row answers where you pressed: it is tinted, a tick pops onto the bread, a small +1 shows on it for a moment, your name stands beside it. All other rows stay where they were. | The row turned green, a tick popped onto the bread, "+1" stood on it for about half a second, and "Ada (you)" with the number 1 appeared. No row moved by a pixel, at both widths. |
| 4 | Press Remove in that row, then "I'll bring it" again. | Taking back is as easy as bringing. The row goes back to "Still needed" and forth again without a jump, and no question is asked in between. | One press on Remove brought back "Still needed" and the filled button with a small "−1", one more press brought the bread back. No question, and no row moved. |
| 5 | Add two things of your own, one short and one of 60 letters. | They stand under "Something else" and look like yours, and removing the lower one does not move the page. The long one wraps inside its row, Remove keeps its size and place. | Ice and the blanket of 60 letters stood under "Something else", green like the bread. The long one wrapped to three lines at 375 px and two at 1280 px, Remove kept its 85 x 40 px. After the lower one was removed the page stood where it was. |
| 6 | Become a second visitor and bring Bread and Fruit. | Three kinds of rows tell apart without reading: still needed (dashed line, filled button), brought by somebody else, yours (tinted, with a tick), in dark as easily as in light. | Still needed: dashed line and filled button. Somebody else's: plain line, pale name, a button with only an outline or none. The own ones: green with a tick and a filled name. The three differ in dark as clearly as in light. |
| 7 | Read the Bread row as if you planned the picnic. | It is clear that two people bring bread, who they are, and that you can still join in or step back. | Bread showed the number 2 and the names "Ada" and "Ben (you)", with Remove for Ben. The author, who brings nothing, saw both names and "I'll bring it" in the same row. |
| 8 | Become the author, find the entries and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "Everything on the list" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row, "Removed." is in sight, the list above shows the thing without that name. | The strip at the top and the framed block with the label "Only you" stand apart. The first press turned Remove into a filled "Sure?", after five seconds it was Remove again and all rows were there. The second try took the row, "Removed." stood below the list on the screen, and Bread above kept only Ben with the number 1. |
| 9 | Open the "Framed" address. | At 375 px the question, the name field and the first four rows are visible without scrolling; the row cut at the lower edge tells you that the list goes on. | At 375 px the question, the name field and Salad, Bread, Drinks and Fruit fit into the frame, the top edge of Dessert shows below them. At 1280 px all six rows are visible. |
