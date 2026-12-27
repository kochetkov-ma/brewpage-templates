<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/pocket-pairs"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/pocket-pairs-still.webp"><img src="../../media/hero/pocket-pairs.webp" width="520" alt="Memory game: Flip two tiles at a time and find all six pairs in as few moves as you can."></picture></a>

# Memory game

Flip two tiles at a time and find all six pairs in as few moves as you can.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/pocket-pairs)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Pocket Pairs is a memory game with twelve tiles: flip two at a time, a pair stays open, two different ones turn back.
The page counts your moves and keeps your best score; fewer moves are better.
The game is saved after every move, so you can go on later in the same browser.
The page's author sees how far each saved game got and can remove it.

## Make it yours

- A quiet game for a waiting room or a children's page, with your name on top.
- Pairs for a birthday or a wedding site: your own title, greeting and colours.
- A contest among friends: who needs the fewest moves? The page shows each player their best score.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/pocket-pairs), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/pocket-pairs
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/pocket-pairs/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../signal-grid/README.md"><img src="../../media/hero/signal-grid-card.webp" width="135" alt="Signal Grid"></a> <a href="../riddle-lock/README.md"><img src="../../media/hero/riddle-lock-card.webp" width="135" alt="Riddle lock"></a> <a href="../lantern-rock/README.md"><img src="../../media/hero/lantern-rock-card.webp" width="135" alt="Lantern Rock"></a> <a href="../coin-cave/README.md"><img src="../../media/hero/coin-cave-card.webp" width="135" alt="Clicker game with save"></a>

[Signal Grid](../signal-grid/README.md) · [Riddle lock](../riddle-lock/README.md) · [Lantern Rock](../lantern-rock/README.md) · [Clicker game with save](../coin-cave/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: puzzle, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `saves` private, 1 per visitor. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `saves` | `slot1`, one per visitor | `{ deck, matched, moves, best }`: 12 face numbers (0 to 5) in tile order, faces found, moves, fewest moves of a finished round or `null` | the visitor their own, the author all |

| Code | What it does |
|---|---|
| `faces`, symbols `#f0` to `#f5`, colours `--f0` to `--f5` | names, drawings and inks of the six faces, same order |
| `newRound(previous)` | shuffles, keeps `best`, never deals the same deck twice in a row |
| `press()` | a finger acts as it lifts, because two thumbs at once give no `click`; the `click` right after it is skipped |
| `flip(i)` | the whole game; two different tiles close after a moment (`closing`) or at the next tap |
| `render()` | tiles, counters and win line from `game` and `open` |
| `valid(v)` | a saved game that fails it is neither loaded nor overwritten |
| `join()` | before each write reads the stored game: the round saved last stays, the lower `best` of two devices too |
| `save()` | one write at a time, also across tabs, `dirty` = once more; after too many moves in a minute it waits; a failure shows Retry; leaving with an unsaved move asks first |
| `tell(news, progress)` | the saving line: a screen reader speaks only the news (first load, a failed save and its repair), the progress of each save is only shown |
| `tabs` | hands every change to the visitor's other tabs, which go on with it |
| `start()` | loads the game; without Page data the page plays on and says so |
| `showOwner()`, `ask()` | `#owner-box`: 50 games at a time, read when the page opens and after an own save; Remove asks "Sure?" for 4 seconds |
| script after the game | the marks "+1" and "−1": watches the counters, knows no rules |
| `.calm`, `.deal` | restored tiles stand still; a new round turns them one after another |

Traps:
- Another number of faces: change `faces`, symbols, colours, the 12 and 6 in `valid()`, the rain loop, the grid and the texts together.
- Tiles stay disabled until the saved game is there (`ready`), else a tap would be lost.
- One open tile is not saved: after a reload it is closed and no move is lost.
- The rain after a win is CSS alone (`:has()`): it starts when every tile has `.match`.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
