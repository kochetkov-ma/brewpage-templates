<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/guestbook"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/guestbook-still.webp"><img src="../../media/hero/guestbook.webp" width="520" alt="Guestbook: Leave your name and a few kind words on a shared wall."></picture></a>

# Guestbook

Leave your name and a few kind words on a shared wall.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/guestbook)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A guestbook on one page: visitors type a name and a few kind words and press Sign.
Each message lands on the wall as a sticky note, the newest first. Your own notes are yellow.
On your copy everybody can read the whole wall; in the public demo it shows only your own notes.
A visitor can leave up to five messages. After the first 20 notes, press Show more to read on.
Below the wall the page's author has every message in one list and can delete it there.

## Make it yours

- A wall for a holiday home, where guests leave a line about their stay.
- Greetings for a colleague who leaves or a friend who turns forty.
- A thank-you wall for a school, a club or a café.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/guestbook), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/guestbook
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../wedding-guestbook/README.md"><img src="../../media/hero/wedding-guestbook-card.webp" width="135" alt="Wedding guest book"></a> <a href="../trip-planner/README.md"><img src="../../media/hero/trip-planner-card.webp" width="135" alt="Trip planner"></a> <a href="../movie-club/README.md"><img src="../../media/hero/movie-club-card.webp" width="135" alt="Movie club"></a> <a href="../rsvp/README.md"><img src="../../media/hero/rsvp-card.webp" width="135" alt="Event RSVP"></a>

[Wedding guest book](../wedding-guestbook/README.md) · [Trip planner](../trip-planner/README.md) · [Movie club](../movie-club/README.md) · [Event RSVP](../rsvp/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: wall, shared

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `guestbook` shared, 5 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `guestbook` | made by `add()`, up to 5 per visitor | `{ name, text }`, up to 40 and 280 characters | everybody; `demo.json` makes the list private: visitors read their own, the author all |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, count, wall; only then Sign is enabled, so a reload in the middle of a save signs nothing twice |
| `paint(totals)` | count beside the title; a change by others or a failed reading of the wall (`stale`) calls `show()` |
| `show(fresh)` | reads and redraws all open pages of 20; `fresh` lets the new own note drop in |
| `ending()` | last line of the wall: still empty, or "Only your own messages show here." |
| submit of `#sign-form` | `book.add({ name, text })`, then the wall again |
| `keep()`, `draft` | name and unsent text in `sessionStorage`; a text that already hangs on the wall leaves the field |
| `showNote()` | no saving here: hides form and wall, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all messages, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()`, garland `party()` |

Traps:
- "5" stands in the settings block and in the text of a refused message (code `quota`, which a full page gives too); "280" and "40" only in `maxlength`.
- The count is everybody's even when the list is private. Keep `ending()`, or the two seem to contradict each other.
- `busy` stops `paint()` from redrawing the wall while the page saves a message itself: `show(true)` marks the new note.
- Names and texts go in through `bp.text()`, never as markup. Line breaks show by `white-space: pre-line`.
- WELCOME is drawn as seven flags in the SVG: another word needs other flags.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
