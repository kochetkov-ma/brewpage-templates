<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/product-backlog"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/product-backlog-still.webp"><img src="../../media/hero/product-backlog.webp" width="520" alt="Product backlog: Drag task cards into one shared order for the whole team."></picture></a>

# Product backlog

Drag task cards into one shared order for the whole team.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/product-backlog)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A board with eight tasks in one order, the most important on top.
Anyone who opens the page drags a task by its handle or uses Up, Down and Move to top.
Everybody shares the board, sees other people's moves come in and who moved last, by label, not by name.
The page's author can take back a person's moves or reset the board.

## Make it yours

- A wish list for your app: customers or colleagues put it in order.
- Topics for the next team meeting, the most urgent on top.
- Repairs in a house or a club, sorted by everybody who lives with them.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/product-backlog), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/product-backlog
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../file-drop/README.md"><img src="../../media/hero/file-drop-card.webp" width="135" alt="Expense Sheet"></a> <a href="../meal-planner/README.md"><img src="../../media/hero/meal-planner-card.webp" width="135" alt="Meal planner"></a> <a href="../habit-tracker/README.md"><img src="../../media/hero/habit-tracker-card.webp" width="135" alt="Habit tracker"></a> <a href="../todo-planner/README.md"><img src="../../media/hero/todo-planner-card.webp" width="135" alt="To-do planner"></a>

[Expense Sheet](../file-drop/README.md) · [Meal planner](../meal-planner/README.md) · [Habit tracker](../habit-tracker/README.md) · [To-do planner](../todo-planner/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: team, shared

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `moves` shared, 1 per visitor, tick: 0-31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `moves` | `me`, one per person | `{ order, t, from, to, after, tick }`: all task ids after the move, the moved task, its places counted from 1, time in ms of the newest entry it knew, a counter | everybody |

| Code | What it does |
|---|---|
| `#board li` | the tasks: `data-t` id, `data-imp` hi/mid/low, `data-pts`, `data-who`, `data-rel` related ids; `#card` is the drawn form |
| `built(docs)` | the board out of the 20 newest entries: `order` of the first; moves saved later than its `after` were made at the same moment and go in before its own |
| `clean()`, `mv()` | make a full list of known ids and a valid move of whatever an entry holds |
| `commit()` -> `save()` | one move after the other, also from two tabs (`navigator.locks`): read the newest board, put the task in, write, repaint |
| `paint()` -> `flip()` -> `places()` | order and numbers; while a card is in the hand a new order waits; `held` keeps a pressed button in its place on the screen |
| `stats()` -> `sync()` | every save changes `tick`, so new totals mean: read the board again |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: a row per person, Reset; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- An entry is a person's latest move, not a history: Remove on the top row takes back all they moved since the row below.
- A new task needs a new `data-t`. Saved orders drop unknown ids and get missing ones at the end.
- At most 64 tasks (`clean()`), and an entry over 1,024 bytes is refused (`maxDocBytes`): keep the ids short.
- Leave out `after` and two moves made at the same moment cost one of them.
- Never paint text from an entry: task names come from the page, people are labels made from the entry id.
- Without Page data (`showNote()`) the moves last until a reload.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
