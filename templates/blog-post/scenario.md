---
source_sha256: 13a27312b3f1f1de1affa9fcd8175ea62f4274595cfb79301d34cd54c6a7e76d
manual: passed
---

# Blog post: manual scenario

The browser test proves that the post opens whole and its link works. These steps judge what it cannot: how it reads and looks.

## Setup

1. `node tests/fixtures.js blog-post` starts the page and prints its addresses. The post saves nothing and looks the same to everybody.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what the post is about (tomatoes on a balcony), who wrote it and how long it takes. The first paragraph starts on the first screen. | Read at a glance: 'What a year of balcony tomatoes taught me', Lena Park, 1 min read. The whole first paragraph and the second one stand on the first screen, the picture begins under them; all four the same. |
| 2 | Read the post to the end at your own pace. | You never lose the line when you jump to the next one: lines are neither so long nor so close that the eye slips. The first paragraph is a little larger than the others. | At 375 px 34 to 38 characters a line, at 1280 px 61 to 65, with 1.7 line height; no line was lost. The first paragraph is larger (20 against 18 px, on the wide screen 21.6 against 19.2) and starts there with a big green L. |
| 3 | Stop at the picture. | Three plants in pots, the tallest by the drainpipe on the right, as the post tells it. In dark it is the same balcony by night, with lit windows behind the railing. | Three clay pots grow taller from left to right, the tallest beside the drainpipe on the right. Dark shows the same balcony under a night sky with a yellow moon and lit windows between the bars. |
| 4 | Look at the picture again at 375 px, from arm's length. | Pots, fruit and the bird can still be told apart, and the caption reads without zooming. | At 375 px pots, red tomatoes, the watering can and the brown bird on the railing are told apart in light and dark; the caption takes two lines of 13.6 px and reads without zooming. |
| 5 | Scroll fast from top to bottom and stop where your eye stops. | It stops at the heading in the middle, the picture and the quote. The quote is clearly a quote, not another heading. | The eye stops at the picture, at 'Water less often, but deeper' and at the quote: centred italics between two lines under a green quotation mark, unlike the upright bold heading on the left. |
| 6 | Read what stands below the last line of the post. | It is quieter than the post and still readable. As a reader you know where comments would be, and that there are none when the corner is empty. The links are clearly not written by the author of the post. | Below a thin line, small and muted: 'See a round button in the corner? It opens the comments.' No button stood there, so no comments. The underlined links under it name BrewPage, GitHub and Yasna, not Lena; readable in dark too. |
| 7 | Open the "Framed" address. | At 375 px title, author and the beginning of the text are visible without scrolling. The text keeps its margins on both sides. | At 375 px title, Lena Park, both first paragraphs and the top of the picture are visible without scrolling, with an even margin left and right; at 1280 px the same with the big L. |
