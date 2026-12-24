---
source_sha256: 246e2df8ec429d7b541e21d039ccac49316693107a2ae2529af1f43568d4c06a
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
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for and where to press for today. Today is the last column and stands out from the six days before it. | "My daily habits" with "Tap a day when you've done it." over five rows of circles; today is the last column, "Thu 24" on a dark disc and a double coloured ring in every row, at 1280 px a tinted column too, the six days before it are thin empty circles. |
| 2 | Press today in the Workout row and watch the row and the ring at the top. | The circle pops and shows a tick, the bead of the same colour fills on the ring, "+1" rises beside the streak and beside the number in the ring, covers no word and no line and is gone within a second. No row moves. | The circle popped and showed a tick, the green bead filled on the ring, "+1" rose in the gap beside the streak and beside the number in the ring and was gone after about 0.8 s; every row stayed on its pixel. In dark the same in mint. |
| 3 | Press yesterday and the day before in the same row. | The three circles are joined by a band and read as one chain. The streak beside the name says 3. | Tue, Wed and Thu are joined by a green band and read as one chain, "3 day streak, best 3". |
| 4 | Press yesterday once more. | The chain visibly breaks in two and the streak falls to 1. It is clear that you took a day back, and as easy to put it in again. | The band is gone, Tue and Thu stand alone, streak and best say 1; the emptied circle is still there to press again, with a pale tint while the mouse rests on it. |
| 5 | Check today in all the other rows, the last one with your eyes on the ring. | When the last bead fills, the ring closes and turns once, in about a second. It feels like a small reward and you can go on at once. | At the last tick the line of the ring closed and all five beads went round once in just under a second, "5 of 5 done today" and "+1"; the next day could be pressed at once. At 375 px the ring and the last row are on one screen. |
| 6 | At 375 px check ten more days quickly with one thumb. | You hit the day you aim at every time. The circles are large enough, no neighbour is checked by mistake. | 375 px: ten days in 2.7 s, each hit up to a third off its centre, all ten landed where aimed and no neighbour changed; the press fields are 46 x 40 px and leave no gap. At 1280 px they are 61 x 60 px, the same result. |
| 7 | Press Month. | The calendar shows the same chain in the same colour. Today keeps its ring, days ahead are plain numbers that do not look like something to press. | December 2026 with 18 and 19 joined by a green band and 22 and 24 single, as in the week; today keeps its ring, 25 to 31 are pale numbers without a circle; "Days done 4 of 24, Day streak 1, Best streak 2". |
| 8 | Pick another habit, then go back two months and forward again. | The colour changes with the habit. The title says which month you look at, the arrow to the future is off again when you are back in this month. | Drink 8 glasses of water turned calendar and numbers blue; back over "November 2026" to "October 2026" with 0 of 31, forward again to "December 2026", where the arrow to the future is pale and off. |
| 9 | Become the author and find the trackers. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line gives numbers only and says so. Remove first asks "Sure?" in a strong colour, the next press removes the line. | Filled strip "Author view" on top and a framed block "Only you" below the list with "Counts only, one row per visitor." and "Visitor 1c0a32 · 5 habits · 16 checks · just now"; Remove turned into a filled "Sure?", the next press took the line away and "Removed." stood there. |
| 10 | Open the "Framed" address. | At 375 px the ring, the switch and the first habits are visible without scrolling. The row cut at the lower edge tells you that the list goes on. | 375 px: ring, switch and four habits are in view, under them the line and the upper edge of the fifth row show that the list goes on; at 1280 px all five fit. |
