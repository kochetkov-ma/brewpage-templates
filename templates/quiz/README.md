<!-- gen:head -->
# Quiz with answers

Answer five questions about the planets and see your score.

Tags: learning, private

[Open](https://brewpage.app/templates/quiz) · [Code](index.html)
<!-- /gen:head -->

## What it does

Five questions about the planets, three answers each. A little rocket flies along as you answer.
Send your answers and you see your score, with the right answer under every question you missed.
Come back in the same browser, change an answer and send again: the new result replaces the old one.
Visitors see how many people took the quiz; only the page's author sees names and scores.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/quiz. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fquiz.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `answers` private. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `answers` | `me`, one per visitor | `{ name, q1 ... q5, score }`, an answer = the text of the option | the visitor their own, the author all; everybody the count |

| Code | What it does |
|---|---|
| `QUESTIONS` | rows of id, text, options, right option; cards, progress and score follow it |
| `showProgress()` | "2 of 5 answered" and the rocket (CSS `--trip`, 0 to 1) |
| `mark(id, kind, text)` | verdict of one card: `ok`, `miss` or none |
| `showResult(v, lead)`, `inSight()` | all verdicts and the score line above the questions; "Last score" once something differs from `v`; scrolls to the score after a send |
| `showMine(v)` | own result on the page, "Send again"; `null` = back to an open quiz |
| `paint(totals)` | "2 people took this quiz"; reads the author's block again when others changed it |
| submit of `#quiz` | `answers.set("me", v)`, unchanged answers taken from another tab's send; a copy without saving only scores and asks for no name |
| `keepUnsent()`, `fill(v)` | name and answers that are not sent yet, in `sessionStorage`, for a reload; without saving also what was scored |
| `showOwner()`, `follow()`, `ownerRow()` | `#owner-box`: names and scores, 50 at a time, Remove; the first 50 follow the others by themselves, never under a resting mouse or an open question |
| `ask(button)` | the first press on Remove only asks "Sure?" for 4 seconds, the second one removes |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about the quiz, keep as is |

Traps:
- The right answers stand in the page's source: fine for fun, wrong for an exam or a prize.
- The author's block scores again with the `QUESTIONS` of today, not with the stored `score`.
- Change the wording of an option and answers saved with the old wording no longer match it.
- Another number of questions: change the word "Five" in the intro too, nothing counts it.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Flashcards](../flashcard-deck/README.md) · [Spin the wheel](../spin-the-wheel/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
