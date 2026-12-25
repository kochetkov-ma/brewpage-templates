---
source_sha256: 0f3ca0235554af6ccaccd5ec94c8ebf01a41335f24bdb755e6d900a24a259f08
manual: passed
---

# Habit tracker: manual scenario

The browser test proves that days are kept and streaks are counted. These steps judge what it cannot: look, feel, wording and the wish to come back tomorrow.

## Setup

1. `node tests/fixtures.js habit-tracker` starts the page with nothing checked and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for and where to press for today. Today is the last column and stands out from the six days before it. | "My daily habits" and "Tap a day when you've done it." Today is the last column, lighter than the six before it. |
| 2 | Press today in the Workout row and watch the row and the ring at the top. | The circle pops and shows a tick, the bead of the same colour fills on the ring, "+1" rises beside the streak and beside the number in the ring, covers no word and no line and is gone within a second. No row moves. | The circle showed a tick, the bead filled, "+1" stood at the streak and in the ring for 0.8 s and covered nothing. No row moved. |
| 3 | Press yesterday and the day before in the same row. | The three circles are joined by a band and read as one chain. The streak beside the name says 3. | Three circles joined by a band; the streak said 3. |
| 4 | Press yesterday once more. | The chain visibly breaks in two and the streak falls to 1. It is clear that you took a day back, and as easy to put it in again. | The chain broke in two and the streak fell to 1. One more press brought 3 back. |
| 5 | Check today in all the other rows, the last one with your eyes on the ring. | When the last bead fills, the ring closes and turns once, in about a second. It feels like a small reward and you can go on at once. | With the fifth bead the ring closed and turned once, in 0.9 s. |
| 6 | At 375 px check ten more days quickly with one thumb. | You hit the day you aim at every time. The circles are large enough, no neighbour is checked by mistake. | Ten quick days all landed where aimed, no neighbour was checked. The circles' touch area is 46 by 40 px. |
| 7 | Press Month. | The calendar shows the same chain in the same colour. Today keeps its ring, days ahead are plain numbers that do not look like something to press. | December showed the same chain in the same green. Today kept its ring, days ahead were plain grey numbers. |
| 8 | Pick another habit, then go back two months and forward again. | The colour changes with the habit. The title says which month you look at, the arrow to the future is off again when you are back in this month. | The colour went from green to yellow with the habit. The title said October 2026, and back in December the arrow to the future was off. |
| 9 | Become the author and find the trackers. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line gives numbers only and says so. Remove first asks "Sure?" in a strong colour, the next press removes the line. | The strip "Author view" and the framed block "Only you" stand apart. A line says "5 habits, 17 checks". "Sure?" came in full colour and went away by itself; the second press removed the line. |
| 10 | Open the "Framed" address. | At 375 px the ring, the switch and the first habits are visible without scrolling. The row cut at the lower edge tells you that the list goes on. | At 375 px the ring, the switch and the first habits were in the frame, and a cut row showed that the list goes on. |
