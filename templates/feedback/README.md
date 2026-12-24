<!-- gen:head -->
# Feedback with ratings

Rate from 1 to 5 stars, leave a comment and see the average.

Tags: form, rating, private

[Open](https://brewpage.app/templates/feedback) · [Code](index.html)
<!-- /gen:head -->

## What it does

A feedback form for a workshop: one to five stars and an optional comment.
Everybody sees the average and how many people gave each number of stars, but no comments.
Visitors can come back and change their feedback.
The page's author also gets a list of all ratings with their comments and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/feedback/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/feedback. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Ffeedback.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `feedback` private, rating: 1/2/3/4/5. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `feedback` | `me`, one per visitor | `{ rating, text }`, the rating as text `"1"` to `"5"` | the visitor their own, the author all; everybody the counts by `rating` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, then totals, own feedback, author role; enables Send last |
| `show()` | reads the own feedback, marks its row in the results |
| `showResult(by)` | average, small stars (`--fill`) and bars; no argument = the last numbers |
| `showMine(value)` | stars and comment filled in (one changed since the last save stays), button "Update my feedback" |
| `entry()`, `agree()` | what a press would save; the green card and its line show only while that is what is saved, else `#unsaved` says that the change is not; a change taken back is none |
| `changed(v, was)` | after an own save or removal: `showMine(v)`, here and at once in the visitor's other tabs, which then read the feedback again; so does this one if another tab changed it since turn `was` |
| `paint(n)` | fills the picked stars, writes the word, changes the mouth of the big star |
| submit of `#fb`, `wait(on)` | `feedback.set("me", v)`, after reading the own feedback if that failed before; Send is off meanwhile |
| `keep()` | what is typed or picked but not sent stays in `sessionStorage` (`unsent:` + path) for a reload of the tab and is back at once |
| `showNote()` | no saving, for good (`never`) or for now: hides the intro, the form and the results, says why |
| `showOwner()`, `ownerRow()` | `#owner-box`: all feedback, 50 at a time, Remove (`ask()`: the first press only asks "Sure?"); `follow()` reads the list again with each reading of the totals and after an own save |

Traps:
- The average is computed in the page from the counts per star. Never add up by hand after a save: `onStats` repaints.
- `rating` is saved as text. A value that `choices` does not list is saved but missing in the counts.
- Another number of stars = `choices`, the labels, `#bars`, `WORDS`, `MOUTHS`, `avgOf()`, `ratingOf()`, `starsOf()` and the `20 + "%"` in `showResult()`.
- Comments are never shown to other visitors. To show them you need a shared list.
- Unsent stars and an unsent comment count as typed: the saved ones never replace them.
- Until the totals are read the results stay empty: never write a number or "No ratings yet." into the HTML.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Job application form](../job-application/README.md) · [Poll](../poll/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
