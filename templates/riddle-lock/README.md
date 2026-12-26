<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/riddle-lock"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/riddle-lock-still.webp"><img src="../../media/hero/riddle-lock.webp" width="520" alt="Riddle lock: Read one riddle, type your answer and see whether the lock opens."></picture></a>

# Riddle lock

Read one riddle, type your answer and see whether the lock opens.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/riddle-lock)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A riddle and a lock: type your answer, and the right one opens it.
Wrong answers get a friendly reply, a near miss says so, and hints come after a few tries.
Whoever solves it learns their place, such as #3, and the lock stays open in that browser.
The page's author sees how many tries each solver needed and can remove a solver.

## Make it yours

- A treasure hunt: one page per stop, and the opened lock tells where to go next.
- A birthday surprise: the riddle is about the birthday child, the answer opens your message.
- A riddle of the week for a class, a club or a shop window.

<!-- gen:use -->
## Make my copy

The button **Publish my copy** on the live page leaves out the server code, so send this prompt to your AI agent. It asks for your content first and needs a free BrewPage profile.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
The riddle stands in the page and in lambda.js: change it in both, and never put the answer into the page.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state", and the code of https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js as "lambda" (needs a free BrewPage profile).
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/riddle-lock
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state", and the code of https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js as "lambda" (needs a free BrewPage profile).
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
The riddle stands in the page and in lambda.js: change it in both, and never put the answer into the page.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state", and the code of https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js as "lambda" (needs a free BrewPage profile).
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html is its template and https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js is its server code.
The riddle stands in the page and in lambda.js: change it in both, and never put the answer into the page.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../lantern-rock/README.md"><img src="../../media/hero/lantern-rock-card.webp" width="135" alt="Lantern Rock"></a> <a href="../coin-cave/README.md"><img src="../../media/hero/coin-cave-card.webp" width="135" alt="Clicker game with save"></a> <a href="../pocket-pairs/README.md"><img src="../../media/hero/pocket-pairs-card.webp" width="135" alt="Memory game"></a> <a href="../signal-grid/README.md"><img src="../../media/hero/signal-grid-card.webp" width="135" alt="Signal Grid"></a>

[Lantern Rock](../lantern-rock/README.md) · [Clicker game with save](../coin-cave/README.md) · [Memory game](../pocket-pairs/README.md) · [Signal Grid](../signal-grid/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: puzzle, shared, server-code

Files: [index.html](index.html) the whole page, [lambda.js](lambda.js) server code, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `solves` shared, write author. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `solves` | `s-<visitor id>`, one per visitor | `{ n, tries }`, n = place; only `lambda.js` writes, everybody may read |
| `localStorage` | `riddle:<hash of the riddle text>` | `t` tries, `h` hint, `n` place, `a` answer, `b` solved before |
| `sessionStorage` | the same | `w` typed and not sent, `c` no server code |

| Code | What it does |
|---|---|
| `lambda.js`: `RIDDLE` | `answers`, `reveal` (shown once solved), `hints` as [from this try on, text] |
| `lambda.js`: `guess` | `{ answer, tries }` -> `{ ok: false, close, say, hint }` or `{ ok: true, first, rank, answer }` |
| `right()`, `near()` | answer as whole words inside the guess, plural s and spaces between letters allowed; at most two letters off |
| submit of `#guess-form` | the only call of `bp.lambda("guess")`, never on load |
| `say(text, kind)` | the one line under the field: reply, error, "Checking..."; the hint stays below it |
| `showSolved(anim)`, `lock()` | open lock, `anim` = key, confetti, focus on the result; closed again after the author removed their own solve |
| `paint(totals)` | "2 people cracked it"; the totals come up to 5 seconds late, so for that long it counts at least the own place (`floor`) |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all solves, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |

Traps:
- A new riddle = two places: `#riddle` in the page and `RIDDLE` in `lambda.js`. Never put the answer into the page, everybody can read its source.
- Old solves outlive a new riddle, and their visitors get "You cracked it before": remove them in the author's block.
- Without `lambda.js` the first Unlock gets a 404: the page says that answers can't be checked, `noPromise()` hides the sentences about checking and saving, no try is counted. The first answer that works brings them back.
- Place = newest stored place + 1: removing the newest solve frees its number, removing an older one does not.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
