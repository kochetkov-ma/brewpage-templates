<!-- gen:head -->
# Riddle lock

Read one riddle, type your answer and see whether the lock opens.

Tags: puzzle, shared, server-code

[Open](https://brewpage.app/templates/riddle-lock) · [Code](index.html)
<!-- /gen:head -->

## What it does

A riddle and a lock: type your answer, and the right one opens it.
Wrong answers get a friendly reply, a near miss says so, and hints come after a few tries.
Whoever solves it learns their place, such as #3, and the lock stays open in that browser.
The page's author gets a list of all solvers with their tries and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Also send the server code from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js as "lambda" (it needs a free BrewPage profile). Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Also send the server code from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js as "lambda" (it needs a free BrewPage profile). Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Also send the server code from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/lambda.js as "lambda" (it needs a free BrewPage profile). Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/riddle-lock/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/riddle-lock. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Friddle-lock.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `solves` shared, write author. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `solves` | `s-<visitor id>`, one per visitor | `{ n, tries }`, n = place; only `lambda.js` writes, everybody may read |
| `localStorage` | `riddle:<hash of the riddle text>` | `t` tries, `h` hint, `n` place, `a` answer, `b` solved before |
| `sessionStorage` | the same | `w` typed and not sent, `c` no server code, for a reload of this tab |

| Code | What it does |
|---|---|
| `lambda.js`: `RIDDLE` | `answers`, `reveal` (shown once solved), `hints` as [from this try on, text] |
| `lambda.js`: `guess` | `{ answer, tries }` -> `{ ok: false, close, say, hint }` or `{ ok: true, first, rank, answer }` |
| `right()`, `near()` | answer as whole words inside the guess, plural s and spaces between letters allowed; at most two letters off |
| submit of `#guess-form` | the only call of `bp.lambda("guess")`, never on load |
| `say(text, kind)` | the one line under the field: reply, error, "Checking..."; the hint stays below it |
| `showSolved(anim)` | open lock; `anim` = key, confetti, focus on the result |
| `lock()` | closes it again after the author removed their own solve |
| `paint(totals)` | "2 people cracked it"; the totals come up to 5 seconds late, so it is at least the own place (`floor`) that long after a reload; never lower than the author's list |
| `showOwner()`, `ownerRow()` | `#owner-box`: all solves, 50 at a time, Remove; `follow()` keeps them up to date with every reading of the totals, never under a resting mouse or an open question |
| `ask(button)` | the first press on Remove only asks "Sure?" for 4 seconds, the second one removes |

Traps:
- A new riddle = two places: `#riddle` in the page and `RIDDLE` in `lambda.js`. Never put the answer into the page, everybody can read its source.
- Old solves outlive a new riddle, and their visitors get "You cracked it before": remove them in the author's block.
- Without `lambda.js` the first Unlock gets a 404: the page says calmly that answers can't be checked, `noPromise()` hides the sentences about checking and saving, no try is counted. After a reload of the tab it says so at once, one press asks the server again, and the first answer that works brings the sentences back.
- Place = newest stored place + 1: removing the newest solve frees its number, removing an older one does not.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Lantern Rock](../lantern-rock/README.md) · [Clicker game with save](../coin-cave/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
