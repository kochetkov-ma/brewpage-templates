<!-- gen:head -->
# Link page on your domain

Open someone's links from one page and sign up for their newsletter.

Tags: custom-domain, private

[Open](https://brewpage.app/templates/link-page) · [Code](index.html)
<!-- /gen:head -->

## What it does

One page for all your links: a portrait, a few words about you, and four buttons that open in a new tab.
Below them visitors can join a newsletter with their email, change the address or leave again.
Everybody sees how many people joined, nobody but the page's author sees an address.
The author can copy all addresses at once and remove any of them. The page sends no mail itself.

<!-- gen:use -->
## Prompts

Copy one into your AI agent.

**Take it as it is**
```text
Publish this page on BrewPage without changing it: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Make my copy**
```text
Make my own page starting from this file: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html. Ask me for my content first, then put it into the page. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Improve it**
```text
Make one change to this page: https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html. The change I want: [describe it]. Change nothing else. Keep the list names, keys and the owner block. Read https://brewpage.app/llms.txt to learn how to publish. Send the HTML as the page content. Also send the JSON inside its <script id="bp-template-state"> block as "state". Give me the link, and give the owner token to me only.
```

**Work with my page**
```text
Update my published BrewPage page in place: [paste its link]. It was made from https://raw.githubusercontent.com/kochetkov-ma/brewpage-templates/main/templates/link-page/index.html. The change I want: [describe it]. Start from the page as it is published now. Ask me for its owner token or manage link. Read https://brewpage.app/llms.txt to learn how to publish. Update that same page, do not publish a new one. Keep the list names, keys and the owner block. Do not delete saved entries.
```

## Make it with Yasna

Yasna is a personal cloud AI agent.

```text
Make me a page like this BrewPage template: https://brewpage.app/templates/link-page. Ask me what to change, then publish it and give me the link.
```

[Send this prompt in Telegram](https://t.me/yasna_ai_bot?text=Make%20me%20a%20page%20like%20this%20BrewPage%20template%3A%20https%3A%2F%2Fbrewpage.app%2Ftemplates%2Flink-page.%20Ask%20me%20what%20to%20change%2C%20then%20publish%20it%20and%20give%20me%20the%20link.) · [About Yasna](https://yasna.bot/en/)
<!-- /gen:use -->

## For LLMs

<!-- gen:state -->
State: `subscribers` private. Saving works only on a page published on BrewPage.
<!-- /gen:state -->

| List | Key | Value | Who reads it |
|---|---|---|---|
| `subscribers` | `me`, one per visitor | `{ email }` | the visitor their own, the author all; everybody the count |

| Code | What it does |
|---|---|
| `start()` | `bp.state()`, then count, own address, author role; enables Join before the role |
| `paint(totals)`, `showCount()` | the pill `#subs`, "Be the first to join" at zero; each reading also calls `follow()`, the author's list |
| `showOwn()`, `showMine(value)` | reads the own address; green card, Join becomes Update, Leave appears; `quiet()`: Update is filled only while the field holds another address |
| submit of `#join`, `#drop` | `subs.set("me", { email })`, `subs.remove("me")`; both give the focus back |
| `keepTyped()` | an address that is not sent yet, in `sessionStorage`, for a reload |
| `showNote()` | no saving here: hides the sign-up and its sentences, says why; the links stay |
| `showOwner()`, `ownerRow()`, `ownerSay()` | `#owner-box`: 50 more on each Show more, Remove, Copy emails; its status line; `follow()` reads it again with each count, never under a resting mouse or an open question |
| `ask(button)` | the first press on Remove or Leave only asks "Sure?" for 4 seconds, the second one does it |
| second script | notice, error line `oops()`, marks `bump()` and `hold()`; knows nothing about addresses, keep as is |

Traps:
- Copy emails takes only the rows on the screen: press Show more until it is gone.
- A new link = one `<li>` with `a.btn`: picture (`--tint` is its spot of colour), name, one short line in `small`.
- The twig `#sprig` is drawn once and mirrored by `<use>`; from 860 px on only the right one shows.
- The browser checks the address (`type="email"`, `required`); the script only keeps an entry that is not one single address out of Copy emails.
- The marks rise beside the count: keep nothing to the right of `#subs`.

<!-- gen:foot -->
[BrewPage](https://brewpage.app) · [Book a time](../booking/README.md) · [Blog post](../blog-post/README.md) · [Yasna, a personal cloud AI agent](https://yasna.bot/en/) · [Licence](../../LICENSE)
<!-- /gen:foot -->
