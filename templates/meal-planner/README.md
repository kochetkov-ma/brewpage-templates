<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/meal-planner"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/meal-planner-still.webp"><img src="../../media/hero/meal-planner.webp" width="520" alt="Meal planner: Pick a dinner for each evening and get one shopping list sorted by aisle."></picture></a>

# Meal planner

Pick a dinner for each evening and get one shopping list sorted by aisle.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/meal-planner)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A dinner planner for one week: tap an evening and pick a dish, or let "Fill the week" choose for the free ones.
The ingredients add up into one list, sorted by aisle, for the number of people you cook for.
Tick things off in the shop; if the week later needs more, the line opens again and says how much.
On your copy everybody with the link plans the same week. The page's author sees who changed what and can take it back.

## Make it yours

- Your family's own dishes, with the ingredients and amounts you use.
- A plan for a holiday house or a shared flat, for up to 12 people.
- A vegetarian, a gluten-free or a cheap week: only the recipes that fit.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/meal-planner), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/meal-planner
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/meal-planner/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../habit-tracker/README.md"><img src="../../media/hero/habit-tracker-card.webp" width="135" alt="Habit tracker"></a> <a href="../todo-planner/README.md"><img src="../../media/hero/todo-planner-card.webp" width="135" alt="To-do planner"></a> <a href="../product-backlog/README.md"><img src="../../media/hero/product-backlog-card.webp" width="135" alt="Product backlog"></a> <a href="../file-drop/README.md"><img src="../../media/hero/file-drop-card.webp" width="135" alt="Expense Sheet"></a>

[Habit tracker](../habit-tracker/README.md) · [To-do planner](../todo-planner/README.md) · [Product backlog](../product-backlog/README.md) · [Expense Sheet](../file-drop/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: planner, food, shared

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `week` shared, 1 per visitor, tick: 0-31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `week` | `me`, one per visitor | `{ v, c: { cell: [number, value] }, tick }` | everybody (in the public demo the visitor, and anyone who opens the Author view) |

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
| `change()`, `view()`, `save()` | shown at once (`view()` paints week and list from `won`), sent 600 ms later in one save; a lost connection is tried again |
| `read()`, `moved()`, `solo()` | read all entries; again when the totals by `tick` differ; `.who` says whose week it is once the page knows: others were read, or (a private list) only counted |
| `ask()`, `meant()` | Remove, × and "Clear ticks" ask "Sure?" for 4 seconds |
| `local()`, `keep()`, `carry()` | no saving here: the week stays in `localStorage`; once saving is back, it joins the entry, but what others picked stays |
| `showOwner()`, `follow()`, `ownerRow()` | `#owner-box`: what each visitor changed, 50 at a time; read again with the totals, not under a resting mouse or an open question |

Traps:
- The highest number wins a cell, equal ones the higher entry id. `save()` calls `read()` first, which lifts waiting changes one above, else a new pick can lose.
- "Fill the week" only proposes: `read()` drops its dish where somebody picked a dinner meanwhile.
- An entry holds only its own winning cells: Remove brings the older choice of somebody else back, unless they have saved since.
- Same ingredient = same name and unit. Counted things are rounded up after adding up. Keep a dish's id: saved evenings point to it.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
