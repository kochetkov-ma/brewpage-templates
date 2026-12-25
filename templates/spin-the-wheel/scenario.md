---
source_sha256: 29b8663b5f5314cfd2a993e30b7e2682bab259680fefd52dcd5bf54cd90cac2f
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
| 1 | Open the page, look for three seconds, look away. | You can say what is decided (what to do tonight) and what to press. The wheel is the largest thing on the screen, and the names on it can be read without turning your head for more than a moment. | "What do we do tonight?" over a large wheel with eight coloured slices, and Spin as the filled button. The names run along the slices and are read in a moment. |
| 2 | Press Spin and watch the wheel until it stands still. | It gets going like something heavy, slows down for about four seconds and creeps to a stop. The pointer ticks against the pegs. In the last second you are curious which one it will be. | It turned for 4.3 seconds and slowed down to a creep, while the card named the slice passing by. |
| 3 | Look at the pick. | The card (below the wheel at 375 px, to its right at 1280 px) and the slice at the pointer name the same option and share its colour. The slice stands clearly at the pointer, never on a line between two. The other names fade but can still be read, and no confetti flies over the pick. | Card and slice named the same option in the same colour, the pointer stood inside its slice. The other names went pale but stayed readable, and the confetti flew beside the pick, not over it. |
| 4 | Spin three more times. | It is still fun the fourth time: no two turns look the same, and you never wait for a button after the wheel stands still. | Three more turns of 4.3 seconds, each with another pick, and "Spin again" could be pressed as soon as the wheel stood still. |
| 5 | Press Take it off the wheel. | The option leaves the disc, the others grow into its place, and in the list it is plain to see which one is off. You can tell how to get it back. | The slice went, the seven others filled the disc, the list crossed the name out and counted "7 of 8". "Put everything back" stood under the list. |
| 6 | Press Edit options, delete everything, type three names with the phone keyboard or press a quick set. | "One per line" is clear without trying. The number of options counts along, and with the keyboard open one short swipe brings Save options into view. While lines of your own stand in the box, the quick sets are pale and cannot replace them. Spin waits until you save; then you see the new wheel swing into place without scrolling. | "Options, one per line" over the box, "3 of 40" counted along, the quick sets went pale and Spin waited. With the keyboard open one short swipe brought the whole box and Save options into view, and the field kept the cursor. After saving the new wheel was in sight. |
| 7 | Save a wheel with one very long option (40 characters) beside short ones. | The long one ends in "…" on the disc and stands in full in the list below. All labels stay about one size. | The disc showed "Walk along the r…", the list below the whole 40 characters. The long label is only a little smaller than the short ones. |
| 8 | Fill the wheel with "1 to 10", spin, and read the numbers at the pointer. | No two neighbours share a colour, and every label is readable on its colour, in dark as in light. | Ten slices, no two neighbours in the same colour, and every number was readable on its colour, in dark as well. |
| 9 | Become the author and find the wheels in use. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A row says how much a visitor spins, not what they typed. Press Remove once: it asks "Sure?" in a strong colour, nothing goes, and after four seconds it is "Remove" again. | The strip and the block "Only you" stood apart from the page. A row said "10 options · 5 spins", not what was typed. "Sure?" was filled, nothing went, and it was Remove again by itself. |
| 10 | Open the "Framed" address and spin. | At 375 px the whole wheel, Spin and the name of the pick are visible together without scrolling. | At 375 px the whole wheel, Spin and the name of the pick were in the frame together. |
