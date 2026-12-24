<!-- gen:head -->
# Wedding guest book

Leave a wish for the couple and read the wall of cards.

Tags: event, wall, shared

[Open](https://brewpage.app/templates/wedding-guestbook) · [Code](index.html)
<!-- /gen:head -->

## What it does

A guest book for a wedding: guests type their name and a wish and press Sign the book.
Each wish becomes a card, signed with the guest's name, and everybody can read it. A few fireworks say thank you.
The page shows the newest 20 wishes; Show more brings the older ones. A guest can leave up to five wishes.
This page's author also gets a list of all wishes and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/wedding-guestbook/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/wedding-guestbook. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fwedding-guestbook.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `wishes` shared, 5 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `wishes` | made by `add()`, up to 5 per visitor | `{ name, text }`, up to 40 and 280 characters | everybody; `demo.json` makes the list private: visitors read their own, the author all |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, then the count and the wall; only then Sign the book is enabled, so a reload in the middle of a save signs nothing twice; the author role |
| `paint(totals)` | count beside the title; a change, by others or by Remove, or a failed reading of the wall (`stale`) calls `show()`, then `follow()` the author's list |
| `show(fresh)` | reads and redraws all open pages of 20; `fresh` lets the new own card land |
| `ending()` | last line of the wall: still empty, or "Only your own wishes show here." |
| `#wall-more` | opens one page more |
| submit of `#sign-form` | `book.add({ name, text })`, fireworks, then the wall again |
| `keep()` | name and unsent text in `sessionStorage`, survive a reload; `draft` = the text that came back, it leaves the field once it hangs on the wall |
| `showNote()` | in the script before the last, with `ago()`; no saving here: hides form and wall, says why |
| `showOwner()`, `ownerRow()` | `#owner-box`: all wishes, 50 more on each Show more |
| `ask()` | Remove asks "Sure?" for 4 seconds, the second press removes; `gone` lets a double press count once |
| `follow()` | reads the author's list again, never under a resting mouse or while a question stands; the focus stays on its row |
| second script | notice, error line `oops()`, marks `bump()`; knows nothing about wishes |
| third script | `beat()` pulses the count, `fireworks()` draws on `#fx`; decoration only |

Traps:
- Names and date of the couple are plain HTML in `<header>`; the page title is "Wedding guest book".
- "5" stands in the settings block and in the text of a refused wish, which must also fit a full page (same code `quota`); "280" and "40" only in `maxlength`.
- The count is everybody's even when the list is private. Keep `ending()`, or the two seem to contradict each other.
- `busy` stops `paint()` from redrawing the wall while the page saves a wish itself: `show(true)` marks the new card.
- Names and texts go in through `bp.text()`, never as markup. Line breaks show by `white-space: pre-line`.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Trip planner](../trip-planner/README.md) · [Movie club](../movie-club/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
