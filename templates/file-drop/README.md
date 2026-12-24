<!-- gen:head -->
# Expense Sheet

Import a CSV, edit expense rows, see the total and export it.

Tags: money, private, files

[Open](https://brewpage.app/templates/file-drop) · [Code](index.html)
<!-- /gen:head -->

## What it does

An expense report made from a CSV file: import it, correct a row, attach a receipt and see the total.
Five categories each have their own colour, further ones share a grey, and Export CSV gives the corrected rows back as a file.
On a published copy each visitor can save one private sheet with receipts and change or delete it later.
The page's author reads all saved sheets and can remove any of them, receipts included.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/file-drop/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/file-drop. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Ffile-drop.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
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
| `expenseCsv()` | export; a quote goes in front of text a spreadsheet would run as a formula, also after a `;`, tab or line break in it; the import drops it |
| `showRows()`, `edit()`, `closeEdit()`, `changed()` | draws the sheet; opens the form in view and marks its row; closes it and puts the notice below the row, or where a removed one was; every change of rows ends in `changed()` |
| `tint()` | a category keeps its colour while it is in the sheet; a new one gets the first free of five, else the grey |
| `asks()`, `ask()` | every delete button asks first: the visitor's say what they do ("Yes, remove expense"), the author's "Sure?"; the second press counts after half a second and within 4 seconds |
| `mark()`, `fail()`, `noticeTo()`, `note()` | notice, red notice, its place by the control in use; the line under a field |
| `guard()`, `lock()` | one action at a time, also across tabs; controls off, focus back |
| `change()` -> `commit()` -> `finish()` | uploads, writes the sheet, deletes replaced receipts |
| `start()`, `restore()`, `resume()`, `localMode()` | page data, unsaved rows, an interrupted save, why nothing can be saved: never here or not right now |
| `showOwner()`, `ownerRow()` | `#owner-box`: all sheets, 50 at a time, read again by Refresh and after an own save; Remove deletes receipts, then the sheet |

Traps:
- Money is whole cents everywhere; `amountText()` and `money()` only print it.
- `sample` is shown but not saved until the visitor edits it or presses Make it mine.
- Another currency = `money()`, both total labels, the Amount label and the `$` in `expenseCents()`.
- Limits: 50 rows, 16 KiB per sheet, 5 MiB per receipt, 20 receipts per visitor; with 20 saved, detach one and save before you attach another; `demo.json` turns uploads off, then Save sheet and the receipt field are hidden.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Meal planner](../meal-planner/README.md) · [Habit tracker](../habit-tracker/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
