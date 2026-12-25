<!-- gen:head -->
# Advanced form

Tell about a favourite local shop in two steps, with a map, a slider and stars.

Tags: form, survey, private

<picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/advanced-form.webp"><img src="../../media/advanced-form.gif" width="480" alt="Advanced form"></picture>

[Open](https://brewpage.app/templates/advanced-form) · [Code](index.html)
<!-- /gen:head -->

## What it does

A form in two steps about a favourite local shop: picture choices, a small town map, stars, a slider and a tip.
A half-filled form waits in the visitor's browser, and every gap is named at its field.
After sending, visitors see their own answers, can change or delete them, and see how many people answered.
The page's author also gets charts and a list of all answers, and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/advanced-form/index.html without changing it. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Make my copy**
```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/advanced-form/index.html as the start of my own page. Ask me for my content first. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/advanced-form/index.html and make one change: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change]. The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/advanced-form/index.html is its template. Read https://brewpage.app/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. Keep the list names, keys and the owner block. Do not delete saved entries. Do not publish a new page.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/advanced-form
Ask me what to change, then publish it and give me the link.
```
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `answers` private, type: bakery/grocer/coffee/books/flowers/hardware. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `answers` | `me`, one per visitor | `{ v: 1, <key of FIELDS>: value }`; optional ones left empty are absent, `buys` and `why` are always arrays, `sunday` is true or false, `place` = `{ a: id in PLACES, x, y }` | the visitor their own, the author all; everybody the count, by `type` |

| Code | What it does |
|---|---|
| `FIELDS` | one row per question: step, kind, label, limits; `need` = required, `bad` = not valid |
| `KINDS` | per kind of question: `read`, `write`, `valid`, `paint` (form), `show` (saved answers) |
| `PLACES`, `dropAt()`, `openList()` | the made-up town: addresses, pin, suggestions |
| `validate(step)`, `summary()`, `recheck(field)`, `go(step)` | errors at the fields, the red list on top, the step change |
| `saveDraft()`, `dropDraft()`, `readDraft()` | key `advanced-form-draft`, written on every change: `sessionStorage` for this tab, `localStorage` for a new tab or a later visit |
| `CHECK`, `fillBasket()`, `pass()` | sample basket: required once before the first Send, no protection |
| `showAnswers()`, `editAnswers(step)`, `#cancel` | saved answers, back into the form, back out without a change |
| `start()` | `bp.state()`, own entry, author role; the form keeps its place unseen until the own entry is read |
| `send()`, `deleteMine()` | `answers.set("me", v)`, `remove("me")`; what another tab changed meanwhile is kept |
| `showNote()` | no saving, for good or for now: hides the form, says why |
| `loadOwner()`, `follow()`, `paintCharts()`, `entryRow()` | `#owner-box`: pages of 100, at most 500 at first, seven charts, 20 rows at a time, Remove; under 100 answers it follows new ones by itself |
| `toast`, `oops()`, `hold()`, `fly()` | notice, error line, marks beside the count |

Traps:
- New question = a row in `FIELDS` and a `data-field="<key>"` box with a control of that `id` or `name`. The charts are written by hand in `paintCharts()`.
- The options of `type` also stand in the settings block (`choices`); any other id is counted as `other`. So "Another kind" has the id `other`, a reserved word that never goes into `choices`. Rename the label, not the id.
- "Something else" (`buys`, id `other`) stays in sight whatever is searched.
- A `text` field needs an element `<key>-n` for its limit, with `count: true` also `<key>-left`.
- The slider counts as an answer only once it was touched (`data-set`); its `<key>-x` button clears it.
- Enter never sends or changes the step, so `#next` and `#send` are plain buttons: it picks a choice or the one match of a search, else it only closes a phone's keyboard.
- `#map-svg` is drawn once, in the form, and copied into the saved answers and the author's chart. Its street names and `PLACES` must agree: a press on a name picks an address of that street.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Feedback with ratings](../feedback/README.md) · [Job application form](../job-application/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
