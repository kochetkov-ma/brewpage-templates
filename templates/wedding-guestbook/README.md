<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/wedding-guestbook"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/wedding-guestbook-still.webp"><img src="../../media/hero/wedding-guestbook.webp" width="520" alt="Wedding guest book: Leave a wish for the couple and read the wall of cards."></picture></a>

# Wedding guest book

Leave a wish for the couple and read the wall of cards.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/wedding-guestbook)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A guest book for a wedding: guests type their name and a wish and press Sign the book.
Each wish becomes a card, signed with the guest's name. On your copy every guest can read all the cards; the public demo shows you only your own.
The page shows the newest 20 wishes; Show more brings the older ones. A guest can leave up to five.
Whoever publishes the page can take down a wish that does not belong there.

## Make it yours

- Your names, your date and your greeting at the top of the page.
- A golden wedding or an anniversary, with wishes from the whole family.
- A christening or a baby shower, with cards for the parents.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/wedding-guestbook), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/wedding-guestbook
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../trip-planner/README.md"><img src="../../media/hero/trip-planner-card.webp" width="135" alt="Trip planner"></a> <a href="../movie-club/README.md"><img src="../../media/hero/movie-club-card.webp" width="135" alt="Movie club"></a> <a href="../rsvp/README.md"><img src="../../media/hero/rsvp-card.webp" width="135" alt="Event RSVP"></a> <a href="../bring-list/README.md"><img src="../../media/hero/bring-list-card.webp" width="135" alt="Potluck sign up sheet"></a>

[Trip planner](../trip-planner/README.md) · [Movie club](../movie-club/README.md) · [Event RSVP](../rsvp/README.md) · [Potluck sign up sheet](../bring-list/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: event, wall, shared

Files: [index.html](index.html) the whole page, [demo.json](demo.json) settings of the public demo, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `wishes` shared, 5 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `wishes` | made by `add()`, up to 5 per visitor | `{ name, text }`, up to 40 and 280 characters | everybody; `demo.json` makes the list private: visitors read their own, the author all |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, count, wall; only then Sign the book is enabled, so a reload in the middle of a save signs nothing twice |
| `paint(totals)` | count beside the title; a change by others or a failed reading of the wall (`stale`) calls `show()` |
| `show(fresh)` | reads and redraws all open pages of 20; `fresh` lets the new own card land |
| `ending()` | last line of the wall: still empty, or "Only your own wishes show here." |
| submit of `#sign-form` | `book.add({ name, text })`, fireworks, then the wall again |
| `keep()`, `draft` | name and unsent text in `sessionStorage`; a text that already hangs on the wall leaves the field |
| `showNote()` | no saving here: hides form and wall, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all wishes, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` |
| third script | `beat()` pulses the count, `fireworks()` draws on `#fx`; decoration only |

Traps:
- Names and date of the couple are plain HTML in `<header>`; the page title is "Wedding guest book".
- "5" stands in the settings block and in the text of a refused wish (code `quota`, which a full page gives too); "280" and "40" only in `maxlength`.
- The count is everybody's even when the list is private. Keep `ending()`, or the two seem to contradict each other.
- `busy` stops `paint()` from redrawing the wall while the page saves a wish itself: `show(true)` marks the new card.
- Names and texts go in through `bp.text()`, never as markup. Line breaks show by `white-space: pre-line`.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
