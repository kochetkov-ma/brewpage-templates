---
source_sha256: 3bfc729e364a73323f649172e5831317598ea700e7eba0050f26b6eb6b10752b
manual: passed
---

# Pocket Pairs: manual scenario

The browser test proves that moves, pairs and the best score are counted. These steps judge what it cannot: look, feel, rhythm and the wish for one more round.

## Setup

1. `node tests/fixtures.js pocket-pairs` starts the page with no saved game and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You know that this is a memory game with twelve tiles and that few moves are good. The tiles are the loudest thing on the page. | Twelve big closed tiles in a frame, "0 moves" and "6 pairs left" above them, and one rule: find all six pairs in as few moves as you can. The tiles are the loudest thing in all four. |
| 2 | Turn one tile and wait. | It turns over like a card, not like a picture that is swapped. It stays open as long as you like, and the line under the tiles names what you see. | The tile swung round its middle like a card, and the drawing came only with the front. After five seconds it was still open and the line said "Cross. Pick another tile." |
| 3 | Turn a second tile that does not match. If it does by luck, take the next two. | Both shake a little and get a rust-red edge. They stay open long enough to remember them and turn back before you get impatient. Next time tap a third tile at once: it opens and the two close. | Both got a thin rust-red edge and shook, the line said "Cross and Star. Try again." and they closed after about 0.9 seconds. Next time a quick third tap opened its tile and the two closed. |
| 4 | Find the first pair. | A tick is stamped on both tiles, they hop once, a small "−1" shows above the pairs left, clear of the frame around them. You can tell found tiles from closed ones at a glance. | A tick came up on both tiles, they hopped once, and a small "−1" stood above "5 pairs left", clear of the frame. Found tiles lose their green and keep a colored drawing, closed ones stay green, in dark too. |
| 5 | Play on until one pair is left, as fast as you can: both thumbs at 375 px, the mouse at 1280 px. | You hit the tile you meant, no tap turns its neighbor, the page does not zoom or scroll. You can tell the six drawings apart by their shape alone, in dark as well. | Eight to ten quick taps without a pause, at 375 px also with both thumbs on two tiles at once: every one turned the tile I meant, none turned a neighbor, no zoom and no scrolling. Circle, triangle, star, diamond, cross and moon differ by shape alone, in dark too. |
| 6 | Turn the last pair. | The six drawings rain over the table once and are gone within about three seconds. The result names the moves of this round and your best score. "Play again" is in sight without scrolling, and the table has not moved. | The drawings rained over the table once and were gone after about 2.2 seconds. "All six pairs in 10 moves! Best score: 10." with "Play again" beside it, in sight without scrolling; the table stayed where it was. |
| 7 | Reload the page. | The finished table is simply there: no rain, no turning, no hopping. "Play again" is still the one filled button. | The finished table was there at once with "Saved game restored.", no rain, no turning and no hopping. "Play again" is the only filled button. |
| 8 | Press "Play again" and play a second round. | The tiles close one after another like cards being dealt. Your best score stays in sight and makes you want to beat it. | The tiles closed one after another from the top left, like cards being dealt. "Best 10" stayed in sight, and at 375 px light a second round in 8 moves made it "Best 8". |
| 9 | Become the author and find the saved games. | The strip at the top and the block "Saved games" clearly do not belong to the visitors' page. A row tells you how far somebody got without opening anything. The first press on Remove only asks "Sure?", the second one removes the game. | A strip "Author view" on top, a framed block "Only you, Saved games" below. Rows such as "2 of 6 pairs · 4 moves" tell how far somebody got. A quick double press only asked "Sure?" and went back after 4 seconds; two more presses took that game away and the line said "Removed." |
| 10 | Open the "Framed" address as a new visitor. | At 375 px the title, the rule, all twelve tiles and the line under them are visible without scrolling, and the tiles are still easy to hit. | At 375 px the title, the rule, twelve tiles of 68 by 53 px and the line under them end at 393 of 640 px, no scrolling. I played a whole round there and no tap missed. At 1280 px all of it fits too. |
