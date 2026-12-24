<!-- gen:head -->
# Poll

Pick one choice, change it if you like and watch the totals.

Tags: vote, private

[Open](https://brewpage.app/templates/poll) · [Code](index.html)
<!-- /gen:head -->

## What it does

A poll with one question: pick a place for lunch and press Vote.
The results then show every option, with a tick on yours and "Top pick" on the leader.
Each visitor has one vote and can change or remove it later.
The page's author also gets a list of all votes and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/poll. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fpoll.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `votes` private, choice: pizza/ramen/salad. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `votes` | `me`, one per visitor | `{ choice }` | the visitor their own, the author all; everybody the totals by `choice` |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, then totals, own vote, author role; enables Vote last |
| `show()` | reads the own vote; the totals only if the SDK has no `onStats` |
| `paint(totals, grow)` | draws both views; no totals = the last ones; `grow` = bars start at zero |
| `go(view)` | swaps `vote` (choices) and `res` (bars), moves the focus along |
| submit of `#poll`, `#drop` | `votes.set("me", v)`, `votes.remove("me")`; `tabs` hands the vote to the visitor's other tabs |
| `showNote()` | no saving here: hides the poll, says why |
| `showOwner()`, `ownerRow()` | `#owner-box`: all votes, 50 at a time, Remove; `follow()` keeps them up to date with every reading of the totals, never under a resting mouse or an open question |
| `ask(button)` | the first press on Remove only asks "Sure?" for 4 seconds, the second one removes |
| `keepPick()` | a pick that is not sent yet, in `sessionStorage`, for a reload |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about votes, keep as is |

Traps:
- One option = four places: `choices` in the settings block, a `.opt` row, a `.bar` row, `NAMES`. A choice that the settings block does not list is saved, but the totals count it only as `other`, which the page does not show.
- Rename the label, not the id (`pizza`): votes saved under an old id drop out of the totals.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- The visible percent is drawn by CSS from `--p`; the text of `.pct` is transparent and there for screen readers.
- After `go()` the new button row takes no press for half a second: other buttons stand under the pointer, and a double press must not reach them.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Simple form](../lead-form/README.md) · [Advanced form](../advanced-form/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
