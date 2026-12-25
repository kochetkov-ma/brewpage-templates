---
source_sha256: 19faa026b6efcb126ee0eca32b9a76d5f0e6cc40c8345da450c13bc90ad76ea2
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
| 1 | Open the page, look for three seconds, look away. | You can say what is learned here (Spanish words), which word is asked and what to press. Show answer is the only filled button, and the painted tiles clearly hide something. | 'Spanish flashcards', the word 'hola' and Show answer read in one look. Show answer is the only filled button, the tiles with a round '?' clearly cover something. |
| 2 | Say your answer to yourself, press Show answer and watch the card. | The tiles slide away downwards in under half a second and uncover the meaning. The word, the edge of the card and the row of buttons stay where they were. | The tiles slid down in about 0.4 seconds and uncovered 'hello' and 'Works any time of day.' Word, card and the row of buttons kept their exact places. |
| 3 | Look at Again and Knew it without pressing. | You know which one is the good news by word and by colour, in dark as easily as in light, and that neither is a mistake to press. | Knew it is filled green, Again is a pale orange button with an orange edge. The pair reads as easily in dark, and neither looks like an alarm. |
| 4 | Press Knew it and watch the numbers and boxes. | The next card is dealt with a small move. "-1" rises over due and new, "+1" over box 1. They stand over the slips and the numbers, cover nothing and are gone within a second, a slip more stands in box 1. | 'gracias' came up with a small move. '-1' stood over due and new, '+1' over box 1, clear of the slips and numbers, gone within 0.8 seconds. Box 1 had one slip more. |
| 5 | Show the next answer and press Again. | The card goes to box 1, but the number due today stays. You understand that this card is not finished for today. | New went from 11 to 10, box 1 from 1 to 2, due today stayed 11: the card is still to come today. |
| 6 | Go through the rest of the deck in one go: with one thumb at 375 px, with Space, 1 and 2 at 1280 px. Click the word of one card before you press Space. Miss two more cards. | The buttons never move away from your thumb and no key press is lost, however fast you go. After a few cards you think about the words, not about the page. The missed cards come once more at the end. | By touch and by keys the buttons kept their places through the whole deck and no press was lost. After a click on the word, Space and Enter turned the card and the page did not move. 'gracias', 'por favor' and 'el perro' came once more at the end. |
| 7 | Know the last cards and read what is left on the table. | The missed cards stand in box 1 with the others. "All done for today" feels like an end, not like an empty page. It says when to come back, no button asks for more, and Reset progress does not look like the next step. | All 12 slips in box 1, 0 due today, 'All done for today' and 'Next cards are due tomorrow.' over a row of tiles. Only the outlined Reset progress is left, small and to the side. |
| 8 | Press Reset progress, read the question, press Keep my progress. Then reset for good. | The question says what will be lost before you press. The way back is as easy to hit as the way on, and Enter pressed twice changes nothing. After Yes, reset all twelve slips stand under "new" again. | 'Forget every grade and start the deck again?' with Yes, reset and a slightly wider Keep my progress of the same height. Enter pressed twice changed nothing. After the reset 12 slips stood under new and 'Progress reset: the deck starts again.' showed. |
| 9 | Study one card, become the author and find the learners. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line says how far a visitor got and when, not which words they missed. Remove first asks "Sure?" in a strong colour, the next press removes the line. | A filled strip on top and a framed block 'Only you' with 'Visitor d2b9f8 · 1 of 12 cards studied · 0 learned' and the time, no words of the deck. A double press only asked 'Sure?' on a filled button, the next press took the line and said 'Removed.' |
| 10 | Open the "Framed" address as a new visitor. | At 375 px everything from the title to Reset progress is visible without scrolling, and the word is still the largest text on the card. | At 375 px everything from the title to Reset progress fits into the frame, and 'hola' is the largest text on the card. At 1280 px the card and the boxes stand side by side. |
