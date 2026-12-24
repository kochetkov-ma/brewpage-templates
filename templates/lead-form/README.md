<!-- gen:head -->
# Simple form

Leave your name and email and pick a session to save your place.

Tags: form, private

[Open](https://brewpage.app/templates/lead-form) · [Code](index.html)
<!-- /gen:head -->

## What it does

A sign-up form for a small event: name, email and one of two times on Saturday.
Each time shows how many people signed up, never who.
Visitors can come back later, change their sign-up or remove it.
The page's author also gets a list of all sign-ups with name and email and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lead-form/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/lead-form. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Flead-form.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `signups` private, session: morning/afternoon. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `signups` | `me`, one per visitor | `{ name, email, session }` | the visitor their own, the author all; everybody the counts by `session` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, then counts, own sign-up, author role; enables Sign up last |
| `show()` | reads the own sign-up; the counts only if the SDK has no `onStats` |
| `paint(totals)` | numbers in the tiles and the total beside the question |
| `showMine(value)` | `null` = not signed up, the fields stay as they are; a sign-up = fields filled (one changed since the last save stays), Update and Remove |
| `entry()`, `agree()` | what a press would save; the green card and its line show only while that is what is saved, else `#unsaved` says that the change is not; a change taken back is none |
| `changed(v, was)` | after an own save or removal: `showMine(v)`, here and at once in the visitor's other tabs, which then read the sign-up again; so does this one if another tab changed it since turn `was` |
| submit of `#signup`, `#drop`, `wait(on)` | checks name, email and session, `signups.set("me", v)`, after reading the own sign-up if that failed before, `signups.remove("me")`; both buttons are off meanwhile |
| `keep()` | what is typed or picked but not sent stays in `sessionStorage` (`unsent:` + path) for a reload of the tab and is back at once |
| `showNote()` | no saving, for good (`never`) or for now: hides the form and the invitation, says why |
| `showOwner()`, `ownerRow()` | `#owner-box`: all sign-ups, 50 at a time, Remove (`ask()`: the first press only asks "Sure?"); `follow()` reads the list again with each reading of the totals and after an own change |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about sign-ups, keep as is |

Traps:
- Day and time stand in four places: the intro, the legend, the two `.radio` tiles and `TIME`.
- One session = the `choices` in the settings block, a tile (`data-s` and `value`), `TIME`, `sessionOf()` (only two ids). A sign-up with an unlisted id is saved but missing in the counts.
- Rename the time, not the id (`morning`): sign-ups saved under an old id drop out of the counts.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- There is no limit of places: the numbers inform, they close nothing.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Advanced form](../advanced-form/README.md) · [Feedback with ratings](../feedback/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
