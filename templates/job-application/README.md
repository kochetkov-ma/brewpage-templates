<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/job-application"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/job-application-still.webp"><img src="../../media/hero/job-application.webp" width="520" alt="Job application form: Apply in two steps and attach a résumé as a PDF or a link."></picture></a>

# Job application form

Apply in two steps and attach a résumé as a PDF or a link.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/job-application)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

An application form of a small studio in two short steps: about you, then the role.
A résumé is a PDF or a link (the public demo takes only a link), and the page shows what was sent.
Applicants can change or take back their application later; typed answers survive a reload.
Only the page's author sees all applications, opens the files and can remove both.

## Make it yours

- Your own open roles, with your company's name and questions.
- Applications for volunteers at a festival or a club.
- A call for speakers: the talk instead of the role, the slides as a PDF.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/job-application), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/job-application
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/job-application/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../poll/README.md"><img src="../../media/hero/poll-card.webp" width="135" alt="Poll"></a> <a href="../lead-form/README.md"><img src="../../media/hero/lead-form-card.webp" width="135" alt="Simple form"></a> <a href="../advanced-form/README.md"><img src="../../media/hero/advanced-form-card.webp" width="135" alt="Advanced form"></a> <a href="../feedback/README.md"><img src="../../media/hero/feedback-card.webp" width="135" alt="Feedback with ratings"></a>

[Poll](../poll/README.md) · [Simple form](../lead-form/README.md) · [Advanced form](../advanced-form/README.md) · [Feedback with ratings](../feedback/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: form, private, files

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `applications` private, files. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `applications` | `me`, one per visitor | `{ v, name, email, role, years, start, submissionId }`, if given also `phone, city, roleOther, link, note, resume` | the visitor their own, the author all; no public count |

| `sessionStorage` key, plus the path | Holds |
|---|---|
| `job-application:draft:` | answers not sent yet, the step, the name of a chosen file: `keepDraft()`, `openDraft()`, `dropDraft()` |
| `job-application:files:` | a send without an answer, files still to be deleted |

| Code | What it does |
|---|---|
| `CHECKS`, `show(key)`, `check(step)` | one rule per checked answer, its error line `#e-<key>` |
| `entryOf()`, `fill(v)` | form to entry, entry to form |
| `send(entry)`, `commit()` | upload the PDF, `set("me")`, check what is stored; then the green card |
| `withdraw()`, `cleanFiles()` | remove the entry; delete files no entry needs, a failed one stays in `#cleanup` |
| `showSent(v, focus, was)` | the green card; rows that differ from `was` get "changed"; its removal asks once |
| `showNote()` | no saving here: hides the form, says why |
| `showOwner()`, `follow()`, `ask()`, `removeEntry()` | `#owner-box`: 50 at a time, read again after an own change; Remove asks "Sure?" for 4 seconds, then deletes file and entry |

Traps:
- Entries and files are separate: removing an entry never deletes its PDF, call `removeFile(id)` too.
- A new answer = a field inside `[data-f]`, `entryOf()`, `fill()`, `sentRows()`, `ownerRow()`, and `CHECKS` if required.
- Rename labels of roles and choices, not their values: sent applications hold the values.
- `submissionId` is new for every changed send: it shows whether a send without an answer arrived. Keep it in the entry.
- The PDF of such a send may be gone meanwhile: a retry first asks for it (`missing()`).
- Without `"files": true` in the settings block the form takes a link only.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
