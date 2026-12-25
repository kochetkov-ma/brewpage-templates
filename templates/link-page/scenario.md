---
source_sha256: ab5590321350ef516887609bdac53a9ca18a417359fa1f2a9c624b034ab8966b
manual: todo
---

# Link page: manual scenario

The browser test proves that links open and addresses are saved. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js link-page` starts the page with no subscribers and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time. The pages behind the links are outside, so here their tabs stay empty.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say who this is (Mina Costa, an illustrator) and that four places wait to be opened. The face is what you remember. | |
| 2 | Reload and watch the twigs beside the face. | They grow outwards leaf by leaf in under a second and then rest. At 1280 px there is one twig, on the right. Nothing else moves. | |
| 3 | Go through the four links with your eyes only. | Each says in its small line what you will find, its picture fits it, and no line at 375 px is cut or lonely with one word. | |
| 4 | Press Print shop, anywhere on its row, then come back. | The row gives way under your finger. A new tab opens and this page is where you left it. | |
| 5 | Go to the newsletter, type "mina" and press Join. | You are told that this is no email address, right at the field, in words you understand. The line below the field says who will see the address. | |
| 6 | Type a real address and press Join. | The card turns green, a tick is stamped, "Be the first to join" becomes "1 subscriber". You know how to change the address and how to get off the list. | |
| 7 | Send another address, then press Leave, wait, press it again and then "Sure?". | Update fills with colour only while the field holds another address. The first is answered with "Your address is saved." Leave only asks, and the question goes away by itself; after "Sure?", beside the number a small −1 rises; it is gone within a second and crosses no word. It is clear that you never were on the list twice, and the field is empty again. | |
| 8 | Without the mouse: Tab to the field, join with Enter, go on to Leave, press it, wait a second and press "Sure?". | You always see where you are: on Update or in the field after joining, on Join after leaving. | |
| 9 | Join again, become a second visitor and join too. | You see how many joined, but no address other than your own. | |
| 10 | Become the author, press Copy emails, paste them into a note, then press Remove on one twice, quickly. Wait, press Remove again and then "Sure?". | The strip at the top and the block "Subscribers" clearly do not belong to the visitors' page. The note holds one address per line. The quick double press only asks "Sure?", and the question goes away by itself. After "Sure?" only that row goes and "Removed." stands in the block. | |
| 11 | Open the "Framed" address. | At 375 px the face, the name and all four links are visible without scrolling, and nothing looks squeezed. | |
