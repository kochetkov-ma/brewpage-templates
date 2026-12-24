<!-- gen:head -->
# Signal Grid

Light all nine tiles together: every tap changes the board for everyone on the page.

Tags: puzzle, co-op, private

[Open](https://brewpage.app/templates/signal-grid) · [Code](index.html)
<!-- /gen:head -->

## What it does

A light puzzle: tapping a tile flips it and its neighbors, and the goal is to light all nine.
All visitors play on the same board, and each sees the moves of the others within seconds.
After a win, "Play again" lays another board for everyone.
The page's author also gets a list of all moves and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/signal-grid. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fsignal-grid.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `moves` private, 10 per visitor, marker: tile-1/tile-2/tile-3/tile-4/tile-5/tile-6/tile-7/tile-8/tile-9/again. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `moves` | `tile-1` to `tile-9`, `again`; each once per visitor | `{ marker }`, the same word as the key | the visitor their own, the author all; everybody the totals by `marker` |

The board is stored nowhere: it is `start`, flipped by every tile with an odd total, and by `scramble` if `again` is odd. A tap adds the visitor's marker, a second tap on the same tile removes it.

| Code | What it does |
|---|---|
| `cross`, `start`, `scramble` | nine-bit masks: what a tile flips, the first board, what "Play again" flips |
| `applyTotals()`, `moved()` | totals to board; an own move or Remove is on the board at once |
| `paint()`, `react()`, `aim()` | drawing; motion and sparks; rings on the tiles a press would flip |
| `keepFocus()` | keyboard goes on to "Play again" or a tile when its control goes |
| `press()` | a finger acts as it lifts, because two thumbs at once give no `click`; the `click` right after it is skipped by time, since Safari calls it a mouse |
| `tap()`, `run()` | one queue for joins, reads and moves, one at a time; at 30 moves a minute a tap waits in it |
| `toggle()` | sends one move; without a shared board only flips it here |
| `totals()`, `join()`, `pause()` | read every 5 seconds; first read, author role, did a tap count whose answer was lost (`lostKey`); hidden tab or no network |
| `showOwner()`, `ownerRow()`, `ask()` | `#owner-box`: all moves, 50 at a time, Remove asks once; `follow()` keeps them up to date with every reading of the totals, never under a resting mouse or an open question |

Traps:
- A win counts only after the shared totals agree (`projected`), never from the own taps alone. Until then the own tiles take no tap; one of another visitor still counts.
- "Play again" = `again` and two tiles picked by the clock, in every second round (`again` odd) also one tile of `scramble`. So 60 boards of 4 or 5 taps, never the same twice in a row. Two visitors with the same picks at the same moment undo each other; `totals()` tells both.
- Totals may be 3 seconds old: until then `until` keeps the own count of a moved key, in `history.state` also through a reload.
- `generation` drops answers that belong to an older connection; check it after each `await`.
- Two tabs share one visitor: `toggle()` reads the marker inside a lock before it adds or removes.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Riddle lock](../riddle-lock/README.md) · [Lantern Rock](../lantern-rock/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
