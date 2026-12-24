<!-- gen:head -->
# Job application form

Apply in two steps and attach a résumé as a PDF or a link.

Tags: form, private, files

<img src="../../media/job-application.webp" width="480" alt="Job application form">

[Open](https://brewpage.app/templates/job-application) · [Code](index.html)
<!-- /gen:head -->

## What it does

An application form of a small studio in two short steps: about you, then the role.
A résumé is a PDF or a link, and the page shows what was sent.
Applicants can change or take back their application later; typed answers survive a reload.
Only the page's author sees all applications, opens the files and can remove both.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/job-application. Ask me what to change, then publish it and give me the link.
```
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `applications` private, files. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `applications` | `me`, one per visitor | `{ v, name, email, role, years, start, submissionId }`, if given also `phone, city, roleOther, link, note, resume` | the visitor their own, the author all; no public count |

| `sessionStorage` key, plus the path | Holds |
|---|---|
| `job-application:draft:` | answers not sent yet, the step, the name of a chosen file |
| `job-application:files:` | a send without an answer, files still to be deleted |

| Code | What it does |
|---|---|
| `CHECKS`, `show(key)`, `check(step)` | one rule per required answer, its error line `#e-<key>` |
| `entryOf()`, `fill(v)` | form to entry, entry to form |
| `keepDraft()`, `openDraft()`, `dropDraft()` | unsent answers in this tab |
| `send(entry)`, `commit()` | upload the PDF, `set("me")`, check what is stored; then the green card |
| `withdraw()`, `cleanFiles()` | remove the entry; delete files no entry needs, a failed one stays in `#cleanup` |
| `showSent(v, focus, was)` | the green card; rows that differ from `was` get "changed"; its removal asks once |
| `showNote()` | no saving here: hides the form, says why |
| `showOwner()`, `ownerRow()`, `ask()`, `removeEntry()`, `follow()` | `#owner-box`: 50 at a time; Remove asks once, the second press deletes file and entry; read again after an own change, not under a mouse or a question |

Traps:
- Entries and files are separate: removing an entry never deletes its PDF, call `removeFile(id)` too.
- A new answer = a field inside `[data-f]`, `entryOf()`, `fill()`, `sentRows()`, `ownerRow()`, and `CHECKS` if required.
- Rename labels of roles and choices, not their values: sent applications hold the values.
- `submissionId` is new for every changed send: it shows whether a send without an answer arrived. Keep it in the entry.
- Such a send may be removed meanwhile, its PDF too: a retry first asks for the file with GET (`missing()`), HEAD answers 405.
- Without `"files": true` in the settings block the form takes a link only.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Poll](../poll/README.md) · [Simple form](../lead-form/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
