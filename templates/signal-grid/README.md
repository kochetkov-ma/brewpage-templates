<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/signal-grid"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/signal-grid-still.webp"><img src="../../media/hero/signal-grid.webp" width="520" alt="Signal Grid: Light all nine tiles together: every tap changes the board for everyone on the page."></picture></a>

# Signal Grid

Light all nine tiles together: every tap changes the board for everyone on the page.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/signal-grid)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

A light puzzle: tapping a tile flips it and its neighbours, and the goal is to light all nine.
All visitors play on the same board, and each sees the moves of the others within seconds.
After a win, "Play again" lays another board for everyone.
The page's author sees which tile was tapped when, and can take a move back for everyone.

## Make it yours

- A warm-up for a team call: everybody opens the link and lights the board together.
- A puzzle for a class, with your own title and one line of rules.
- A small lobby game for an event: put your greeting above the board.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/signal-grid), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/signal-grid
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/signal-grid/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../riddle-lock/README.md"><img src="../../media/hero/riddle-lock-card.webp" width="135" alt="Riddle lock"></a> <a href="../lantern-rock/README.md"><img src="../../media/hero/lantern-rock-card.webp" width="135" alt="Lantern Rock"></a> <a href="../coin-cave/README.md"><img src="../../media/hero/coin-cave-card.webp" width="135" alt="Clicker game with save"></a> <a href="../pocket-pairs/README.md"><img src="../../media/hero/pocket-pairs-card.webp" width="135" alt="Memory game"></a>

[Riddle lock](../riddle-lock/README.md) · [Lantern Rock](../lantern-rock/README.md) · [Clicker game with save](../coin-cave/README.md) · [Memory game](../pocket-pairs/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: puzzle, co-op, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `moves` private, 10 per visitor, marker: tile-1, tile-2, tile-3, tile-4, tile-5, tile-6, tile-7, tile-8, tile-9, again. Saving works only on a page published on BrewPage.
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
| `keepFocus()` | the keyboard goes on to "Play again" or a tile when its control goes |
| `press()` | a finger acts as it lifts, because two thumbs at once give no `click`; the `click` right after it is skipped |
| `tap()`, `run()` | one queue for joins, reads and moves, one at a time; after too many moves in a minute a tap waits in it |
| `toggle()` | sends one move; without a shared board only flips it here |
| `join()`, `totals()`, `pause()` | first read, author role, did a tap count whose answer was lost (`lostKey`); read every 5 seconds; hidden tab or no network |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all moves, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |

Traps:
- A win counts only after the shared totals agree (`projected`), never from the own taps alone. Until then the own tiles take no tap; one of another visitor still counts.
- "Play again" = `again` and two tiles picked by the clock, in every second round also one tile of `scramble`: no board comes twice in a row. Two visitors who press at the same moment can undo each other; `totals()` tells both.
- Totals may be 3 seconds old: until then `until` keeps the own count of a moved key, in `history.state` also through a reload.
- `generation` drops answers that belong to an older connection; check it after each `await`.
- Two tabs share one visitor: `toggle()` reads the marker inside a lock before it adds or removes.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
