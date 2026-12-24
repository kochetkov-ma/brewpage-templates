<!-- gen:head -->
# Movie club

Mark the films you have seen and rate them from 1 to 10 with your group.

Tags: rating, shared

[Open](https://brewpage.app/templates/movie-club) · [Code](index.html)
<!-- /gen:head -->

## What it does

A list of films for a club, each drawn like a cinema ticket with its average rating and who has seen it.
Members type a name, mark the films they have seen and rate them from 1 to 10.
The list sorts by rating or year and can hide what you have seen.
Members can remove their name and marks, the page's author can remove anybody's.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/movie-club/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/movie-club. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fmovie-club.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `marks` shared, 1 per visitor, tick: 0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15/16/17/18/19/20/21/22/23/24/25/26/27/28/29/30/31. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `marks` | `me`, one per person | `{ name, seen: { filmId: 0 to 10 }, tick }`, 0 = seen without a rating | everybody; with the settings of `demo.json` only the visitor and the author |

| Code | What it does |
|---|---|
| `#films` | the film list, the only part to edit: `id`, `title`, `year`, `genre`, `note`, `recommendedBy` |
| `member()`, `marksOf()` | clean an entry: name up to 40 characters, whole ratings of known films; the own entry keeps films this list no longer has |
| `render()`, `arrange()`, `tell()` | fill the cards; sort and filter, only when asked, so no card jumps away while it is used; "By rating" shows ↻ when a new rating breaks the order |
| `change()` -> `save()` | paint at once, then read the own entry, `adopt()` it, write, one open tab after the other (`inTurn()`); marks made meanwhile go out together; without any mark left the entry is removed |
| `adopt()` | puts the changes of this page on top of what the same person saved elsewhere |
| `named()`, `waiting`, `settled()` | a mark made before the name is kept and saved once the name is entered and the press that left the field has ended |
| `unsent()` | a typed name that is not saved yet survives a reload of the tab |
| `solo()` | a private list: the count, the name hint and the stubs say that only the own marks show |
| `stats()` -> `sync()` | every save changes `tick`, so new totals mean: read the marks again, those of the first 100 people; after a failed reading any totals do |
| `local()`, `keep()`, `kept()` | no saving here: marks stay in `localStorage`, shared by the open tabs, the name field is hidden |
| `carry()` | saving is back: those marks go to the own entry, never over a newer rating, then the copy goes |
| `showOwner()`, `ownerSay()` | `#owner-box`: a row per person with name and Remove, its status line; `ask()`: Remove asks first; `follow()` keeps the rows up to date, never under a resting mouse or an open question |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about films, keep as is |

Traps:
- Never reuse or change a film's `id`: saved marks hang on it.
- 0 is a mark, not "no rating": test `id in seen`, never its truth. Averages leave zeros out.
- Names are typed by visitors: `textContent` only.
- Without Page data nobody else's marks are there, so no text may promise them.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Event RSVP](../rsvp/README.md) · [Potluck sign up sheet](../bring-list/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
