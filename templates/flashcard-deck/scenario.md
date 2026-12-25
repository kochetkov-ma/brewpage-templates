---
source_sha256: e70bf3b4c8df58175dfbb023e87937a3fe247986539ff236a72711e4269665ec
manual: passed
---

# Flashcard deck: manual scenario

The browser test proves which card comes back on which day and that progress is kept. These steps judge what it cannot: look, feel, wording and rhythm.

## Setup

1. `node tests/fixtures.js flashcard-deck` starts the page with a new deck and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what is learned here (Spanish words), which word is asked and what to press. Show answer is the only filled button, and the painted tiles clearly hide something. | "Spanish flashcards" and one card with "hola" in large letters. Painted tiles with a question mark lie over its lower half. Show answer is the only filled button. |
| 2 | Say your answer to yourself, press Show answer and watch the card. | The tiles slide away downwards in under half a second and uncover the meaning. The word, the edge of the card and the row of buttons stay where they were. | The tiles slid down in 0.4 seconds and "hello" with a short hint stood there. The word, the edge of the card and the buttons kept their places to the pixel. |
| 3 | Look at Again and Knew it without pressing. | You know which one is the good news by word and by colour, in dark as easily as in light, and that neither is a mistake to press. | Again is orange and outlined, Knew it is filled green. In dark both keep their colour, lighter, and are as easy to tell apart. |
| 4 | Press Knew it and watch the numbers and boxes. | The next card is dealt with a small move. "-1" rises over due and new, "+1" over box 1. They stand over the slips and the numbers, cover nothing and are gone within a second, a slip more stands in box 1. | The next card, "gracias", came with a small move. "−1" stood above due and new and "+1" above box 1, clear of the numbers and gone within a second. Box 1 had one slip. |
| 5 | Show the next answer and press Again. | The card goes to box 1, but the number due today stays. You understand that this card is not finished for today. | The card went to box 1, which said 2, and "due today" stayed at 11. The line at the top says that missed ones return today. |
| 6 | Go through the rest of the deck in one go: with one thumb at 375 px, with Space, 1 and 2 at 1280 px. Click the word of one card before you press Space. Miss two more cards. | The buttons never move away from your thumb and no key press is lost, however fast you go. After a few cards you think about the words, not about the page. The missed cards come once more at the end. | All cards went through without a lost press, by thumb and with Space, 1 and 2, also after a click on the word. The buttons stood in the same place for every card. The three missed ones came once more at the end. |
| 7 | Know the last cards and read what is left on the table. | The missed cards stand in box 1 with the others. "All done for today" feels like an end, not like an empty page. It says when to come back, no button asks for more, and Reset progress does not look like the next step. | All twelve slips stood in box 1. "All done for today" and "Next cards are due tomorrow." on the card, no button below it, and Reset progress small and outlined at the side. |
| 8 | Press Reset progress, read the question, press Keep my progress. Then reset for good. | The question says what will be lost before you press. The way back is as easy to hit as the way on, and Enter pressed twice changes nothing. After Yes, reset all twelve slips stand under "new" again. | "Forget every grade and start the deck again?" with "Yes, reset" and "Keep my progress" side by side, both 40 px high. The focus was on Keep, so Enter pressed twice changed nothing. After Yes, reset all twelve were under "new". |
| 9 | Study one card, become the author and find the learners. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line says how far a visitor got and when, not which words they missed. Remove first asks "Sure?" in a strong colour, the next press removes the line. | The strip and the framed block "Only you" with "Learners". A row said "1 of 12 cards studied · 0 learned" and the time, no words. Remove asked "Sure?" in full colour, the next press took the row away and "Removed." stood there. |
| 10 | Open the "Framed" address as a new visitor. | At 375 px everything from the title to Reset progress is visible without scrolling, and the word is still the largest text on the card. | At 375 px everything from the title to Reset progress was in the frame, and "hola" was the largest text on the card. |
