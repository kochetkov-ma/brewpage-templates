<!-- gen:head -->
# Clicker game with save

Tap the rock to dig, spend coins on upgrades and find your progress again later.

Tags: clicker, private

[Open](https://brewpage.app/templates/coin-cave) · [Code](index.html)
<!-- /gen:head -->

## What it does

A clicker game: every tap on the rock digs one meter deeper and brings coins.
Coins buy a stronger pickaxe or a gem lens, every 20th dig hides a gem, and each deeper layer pays more.
The game saves by itself, so a visitor finds their cave again on the next visit.
The page's author also gets a list of all players and can remove any saved game.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/coin-cave/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/coin-cave. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Fcoin-cave.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `saves` private. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `saves` | `slot1`, one per visitor | `{ depth, coins, power, taps, lens }`, whole numbers | the visitor their own, the author all; everybody only the number of players |

| Code | What it does |
|---|---|
| `perTap()` | `power` x (layer + 1); layers in `LAYERS`, their texts again in `#shaft` |
| `cost()`, `LENS_COST` | next pickaxe = 10 x power squared; lens 35, then 100 |
| `gemPays()` | (10 + 2 x lens) x `perTap()`, every `GEM_EVERY` digs |
| `render()` | draws every number, price and layer from `game` |
| `hit()` and the script around it | motion only; under reduced motion `#plus` names the coins instead |
| `press()` | a finger acts as it lifts, because two thumbs at once give no `click`; the `click` right after it is skipped by time, since Safari calls it a mouse |
| `changed()`, `keep()` | after a dig or a purchase: `render()`, plans a save, keeps the game in `localStorage` until BrewPage has confirmed it |
| `write()`, `clear()` | the last script: `saves.set("slot1", game)` and `saves.remove("slot1")`, the only calls with which players store and clear their own game |
| `save()` | `write(game)`; the notice waits for a pause; after a refused save Retry shows and leaving asks first |
| `tabs` | sends every change to the visitor's other tabs, which go on with it; a save due there is still made |
| `#reset` | two presses, half a second apart or more, then `clear()` |
| `start()` | `bp.state()`, then players, own game (the kept one if it is ahead), author role; enables Dig last |
| `showOwner()`, `ownerRow()`, `ask()` | `#owner-box`: all games, 50 at a time, Remove asks once; `follow()` keeps them up to date with every reading of the totals, never under a resting mouse or an open question |

Traps:
- Never save on each tap: a visitor may write 30 times a minute. `changed()` waits for 2 seconds without a tap, at most 4.
- `revision` tells `save()` that the game moved on while it was on its way; keep the check.
- A new field in `game` needs a start value in `FRESH` and a place in `gameOf()`, or old saves break.
- Layer art is five `.l0` to `.l4` groups in two drawings; a sixth layer needs both and a `.tone` rule.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Memory game](../pocket-pairs/README.md) · [Signal Grid](../signal-grid/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
