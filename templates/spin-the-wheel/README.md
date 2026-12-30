<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/spin-the-wheel"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/spin-the-wheel-still.webp"><img src="../../media/hero/spin-the-wheel.webp" width="520" alt="Spin the wheel: Type your options, spin and let the wheel decide."></picture></a>

# Spin the wheel

Type your options, spin and let the wheel decide.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/spin-the-wheel)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Type 2 to 40 options, or press a quick set such as "1 to 10", and the wheel picks one at random.
A pick can be taken off the wheel until everything had its turn, and put back later.
Each visitor has a wheel of their own, kept for their browser with the last ten picks.
The page tells its author how many options and spins each visitor has; what they typed is in the page's Data tab.

## Make it yours

- Who goes first: the names of your class or team as options.
- What is for dinner: your usual dishes, taken off the wheel once cooked.
- A prize wheel for a stall, where an option listed twice comes up twice as often.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/spin-the-wheel), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/spin-the-wheel
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/spin-the-wheel/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../quiz/README.md"><img src="../../media/hero/quiz-card.webp" width="135" alt="Quiz with answers"></a> <a href="../flashcard-deck/README.md"><img src="../../media/hero/flashcard-deck-card.webp" width="135" alt="Flashcards"></a> <a href="../job-application/README.md"><img src="../../media/hero/job-application-card.webp" width="135" alt="Job application form"></a> <a href="../rsvp/README.md"><img src="../../media/hero/rsvp-card.webp" width="135" alt="Event RSVP"></a>

[Quiz with answers](../quiz/README.md) · [Flashcards](../flashcard-deck/README.md) · [Job application form](../job-application/README.md) · [Event RSVP](../rsvp/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: random, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `wheels` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `wheels` | `me`, one per visitor | `{ v: 1, own, t, o, off, last, n, by }`: 1 = edited here, title, options, indices taken off, ten picks `{ x, at }`, spins, the last save `[tab, number]` of ten tabs | the visitor their own, the author all (the page paints counts only) |

| Code | What it does |
|---|---|
| JSON in `#wheel` | the author's title and options; visitors who never edited (`own: 0`) follow it when it changes |
| `clean()`, `merge()` | every saved value passes the first; the second joins two open tabs: the later title, the options of both one by one |
| `readLines()` | editor text -> options, or the one thing to fix; limits `MIN`, `MAX`, `LONG` |
| `draw(n)` | the fair pick from random bytes, made before the wheel turns |
| `restAt()`, `glide()`, `lean()` | where the turn ends, its speed, the pointer on the pegs |
| `tints()`, `label()` | neighbours never share a colour; long names end in "…" on the disc only |
| `spin()`, `land()` | the turn (`TIME` ms, ended by a timer) and the pick |
| `change(part, k)` | every other change of the wheel, slice `k` at the pointer |
| `render()` | card, list and buttons from `me`, `hit`, `busy`, `editing` |
| `keep()`, `persist()`, `write()`, `alone()` | one save at a time, also across tabs; what changed meanwhile goes in the next; `by` shows that a save arrived although its answer was lost, so its spins are not added again |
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
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
