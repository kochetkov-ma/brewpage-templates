<!-- gen:head -->
# To-do planner

Tick tasks off, add your own with a day and switch between today and the week.

Tags: planner, private

[Open](https://brewpage.app/templates/todo-planner) · [Code](index.html)
<!-- /gen:head -->

## What it does

A week planner on a sheet of paper: tick tasks off, add your own with a day, look at today, the week or all.
The page's ready-made tasks open again every Monday; a visitor's own tasks stay until they are deleted, done ones from then on under All.
Each visitor has their own list.
To its author the page shows a line of counts per visitor, not the words, and a Remove for each list.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/todo-planner/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/todo-planner. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Ftodo-planner.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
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
| `ask()`, `leave()` | Delete and Remove act at the second press; a row that leaves its place hands the focus to its neighbour |
| `clearing()` | words of Clear done: own done tasks are deleted, ready-made ones unticked, on all days |
| `roll()`, `reread()` | a new day or week on a page left open, also before a change; back in this tab, the saved list once more |
| `share()`, `take()` | two tabs of one browser: each change goes to the other one at once, also before it is saved |
| `persist()`, `write()` | one save at a time; a refused one restores the last saved list and gives the text back |
| `offline()`, `say()`, `carry()`, `merge()` | no Page data: `localStorage` under `KEY`, and a note (`never`: this copy cannot save, else a short failure); once saving is back, the copy joins the entry |
| `UNSENT` | a task typed but not added survives a reload of the tab, with its day |
| `showOwner()`, `ownerRow()` | `#owner-box`: 50 lists at a time, each with Remove |

Traps:
- Change a text in `#plan`, not its id: ticks are stored by id, a missing id loses its tick.
- `clean()` drops the ticks of another week, turns own done tasks from 1 to 2 and stamps this week. Next week stays: the visitor ticked further east. A list without `w` counts for this week, `adopt()` writes it back with one.
- What visitors typed stays out of `#owner-box`; its text promises that.
- `render()` replaces all rows: keep a row's key (`data-k`), never its element.
- The second script (notice, `oops()`, `bump()`, `hold()`) knows nothing about tasks, keep as is.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Product backlog](../product-backlog/README.md) · [Expense Sheet](../file-drop/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
