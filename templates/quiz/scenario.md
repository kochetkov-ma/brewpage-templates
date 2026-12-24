---
source_sha256: 266d3761b3c9c6777610d241cfe0bf332c93588b9f0a7aa500079fd9c22151b7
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
| 1 | Open the page, look for three seconds, look away. | You can say what it is about (planets) and how long it takes (five questions). The planet beside the title sets the mood and does not cover a word. | "Solar System Quiz", "Five quick questions about the planets." and an orange planet with a ring on a night sky, clear of every word. The first question and its three answers stood on the first screen, at 1280 px the whole quiz did. |
| 2 | Answer the questions from top to bottom, one hand, thumb only. | Every answer is hit at the first try, none lies too close to its neighbour. The picked answer is plain to see among the three. | Three answers side by side, 95 by 40 at 375 px and 138 by 40 at 1280 px, with 8 px between two of them; each was hit at the first try. The picked one filled with blue, light blue in the dark, the other two stayed plain. |
| 3 | After each answer look at the card with Send. | The rocket moves one stop on, the text counts "1 of 5", "2 of 5" along. At five it has arrived. | The rocket went one stop on with each answer, "1 of 5 answered", "2 of 5 answered" and so on beside it. At "5 of 5 answered" it stood right at the orange planet. |
| 4 | Leave one question open and press Send, then reload the page. | The browser takes you to that question, and you see which one it is without searching. After the reload your name and answers are still there. | The page went to question 4, its three answers all empty, and a bubble there said "Please select one of these options." After the reload the name Ada, the four answers and "4 of 5 answered" were still there. |
| 5 | Answer it, with at least one mistake in the quiz and press Send. | The page moves up to the score, which is the first thing you read, and the questions with their marks follow it. It reads like a friendly result, not like a school mark. | "Saving..." came at the top, then "Saved! You got 4 of 5." with a tick on a green bar: at 375 px the page moved up to it, at 1280 px it was already in sight. The marked questions followed below. Four green ticks and one "Not quite" read friendly. |
| 6 | Scroll back to a question you got wrong. | Your own answer and the right one are told apart at a glance, and not by colour alone: the line below names the right one. | My Venus was orange, Mercury green, a cross stood in place of the question's number, and the line below said "Not quite: the answer is Mercury." A right question had a tick and "Correct." |
| 7 | Pick another answer on that question. | Its colour goes at once, the line asks you to send again and Send again is filled with colour once more. The score at the top is no longer green and says that it is the last one. Pick the first answer again and all of it returns. The page does not jump under your thumb. | The orange went at once, the line said "Send again to check it." and Send again filled with blue. The bar at the top lost its green and its tick and said "Last score: 4 of 5. Send again.", also after a reload. With the first answer back all of it returned. Not a pixel moved. |
| 8 | Become a second visitor and look at the page before you answer. | You see that one person took the quiz, but no name, no score and no hint of the right answers. | "1 person took this quiz" stood beside Send, all answers were plain, and there was no name, no score and no mark. |
| 9 | Become the author, find the results, press Remove on one of them and wait. Go offline, press Remove and "Sure?". Go online and do it again. | The strip at the top and the block "Only you" clearly do not belong to the visitors' page. The score stands beside the name. "Sure?" stands out and goes away again after 4 seconds. Offline the reason stands in the row you pressed, in sight. Online the row goes, "Removed." stands in the block. | A filled strip "Author view" at the top and a framed block "Only you" stood apart from the page. "Ben 1 of 5" and "Ada 5 of 5" stood in it. "Sure?" was filled and was "Remove" again after 4 seconds. Offline "Couldn't reach BrewPage. Check your connection and try again." stood in Ben's row, in sight. Online the row went, "Removed." came and the number was "1 person took this quiz". |
| 10 | Open the "Framed" address. | At 375 px the title, the name field and the first question are visible without scrolling, and nothing looks squeezed. | At 375 px the title, the name field and three questions were in view, a fourth ended at the lower edge. At 1280 px all five questions fitted. Nothing was squeezed. |
