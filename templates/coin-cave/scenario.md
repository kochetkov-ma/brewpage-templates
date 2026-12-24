---
source_sha256: 2c8781a3f3ecd054e2feb4804af124c40981381fdfcf06993258744d7dd00acc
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
| 1 | Open the page, look for three seconds, look away. | You remember a cave with one big rock and a pickaxe, and you know that you tap the rock. Pickaxe and Gem lens look locked, not broken: each names its price. | One big rock in a cave with a pickaxe on it, and "Tap the rock to dig" above. Pickaxe "10 coins · 1 → 2 per tap" and Gem lens "35 coins · 10 → 12 per gem" are pale rows with their price, so they look locked and not broken. Same in all four. |
| 2 | Tap the rock five times, slowly, each time at another spot. | The pickaxe strikes the spot you tapped. Chips fly, one "+1" rises, a coin flies into the counter. It feels like a blow, not like a button. | The pickaxe struck the spot I tapped, chips flew, one "+1" rose and a coin flew into the counter. After five taps the counters stood at 5 and 5, and the first crack was in the rock. |
| 3 | Tap on as fast as you can until you have 15 coins: both thumbs at 375 px, the mouse at 1280 px. | Every tap answers at once and none is swallowed. There is one "+1" at a time, never a heap of them. The page does not zoom, scroll or select text. The Pickaxe row fills up from the left and turns into a filled button at 10 coins. | Ten taps in under half a second, with both thumbs at 375 px and with the mouse at 1280 px: 15 deep, 15 coins, never more than one "+1", no zoom, no scrolling, no text selected. The Pickaxe row filled up from the left and turned into a filled button, brown in light and yellow in dark. |
| 4 | Buy the pickaxe. | You see what you paid ("−10" at the coins) and what you got ("+1" at Coins per tap). The pickaxe spins once and its head is paler than before. Neither mark covers a word, a number or an edge of the box. The new price tells you what you have and what the next one brings. | "−10" above the coins and "+1" above Coins per tap, both clear of words, numbers and the box. The pickaxe spun once and its head was paler. The row then said "40 coins · 2 → 3 per tap" and had filled up a little for the 5 coins left. |
| 5 | Dig until the first gem and watch the rock. | The cracks spread dig by dig, so you feel the gem coming. At the 20th dig the rock splits in two, a gem jumps out and lands in the counter, the cave shakes shortly. It is clearly more than a normal dig. | The cracks spread with the digs and a pale blue star came up in the middle. At the 20th dig the rock split in two, a gem jumped out and flew to the counter, the cave shook, "Gem found! +20 coins." |
| 6 | Read the Gem lens row, then buy the lens and dig on until Clay. | Before you buy you know what a gem pays now and what it will pay. A gem shimmers through the rock from now on. At 40 m a new cave slides up from below, with fossils in the wall and another rock, and the sign swings. You want to know what Stone looks like. | The row said "35 coins · 20 → 24 per gem" before I paid. Then a gem shimmered through the rock. At 40 m a red cave slid up from below with a shell and a bone in the wall and a striped rock, the sign swung to "Layer: Clay", and "Stone in 80 m" made me want to go on. |
| 7 | Take your hands away for five seconds. | One short notice at the top says that the game is saved, then it goes. Nothing on the page moves for it, and it never came between two quick taps. | About two seconds after the last dig "Saved · 40 m deep, 64 coins" stood at the top and was gone about three seconds later. Nothing on the page moved for it, and it never came while I was tapping. |
| 8 | Press Start over once and wait. | The button asks for a second press in a warning colour, and a quick double press does no more than that. After about four seconds it is the old button again, and your coins are all there. | A quick double press only turned the button into "Press again to start over" in yellow. After four seconds it said "Start over" again, and 40 m and 64 coins were all there, also after a reload. |
| 9 | Become the author and find the saved games. | The strip at the top and the block "Players" clearly do not belong to the visitors' page. Each row makes sense at a glance: how deep and how rich, below it who and when. The first press on Remove only asks "Sure?", the second one removes that game. | A brown strip "Author view" on top and a framed block "Only you, Players" below. Rows such as "7 m deep, 7 coins" with visitor and time under them. A quick double press only asked "Sure?"; two more presses took that game away and the line said "Removed." |
| 10 | Open the "Framed" address as a new visitor and dig ten times. | At 375 px the counters, the rock and both upgrades are visible without scrolling. No grass or pickaxe lies over the sign or the players. The smaller rock is still easy to hit with either thumb. | At 375 px counters, rock and both upgrades end at 481 of 640 px, no scrolling. Grass and pickaxe stay clear of the sign and the players. Ten digs with two thumbs on the smaller rock gave 10 m and 10 coins. At 1280 px the same with the mouse. |
