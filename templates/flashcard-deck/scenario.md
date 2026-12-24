---
source_sha256: b53aca6f4985811968bde299cb6167f279bddc6b6833977f97fa252e67e3045b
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
| 1 | Open the page, look for three seconds, look away. | You can say what is learned here (Spanish words), which word is asked and what to press. Show answer is the only filled button, and the painted tiles clearly hide something. | "Spanish flashcards" over a card with "hola"; its lower half is painted tiles with a question mark, Show answer below is the only filled button and "12 due today" stands beside a stack of twelve slips. The same in all four combinations. |
| 2 | Say your answer to yourself, press Show answer and watch the card. | The tiles slide away downwards in under half a second and uncover the meaning. The word, the edge of the card and the row of buttons stay where they were. | The tiles slid down in about a third of a second and left "hello" and "Works any time of day."; word, card edge and button row stayed on the same pixel at both widths. |
| 3 | Look at Again and Knew it without pressing. | You know which one is the good news by word and by colour, in dark as easily as in light, and that neither is a mistake to press. | Knew it is filled green, Again is pale with an orange edge, both the same size; in dark mint green against dark brown, as easy to tell apart, and neither looks like an error. |
| 4 | Press Knew it and watch the numbers and boxes. | The next card is dealt with a small move. "-1" rises over due and new, "+1" over box 1. They stand over the slips and the numbers, cover nothing and are gone within a second, a slip more stands in box 1. | "gracias" faded in with a move of 6 pixels; "-1" rose over due and over the slips of new, "+1" over box 1, all in free space and gone in under a second; one slip stood in box 1. |
| 5 | Show the next answer and press Again. | The card goes to box 1, but the number due today stays. You understand that this card is not finished for today. | Box 1 went from 1 to 2 and new from 11 to 10, "11 due today" stayed as it was and "por favor" came next. |
| 6 | Go through the rest of the deck in one go: with one thumb at 375 px, with Space, 1 and 2 at 1280 px. Miss two more cards. | The buttons never move away from your thumb and no key press is lost, however fast you go. After a few cards you think about the words, not about the page. The missed cards come once more at the end. | 375 px: ten cards in 10 s with one thumb, both buttons on the same pixels all the time; a second tap within 0.4 s does nothing, so a double tap grades no card. 1280 px: ten cards by keys in 0.15 s, no press lost. "gracias", "el perro" and "hablar" came once more, marked "Box 1 of 4". |
| 7 | Know the last cards and read what is left on the table. | The missed cards stand in box 1 with the others. "All done for today" feels like an end, not like an empty page. It says when to come back, no button asks for more, and Reset progress does not look like the next step. | All twelve slips in box 1 and "0 due today"; the card says "All done for today" and "Next cards are due tomorrow." over a closed row of tiles, the grade buttons are gone and Reset progress is a plain outlined button away from the card. |
| 8 | Press Reset progress, read the question, press Keep my progress. Then reset for good. | The question says what will be lost before you press. The way back is as easy to hit as the way on, and Enter pressed twice changes nothing. After Yes, reset all twelve slips stand under "new" again. | "Forget every grade and start the deck again?" with Yes, reset and Keep my progress side by side, both 40 px high. Keep and Enter pressed twice changed nothing; Yes brought twelve slips back under new and "Progress reset: the deck starts again." |
| 9 | Study one card, become the author and find the learners. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. A line says how far a visitor got and when, not which words they missed. Remove first asks "Sure?" in a strong colour, the next press removes the line. | Filled strip "Author view" on top and a framed block "Only you" below the deck, blue in light and pale blue in dark: "Visitor 1c0a32 · 1 of 12 cards studied · 0 learned" with date and time, no words. Remove turned into a filled "Sure?", the next press took the line away and "Removed." stood there. |
| 10 | Open the "Framed" address as a new visitor. | At 375 px everything from the title to Reset progress is visible without scrolling, and the word is still the largest text on the card. | 375 px: everything from the title to Reset progress ends at 574 of 640 px and "hola" is the largest text on the card; at 1280 px card and numbers stand side by side, also without scrolling. |
