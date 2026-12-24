<!-- gen:head -->
# Product backlog

Drag task cards into one shared order for the whole team.

Tags: team, shared

[Open](https://brewpage.app/templates/product-backlog) · [Code](index.html)
<!-- /gen:head -->

## What it does

A board with eight tasks in one order, the most important on top.
Anyone who opens the page drags a task by its handle or uses Up, Down and Move to top.
Everybody shares the board, sees other people's moves come in and who moved last, by label, not by name.
The page's author can take back a person's moves or reset the board.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/product-backlog/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/product-backlog. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fproduct-backlog.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `moves` shared, 1 per visitor, tick: 0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/20/21/22/23/24/25/26/27/28/29/30/31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `moves` | `me`, one per person | `{ order, t, from, to, after, tick }`: all task ids after the move, the moved task, its places counted from 1, time in ms of the newest entry it knew, a counter | everybody |

| Code | What it does |
|---|---|
| `#board li` | the tasks: `data-t` id, `data-imp` hi/mid/low, `data-pts`, `data-who`, `data-rel` related ids; `#card` is the drawn form |
| `built(docs)` | the board out of the 20 newest entries: `order` of the first; entries saved later than its `after` were made at the same moment and go in before its own move: as the whole board of the latest one if that knew no less, else move by move |
| `clean()`, `mv()` | make a full list of known ids and a valid move of whatever an entry holds |
| `commit()` -> `save()` | one move after the other, also from two tabs (`navigator.locks`): read the newest board, put the task in, write, repaint |
| `paint()` -> `flip()` -> `places()` | order and numbers; while a card is in the hand a new order waits and the numbers show where the card would land; `held` keeps a pressed button in its place on the screen |
| `stats()` -> `sync()` | every save changes `tick`, so new totals mean: read the board again; after a failed reading any totals do |
| `showOwner()`, `ownerSay()` | `#owner-box`: a row per person with Remove, Reset, their status line; `ask()`: Remove asks first; `follow()` keeps the rows up to date, never under a resting mouse or an open question |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about tasks, keep as is |

Traps:
- An entry is a person's latest move, not a history: Remove on the top row takes back all they moved since the row below. A single undo does not exist.
- A new task needs a new `data-t`. Saved orders drop unknown ids and get missing ones at the end.
- At most 64 tasks (`clean()`), and an entry over 1,024 bytes is refused (`maxDocBytes`): keep the ids short.
- Leave out `after` and two moves made at the same moment cost one of them.
- Never paint text from an entry: task names come from the page, people are labels made from the entry id.
- Without Page data (`showNote()`) the moves last until a reload.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Expense Sheet](../file-drop/README.md) · [Meal planner](../meal-planner/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
