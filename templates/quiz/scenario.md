---
source_sha256: 5b15a7dfe198022bee8fe60ed940e9d846799bb06edd8f7ba8a6ba6c08a6a240
manual: passed
---

# Quiz: manual scenario

The browser test proves that answers are scored and kept. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js quiz` starts the page with nobody's answers and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say what it is about (planets) and how long it takes (five questions). The planet beside the title sets the mood and does not cover a word. | "Solar System Quiz", "Five quick questions about the planets." and an orange planet with a ring, clear of every word. |
| 2 | Answer the questions from top to bottom, one hand, thumb only. | Every answer is hit at the first try, none lies too close to its neighbour. The picked answer is plain to see among the three. | Three answers side by side, 95 by 40 px each at 375 px, with 8 px between them. Each was hit at the first try, and the picked one filled with blue. |
| 3 | After each answer look at the card with Send. | The rocket moves one stop on, the text counts "1 of 5", "2 of 5" along. At five it has arrived. | The rocket moved one stop on with each answer while "1 of 5 answered", "2 of 5 answered" counted along. At "5 of 5 answered" it stood at the planet. |
| 4 | Leave one question open and press Send, then reload the page. | The browser takes you to that question, and you see which one it is without searching. After the reload your name and answers are still there. | The page went to question 3, the open one, and the browser's bubble pointed at its answers. After the reload the name, the four answers and "4 of 5 answered" were back. |
| 5 | Answer it, with at least one mistake in the quiz and press Send. | The page moves up to the score, which is the first thing you read, and the questions with their marks follow it. It reads like a friendly result, not like a school mark. | "Saved! You got 3 of 5." stood in sight on a green bar, the marked questions below it. After a reload "Saved. You got 3 of 5." took one line, with name and answers back. |
| 6 | Scroll back to a question you got wrong. | Your own answer and the right one are told apart at a glance, and not by colour alone: the line below names the right one. | The own Saturn was orange, Jupiter green, a cross stood in place of the number, and the line below said "Not quite: the answer is Jupiter." |
| 7 | Pick another answer on that question. | Its colour goes at once, the line asks you to send again and Send again is filled with colour once more. The score at the top is no longer green and says that it is the last one. Pick the first answer again and all of it returns. The page does not jump under your thumb. | "Send again to check it." came, Send again filled with colour, and the bar lost its green and said "Last score: 3 of 5. Send again." With the first answer back all of it returned. Nothing moved, after a reload neither. |
| 8 | Become a second visitor and look at the page before you answer. | You see that one person took the quiz, but no name, no score and no hint of the right answers. | "1 person took this quiz" stood there, but no name, no score and no mark on an answer. |
| 9 | Become the author, find the results, press Remove on one of them and wait. Go offline, press Remove and "Sure?". Go online and do it again. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. The score stands beside the name. "Sure?" stands out and goes away again after 4 seconds. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block. | The strip and the block "Only you" stood apart from the page, "Ann 3 of 5" in a row. "Sure?" was filled and went away by itself. Offline the reason stood in the pressed row, in sight. Online the row went and "Removed." stood in the block. |
| 10 | Open the "Framed" address. | At 375 px the title, the name field and the first question are visible without scrolling, and nothing looks squeezed. | At 375 px the title, the name field and the first questions were whole in the frame. Nothing was squeezed. |
