<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/flashcard-deck"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/flashcard-deck-still.webp"><img src="../../media/hero/flashcard-deck.webp" width="560" alt="Flashcards: Show the answer, then mark it Knew it or Again; missed cards come back sooner."></picture></a>

# Flashcards

Show the answer, then mark it Knew it or Again; missed cards come back sooner.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/flashcard-deck)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A deck of twelve Spanish words that remembers how well you know each one. Say the answer to yourself, uncover it, then press Again or Knew it.
A card you know rests for 1, 2, 4, 8 and then 16 days. A card you miss comes back the same day and the day after.
Progress is kept for each visitor, so they can go on another day in the same browser.
The page's author sees how far each visitor got, and the level of each card in the page's Data tab, and can remove their progress.

## Make it yours

- Words of any language: replace the twelve Spanish ones with yours, or add more.
- Terms for an exam, dates for history class or chords for the guitar.
- Names and roles for new people in your team.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/flashcard-deck), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/flashcard-deck
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../spin-the-wheel/README.md"><img src="../../media/hero/spin-the-wheel-card.webp" width="135" alt="Spin the wheel"></a> <a href="../quiz/README.md"><img src="../../media/hero/quiz-card.webp" width="135" alt="Quiz with answers"></a> <a href="../advanced-form/README.md"><img src="../../media/hero/advanced-form-card.webp" width="135" alt="Advanced form"></a> <a href="../feedback/README.md"><img src="../../media/hero/feedback-card.webp" width="135" alt="Feedback with ratings"></a>

[Spin the wheel](../spin-the-wheel/README.md) · [Quiz with answers](../quiz/README.md) · [Advanced form](../advanced-form/README.md) · [Feedback with ratings](../feedback/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: learning, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `progress` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `progress` | `me`, one per visitor | `{ c: { <card id>: [box, due day] } }`; box 0 = missed, 1 to 4, 5 = learned; day = local date, counted from 1970 |
| `localStorage` | `bp-flashcard-deck-progress:<path>` | the same value, only without Page data; with `:late` at the end: until the entry is saved, `b` = the entry these grades started from, `b.m` = cards missed again since |

| Code | What it does |
|---|---|
| `#deck`, `readDeck()` | the cards as JSON, `{ id, front, back, note }`: all a copy has to change; bad ones are dropped |
| `step(p, knew, day)`, `DAYS` | next box and due day of a graded card |
| `queueOf()`, `counts()`, `pilesOf()` | today's cards (due ones, then new ones) and the numbers |
| `paint()` | draws all from `prog`, `queue`, `shown` |
| `reveal()`, `grade()`, `answer(knew)` | uncover, grade by button, grade; keys Space, 1, 2 |
| `roll()`, `reread()` | a new day on a page left open; the saved entry again when the tab is back |
| `share()`, `take()` | each change goes to the visitor's other tabs at once |
| `persist()`, `flush()`, `newer()` | read the entry, join it, save the whole map, once in 2.5 seconds; what another tab saved or reset meanwhile wins. A refused save is tried again after ten. A page closed before its save went out leaves the grade in this browser only (`LATE_KEY`), the next visit there saves it; with storage blocked it is lost. A card graded on two devices keeps the later day, within one day Again wins |
| `settle()`, `wipe()` | Reset: in this browser no old grade comes back after it; a save under way in another tab leaves an empty map |
| `local()`, `carry()`, `merge()` | no Page data: browser storage, else memory, and a note; once saving is back, the copy joins the entry |
| `showOwner()`, `ask()` | `#owner-box`: counts per visitor, 50 at a time; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- Progress hangs on the card id: keep it when you change a word, never give it to another word.
- Box 0 is drawn as box 1. Without it a missed card, known on the second try, would go to box 2.
- `BOXES`, `DAYS`, the six rows of `#piles` and `cnt` belong together.
- All three buttons ignore a double press for .4 seconds (CSS `wake`, for keys `grade()`): it must not grade a card or uncover the next one.
- One entry holds the whole deck, about 900 cards with short ids. A bigger one says "Progress list full".

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
