<!-- gen:head -->
# Book a time

Pick a free time and leave your name.

Tags: booking, shared, server-code

[Open](https://brewpage.app/templates/booking) · [Code](index.html)
<!-- /gen:head -->

## What it does

Nine half-hour times, new every week: pick a free one for next week, leave your name and it is yours.
Of two people who press at once, one gets the time and the other is asked for another one.
Come back in the same browser and the page still shows which time you booked, and on which day.
The page's author gets your name in a message and can remove a booking, which opens the time again.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Also send the server code from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js as "lambda" (it needs a free BrewPage profile). Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Also send the server code from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js as "lambda" (it needs a free BrewPage profile). Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Also send the server code from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js as "lambda" (it needs a free BrewPage profile). Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/booking. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fbooking.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `slots` shared, write author. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| Where | Key | Value |
|---|---|---|
| list `slots` | Monday of the week and id of the time, such as `2026-12-28_wed-13`; an entry of an older copy is only `wed-13` and counts for the week after it was made | `{ taken: true }`; only `lambda.js` writes, everybody may read, so no name in it |
| `localStorage` | `booking:mine` | the same key -> `{ id }`: entry of an own booking, dropped two days after the meeting |
| `sessionStorage` | `booking:` + path | picked time and name, for a reload; `unsure` = the key that was pressed and got no answer |

| Code | What it does |
|---|---|
| `lambda.js`: `book` | `{ slot, week, name }` -> `{ ok: true, id, time }` and a message to the author, or `{ ok: false, say, taken }`; `say` beside `ok: true` = the message failed; `week` must be the Monday of next week |
| `load()` | reads the list, paints times and count, fills the author's block; also on every `onStats` tick; an answer older than the last booking or Remove is dropped (`since`) |
| `monday(t)`, `keyOf(d)`, `dayOf(key)` | Monday after `t`, in UTC for everyone; the key of an entry with its week; the day of the meeting |
| `showWeek()`, `turned()` | the line under "Pick a time"; `true` = that week has begun, `load()` then shows the next one and says so |
| `showMine()` | the green card with all own times in place of the form |
| submit of `#book-form` | the only call of `bp.lambda("book")`, never on load |
| `showNote()` | nothing can be booked here: times switched off, name row hidden, says why |
| `showOwner()`, `follow()`, `ownerRow()` | `#owner-box`: every booked time, Remove; it follows each `load()`, never under a resting mouse or an open question; `ask()`: Remove first asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, mark `bump()`; knows nothing about times |

Traps:
- New times = two places: the radio buttons (`value`, `data-time`) and `SLOTS` in `lambda.js`, same ids and words. An id starts with its day: mon, tue, wed, thu, fri, sat or sun.
- Another time zone = the word in `#zone`; the week still changes at midnight UTC. Your contact = the sentence below `#done-time`.
- An own booking counts only while its entry id is still in the list; otherwise the page says that it is no longer there.
- Without `lambda.js` the first Book gets a 404 and the page says that times can't be booked yet.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Blog post](../blog-post/README.md) · [Link page on your domain](../link-page/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
