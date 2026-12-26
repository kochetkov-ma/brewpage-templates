<!-- gen:head -->
<div align="center">

<a href="https://brewpage.app/templates/link-page"><picture><source media="(prefers-reduced-motion: reduce)" srcset="../../media/hero/link-page-still.webp"><img src="../../media/hero/link-page.webp" width="520" alt="Link page on your domain: Open someone's links from one page and sign up for their newsletter."></picture></a>

# Link page on your domain

Open someone's links from one page and sign up for their newsletter.

**[Open&nbsp;it&nbsp;live](https://brewpage.app/templates/link-page)**&nbsp;· [Make&nbsp;my&nbsp;copy](#make-my-copy)&nbsp;· [Make&nbsp;it&nbsp;with&nbsp;Yasna](#make-it-with-yasna)&nbsp;· [Code](index.html)

</div>
<!-- /gen:head -->

## What it does

One page for all your links, here those of the illustrator Mina Costa: a portrait, a few words about you, and four buttons that open in a new tab.
Below them visitors can join a newsletter with their email, change the address or leave again.
Everybody sees how many people joined; only the page's author sees the addresses.
The author can copy the addresses and remove any of them. The page sends no mail itself.

## Make it yours

- Links of a band, a shop, a teacher or a photographer.
- One page for an event: programme, tickets, map and contact.
- A page at your own domain, with a newsletter people can join. The domain needs a free BrewPage profile.

<!-- gen:use -->
## Make my copy

Press **Publish my copy** on the [live page](https://brewpage.app/templates/link-page), or send this prompt to your AI agent. It asks for your content first.

```text
Use https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html as the start of my own page.
Ask me for my content first.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

## Make it with Yasna

Copy this prompt and send it to [Yasna](https://yasna.bot/en/), a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/link-page
Ask me what to change, then publish it and give me the link.
```

<details>
<summary>More prompts: take it as it is, improve it, change a page you published</summary>
<br>

**Take it as it is**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html without changing it.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Improve it**
```text
Take the page https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html and make one change: [describe it].
Change nothing else.
Keep the list names, keys and the owner block.
Read https://brewpage.app/llms.txt and then publish the page on BrewPage: send the HTML as "content" and the JSON of its <script id="bp-template-state"> block as "state".
Give me the link, and give the private manage link to me only.
```

**Work with my page**
```text
Update my published BrewPage page [paste its link] in place: [describe the change].
The file https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html is its template.
Read https://brewpage.app/llms.txt and ask me for the page's private manage link.
Start from the page as it is published now.
Keep the list names, keys and the owner block.
Do not delete saved entries.
Do not publish a new page.
```

</details>

## More templates

<a href="../booking/README.md"><img src="../../media/hero/booking-card.webp" width="135" alt="Book a time"></a> <a href="../blog-post/README.md"><img src="../../media/hero/blog-post-card.webp" width="135" alt="Blog post"></a> <a href="../lantern-rock/README.md"><img src="../../media/hero/lantern-rock-card.webp" width="135" alt="Lantern Rock"></a> <a href="../coin-cave/README.md"><img src="../../media/hero/coin-cave-card.webp" width="135" alt="Clicker game with save"></a>

[Book a time](../booking/README.md) · [Blog post](../blog-post/README.md) · [Lantern Rock](../lantern-rock/README.md) · [Clicker game with save](../coin-cave/README.md) · **[All templates](../../README.md#templates)**
<!-- /gen:use -->

<!-- gen:state -->
<details>
<summary><b>For AI agents and developers</b></summary>
<br>

Tags: custom-domain, private

Files: [index.html](index.html) the whole page, [scenario.md](scenario.md) steps walked by hand, [scenario.spec.js](scenario.spec.js) browser test.

State: `subscribers` private. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `subscribers` | `me`, one per visitor | `{ email }` | the visitor their own, the author all; everybody the count |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, count, own address; then Join is enabled and the author role is asked for |
| `paint(totals)` | the pill `#subs`, "Be the first to join" at zero |
| `showMine(value)`, `quiet()` | green card, Join becomes Update, Leave appears; Update is filled only while the field holds another address |
| submit of `#join`, `#drop` | `subs.set("me", { email })`, `subs.remove("me")` |
| `keepTyped()` | an address not sent yet, in `sessionStorage` |
| `showNote()` | no saving here: hides the sign-up, says why; the links stay |
| `showOwner()`, `follow()` | `#owner-box`: 50 at a time, Copy emails; read again with the count, not under a resting mouse or an open question |
| `ask(button)` | Remove and Leave ask "Sure?" for 4 seconds, the second press does it |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; keep as is |

Traps:
- Copy emails takes only the rows on the screen: press Show more until it is gone.
- A new link = one `<li>` with `a.btn`: picture (`--tint` is its spot of colour), name, one short line in `small`.
- The browser checks the address (`type="email"`, `required`); the script only keeps an entry that is not one single address out of Copy emails.
- The marks rise beside the count: keep nothing to the right of `#subs`.

<!-- gen:foot -->
</details>

[BrewPage](https://brewpage.app) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../README.md#licence)
<!-- /gen:foot -->
