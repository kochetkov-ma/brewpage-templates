---
source_sha256: 4793f8f17a959cb4e6470fbcf3fc862d955a60e9eaaf1c763657d6add3e265e1
manual: passed
---

# Signal Grid: manual scenario

The browser test proves that everybody's taps end up on one board. These steps judge what it cannot: look, feel, wording and fun.

## Setup

1. `node tests/fixtures.js signal-grid` starts the page with a new board and prints its addresses. "Visitor" is the page where you become somebody else or the author; the board stays the same for all of them.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You know that all nine tiles should be lit. Lit tiles look like lamps that are on, dark ones like lamps that are off, not like buttons that are disabled. | Nine numbered lamps with "6 of 9 lit" above them: six glow yellow-green with a star, three are dark glass with a dashed ring and still look like lamps. Same in dark and at 1280 px, where the rule stands to the left of the board. |
| 2 | Read the sentence and look at the small picture beside it. Say which tiles will flip when you tap tile 1, then tap it. | You were right: 1, 2 and 4. The tapped tile turns first and its neighbors follow, so you see where the move came from. | Said 1, 2 and 4 from the small picture and was right. Tile 1 turned over first, 2 and 4 followed a moment later, and the count went from 6 to 5. Same in all four. |
| 3 | Only at 1280 px: move the mouse over the tiles, then walk over them with the Tab key. | A ring marks the tiles a press would flip, before you press. It is as clear on lit tiles as on dark ones. | At 1280 px the mouse on tile 5 put a ring on 2, 4, 5, 6 and 8: light on dark tiles, dark on lit ones, both easy to see. With Tab, tile 9 ringed 6, 8 and 9 and had a blue frame of its own. Light and dark the same; not a step at 375 px. |
| 4 | Try to light all nine without help for two minutes. | After a few taps you begin to plan instead of guessing. The number of lit tiles may fall on the right way, and that makes you think instead of giving up. When somebody else undoes nine lit tiles, the line under them says so. You do not want to stop. | Played one new board by hand at 375 px light: lit the top row first, stood at 8 of 9 with only tile 9 dark, and had to plan five more taps that took the count down before all nine were lit. In the other three the last taps were worked out beforehand. In all four another visitor then took a move back and the line said "Somebody else changed the board. Light all nine again." |
| 5 | Tap two tiles far apart at nearly the same moment: both thumbs at 375 px, two quick clicks at 1280 px. | Both taps count and both crosses turn. You never tap a tile again because you doubt that it heard you. | Tiles 1 and 9 together, then 3 and 7: all four marked at once, both crosses turned each time, the board went from 4 lit to 6 to 0 as it should. Two thumbs at 375 px, two quick clicks at 1280 px. |
| 6 | Start the command anew and tap the tiles 1, 5 and 9. | The board glows, rays turn behind the lamps, sparks fly once. "Checking the board…" becomes "Your team won!" within five seconds and does not spoil the moment. The rays stay behind every word and behind "Play again". | Glow and turning rays at once, sparks flew once and were gone after about 2 seconds. "All nine lit! Checking the board…" became "All nine lit. Your team won!" after 3.2 seconds. The rays stay behind the words and behind "Play again" in light and dark. |
| 7 | Press "Play again", solve that board and press it once more. | The glow goes, the tiles turn into another pattern, and it is clear at once that a new round has begun. The second new board differs from the first, and both make you think. | The glow went and the tiles turned into another pattern, for example 2 lit, and after that win 8 lit. The second new board differed from the first every time; they took five taps and then four. |
| 8 | Tap one tile and become a second visitor. | You find the board exactly as the first visitor left it. The line under it explains why, before you wonder who played here. | The second visitor found the same tiles lit as the first one had left. Under them: "Everyone who opens this page plays on the same board." Same in all four. |
| 9 | Become the author and find the moves. | The strip at the top and the block "All moves" clearly do not belong to the visitors' page. You can guess what removing a move does to the board before you press Remove. The first press only asks "Sure?" on the same button and the question goes away by itself; the second one removes that move, and the line below the next one says so. | A green strip "Author view" on top and a framed block "Only you, All moves" below the board. A quick double press only asked "Sure?", after 4 seconds it was "Remove" again. The next two presses took tile 4 away (tile 7 in 375 px light), its cross turned back and the next row said "Tile 4 removed. The board changed for everyone." |
| 10 | Open the "Framed" address. | At 375 px the rule, all nine tiles and the line under them are visible without scrolling, and the tiles are still easy to hit with either thumb. | At 375 px the rule, nine tiles of 82 by 65 px and the line under them end at 428 of 640 px, no scrolling. Tiles 9 and 3 answered to the first touch. At 1280 px the frame shows all of it too. |
