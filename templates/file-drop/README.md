<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/file-drop"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/file-drop-still.webp"><img src="../../media/hero/file-drop.webp" width="560" alt="Expense Sheet: Import a CSV, edit expense rows, see the total and export it."></picture></a>

# Expense Sheet

Import a CSV, edit expense rows, see the total and export it.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/file-drop)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

An expense report made from a CSV file: import it, correct a row and see the total.
Five categories have their own colour, further ones share a grey. Export CSV gives the corrected rows back as a file.
On a published copy each visitor can save one private sheet with receipts and change or delete it later.
The page's author reads all saved sheets and can remove any of them, receipts included.

## Make it yours

- Travel costs of a team: everybody sends one sheet with receipts.
- Expenses of a club or a school trip, with your own title.
- Your own spending: the coloured bar shows which category costs most.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/file-drop), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/file-drop
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../meal-planner/README.md"><img src="../../media/hero/meal-planner-card.webp" width="135" alt="Meal planner"></a> <a href="../habit-tracker/README.md"><img src="../../media/hero/habit-tracker-card.webp" width="135" alt="Habit tracker"></a> <a href="../todo-planner/README.md"><img src="../../media/hero/todo-planner-card.webp" width="135" alt="To-do planner"></a> <a href="../product-backlog/README.md"><img src="../../media/hero/product-backlog-card.webp" width="135" alt="Product backlog"></a>

[Meal planner](../meal-planner/README.md) · [Habit tracker](../habit-tracker/README.md) · [To-do planner](../todo-planner/README.md) · [Product backlog](../product-backlog/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: money, private, files

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `submissions` private, 1 per visitor, files. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Kept in | Key | Value |
|---|---|---|
| list `submissions` | `me`, one per visitor | `{ version: 1, rows: [{ date, description, category, cents, file? }], legacyFile? }`; `file` = id, name, type, size of an upload |
| `sessionStorage` | `expense-sheet.draft.v1` | rows not saved yet, the open form, names of receipts to choose again |
| `sessionStorage` | `expense-sheet.pending.v1` | the save under way: phase `upload`, `commit` or `cleanup` |

| Code | What it does |
|---|---|
| `readExpenseCsv()`, `parseExpenseCsv()` | file to rows, all or nothing; further columns are ignored; `,` or `;` as separator |
| `expenseCents()` | `12.50`, `12,50`, `1,234.56`, `1.234,56`; a lone `1,234` is a thousand, but refused in a file split by `;` |
| `expenseDate()`, `dayPlace()` | `5/11/2026` only if a day above 12 in the column settles the order |
| `expenseCsv()` | export; a quote goes in front of text a spreadsheet would run as a formula; the import drops it |
| `showRows()`, `edit()`, `closeEdit()`, `changed()` | draws the sheet, opens and closes the form at its row; every change of rows ends in `changed()` |
| `tint()` | a category keeps its colour while it is in the sheet; a new one gets the first free of five, else the grey |
| `asks()`, `ask()` | every delete asks first: "Yes, remove expense" for the visitor, "Sure?" for the author, for 4 seconds |
| `mark()`, `fail()`, `noticeTo()`, `note()` | notice, red notice, its place by the control in use; the line under a field |
| `change()` -> `commit()` -> `finish()` | uploads, writes the sheet, deletes replaced receipts; `guard()`: one action at a time, also across tabs |
| `start()`, `restore()`, `resume()`, `localMode()` | page data, unsaved rows, an interrupted save, why nothing can be saved |
| `showOwner()`, `ownerRow()` | `#owner-box`: all sheets, 50 at a time, read again by Refresh and after an own save; Remove deletes receipts, then the sheet |

Traps:
- Money is whole cents everywhere; `amountText()` and `money()` only print it.
- `sample` is shown but not saved until the visitor edits it or presses Make it mine.
- Another currency = `money()`, both total labels, the Amount label and the `$` in `expenseCents()`.
- Limits: 50 rows, 16 KiB per sheet, 5 MiB per receipt, 20 receipts per visitor. With 20 saved, detach one and save before you attach another.
- `demo.json` turns uploads off: Save sheet and the receipt field are then hidden.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
