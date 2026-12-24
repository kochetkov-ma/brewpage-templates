<!-- gen:head -->
# Memory game

Flip two tiles at a time and find all six pairs in as few moves as you can.

Tags: puzzle, private

[Open](https://brewpage.app/templates/pocket-pairs) · [Code](index.html)
<!-- /gen:head -->

## What it does

A memory game with twelve tiles: flip two at a time, a pair stays open, two different ones turn back.
The page counts your moves and keeps your best score; fewer moves are better.
The game is saved after every move, so you can go on later in the same browser.
The page's author sees how far each saved game got and can remove it.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/pocket-pairs. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fpocket-pairs.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `saves` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `saves` | `slot1`, one per visitor | `{ deck, matched, moves, best }`: 12 face numbers (0 to 5) in tile order, faces found, moves, fewest moves of a finished round or `null` | the visitor their own, the author all |

| Code | What it does |
|---|---|
| `faces`, symbols `#f0` to `#f5`, colours `--f0` to `--f5` | names, drawings and inks of the six faces, same order |
| `newRound(previous)` | shuffles, keeps `best`, never deals the same deck twice in a row |
| `press()` | a finger acts as it lifts, because two thumbs at once give no `click`; the `click` right after it is skipped by time, since Safari calls it a mouse |
| `flip(i)` | the whole game; two different tiles close after a moment (`closing`) or at the next tap |
| `render()` | tiles, counters and win line from `game` and `open` |
| `valid(v)` | a saved game that fails it is neither loaded nor overwritten |
| `save()` | one write at a time, also across tabs, `dirty` = once more; waits at 30 moves a minute; a failure shows Retry; leaving with an unsaved move asks first |
| `tabs` | sends every change to the visitor's other tabs, which go on with it |
| `start()` | loads the game; without Page data the page plays on and says so |
| `showOwner()`, `ownerRow()`, `ask()` | `#owner-box`: 50 games at a time, read when the page opens and after an own save; Remove asks once |
| second script | the marks "+1" and "−1": watches the counters, knows no rules |
| `.calm`, `.deal` | restored tiles stand still; a new round turns them one after another |

Traps:
- Another number of faces: change `faces`, symbols, colours, the 12 and 6 in `valid()`, the rain loop, the grid and the texts together.
- Tiles stay disabled until the saved game is there (`ready`), else a tap would be lost.
- One open tile is not saved: after a reload it is closed and no move is lost.
- The rain after a win is CSS alone (`:has()`): it starts when every tile has `.match`.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Signal Grid](../signal-grid/README.md) · [Riddle lock](../riddle-lock/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
