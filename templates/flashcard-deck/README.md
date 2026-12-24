<!-- gen:head -->
# Flashcards

Show the answer, then mark it Knew it or Again; missed cards come back sooner.

Tags: learning, private

[Open](https://brewpage.app/templates/flashcard-deck) · [Code](index.html)
<!-- /gen:head -->

## What it does

A deck of twelve Spanish words that remembers how well you know each one. Say the answer to yourself, uncover it, then press Again or Knew it.
A card you know rests for 1, 2, 4, 8 and then 16 days. A card you miss comes back the same day and the day after.
Progress is kept for each visitor, so they can go on another day in the same browser.
This page's author sees how far each visitor got, not which words they missed, and can remove their progress.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/flashcard-deck/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/flashcard-deck. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fflashcard-deck.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `progress` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `progress` | `me`, one per visitor | `{ c: { <card id>: [box, due day] } }`; box 0 = missed, 1 to 4, 5 = learned; day = local date, counted from 1970 |
| `localStorage` | `bp-flashcard-deck-progress:<path>` | the same value, only when Page data does not answer; with `:late` at the end: until the entry is saved |

| Code | What it does |
|---|---|
| `#deck` | the cards as JSON, `{ id, front, back, note }`: all a copy has to change |
| `readDeck()`, `clean()` | drop bad cards and bad saved values |
| `step(p, knew, day)`, `DAYS` | next box and due day of a graded card |
| `queueOf()`, `counts()`, `pilesOf()` | today's cards (due ones, then new ones) and the numbers |
| `paint()` | draws all from `prog`, `queue`, `shown` |
| `reveal()`, `grade()`, `answer(knew)` | uncover, grade by button, grade; keys Space, 1, 2 |
| `roll()`, `reread()` | a new day on a page left open; back in this tab, the saved entry once more |
| `share()`, `take()` | two tabs of one browser: each change goes to the other one at once, also before it is saved |
| `persist()`, `flush()` | save the whole map, one write in 2.5 seconds; a refused one is tried again after ten, one lost with the page on the next visit (`LATE_KEY`) |
| `settle()`, `wipe()` | Reset: no late write lands after it; refused, waiting grades are saved after all |
| `local()`, `carry()`, `merge()` | no Page data: browser storage, else memory, and a note (`never`: this copy cannot save, else a short failure); once saving is back, the copy joins the entry |
| `showOwner()`, `ownerRow()`, `ask()` | `#owner-box`: counts per visitor, 50 at a time, Remove at the second press |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about cards, keep as is |

Traps:
- Progress hangs on the card id: keep it when you change a word, never give it to another word.
- Box 0 is drawn as box 1. Without it a missed card, known on the second try, would go to box 2 and rest longer than the others.
- `BOXES`, `DAYS`, the six rows of `#piles` and `cnt` belong together.
- Again and Knew it take no pointer (CSS `wake`) and no Space or Enter (`grade()`) for .4 seconds: a double press on Show answer must not grade the card. Show answer has `wake` too: a double press on them must not uncover the next one.
- One entry holds the whole deck, about 900 cards with short ids. A bigger one says "Progress list full".

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Spin the wheel](../spin-the-wheel/README.md) · [Quiz with answers](../quiz/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
