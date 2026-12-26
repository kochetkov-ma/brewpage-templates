<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/todo-planner"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/todo-planner-still.webp"><img src="../../media/hero/todo-planner.webp" width="520" alt="To-do planner: Tick tasks off, add your own with a day and switch between today and the week."></picture></a>

# To-do planner

Tick tasks off, add your own with a day and switch between today and the week.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/todo-planner)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A week planner on a sheet of paper: tick tasks off, add your own with a day, look at today, the week or all.
The ready-made tasks open again every Monday. Your own stay until you delete them; done ones move to All when the week is over.
Each visitor has their own list.
The page's author sees a line of counts per visitor and can remove a list. The words of the tasks are in the page's Data tab.

## Make it yours

- Your share of the cleaning in a flat, ready again every Monday.
- Your own weekly jobs in a shop, a café or a school garden.
- A study plan with one topic for each day.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/todo-planner), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/todo-planner
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../product-backlog/README.md"><img src="../../media/hero/product-backlog-card.webp" width="135" alt="Product backlog"></a> <a href="../file-drop/README.md"><img src="../../media/hero/file-drop-card.webp" width="135" alt="Expense Sheet"></a> <a href="../meal-planner/README.md"><img src="../../media/hero/meal-planner-card.webp" width="135" alt="Meal planner"></a> <a href="../habit-tracker/README.md"><img src="../../media/hero/habit-tracker-card.webp" width="135" alt="Habit tracker"></a>

[Product backlog](../product-backlog/README.md) · [Expense Sheet](../file-drop/README.md) · [Meal planner](../meal-planner/README.md) · [Habit tracker](../habit-tracker/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: planner, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `tasks` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `tasks` | `me`, one per visitor | `{ v: 1, w, t, x }`: Monday of the ticks (`"2026-6-8"`), own tasks `[id, text, day, done]` (0, 1, 2 = done in an earlier week), ids of ticked ready-made tasks | the visitor their own, the author all (the page paints counts only) |

| Code | What it does |
|---|---|
| JSON in `#plan` | the ready-made tasks `{ id, text, day }`; `mon` to `sun`, `null` = Anytime |
| `readPlan()`, `clean()` | broken plan items are skipped; every saved value passes the second |
| `items()`, `groups()`, `render()` | ready-made and own tasks as one list, cut into the parts of the view, redrawn whole |
| `change(fn, notice, row)` | every tick, Add, Delete, Clear: tried on a copy, size checked, shown, saved |
| `ask()`, `leave()` | Delete and Remove ask "Sure?" for 4 seconds; a row that leaves its place hands the focus to its neighbour |
| `clearing()` | words of Clear done: own done tasks are deleted, ready-made ones unticked, on all days |
| `roll()`, `reread()` | a new day or week on a page left open; the saved list again when the tab is back |
| `share()` | each change goes to the visitor's other tabs at once |
| `over()`, `join()`, `base` | two devices: only what changed here since `base`, the list last read or saved, goes over the stored list |
| `persist()`, `write()`, `late()` | one save at a time, each after a reading; until it is through, the change waits in `localStorage` too; a refused one restores the last saved list and gives the text back |
| `offline()`, `say()`, `carry()` | no Page data: `localStorage` under `KEY`, and a note; once saving is back, the copy joins the entry |
| `UNSENT` | a task typed but not added, with its day, in `sessionStorage` |
| `showOwner()` | `#owner-box`: 50 lists at a time, each with Remove |

Traps:
- Change a text in `#plan`, not its id: ticks are stored by id, a missing id loses its tick.
- `clean()` drops the ticks of another week, turns own done tasks from 1 to 2 and stamps this week. Next week stays: the visitor ticked further east. A list without `w` counts for this week, `adopt()` writes it back with one.
- What visitors typed stays out of `#owner-box`; its text promises that.
- `render()` replaces all rows: keep a row's key (`data-k`), never its element.
- The second script (notice, `oops()`, `bump()`, `hold()`) knows nothing about tasks, keep as is.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
