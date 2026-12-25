---
source_sha256: ff636971e8bdf71a56bc800a2d1452df000b7f5d25df3f4f7e5b2e635d53187d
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
| 1 | Open the page, look for three seconds, look away. | You know that all nine tiles should be lit. Lit tiles look like lamps that are on, dark ones like lamps that are off, not like buttons that are disabled. | "Light all nine tiles." and "6 of 9 lit". Lit tiles glow with a star, dark ones keep their number and a dashed ring, so they look switched off, not disabled. |
| 2 | Read the sentence and look at the small picture beside it. Say which tiles will flip when you tap tile 1, then tap it. | You were right: 1, 2 and 4. The tapped tile turns first and its neighbors follow, so you see where the move came from. | The picture shows a cross. Tile 1 flipped 1, 2 and 4: tile 1 at once, its neighbors a tenth of a second later. |
| 3 | Only at 1280 px: move the mouse over the tiles, then walk over them with the Tab key. | A ring marks the tiles a press would flip, before you press. It is as clear on lit tiles as on dark ones. | With the mouse on tile 5 a ring marked 2, 4, 5, 6 and 8. With Tab on tile 2 it marked 1, 2, 3 and 5. |
| 4 | Try to light all nine without help for two minutes. | After a few taps you begin to plan instead of guessing. The number of lit tiles may fall on the right way, and that makes you think instead of giving up. When somebody else undoes nine lit tiles, the line under them says so. You do not want to stop. | Solved by hand in every round: the first board in 3 taps, the next in 5 to 7. The number fell on the right way, for example 6, 5, 4 and then 9. You learn to look for dark tiles that form the cross of one tile. After a tap of another visitor the line said "Somebody else changed the board. Light all nine again." |
| 5 | Tap two tiles far apart at nearly the same moment: both thumbs at 375 px, two quick clicks at 1280 px. | Both taps count and both crosses turn. You never tap a tile again because you doubt that it heard you. | Both taps counted and both crosses turned at once. |
| 6 | Start the command anew and tap the tiles 1, 5 and 9. | The board glows, rays turn behind the lamps, sparks fly once. "Checking the board…" becomes "Your team won!" within five seconds and does not spoil the moment. The rays stay behind every word and behind "Play again". | The board glowed, rays turned behind the lamps, small stars flew once. "All nine lit! Checking the board…" became "All nine lit. Your team won!" after a little over four seconds. The rays stayed behind the words and "Play again". |
| 7 | Press "Play again", solve that board and press it once more. | The glow goes, the tiles turn into another pattern, and it is clear at once that a new round has begun. The second new board differs from the first, and both make you think. | The glow went and another pattern stood there. The next board differed again; the first new one asked for five taps, the second for four. |
| 8 | Tap one tile and become a second visitor. | You find the board exactly as the first visitor left it. The line under it explains why, before you wonder who played here. | The second visitor found the same tiles lit. "Everyone who opens this page plays on the same board." stood under them. |
| 9 | Become the author and find the moves. | The strip at the top and the block "All moves" clearly do not belong to the visitors' page. You can guess what removing a move does to the board before you press Remove. The first press only asks "Sure?" on the same button and the question goes away by itself; the second one removes that move, and the line below the next one says so. | The strip and the block "All moves" stood apart from the game. A row names the tile, the visitor and the time. "Sure?" went back to Remove by itself; the second press later took the move, and "Tile 4 removed. The board changed for everyone." stood in the next row. |
| 10 | Open the "Framed" address. | At 375 px the rule, all nine tiles and the line under them are visible without scrolling, and the tiles are still easy to hit with either thumb. | At 375 px the rule, all nine tiles and the line under them were whole in the frame. A tile is 82 by 65 px. |
