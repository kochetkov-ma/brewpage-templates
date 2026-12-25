---
source_sha256: dff9fa6ee4b456938b0f6809c03a892a6e2c7c1faab900b90ace9b8c6fb506b4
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
| 1 | Open the page, look for three seconds, look away. | You can say what the page is for and where to press for today. Today is the last column and stands out from the six days before it. | 'My daily habits', 'Tap a day when you've done it' and a ring with 0 of 5 done today say it at once. Fri 25 sits last with a filled date and thick double circles in five colours, the six days before are thin grey ones; at 1280 px its column is tinted too. Dark the same. |
| 2 | Press today in the Workout row and watch the row and the ring at the top. | The circle pops and shows a tick, the bead of the same colour fills on the ring, "+1" rises beside the streak and beside the number in the ring, covers no word and no line and is gone within a second. No row moves. | The Workout circle swelled a little and got its tick, the green bead on top of the ring filled, the streak and the ring both went from 0 to 1. '+1' rose beside each number, touched no word or line and was gone after 0.8 s. No row moved in any of the four. |
| 3 | Press yesterday and the day before in the same row. | The three circles are joined by a band and read as one chain. The streak beside the name says 3. | Wed 23, Thu 24 and Fri 25 hang together on a pale green band like beads on a string, '3 day streak, best 3' beside the name. In dark the band is a muted green and still easy to see. |
| 4 | Press yesterday once more. | The chain visibly breaks in two and the streak falls to 1. It is clear that you took a day back, and as easy to put it in again. | Thu 24 went empty, both bands disappeared, Wed and Fri stood alone and the streak fell from 3 to 1. With the mouse still on it at 1280 px the day is softly tinted, so it invites a press; one more press brought the band and the 3 back. |
| 5 | Check today in all the other rows, the last one with your eyes on the ring. | When the last bead fills, the ring closes and turns once, in about a second. It feels like a small reward and you can go on at once. | With 'Lights out by 11 pm' the red bead filled, the thin grey line became a full green circle and the five beads went round once in 0.9 s around a big 5, a pleasant finish. The ring stays in view while you press the last row, and a day pressed during the turn counted at once. |
| 6 | At 375 px check ten more days quickly with one thumb. | You hit the day you aim at every time. The circles are large enough, no neighbour is checked by mistake. | Ten days in 1.5 s, each pressed well off its middle, ticked exactly the ten aimed at and no neighbour. At 375 px a day answers on 46 by 40 px, more than its circle; at 1280 px on 61 by 60. Workout then shows two chains, 19-20 and 23-25. |
| 7 | Press Month. | The calendar shows the same chain in the same colour. Today keeps its ring, days ahead are plain numbers that do not look like something to press. | December 2026 has the same green chain 23-24-25, and 19-20 goes on over the week's edge. 25 keeps its double ring, 26 to 31 are pale numbers without a circle and do not react. Below it, at 1280 px on the left: 5 of 25 days done, day streak 3, best 3. |
| 8 | Pick another habit, then go back two months and forward again. | The colour changes with the habit. The title says which month you look at, the arrow to the future is off again when you are back in this month. | 'Drink 8 glasses of water' turned days and numbers blue, light blue in dark. Two steps back read November 2026 and October 2026 with empty circles and 0 of 31, two forward December 2026 with its three blue days, and the right arrow was pale and off again. |
| 9 | Become the author and find the trackers. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line gives numbers only and says so. Remove first asks "Sure?" in a strong colour, the next press removes the line. | A filled green strip 'Author view: ... Visitors never see it.' on top and a green framed block with the badge 'Only you' below the page. 'Visitor d2b9f8, 1 habit, 2 checks, just now' under 'Counts only, one row per visitor.' Remove became a solid green 'Sure?', the next press took the line away and 'Removed.' stood below; the other visitor's 17 checks stayed. |
| 10 | Open the "Framed" address. | At 375 px the ring, the switch and the first habits are visible without scrolling. The row cut at the lower edge tells you that the list goes on. | At 375 px the framed page starts with title, ring and the Week and Month switch, then four whole habits. The fifth is cut just under its top line, only the tips of 'day streak' show, so the list plainly goes on. At 1280 px all five fit. Dark the same. |
