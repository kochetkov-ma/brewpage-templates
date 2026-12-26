<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/quiz"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/quiz-still.webp"><img src="../../media/hero/quiz.webp" width="560" alt="Quiz with answers: Answer five questions about the planets and see your score."></picture></a>

# Quiz with answers

Answer five questions about the planets and see your score.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/quiz)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Solar System Quiz has five questions about the planets, three answers each.
Send your answers and you see your score, with the right answer under every question you missed.
Come back in the same browser, change an answer and send again: the new result replaces the old one.
Visitors see how many people took the quiz; only the page's author sees names and scores.

## Make it yours

- A quiz about your town, your company or the book your class is reading.
- A party quiz about the birthday child, with their friends as players.
- A quick check after a lesson: the right answers stand under the missed questions.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/quiz), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/quiz
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/quiz/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../flashcard-deck/README.md"><img src="../../media/hero/flashcard-deck-card.webp" width="135" alt="Flashcards"></a> <a href="../spin-the-wheel/README.md"><img src="../../media/hero/spin-the-wheel-card.webp" width="135" alt="Spin the wheel"></a> <a href="../poll/README.md"><img src="../../media/hero/poll-card.webp" width="135" alt="Poll"></a> <a href="../lead-form/README.md"><img src="../../media/hero/lead-form-card.webp" width="135" alt="Simple form"></a>

[Flashcards](../flashcard-deck/README.md) · [Spin the wheel](../spin-the-wheel/README.md) · [Poll](../poll/README.md) · [Simple form](../lead-form/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: learning, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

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
| `paint(totals)` | "2 people took this quiz" |
| submit of `#quiz` | `answers.set("me", v)`, unchanged answers taken from another tab's send; a copy without saving only scores and asks for no name |
| `keepUnsent()`, `fill(v)` | name and answers not sent yet, in `sessionStorage`; without saving also what was scored |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: names and scores, 50 at a time; read again with the count, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- The right answers stand in the page's source: fine for fun, wrong for an exam or a prize.
- The author's block scores again with the `QUESTIONS` of today, not with the stored `score`.
- Change the wording of an option and answers saved with the old wording no longer match it.
- Another number of questions: change the word "Five" in the intro too.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
