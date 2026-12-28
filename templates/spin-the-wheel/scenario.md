---
source_sha256: 7f81411a38b2559cf3920b0f570ddb6aa36c29c852d4678ef48227f2609f51cf
manual: passed
---

# Spin the wheel: manual scenario

The browser test proves that the pick is the option at the pointer and that it is kept. These steps judge what it cannot: look, feel, wording and suspense.

## Setup

1. `node tests/fixtures.js spin-the-wheel` starts the page with the author's wheel and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is decided (what to do tonight) and what to press. The wheel is the largest thing on the screen, and the names on it can be read without turning your head for more than a moment. | "What do we do tonight?" with a wheel of eight coloured slices as the largest thing, below the title at 375 px and left of it at 1280 px, and Spin as the one filled button. The names run along the slices and are read at a glance. |
| 2 | Press Spin and watch the wheel until it stands still. | It gets going like something heavy, slows down for about four seconds and creeps to a stop. The pointer ticks against the pegs. In the last second you are curious which one it will be. | It gathered speed for half a second, slowed down and crept to a stop after 4.3 seconds, the pointer pushed aside by the pegs. In the last second the card still changed from one name to the next, "Early night" to "Puzzle" at 1280 px light. |
| 3 | Look at the pick. | The card (below the wheel at 375 px, to its right at 1280 px) and the slice at the pointer name the same option and share its colour. The slice stands clearly at the pointer, never on a line between two. The other names fade but can still be read, and no confetti flies over the pick. | "Early night", "Film night", "Puzzle" and "Long walk" in the four rounds, each time the same name and colour on card and slice, with the pointer well inside the slice. The others went pale in light and dim in dark, all still readable; the confetti stayed around the pointer and left both names free. |
| 4 | Spin three more times. | It is still fun the fourth time: no two turns look the same, and you never wait for a button after the wheel stands still. | Three more turns of 4.3 seconds, each of another length and with another stop. "Spin again" could be pressed the moment the wheel stood still, and "+1" rose beside the number of spins. |
| 5 | Press Take it off the wheel. | The option leaves the disc, the others grow into its place, and in the list it is plain to see which one is off. You can tell how to get it back. | The slice went and seven larger ones filled the disc, the card said "Off the wheel: Cook together", and the page stayed where it was. The list crossed the name out, counted "7 of 8" and had "Put everything back" below it. |
| 6 | Press Edit options, delete everything, type three names with the phone keyboard or press a quick set. | "One per line" is clear without trying. The number of options counts along, and with the keyboard open one short swipe brings Save options into view. While lines of your own stand in the box, the quick sets are pale and cannot replace them. Spin waits until you save; then you see the new wheel swing into place without scrolling. | "Options, one per line" over the box, the number went from "0 of 40" to "3 of 40", the quick sets were pale and the card said "Save your options, then spin." In a window as low as with a phone keyboard one flick brought Save options into view, and the cursor stayed in the box. After saving the wheel of three swung into place in full view. |
| 7 | Save a wheel with one very long option (40 characters) beside short ones. | The long one ends in "…" on the disc and stands in full in the list below. All labels stay about one size. | "Walk along the r…" on the disc and all 40 characters in the list, on one line also at 375 px. Its label is a little smaller than "Cinema" and "Sushi" beside it. |
| 8 | Fill the wheel with "1 to 10", spin, and read the numbers at the pointer. | No two neighbours share a colour, and every label is readable on its colour, in dark as in light. | Ten slices, no two neighbours in one colour, large numbers readable on each, white on the deep colours and dark on the bright ones. The pick, 2 at 375 px, 4 and 10 at 1280 px, stood upright at the pointer. |
| 9 | Become the author and find the wheels in use. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A row says how much a visitor spins, not what they typed. Press Remove once: it asks "Sure?" in a strong colour, nothing goes, and after four seconds it is "Remove" again. | A filled strip "Author view" on top and a framed block "Only you" below. The row said "10 options · 5 spins · just now" and no name from the wheel. "Sure?" was filled red in light and pink in dark, the row stayed, and four seconds later it was "Remove" again. |
| 10 | Open the "Framed" address and spin. | At 375 px the whole wheel, Spin and the name of the pick are visible together without scrolling. | At 375 px the whole wheel, "Spin again" and the name, "Bake bread" in light and "Early night" in dark, stood in the frame together without scrolling. |
