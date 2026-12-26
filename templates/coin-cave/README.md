<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/coin-cave"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/coin-cave-still.webp"><img src="../../media/hero/coin-cave.webp" width="560" alt="Clicker game with save: Tap the rock to dig, spend coins on upgrades and find your progress again later."></picture></a>

# Clicker game with save

Tap the rock to dig, spend coins on upgrades and find your progress again later.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/coin-cave)** ·&nbsp;[Make&nbsp;my&nbsp;copy](#make-my-copy) ·&nbsp;[Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna) ·&nbsp;[Code](index.html)

</div>
<!-- /gen:head -->

## What it does

Coin Cave is a clicker game: every tap on the rock digs one metre deeper and brings coins.
Coins buy a stronger pickaxe or a gem lens, every 20th dig hides a gem, and each deeper layer pays more.
The game saves by itself: visitors find it again in the same browser, signed in to BrewPage on every device. If you play on two devices at once, the game that got further stays. Start over resets it everywhere.
The page's author sees how deep and how rich each player is and can remove a saved game.

## Make it yours

- A deep-sea dive: name the five layers after waters, the coins pearls and the pickaxe a lamp.
- A dig for dinosaurs: new names for layers and tools, with bones instead of gems in the texts.
- A slower or faster game: change the prices, the coins per tap and the depth of each layer.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/coin-cave), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/coin-cave
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../pocket-pairs/README.md"><img src="../../media/hero/pocket-pairs-card.webp" width="135" alt="Memory game"></a> <a href="../signal-grid/README.md"><img src="../../media/hero/signal-grid-card.webp" width="135" alt="Signal Grid"></a> <a href="../riddle-lock/README.md"><img src="../../media/hero/riddle-lock-card.webp" width="135" alt="Riddle lock"></a> <a href="../lantern-rock/README.md"><img src="../../media/hero/lantern-rock-card.webp" width="135" alt="Lantern Rock"></a>

[Memory game](../pocket-pairs/README.md) · [Signal Grid](../signal-grid/README.md) · [Riddle lock](../riddle-lock/README.md) · [Lantern Rock](../lantern-rock/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: clicker, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `saves` private. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `saves` | `slot1`, one per visitor | `{ depth, coins, power, taps, lens }`, whole numbers | the visitor their own, the author all; everybody only the number of players |

| Code | What it does |
|---|---|
| `perTap()` | `power` x (layer + 1); layers in `LAYERS`, their names and depths again in `#shaft` |
| `cost()`, `LENS_COST` | next pickaxe = 10 x power squared; lens 35, then 100 |
| `gemPays()` | (10 + 2 x lens) x `perTap()`, every `GEM_EVERY` digs |
| `render()` | draws every number, price and layer from `game` |
| `hit()` and the script around it | motion only; under reduced motion `#plus` names the coins instead |
| `press()` | a finger acts as it lifts, because two thumbs at once give no `click`; the `click` right after it is skipped |
| `changed()`, `keep()` | after a dig or a purchase: `render()`, plans a save, keeps the game in `localStorage` until BrewPage has confirmed it |
| `save()` | reads the stored entry, then `write(game)`; a game that is further there, or lives in another `entry` (started over), replaces this one; after a refused save Retry shows and leaving asks first |
| `write()`, `clear()` | the last script: the only calls with which players store and clear their game |
| `tabs` | hands every change to the visitor's other tabs, which go on with it |
| `#reset` | two presses, half a second to 4 seconds apart, then `clear()` |
| `start()` | `bp.state()`, players, own game (the kept one if it is ahead); then Dig is enabled and the author role is asked for |
| `showOwner()`, `follow()`, `ask()` | `#owner-box`: all games, 50 at a time; read again with the totals, not under a resting mouse or an open question; Remove asks "Sure?" for 4 seconds |

Traps:
- Never save on each tap: a visitor may write 30 times a minute. `changed()` waits for 2 seconds without a tap, at most 4.
- `revision` tells `save()` that the game moved on while it was on its way; keep the check.
- `stored()` finds the own entry in `list()`: keep `saves` private.
- A new field in `game` needs a start value in `FRESH` and a place in `gameOf()`, or it is lost on reload.
- Layer art is five `.l0` to `.l4` groups in two drawings; a sixth layer needs both, a `.tone` rule and a row in `#shaft`.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
