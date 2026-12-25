<!-- gen:head -->
# Guestbook

Leave your name and a few kind words on a shared wall.

Tags: wall, shared

<img src="../../media/guestbook.webp" width="480" alt="Guestbook">

[Open](https://brewpage.app/templates/guestbook) · [Code](index.html)
<!-- /gen:head -->

## What it does

A guestbook on one page: visitors type a name and a few kind words and press Sign.
Each message lands on the wall as a sticky note, the newest first, and everybody can read it. Your own notes are yellow.
The wall shows 20 notes; Show more brings the older ones. A visitor can leave up to five messages.
The page's author also gets a list of all messages and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html without changing it. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Make my copy**
```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html as the start of my own page. Ask me for my content first. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html and make one change: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change]. The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/guestbook/index.html is its template. Read https://brewpage.app/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. Keep the list names, keys and the owner block. Do not delete saved entries. Do not publish a new page.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/guestbook
Ask me what to change, then publish it and give me the link.
```
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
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
[BrewPage](https://brewpage.app) · [Wedding guest book](../wedding-guestbook/README.md) · [Trip planner](../trip-planner/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
