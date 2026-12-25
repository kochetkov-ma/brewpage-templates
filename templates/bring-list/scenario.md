---
source_sha256: 4e76fd659dbf33ff5a4940529f42d426b54cca22f3a30d82965b95e19e38a6f5
manual: todo
---

# Bring list: manual scenario

The browser test proves that entries are saved, shared and taken back. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js bring-list` starts the page with an empty list and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is planned (a picnic on Saturday) and what is wanted from you (say what you bring). Every row says "Still needed". | |
| 2 | Without typing a name press "I'll bring it" in the last row, Plates and cups. | You notice at once what is missing: the cursor stands in the name field, which is in view, and "Add your name first." stands right under it (at 1280 px right beside it). | |
| 3 | Type your name, press "I'll bring it" beside Bread and keep your eyes on the row. | The row answers where you pressed: it is tinted, a tick pops onto the bread, a small +1 shows on it for a moment, your name stands beside it. All other rows stay where they were. | |
| 4 | Press Remove in that row, then "I'll bring it" again. | Taking back is as easy as bringing. The row goes back to "Still needed" and forth again without a jump, and no question is asked in between. | |
| 5 | Add two things of your own, one short and one of 60 letters. | They stand under "Something else" and look like yours, and removing the lower one does not move the page. The long one wraps inside its row, Remove keeps its size and place. | |
| 6 | Become a second visitor and bring Bread and Fruit. | Three kinds of rows tell apart without reading: still needed (dashed line, filled button), brought by somebody else, yours (tinted, with a tick), in dark as easily as in light. | |
| 7 | Read the Bread row as if you planned the picnic. | It is clear that two people bring bread, who they are, and that you can still join in or step back. | |
| 8 | Become the author, find the entries and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "Everything on the list" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row, "Removed." shows in the notice at the top, the list above shows the thing without that name. | |
| 9 | Open the "Framed" address. | At 375 px the question, the name field and the first four rows are visible without scrolling; the row cut at the lower edge tells you that the list goes on. | |
