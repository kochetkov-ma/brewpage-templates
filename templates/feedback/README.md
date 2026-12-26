<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/feedback"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/feedback-still.webp"><img src="../../media/hero/feedback.webp" width="520" alt="Feedback with ratings: Rate from 1 to 5 stars, leave a comment and see the average."></picture></a>

# Feedback with ratings

Rate from 1 to 5 stars, leave a comment and see the average.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/feedback)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A feedback form for a workshop: one to five stars and an optional comment.
Everybody sees the average and how many people gave each number of stars, but no comments.
Visitors can come back and change their feedback.
The page's author also gets a list of all ratings with their comments and can remove any of them.

## Make it yours

- Stars and a comment after a course, a concert or a guided tour.
- A question to guests of a holiday home: how was your stay?
- A review of a new dish, a draft or a prototype.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/feedback), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
The number of stars stands in the star buttons, #bars, WORDS, MOUTHS, ratingOf(), avgOf(), starsOf(), showResult() and "choices" of the settings block that goes out as "state": change it in all of them, or new ratings are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/feedback
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
The number of stars stands in the star buttons, #bars, WORDS, MOUTHS, ratingOf(), avgOf(), starsOf(), showResult() and "choices" of the settings block that goes out as "state": change it in all of them, or new ratings are not counted.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html is its template.
The number of stars stands in the star buttons, #bars, WORDS, MOUTHS, ratingOf(), avgOf(), starsOf(), showResult() and "choices" of the settings block that goes out as "state": change it in all of them, or new ratings are not counted.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../job-application/README.md"><img src="../../media/hero/job-application-card.webp" width="135" alt="Job application form"></a> <a href="../poll/README.md"><img src="../../media/hero/poll-card.webp" width="135" alt="Poll"></a> <a href="../lead-form/README.md"><img src="../../media/hero/lead-form-card.webp" width="135" alt="Simple form"></a> <a href="../advanced-form/README.md"><img src="../../media/hero/advanced-form-card.webp" width="135" alt="Advanced form"></a>

[Job application form](../job-application/README.md) · [Poll](../poll/README.md) · [Simple form](../lead-form/README.md) · [Advanced form](../advanced-form/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: form, rating, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `feedback` private, rating: 1-5. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `feedback` | `me`, one per visitor | `{ rating, text }`, the rating as text `"1"` to `"5"` | the visitor their own, the author all; everybody the counts by `rating` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, totals, own feedback, author role; enables Send last |
| `show()` | reads the own feedback |
| `showResult(by)` | average, small stars (`--fill`) and bars; no argument = the last numbers |
| `showMine(value)` | fills stars and comment (one changed since the last save stays), button "Update my feedback" |
| `entry()`, `agree()` | what a press would save; the green card shows only while that is saved, else `#unsaved` |
| `changed(v, was)` | after an own save or removal: `showMine(v)`, here and in the visitor's other tabs; reads again if another tab saved since turn `was` |
| `paint(n)` | fills the picked stars, writes the word, changes the mouth of the big star |
| submit of `#fb` | `feedback.set("me", v)`, after reading the own feedback if that failed before |
| `keep()` | what is not sent yet, in `sessionStorage` (`unsent:` + path) |
| `showNote()` | no saving, for good (`never`) or for now: hides form and results, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all feedback, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |

Traps:
- The average is computed in the page from the counts per star. Never add up by hand after a save: `onStats` repaints.
- `rating` is saved as text. A value that `choices` does not list is saved but missing in the counts.
- Another number of stars = `choices`, the labels, `#bars`, `WORDS`, `MOUTHS`, `avgOf()`, `ratingOf()`, `starsOf()` and the `20 + "%"` in `showResult()`.
- Comments are never shown to other visitors. To show them you need a shared list.
- Until the totals are read the results stay empty: never write a number or "No ratings yet." into the HTML.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
