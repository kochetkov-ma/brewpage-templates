---
source_sha256: 762fa8f11a41b902d8ac8c7b0fb7c8a47c57fd5a9d32322c85af50afa6999719
manual: passed
---

# Coin Cave: manual scenario

The browser test proves that coins, prices and saves add up. These steps judge what it cannot: look, feel, rhythm and the wish to dig on.

## Setup

1. `node tests/fixtures.js coin-cave` starts the page with no saved game and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You remember a cave with one big rock and a pickaxe, and you know that you tap the rock. Pickaxe and Gem lens look locked, not broken: each names its price. | One big rock with grass on top and a pickaxe leaning on it, in a dark cave; the line above says "Tap the rock to dig." Pickaxe and Gem lens are pale and name their prices, 10 and 35 coins. |
| 2 | Tap the rock five times, slowly, each time at another spot. | The pickaxe strikes the spot you tapped. Chips fly, one "+1" rises, a coin flies into the counter. It feels like a blow, not like a button. | The pickaxe went to each of the five spots. Every tap gave one "+1", chips, a crack and a coin that flew to the counter. |
| 3 | Tap on as fast as you can until you have 15 coins: both thumbs at 375 px, the mouse at 1280 px. | Every tap answers at once and none is swallowed. There is one "+1" at a time, never a heap of them. The page does not zoom, scroll or select text. The Pickaxe row fills up from the left and turns into a filled button at 10 coins. | All fast taps counted, 15 of 15, with one "+1" at a time. The page did not move and no text was selected. The Pickaxe row filled up from the left and was a filled brown button from 10 coins on. |
| 4 | Buy the pickaxe. | You see what you paid ("−10" at the coins) and what you got ("+1" at Coins per tap). The pickaxe spins once and its head is paler than before. Neither mark covers a word, a number or an edge of the box. The new price tells you what you have and what the next one brings. | "−10" stood above the coins and "+1" above Coins per tap, both outside the box and gone within a second. The pickaxe turned once and has a paler head. The row now says "40 coins · 2 → 3 per tap". |
| 5 | Dig until the first gem and watch the rock. | The cracks spread dig by dig, so you feel the gem coming. At the 20th dig the rock splits in two, a gem jumps out and lands in the counter, the cave shakes shortly. It is clearly more than a normal dig. | The cracks grew dig by dig. At the 20th the rock broke in two halves, a green gem came out with a large "+20" and flew off to the counter, and the line said "Gem found! +20 coins." |
| 6 | Read the Gem lens row, then buy the lens and dig on until Clay. | Before you buy you know what a gem pays now and what it will pay. A gem shimmers through the rock from now on. At 40 m a new cave slides up from below, with fossils in the wall and another rock, the sign swings, and the line under the bars says what a tap brings now. You want to know what Stone looks like. | The row said "20 → 24 per gem" before the purchase, and the next gem paid 24. A pale gem shimmered in the rock from then on. At 40 m a red cave with a shell and a bone in the wall slid up, the sign said "Layer: Clay", and the line "Clay pays 4 per tap." Stone is announced in 80 m. |
| 7 | Take your hands away for five seconds. | One short notice at the top says that the game is saved, then it goes. Nothing on the page moves for it, and it never came between two quick taps. | One notice, "Saved · 42 m deep, 72 coins", came after the last tap and was gone about four and a half seconds after the hands left. Nothing on the page moved. |
| 8 | Press Start over once and wait. | The button asks for a second press in a warning colour, and a quick double press does no more than that. After about four seconds it is the old button again, and your coins are all there. | "Press again to start over" in yellow, and a quick double press did no more. Then it was "Start over" again, with 42 m and 72 coins still there. |
| 9 | Become the author, dig once and find the saved games. | The strip at the top and the block "Players" clearly do not belong to the visitors' page. Each row makes sense at a glance: how deep and how rich, below it who and when; your own says "you". The first press on Remove only asks "Sure?", the second one removes that game. | The strip and the framed block "Players" stand apart. A row says "42 m deep, 72 coins", the visitor and the time below it; the own one says "you". The first press asked "Sure?", the second one removed that game only. |
| 10 | Open the "Framed" address as a new visitor and dig ten times. | At 375 px the counters, the rock and both upgrades are visible without scrolling. No grass or pickaxe lies over the sign or the players. The smaller rock is still easy to hit with either thumb. | At 375 px the counters, the rock and both upgrades were in the frame before and after ten digs, and all ten counted. The rock is 142 px wide there. The sign and the number of players stayed clear. |
