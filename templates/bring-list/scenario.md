---
source_sha256: 2e67445bf40213bb3d34fec20b305674282fddf216d4c54eff880f158873406d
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
| 1 | Open the page, look for three seconds, look away. | You can say what is planned (a picnic on Saturday) and what is wanted from you (say what you bring). Every row says "Still needed". | A picnic basket on a red checked cloth, 'Saturday picnic: who brings what?' and 'Pick something from the list or add your own.' Six rows from Salad to Plates and cups, each with 'Still needed' and a filled green 'I'll bring it'. At 375 px one column, at 1280 px pairs with everything down to 'Something else' in view. |
| 2 | Without typing a name press "I'll bring it" in the last row, Plates and cups. | You notice at once what is missing: the cursor stands in the name field, which is in view, and "Add your name first." stands right under it (at 1280 px right beside it). | The page went back to its top, the cursor stood in the outlined name field, and 'Add your name first.' stood in a yellow box right under it, at 1280 px right beside it, in the place of the hint. The same words showed for a moment at the top. |
| 3 | Type your name, press "I'll bring it" beside Bread and keep your eyes on the row. | The row answers where you pressed: it is tinted, a tick pops onto the bread, a small +1 shows on it for a moment, your name stands beside it. All other rows stay where they were. | The Bread row turned green within half a second, a tick popped onto the picture with a small '+1' above it, '1' and 'Ada (you)' appeared and the button became Remove. No other row moved by a pixel. At the top: 'Thanks, Ada! On the list: Bread.' |
| 4 | Press Remove in that row, then "I'll bring it" again. | Taking back is as easy as bringing. The row goes back to "Still needed" and forth again without a jump, and no question is asked in between. | One press each way and no question: 'Still needed' with a dashed line and the filled button came back with a short '-1', the next press brought tick and name again. Every row kept its place and height, the notice said 'Removed: Bread.' and then 'Thanks, Ada!' again. |
| 5 | Add two things of your own, one short and one of 60 letters. | They stand under "Something else" and look like yours, and removing the lower one does not move the page. The long one wraps inside its row, Remove keeps its size and place. | Ice and the 60-letter blanket stand under 'Something else', green and with 'Ada (you)' like the Bread row. The long one wraps to three lines at 375 px, two at 1280 px, Remove is as big as in the other row and at the same right edge. Removing it did not scroll the page. At 1280 px the field with Add ends exactly where the left column ends. |
| 6 | Become a second visitor and bring Bread and Fruit. | Three kinds of rows tell apart without reading: still needed (dashed line, filled button), brought by somebody else, yours (tinted, with a tick), in dark as easily as in light. | Salad is dashed with a filled button; Bread and Fruit are green with a tick and 'Ben (you)'; Ada's Ice and blanket are plain with a thin line, her name and no button. The three told apart at a glance, in dark as well: there his rows are a lighter green. |
| 7 | Read the Bread row as if you planned the picnic. | It is clear that two people bring bread, who they are, and that you can still join in or step back. | 'Bread 2', below it 'Ada' and, filled, 'Ben (you)', a tick on the bread and Remove at the right: two people bring it and Ben can step back. Somebody who has not picked it sees both names in the same plain style and an outlined 'I'll bring it'. |
| 8 | Become the author, find the entries and press Remove on one of them. Wait five seconds, then press Remove and "Sure?". | The strip at the top and the block "Everything on the list" clearly do not belong to the visitors' page. The first press only asks "Sure?", and the question goes away by itself. The second one takes the row, "Removed." shows in the notice at the top, the list above shows the thing without that name. | A filled 'Author view' strip stands above the cloth and covers nothing; the block has a green frame and the mark 'Only you'. The first press on 'Bread · Ada' turned Remove into a filled 'Sure?', after five seconds it was Remove again. The second try took the row, 'Removed.' stood at the top, and Bread above went from 2 to 1 with only Ben's name. |
| 9 | Open the "Framed" address. | At 375 px the question, the name field and the first four rows are visible without scrolling; the row cut at the lower edge tells you that the list goes on. | At 375 px the question, the name field and the rows Salad to Fruit were in view, and the top edge of Dessert with its button peeked out below them. At 1280 px all six rows fit. |
