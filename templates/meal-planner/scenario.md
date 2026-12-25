---
source_sha256: 4501c9117a5e0eb5c16c0b0825c578e41587ae1e62c2bfdbc43959493e1e3333
manual: passed
---

# Meal planner: manual scenario

The browser test proves that dinners add up into one list and that several people can change it. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js meal-planner` starts the page with an empty week and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what to do (pick a dinner for each evening) and what you get for it (one shopping list). No word says yet that others can change this week. Only the evening of today is marked "Today". | "Pick a dinner for each evening. The ingredients add up into one shopping list". Only Friday, the day of the walk, said "Today"; no word about others. |
| 2 | Press Wednesday and look at the dishes without choosing. | They open inside Wednesday and all of them are in sight without scrolling. Every dish is recognized by its drawing, and the minutes tell the quick ones from the slow ones. | All eight dishes opened inside Wednesday, in sight, each with its drawing and minutes from 20 to 60. |
| 3 | Pick Tomato pasta. | The dishes close, the plate pops into the row of Wednesday, all other evenings keep their size. The line about saving goes from "Saving..." to "All saved." without asking for your attention. "New week" stands to the left of "Fill the week" now, which has not moved. | The dishes closed, the pasta stood in Wednesday, no evening changed its height. "Saving..." became "All saved." New week appeared to the left, Fill the week did not move. |
| 4 | Press "Fill the week". | The free evenings fill one after the other, from Monday on, in about half a second. Wednesday keeps the pasta. The week looks like something you would cook. "Fill the week" stays in its place and is greyed out, "New week" beside it can be pressed. | The evenings filled from Monday on in about half a second. Wednesday kept the pasta. Fill the week went grey in its place. |
| 5 | On a narrow page open the shopping list. Read it as if you stood in the shop. | The aisles are told apart at a glance, name and amount of a line belong together, and no amount is odd (no 183 g, no half onions). | Four aisles with headings, name left and amount right: 1.5 kg potatoes, 3 onions, 1 bunch of basil. No odd amount. |
| 6 | Tick four lines with one thumb, one of them twice. | Each tick answers at once and is easy to hit; ticked lines step back but can still be read. The bar grows, the count follows, no line jumps to another place. | Each tick answered at once. Ticked lines were struck through but readable, the count said "3 of 20 in the basket", no line moved. |
| 7 | Press "+" beside "Cooking for" and look at the ticked lines. | It is clear why they are open again: each says how much more is needed, and of how much. | The ticked lines opened again and said "1 bunch more of 2 bunches", "2 more of 6". |
| 8 | Become a second visitor and change Monday. | You find the week of the first visitor, the line below the title says that everybody who sees this week can change it, and you change it as if it were yours; nothing suggests that you broke something of somebody else's. | The second visitor found the week and "Everybody who sees this week can change it." Monday changed like an own one. |
| 9 | Press "New week", then "Keep this week". | The question opens right there and says what would be lost and for whom, both answers can be told apart without reading twice, and nothing has changed after "Keep this week". | The question opened above Monday: it clears the dinners, the ticks and everything added, for everybody. After "Keep this week" nothing had changed. |
| 10 | Become the author, find who changed the week, press Remove on one of them, twice, quickly. Wait until the question is gone, press Remove again and, a second later, "Sure?". | The strip at the top and the block "Who changed the week" clearly do not belong to the visitors' page. Each row says all that person changed, typed words first and strongest. The two quick presses only turn the button into "Sure?", which goes away by itself. After the answer one row goes, "Removed." stands in the block, and the week above follows. | Two rows, each with all that person changed. Two quick presses only asked "Sure?", which went away after 3 s. Then one row went, "Removed." stood in the block and the week followed. |
