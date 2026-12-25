<!-- gen:head -->
# Poll

Pick one choice, change it if you like and watch the totals.

Tags: vote, private

<picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/poll.webp"><img src="../../media/poll.gif" width="480" alt="Poll"></picture>

[Open](https://brewpage.app/templates/poll) · [Code](index.html)
<!-- /gen:head -->

## What it does

A poll with one question: pick a place for lunch and press Vote.
The results show every option, with a tick on yours and "Top pick" on the leader.
Each visitor has one vote and can change or remove it later.
The page's author also gets a list of all votes and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html without changing it. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Make my copy**
```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html as the start of my own page. Ask me for my content first. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html and make one change: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change]. The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/poll/index.html is its template. Read https://brewpage.app/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. Keep the list names, keys and the owner block. Do not delete saved entries. Do not publish a new page.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/poll
Ask me what to change, then publish it and give me the link.
```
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
| `start()` | `bp.state()`, totals, own vote; then Vote is enabled and the author role is asked for |
| `show()` | reads the own vote; the totals only if the SDK has no `onStats` |
| `paint(totals, grow)` | draws both views; no totals = the last ones; `grow` = bars start at zero |
| `go(view)` | swaps `vote` (choices) and `res` (bars), moves the focus along |
| submit of `#poll`, `#drop` | `votes.set("me", v)`, `votes.remove("me")`; `tabs` hands the vote to the visitor's other tabs |
| `keepPick()` | a pick not sent yet, in `sessionStorage` |
| `showNote()` | no saving here: hides the poll, says why |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all votes, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- One option = four places: `choices` in the settings block, a `.opt` row, a `.bar` row, `NAMES`. A choice missing in the settings block is saved, but counted only as `other`, which the page does not show.
- Rename the label, not the id (`pizza`): votes saved under an old id drop out of the totals.
- Never count up by hand after a save: `onStats` repaints at once and again with the server's numbers.
- The visible percent is drawn by CSS from `--p`; the text of `.pct` is transparent, for screen readers.
- After `go()` the new button row takes no press for half a second, so a double press does not reach it.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Simple form](../lead-form/README.md) · [Advanced form](../advanced-form/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
