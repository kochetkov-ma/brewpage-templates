<!-- gen:head -->
# Lantern Rock

Swing the lighthouse lamp, burn back the fog and hold out until sunrise.

Tags: 3d, leaderboard, shared

<picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/lantern-rock.webp"><img src="../../media/lantern-rock.gif" width="480" alt="Lantern Rock"></picture>

[Open](https://brewpage.app/templates/lantern-rock) · [Code](index.html)
<!-- /gen:head -->

## What it does

A 3D lighthouse game with two modes: swing the light and burst the creatures of the fog before they reach the rock.
A quick game is one short run with a sea boss every fourth night. In a voyage you catch coins, buy a stronger light, towers and walls by day, and can come back later.
Your best run of each game goes on a leaderboard, under two words the page picks or a name you type once signed in.
The page's author also gets a list of all saved runs and can remove any of them.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lantern-rock/index.html without changing it. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Make my copy**
```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lantern-rock/index.html as the start of my own page. Ask me for my content first. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lantern-rock/index.html and make one change: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state". Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change]. The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/lantern-rock/index.html is its template. Read https://brewpage.app/llms.txt and ask me for the page's private manage link. Start from the page as it is published now. Keep the list names, keys and the owner block. Do not delete saved entries. Do not publish a new page.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/lantern-rock
Ask me what to change, then publish it and give me the link.
```
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `board` shared, 1 per visitor, index best; `voyage` shared, 1 per visitor, index best; `board-named` shared, write accounts, 1 per visitor, index best; `voyage-named` shared, write accounts, 1 per visitor, index best. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who writes |
|---|---|---|---|
| `board`, `voyage` | `me` | `{ best, night, tag, by }`: `tag` 0-1023 = two words of `#words`, `by` 1 phone, 2 computer | everybody |
| `board-named`, `voyage-named` | `me` | the same and `name`, 2-16 characters | signed-in players |
| `localStorage` | `lantern-voyage`, `lantern-best`, `lantern-best-account`, `lantern-ask`, `lantern-mute` | the voyage as of its last dawn; best runs not saved yet, also kept at every dawn, and a name that waits for the first run or was refused; those of a signed-in player; ask for a name after sign-in: 1, or the name to confirm; sound off | this browser |

| Code | What it does |
|---|---|
| `loop()`, `step(g, dt)` | 60 steps a second; `step` changes the game `g` without touching the page and returns news like `{ k: "burst" }`, `happen(e)` shows and sounds it |
| `SIX`, `creature()`, `spawn()`, `swim()` | fog: the six kinds, the new one of each night, the next group, its way to the rock |
| `lookOf()`, `formOf()`, `beast()` | how a creature looks: colors, form, painting; `fly()` paints wings, `adrift()` rafts |
| `plan()`, `voyage()` | how hard, long and windy a level of each game is |
| `LAMPS`, `inBeam()`, `shine()`, `flare()` | the three lamps and what their light does; `steer()` turns it by finger, mouse, keys |
| `UPGRADES`, `cards()`, `buy()` | the shop; a card's words are in `#buy-<key>` |
| `dawn()`, `pack()`, `unpack()`, `scar()` | end of a night; the voyage kept and checked; a flame lost or a flare fired since counts too |
| `MAIN`, `go(mode)`, `boot()`, `fail()` | the menu: start, load, play, pause, over, fail; loads three.js on the first Play |
| `store()`, `save()`, `write(i)` | at a pause or the end a better run goes to its list; `write` alone writes and stands in the last script |
| `welcome()`, `faces()`, `saveName()`, `admit()` | a tab that sees a sign-in opens the name field, between games, while the player has no own name; leaving the field ends the question. A copy with `signIn` refuses a name (`account_required`) until the player signs in to the page: the run is saved without it, and since somebody else may sign in, the name then stands in the field to be confirmed; a name the account has already goes on that run at once |
| `refresh()`, `showOwner()`, `catchUp()`, `ask()` | the leaderboards; `#owner-box` with the runs of all four lists, following the others except during play; Remove asks "Sure?" |

Traps:
- Never reorder `#words` (saved runs would get other names) or rename a key of `UPGRADES` (kept voyages would be dropped).
- three.js comes from `brewpage.app` in one exact version; only versions served there load.
- `step` uses the dice of `g`, never `Math.random`: a kept voyage must go on the same.
- A new creature body or trait needs its line `#say-...`, else nobody is told how to beat it.
- Lists are public and anybody can write numbers: `clean()` limits them, names go through `textContent`.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Clicker game with save](../coin-cave/README.md) · [Memory game](../pocket-pairs/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
