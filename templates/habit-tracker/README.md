<!-- gen:head -->
# Habit tracker

Tap a day when you have done a habit and watch your streak grow.

Tags: planner, private

[Open](https://brewpage.app/templates/habit-tracker) · [Code](index.html)
<!-- /gen:head -->

## What it does

Five daily habits with a circle for every day: tap the day when you have done it. Days in a row make a streak, and a ring at the top fills up with today's habits.
Week shows the last seven days of all habits, Month one habit in a calendar, back to any month.
The checks are kept for each visitor, so they find them again in the same browser.
This page's author sees numbers only, never which habit was done on which day, and can remove a visitor's checks.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/habit-tracker/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/habit-tracker. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fhabit-tracker.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `checks` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `checks` | `me`, one per visitor | `{ start: "YYYY-MM-DD", h: { <habit id>: hex } }`; bit i = day `start` + i, four days per digit, lowest bit first |
| `localStorage` | `bp-habit-tracker:checks:<path>` | the same value, only when Page data does not answer |

| Code | What it does |
|---|---|
| `#habits` | the habits as JSON, `{ id, name }`: all a copy has to change |
| `habitsOf()`, `clean()` | drop bad habits and bad saved values |
| `setDay()`, `pack()` | one day on or off; empty days at both ends go |
| `streaks()` | current run (today may still be open) and best run |
| `cell()`, `draw()` | a day button; it reads its habit and day when painted, so midnight needs no rebuild |
| `paint()`, `buildMonth()`, `view()` | all numbers and days, the calendar, Week or Month |
| `tap()`, `save()` | paint at once, one write at a time; a refused one takes the check back, after too many in a minute it waits |
| `marks()` | "+1" and "−1", only after the save |
| `roll()`, `reread()` | a new day on a page left open; back in this tab, the saved entry once more |
| `share()`, `take()` | two tabs of one browser: each change goes to the other one at once, also before it is saved |
| `local()`, `keep()`, `carry()`, `merge()` | no Page data: browser storage, else memory, and a note (`never`: this copy cannot save, else a short failure); once saving is back, the copy joins the entry |
| `showOwner()`, `ownerRow()`, `ask()` | `#owner-box`: counts per visitor, 50 at a time, Remove at the second press |
| second script | notice, error line `oops()`, `bump()`; knows nothing about habits, keep as is |

Traps:
- Checks hang on the habit id: keep it when you rename a habit. Checks of a habit taken out stay saved and count in the author's row.
- A day is the visitor's local date as a number (`dayOf()`), never a time: this survives daylight saving.
- Colours `--c1` to `--c5` go round: the sixth habit wears the first colour.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [To-do planner](../todo-planner/README.md) · [Product backlog](../product-backlog/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
