<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/booking"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/booking-still.webp"><img src="../../media/hero/booking.webp" width="520" alt="Book a time: Pick a free time and leave your name."></picture></a>

# Book a time

Pick a free time and leave your name.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/booking)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Nine half-hour times, new every week: pick a free one for next week, leave your name and it is yours.
If two people press at once, one gets the time and the other is asked to pick another.
Come back in the same browser and the page still shows which time you booked, and on which day.
The page's author gets your name in a message and can remove a booking, which opens the time again.

## Make it yours

- Lessons, consultations or haircuts in half-hour slots.
- A parents' evening at school, one family per time.
- Test rides, viewings or a repair café, with your contact below the booked time.

<!-- gen:use -->
## Make my copy

The button **Publish my copy** on the live page leaves out the server code, so send this prompt to your AI agent. It asks for your content first and needs a free BrewPage profile.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
The times stand in the page and in lambda.js: change them in both.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state", and the code of https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js as "lambda" (needs a free BrewPage profile).
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/booking
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state", and the code of https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js as "lambda" (needs a free BrewPage profile).
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
The times stand in the page and in lambda.js: change them in both.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state", and the code of https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js as "lambda" (needs a free BrewPage profile).
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/index.html is its template and https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/booking/lambda.js is its server code.
The times stand in the page and in lambda.js: change them in both.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../blog-post/README.md"><img src="../../media/hero/blog-post-card.webp" width="135" alt="Blog post"></a> <a href="../link-page/README.md"><img src="../../media/hero/link-page-card.webp" width="135" alt="Link page on your domain"></a> <a href="../pocket-pairs/README.md"><img src="../../media/hero/pocket-pairs-card.webp" width="135" alt="Memory game"></a> <a href="../signal-grid/README.md"><img src="../../media/hero/signal-grid-card.webp" width="135" alt="Signal Grid"></a>

[Blog post](../blog-post/README.md) · [Link page on your domain](../link-page/README.md) · [Memory game](../pocket-pairs/README.md) · [Signal Grid](../signal-grid/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: booking, shared, server-code

Files: [index.html](index.html) the whole page, [lambda.js](lambda.js) server code, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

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
| `load()` | reads the list, paints times and count, fills the author's block; runs again with every `onStats`; an answer older than the last booking or Remove is dropped (`since`) |
| `monday(t)`, `keyOf(d)`, `dayOf(key)` | Monday after `t`, in UTC for everyone; the key of an entry with its week; the day of the meeting |
| `turned()` | `true` = the week shown has begun; `load()` then shows the next one |
| `showMine()` | the green card with all own times in place of the form |
| submit of `#book-form` | the only call of `bp.lambda("book")`, never on load |
| `showNote()` | nothing can be booked here: times off, name row hidden, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: every booked time; redrawn after `load()`, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, mark `bump()` |

Traps:
- New times = two places: the radio buttons (`value`, `data-time`) and `SLOTS` in `lambda.js`, same ids and words. An id starts with its day: mon, tue, wed, thu, fri, sat or sun.
- Another time zone = the word in `#zone`; the week still changes at midnight UTC. Your contact = the sentence below `#done-time`.
- An own booking counts only while its entry id is in the list; otherwise the page says that it is no longer booked.
- Without `lambda.js` the first Book gets a 404 and the page says that times can't be booked yet.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
