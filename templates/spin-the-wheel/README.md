<!-- gen:head -->
# Spin the wheel

Type your options, spin and let the wheel decide.

Tags: random, private

[Open](https://brewpage.app/templates/spin-the-wheel) · [Code](index.html)
<!-- /gen:head -->

## What it does

Type 2 to 40 options, or press a quick set such as "1 to 10", and the wheel picks one at random.
A pick can be taken off the wheel until everything had its turn, and put back later.
Each visitor has a wheel of their own, kept for their browser with the last ten picks.
The page's author sees how many options and spins each visitor has, not what they typed.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/spin-the-wheel. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fspin-the-wheel.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `wheels` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `wheels` | `me`, one per visitor | `{ v: 1, own, t, o, off, last, n }`: 1 = edited here, title, options, indices taken off, ten picks `{ x, at }`, spins | the visitor their own, the author all (the page paints counts only) |

| Code | What it does |
|---|---|
| JSON in `#wheel` | the author's title and options; visitors who never edited (`own: 0`) follow it when it changes |
| `clean()`, `merge()` | every saved value passes the first; the second joins two open tabs, title and options each for itself |
| `readLines()` | editor text -> options, or the one thing to fix; limits `MIN`, `MAX`, `LONG` |
| `draw(n)` | the fair pick from random bytes, made before the wheel turns |
| `restAt()`, `glide()`, `lean()` | where the turn ends, its speed, the pointer on the pegs |
| `tints()`, `label()` | neighbours never share a colour; long names end in "…" on the disc only |
| `spin()`, `land()` | the turn (`TIME` ms, ended by a timer) and the pick |
| `change(part, k)` | every other change of the wheel, slice `k` at the pointer |
| `render()` | card, list and buttons from `me`, `hit`, `busy`, `editing` |
| `keep()`, `persist()`, `write()`, `alone()` | one save at a time, also across tabs; what changed meanwhile goes in the next; the own Remove waits in the same line |
| `count()`, `fill()`, `edit()`, `keepLines()` | the editor: quick sets rest while there are typed lines; a title or options not saved yet are kept in `sessionStorage` |
| `offline()`, `tell()`, `copy()` | no Page data: `localStorage` under `KEY`, and a note; saving is back: a wheel newer than the entry joins it, then the copy goes |
| `showOwner()`, `follow()`, `ownerRow()`, `ask()` | `#owner-box`: 50 wheels at a time, the first 50 follow the visitors by themselves; Remove asks once and deletes on the second press |

Traps:
- `off` holds positions in `o`: change `o` only together with `carry()`.
- The same option twice is allowed and doubles its chance: compare positions, never texts.
- `Math.random` must not pick: it only varies the rounds and the spot inside the slice.
- What visitors typed stays out of `#owner-box`; its text promises that.
- The disc turns by `style.transform`; after a new wheel call `lay()`, or the slices and the pointer disagree.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Quiz with answers](../quiz/README.md) · [Flashcards](../flashcard-deck/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
