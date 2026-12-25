---
source_sha256: 0f3ca0235554af6ccaccd5ec94c8ebf01a41335f24bdb755e6d900a24a259f08
manual: todo
---

# Habit tracker: manual scenario

The browser test proves that days are kept and streaks are counted. These steps judge what it cannot: look, feel, wording and the wish to come back tomorrow.

## Setup

1. `node tests/fixtures.js habit-tracker` starts the page with nothing checked and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for and where to press for today. Today is the last column and stands out from the six days before it. | |
| 2 | Press today in the Workout row and watch the row and the ring at the top. | The circle pops and shows a tick, the bead of the same colour fills on the ring, "+1" rises beside the streak and beside the number in the ring, covers no word and no line and is gone within a second. No row moves. | |
| 3 | Press yesterday and the day before in the same row. | The three circles are joined by a band and read as one chain. The streak beside the name says 3. | |
| 4 | Press yesterday once more. | The chain visibly breaks in two and the streak falls to 1. It is clear that you took a day back, and as easy to put it in again. | |
| 5 | Check today in all the other rows, the last one with your eyes on the ring. | When the last bead fills, the ring closes and turns once, in about a second. It feels like a small reward and you can go on at once. | |
| 6 | At 375 px check ten more days quickly with one thumb. | You hit the day you aim at every time. The circles are large enough, no neighbour is checked by mistake. | |
| 7 | Press Month. | The calendar shows the same chain in the same colour. Today keeps its ring, days ahead are plain numbers that do not look like something to press. | |
| 8 | Pick another habit, then go back two months and forward again. | The colour changes with the habit. The title says which month you look at, the arrow to the future is off again when you are back in this month. | |
| 9 | Become the author and find the trackers. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line gives numbers only and says so. Remove first asks "Sure?" in a strong colour, the next press removes the line. | |
| 10 | Open the "Framed" address. | At 375 px the ring, the switch and the first habits are visible without scrolling. The row cut at the lower edge tells you that the list goes on. | |
