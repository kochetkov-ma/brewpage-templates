<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/habit-tracker"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/habit-tracker-still.webp"><img src="../../media/hero/habit-tracker.webp" width="560" alt="Habit tracker: Tap a day when you have done a habit and watch your streak grow."></picture></a>

# Habit tracker

Tap a day when you have done a habit and watch your streak grow.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/habit-tracker)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Five daily habits with a circle for every day: tap the day when you have done it. Days in a row make a streak, and a ring at the top fills up with today's habits.
Week shows the last seven days of all habits, Month one habit in a calendar, back to any month.
Each visitor's checks are kept, so they find them again in the same browser.
On the page the author sees only numbers for each visitor and can remove their checks; the saved days themselves are in the page's Data tab.

## Make it yours

- Five habits of your own: reading, stretching, water, a walk, early to bed.
- Daily practice for music students or a language class.
- Small steps after an injury, with the exercises you agreed on.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/habit-tracker), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/habit-tracker
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../todo-planner/README.md"><img src="../../media/hero/todo-planner-card.webp" width="135" alt="To-do planner"></a> <a href="../product-backlog/README.md"><img src="../../media/hero/product-backlog-card.webp" width="135" alt="Product backlog"></a> <a href="../file-drop/README.md"><img src="../../media/hero/file-drop-card.webp" width="135" alt="Expense Sheet"></a> <a href="../meal-planner/README.md"><img src="../../media/hero/meal-planner-card.webp" width="135" alt="Meal planner"></a>

[To-do planner](../todo-planner/README.md) · [Product backlog](../product-backlog/README.md) · [Expense Sheet](../file-drop/README.md) · [Meal planner](../meal-planner/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: planner, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `checks` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `checks` | `me`, one per visitor | `{ start: "YYYY-MM-DD", h: { <habit id>: hex } }`; bit i = day `start` + i, four days per digit, lowest bit first |
| `localStorage` | `bp-habit-tracker:checks:<path>` | the same value, only without Page data; with `:late`, a change not saved yet and `b`, the entry before it |

| Code | What it does |
|---|---|
| `#habits` | the habits as JSON, `{ id, name }`: all a copy has to change |
| `habitsOf()`, `clean()` | drop bad habits and bad saved values |
| `setDay()`, `pack()` | one day on or off; empty days at both ends go |
| `streaks()` | current run (today may still be open) and best run |
| `cell()`, `draw()` | a day button; it reads its habit and day when painted, so midnight needs no rebuild |
| `paint()`, `buildMonth()`, `view()` | all numbers and days, the calendar, Week or Month |
| `tap()`, `save()` | paint at once, one write at a time, each after a reading; a refused one takes the check back, after too many in a minute it waits |
| `marks()` | the net change of the streaks in view and of today's count, such as "+2" or "−1", only after the save |
| `roll()`, `reread()` | a new day on a page left open; the saved entry again when the tab is back |
| `share()` | each change goes to the visitor's other tabs at once |
| `over()`, `join()`, `base` | two devices: only days changed here since `base`, the entry last read or saved, go over the stored ones |
| `local()`, `keep()`, `carry()` | no Page data: browser storage, else memory, and a note; once saving is back, the copy joins the entry |
| `showOwner()`, `ask()` | `#owner-box`: counts per visitor, 50 at a time; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()`; keep as is |

Traps:
- Checks hang on the habit id: keep it when you rename a habit. Checks of a habit taken out stay saved and count in the author's row.
- A day is the visitor's local date as a number (`dayOf()`), never a time: this survives daylight saving.
- Colours `--c1` to `--c5` go round: the sixth habit wears the first colour.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
