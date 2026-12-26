---
source_sha256: 032fb4995e1e24e362e1125ca5f8203dc01a327ab702b3271dd959d8858dba0e
manual: passed
---

# Product backlog: manual scenario

The browser test proves that moves are saved and shared. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js product-backlog` starts the page with an untouched board and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the list is (tasks, the most important first) and what you can do with it (change the order). The first task stands out by its yellow number. | "What do we build next?" over eight numbered tasks and "Drag a task by its handle to where it belongs." Only the 1 stood on a gold circle; dark the same. |
| 2 | Take the first task by its dots and move it slowly down to the fifth place, with the thumb at 375 px, with the mouse at 1280 px. | The card lifts off the board and stays under the finger without lag. The others make room one by one, so you see where it will land before you let go. The page itself does not scroll under your thumb. | The card lifted with a gold edge and a shadow and stayed exactly under the finger or mouse. Its number counted 1 to 5 while the others moved up one by one and left a gap; the page did not scroll. |
| 3 | Let go and watch. | The card settles without a jump. The numbers are right at once, a small "changed" shows for a moment under the new number and touches neither the dots nor the title, the notice names the task and its new place. | The card settled without a jump as 5, the others were 1 to 8 at once. A small "changed" stood under the 5 for 0.9 s, clear of the dots, the title and the card's edge. "Saved: “Export reports to CSV” is now #5." |
| 4 | At 375 px take the task at the lower edge of the screen and hold it at that edge. | The page scrolls by itself, calmly enough to stop at the place you want. | At 375 px the page scrolled evenly, about 380 px in a second, stopped when the thumb left the edge, and "Invite teammates by link" landed as #8. At 1280 px the step does not apply: the whole board fits. |
| 5 | Swipe up and down over the middle of the cards, not over the dots. | At 375 px the page scrolls and no card moves. At 1280 px the wheel does the same. | At 375 px the page followed the swipe up and down and the order stayed the same. At 1280 px the wheel moved the page by the 40 px it has and no card. |
| 6 | Press the title of "Dark mode" and read the opened card. | Who does it, how important and how large it is can be read in one look. Up, Down and Move to top are easy to hit with the thumb. | Chen, Medium and 5 points stood in one row under the description. At 375 px Up and Down lay side by side and Move to top over the full width, all 40 px high; at 1280 px all three in one row. |
| 7 | In the opened card press the related task "Onboarding checklist". | The page glides to that task, it opens and lights up for a moment. You do not lose your bearings. | The page glided down, "Onboarding checklist" opened, lit up in gold for a moment and kept a gold edge. It stood whole at the lower end of the screen, with its number. |
| 8 | At 1280 px, using only the keyboard, move a task two places down by its dots, then cancel a second move with Escape. At 375 px press Down three times in an opened card without moving your thumb. | The line under or beside the board told you how. You always see which card you are moving, its number tells the place it would get, and after Escape everything is where it was. Down stays under your thumb while the other cards pass. | The line beside the board named Space, the notice the arrows and Escape. "Dark mode" kept its filled handle and went from 2 to 4, "Place 4 of 8."; after Escape "Move cancelled." and the old order. At 375 px Down stayed in the same spot for three presses, #3 to #6. |
| 9 | Become a second visitor, move another task, then read "Latest moves". | Your own move and that of the other person tell apart ("You", "Visitor" and four characters). The first visitor's task is still where it was dropped, unless your move pushed it one place. | "You moved “Dark mode” #4 → #6" stood above "Visitor" with four characters and "#2 → #1". The first visitor's task was still #1. |
| 10 | Move two more tasks as the second visitor, then become the author. Read the line above the rows, press Remove on the top row, wait, press it again and confirm, then press "Reset to the starting order". | The block with all moves clearly does not belong to the visitors' page. Before you press you know that Remove takes back every move of that person since the row below, and that is what the board shows then, and that a lower row normally changes nothing on it. The button turns into "Sure?", clearly a question, and back again when you do nothing. Reset asks once, in place, and both answers say what they do. | Block with its own edge and "Only you", the line above the rows says what Remove takes back. "Sure?" on a filled button went back to "Remove"; after the second round the board had the order written in the row below. Reset asked in place, "Yes, reset" or "Keep the moves", then "Every move is removed." |
