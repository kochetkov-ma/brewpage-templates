---
source_sha256: 750c2f3e0c59867588a4b49eac0d897b5ff5eaa00ab557b9919f1818be393e18
manual: todo
---

# Pocket Pairs: manual scenario

The browser test proves that moves, pairs and the best score are counted. These steps judge what it cannot: look, feel, rhythm and the wish for one more round.

## Setup

1. `node tests/fixtures.js pocket-pairs` starts the page with no saved game and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You know that this is a memory game with twelve tiles and that few moves are good. The tiles are the loudest thing on the page. | |
| 2 | Turn one tile and wait. | It turns over like a card, not like a picture that is swapped. It stays open as long as you like, and the line under the tiles names what you see. | |
| 3 | Turn a second tile that does not match. If it does by luck, take the next two. | Both shake a little and get a rust-red edge. They stay open long enough to remember them and turn back before you get impatient. Next time tap a third tile at once: it opens and the two close. | |
| 4 | Find the first pair. | A tick is stamped on both tiles, they hop once, a small "−1" shows above the pairs left, clear of the frame around them. You can tell found tiles from closed ones at a glance. | |
| 5 | Play on until one pair is left, as fast as you can: both thumbs at 375 px, the mouse at 1280 px. | You hit the tile you meant, no tap turns its neighbor, the page does not zoom or scroll. You can tell the six drawings apart by their shape alone, in dark as well. | |
| 6 | Turn the last pair. | The six drawings rain over the table once and are gone within about three seconds. The result names the moves of this round and your best score. "Play again" is in sight without scrolling, and the table has not moved. | |
| 7 | Reload the page. | The finished table is simply there: no rain, no turning, no hopping. "Play again" is still the one filled button. | |
| 8 | Press "Play again" and play a second round. | The tiles close one after another like cards being dealt. Your best score stays in sight and makes you want to beat it. | |
| 9 | Become the author, turn one tile and find the saved games. | The strip at the top and the block "Saved games" clearly do not belong to the visitors' page. A row tells you how far somebody got without opening anything; your own says "You". The first press on Remove only asks "Sure?", the second one removes the game. | |
| 10 | Open the "Framed" address as a new visitor. | At 375 px the title, the rule, all twelve tiles and the line under them are visible without scrolling, and the tiles are still easy to hit. | |
