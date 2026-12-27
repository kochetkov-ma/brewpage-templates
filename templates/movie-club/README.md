<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/movie-club"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/movie-club-still.webp"><img src="../../media/hero/movie-club.webp" width="520" alt="Movie club: Mark the films you have seen and rate them from 1 to 10 with your group."></picture></a>

# Movie club

Mark the films you have seen and rate them from 1 to 10 with your group.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/movie-club)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A list of films for a club, each drawn like a cinema ticket with its average rating and who has seen it.
Members type a name, mark the films they have seen and rate them from 1 to 10.
On your copy the tickets show the marks of the whole club, in the public demo only your own.
The list sorts by rating or year and can hide what you have seen.
Members can remove their name and marks; the page's author can remove anybody's.

## Make it yours

- Your own list of films for the next season of the club.
- A family list for the winter holidays: who has seen what, and who liked it.
- A book club: titles and years of books instead of films.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/movie-club), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/movie-club
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../rsvp/README.md"><img src="../../media/hero/rsvp-card.webp" width="135" alt="Event RSVP"></a> <a href="../bring-list/README.md"><img src="../../media/hero/bring-list-card.webp" width="135" alt="Potluck sign up sheet"></a> <a href="../guestbook/README.md"><img src="../../media/hero/guestbook-card.webp" width="135" alt="Guestbook"></a> <a href="../wedding-guestbook/README.md"><img src="../../media/hero/wedding-guestbook-card.webp" width="135" alt="Wedding guest book"></a>

[Event RSVP](../rsvp/README.md) · [Potluck sign up sheet](../bring-list/README.md) · [Guestbook](../guestbook/README.md) · [Wedding guest book](../wedding-guestbook/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: rating, shared

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `marks` shared, 1 per visitor, tick: 0-31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `marks` | `me`, one per person | `{ name, seen: { filmId: 0 to 10 }, tick }`, 0 = seen without a rating | everybody; with the settings of `demo.json` only the visitor and the author (in our public demo anyone can open the Author view) |

| Code | What it does |
|---|---|
| `#films` | the film list, the only part to edit: `id`, `title`, `year`, `genre`, `note`, `recommendedBy` |
| `member()`, `marksOf()` | clean an entry: name up to 40 characters, whole ratings of known films; the own entry keeps films this list no longer has |
| `render()`, `arrange()`, `tell()` | fill the cards; sort and filter only when asked, so no card jumps away while it is used; "By rating" shows ↻ when a new rating breaks the order |
| `change()` -> `save()` | paint at once, then read the own entry, `adopt()` it, write; marks made meanwhile go out together; without any mark left the entry is removed |
| `adopt()` | puts the changes of this page on top of what the same person saved elsewhere |
| `named()`, `waiting`, `settled()` | a mark made before the name is kept and saved once the name is entered |
| `unsent()` | a typed name not saved yet, in `sessionStorage` |
| `solo()` | a private list: the texts say that only the own marks show |
| `stats()` -> `sync()` | every save changes `tick`, so new totals mean: read the marks again, those of the first 100 people |
| `local()`, `keep()`, `kept()` | no saving here: marks stay in `localStorage`, the name field is hidden |
| `carry()` | saving is back: those marks go to the own entry, never over a newer rating |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: a row per person; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- Never reuse or change a film's `id`: saved marks hang on it.
- 0 is a mark, not "no rating": test `id in seen`, never its truth. Averages leave zeros out.
- Names are typed by visitors: `textContent` only.
- Without Page data nobody else's marks are there, so no text may promise them.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
