---
source_sha256: 413c66bdffeea3491e6e827d21e6320eafa2b7944e75a7d192fd085dbeee45ff
manual: todo
---

# Blog post: manual scenario

The browser test proves that the post opens whole and its link works. These steps judge what it cannot: how it reads and looks.

## Setup

1. `node tests/fixtures.js blog-post` starts the page and prints its addresses. The post saves nothing and looks the same to everybody.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the post is about (tomatoes on a balcony), who wrote it and how long it takes. The first paragraph starts on the first screen. | |
| 2 | Read the post to the end at your own pace. | You never lose the line when you jump to the next one: lines are neither so long nor so close that the eye slips. The first paragraph is a little larger than the others. | |
| 3 | Stop at the picture. | Three plants in pots, the tallest by the drainpipe on the right, as the post tells it. In dark it is the same balcony by night, with lit windows behind the railing. | |
| 4 | Look at the picture again at 375 px, from arm's length. | Pots, fruit and the bird can still be told apart, and the caption reads without zooming. | |
| 5 | Scroll fast from top to bottom and stop where your eye stops. | It stops at the heading in the middle, the picture and the quote. The quote is clearly a quote, not another heading. | |
| 6 | Read what stands below the last line of the post. | It is quieter than the post and still readable. As a reader you know where comments would be, and that there are none when the corner is empty. The links are clearly not written by the author of the post. | |
| 7 | Open the "Framed" address. | At 375 px title, author and the beginning of the text are visible without scrolling. The text keeps its margins on both sides. | |
