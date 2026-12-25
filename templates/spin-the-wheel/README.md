<!-- gen:head -->
# Spin the wheel

Type your options, spin and let the wheel decide.

Tags: random, private

<picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/spin-the-wheel.webp"><img src="../../media/spin-the-wheel.gif" width="480" alt="Spin the wheel"></picture>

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
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html without changing it. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Make my copy**
```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html as the start of my own page. Ask me for my content first. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html and make one change: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change]. The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html is its template. Read https://brewpage.app/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. Keep the list names, keys and the owner block. Do not delete saved entries. Do not publish a new page.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/spin-the-wheel
Ask me what to change, then publish it and give me the link.
```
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
| `keep()`, `persist()`, `write()`, `alone()` | one save at a time, also across tabs; what changed meanwhile goes in the next |
| `count()`, `fill()`, `edit()`, `keepLines()` | the editor: quick sets rest while there are typed lines; what is not saved yet stays in `sessionStorage` |
| `offline()`, `tell()`, `copy()` | no Page data: `localStorage` under `KEY`, and a note; once saving is back, a wheel newer than the entry joins it |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: 50 wheels at a time; the first 50 follow the visitors by themselves; Remove asks "Sure?" for 4 seconds |

Traps:
- `off` holds positions in `o`: change `o` only together with `carry()`.
- The same option twice is allowed and doubles its chance: compare positions, never texts.
- `Math.random` must not pick: it only varies the rounds and the spot inside the slice.
- What visitors typed stays out of `#owner-box`; its text promises that.
- The disc turns by `style.transform`; after a new wheel call `lay()`, or the slices and the pointer disagree.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Quiz with answers](../quiz/README.md) · [Flashcards](../flashcard-deck/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
