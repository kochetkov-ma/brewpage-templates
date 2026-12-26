<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/lead-form"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/lead-form-still.webp"><img src="../../media/hero/lead-form.webp" width="560" alt="Simple form: Leave your name and email and pick a session to save your place."></picture></a>

# Simple form

Leave your name and email and pick a session to save your place.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/lead-form)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A sign-up form for a small event, "Build your first web page": name, email and one of two times on Saturday.
Each time shows how many people signed up, never who.
Visitors can come back later, change their sign-up or remove it.
The names and emails go to the page's author, who can also remove a sign-up.

## Make it yours

- A trial lesson with a morning and an afternoon group.
- A guided tour of your studio, garden or museum at two times.
- A waiting list for a product, with two versions to choose from.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/lead-form), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Each session stands in its tile (.radio), TIME, sessionOf() and "choices" of the settings block that goes out as "state": use the same id in all four, or its sign-ups are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/lead-form
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Each session stands in its tile (.radio), TIME, sessionOf() and "choices" of the settings block that goes out as "state": use the same id in all four, or its sign-ups are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html is its template.
Each session stands in its tile (.radio), TIME, sessionOf() and "choices" of the settings block that goes out as "state": use the same id in all four, or its sign-ups are not counted.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../advanced-form/README.md"><img src="../../media/hero/advanced-form-card.webp" width="135" alt="Advanced form"></a> <a href="../feedback/README.md"><img src="../../media/hero/feedback-card.webp" width="135" alt="Feedback with ratings"></a> <a href="../job-application/README.md"><img src="../../media/hero/job-application-card.webp" width="135" alt="Job application form"></a> <a href="../poll/README.md"><img src="../../media/hero/poll-card.webp" width="135" alt="Poll"></a>

[Advanced form](../advanced-form/README.md) · [Feedback with ratings](../feedback/README.md) · [Job application form](../job-application/README.md) · [Poll](../poll/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: form, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `signups` private, session: morning, afternoon. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `signups` | `me`, one per visitor | `{ name, email, session }` | the visitor their own, the author all; everybody the counts by `session` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, counts, own sign-up, author role; enables Sign up last |
| `show()` | reads the own sign-up; the counts only if the SDK has no `onStats` |
| `paint(totals)` | numbers in the tiles and the total beside the question |
| `showMine(value)` | fills the fields (one changed since the last save stays), Update and Remove; `null` = not signed up |
| `entry()`, `agree()` | what a press would save; the green card shows only while that is saved, else `#unsaved` |
| `changed(v, was)` | after an own save or removal: `showMine(v)`, here and in the visitor's other tabs; reads again if another tab saved since turn `was` |
| submit of `#signup`, `#drop` | checks name, email and session, `signups.set("me", v)`, after reading the own sign-up if that failed before; `signups.remove("me")` |
| `keep()` | what is not sent yet, in `sessionStorage` (`unsent:` + path) |
| `showNote()` | no saving, for good (`never`) or for now: hides the form, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all sign-ups, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- Day and time stand in four places: the intro, the legend, the two `.radio` tiles and `TIME`.
- One session = the `choices` in the settings block, a tile (`data-s` and `value`), `TIME`, `sessionOf()` (only two ids). A sign-up with an unlisted id is saved but missing in the counts.
- Rename the time, not the id (`morning`): sign-ups saved under an old id drop out of the counts.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- There is no limit of places: the numbers inform, they close nothing.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
