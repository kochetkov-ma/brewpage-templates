<!-- gen:head -->
# Meal planner

Pick a dinner for each evening and get one shopping list sorted by aisle.

Tags: planner, food, shared

[Open](https://brewpage.app/templates/meal-planner) · [Code](index.html)
<!-- /gen:head -->

## What it does

A dinner planner for one week: tap an evening and pick a dish, or let "Fill the week" choose for the free ones.
The ingredients add up into one list, sorted by aisle, for the number of people you cook for.
Tick things off in the shop; if the week later needs more, the line opens again and says how much.
On your copy everybody with the link plans the same week. The page's author sees who changed what and can take it back.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/meal-planner. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fmeal-planner.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `week` shared, 1 per visitor, tick: 0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/20/21/22/23/24/25/26/27/28/29/30/31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `week` | `me`, one per visitor | `{ v, c: { cell: [number, value] }, tick }` | everybody (in the public demo only the visitor and the author) |

| Cell | Value |
|---|---|
| `d.0` to `d.6` | dish id for Monday to Sunday, `""` = free |
| `p` | people, 1 to 12 |
| `t.<name>\|<unit>`, `t.x.<id>` | amount in the basket, 0 = not ticked |
| `x.<id>` | an added item, `""` = removed |

| Code | What it does |
|---|---|
| `#recipes` block | the dishes: `items` = name, amount for `serves` people, unit, aisle |
| third inline script | no page in it: `cellsOf()` checks saved cells, `merge()` picks the winner of each cell, `shopping()` builds the list, `fill()` |
| `view()` | paints week and list from `won` |
| `change()`, `save()` | shown at once, sent 600 ms later in one save; a lost connection is tried again |
| `read()`, `moved()`, `solo()` | read all entries; again when the totals by `tick` differ; where the list is private, visitors are told that they see only their own week |
| `ask()`, `meant()` | Remove, × and "Clear ticks" ask "Sure?"; only a second press after half a second counts |
| `local()`, `keep()`, `carry()` | no saving here: the week stays in `localStorage`; once saving is back, the copy joins the entry in cells that are free, or own and older; what others picked stays |
| `showOwner()`, `follow()`, `ownerRow()` | `#owner-box`: what each visitor changed, Remove; the first 50 follow the others by themselves, never under a resting mouse |

Traps:
- The highest number wins a cell, equal ones the higher entry id. `save()` calls `read()` first, which lifts waiting changes one above, else a new pick can lose.
- "Fill the week" only proposes: `read()` drops its dish where somebody picked a dinner meanwhile.
- An entry holds only its own winning cells: Remove brings the older choice of somebody else back, unless they have saved since.
- Same ingredient = same name and unit. Counted things are rounded up after adding up. Keep a dish's id: saved evenings point to it.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Habit tracker](../habit-tracker/README.md) · [To-do planner](../todo-planner/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
