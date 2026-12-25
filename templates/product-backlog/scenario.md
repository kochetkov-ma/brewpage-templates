---
source_sha256: 8628daab512b3f9129f64f5f078a27cb2e8284f201964f33af694b1fb98d914d
manual: todo
---

# Product backlog: manual scenario

The browser test proves that moves are saved and shared. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js product-backlog` starts the page with an untouched board and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the list is (tasks, the most important first) and what you can do with it (change the order). The first task stands out by its yellow number. | |
| 2 | Take the first task by its dots and move it slowly down to the fifth place, with the thumb at 375 px, with the mouse at 1280 px. | The card lifts off the board and stays under the finger without lag. The others make room one by one, so you see where it will land before you let go. The page itself does not scroll under your thumb. | |
| 3 | Let go and watch. | The card settles without a jump. The numbers are right at once, a small "changed" shows for a moment under the new number and touches neither the dots nor the title, the notice names the task and its new place. | |
| 4 | At 375 px take the task at the lower edge of the screen and hold it at that edge. | The page scrolls by itself, calmly enough to stop at the place you want. | |
| 5 | Swipe up and down over the middle of the cards, not over the dots. | At 375 px the page scrolls and no card moves. At 1280 px the wheel does the same. | |
| 6 | Press the title of "Dark mode" and read the opened card. | Who does it, how important and how large it is can be read in one look. Up, Down and Move to top are easy to hit with the thumb. | |
| 7 | In the opened card press the related task "Onboarding checklist". | The page glides to that task, it opens and lights up for a moment. You do not lose your bearings. | |
| 8 | At 1280 px, using only the keyboard, move a task two places down by its dots, then cancel a second move with Escape. At 375 px press Down three times in an opened card without moving your thumb. | The line under or beside the board told you how. You always see which card you are moving, its number tells the place it would get, and after Escape everything is where it was. Down stays under your thumb while the other cards pass. | |
| 9 | Become a second visitor, move another task, then read "Latest moves". | Your own move and that of the other person tell apart ("You", "Visitor" and four characters). The first visitor's task is still where it was dropped, unless your move pushed it one place. | |
| 10 | Move two more tasks as the second visitor, then become the author. Read the line above the rows, press Remove on the top row, wait, press it again and confirm, then press "Reset to the starting order". | The block with all moves clearly does not belong to the visitors' page. Before you press you know that Remove takes back every move of that person since the row below, and that is what the board shows then, and that a lower row normally changes nothing on it. The button turns into "Sure?", clearly a question, and back again when you do nothing. Reset asks once, in place, and both answers say what they do. | |
