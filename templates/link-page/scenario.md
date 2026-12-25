---
source_sha256: ab5590321350ef516887609bdac53a9ca18a417359fa1f2a9c624b034ab8966b
manual: passed
---

# Link page: manual scenario

The browser test proves that links open and addresses are saved. These steps judge what it cannot: look, feel and wording.

## Setup

1. `node tests/fixtures.js link-page` starts the page with no subscribers and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time. The pages behind the links are outside, so here their tabs stay empty.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You can say who this is (Mina Costa, an illustrator) and that four places wait to be opened. The face is what you remember. | Mina Costa, an illustrator, with a large round face on top and four rows from Portfolio to Write to me. |
| 2 | Reload and watch the twigs beside the face. | They grow outwards leaf by leaf in under a second and then rest. At 1280 px there is one twig, on the right. Nothing else moves. | The twigs grew leaf by leaf in 0.75 seconds, two at 375 px and one on the right at 1280 px. Nothing else moved. |
| 3 | Go through the four links with your eyes only. | Each says in its small line what you will find, its picture fits it, and no line at 375 px is cut or lonely with one word. | "Book covers, maps and magazine work", "Signed A4 and A3 prints", "A new page from the studio every week", "Commissions and school visits". Each has its fitting picture and stood on one line at 375 px, none was cut. |
| 4 | Press Print shop, anywhere on its row, then come back. | The row gives way under your finger. A new tab opens and this page is where you left it. | The row shrank slightly while pressed. A new tab opened, and the page stayed where it was. |
| 5 | Go to the newsletter, type "mina" and press Join. | You are told that this is no email address, right at the field, in words you understand. The line below the field says who will see the address. | The browser's bubble at the field said "Please include an '@' in the email address. 'mina' is missing an '@'." The line below says "This page's author sees your email." |
| 6 | Type a real address and press Join. | The card turns green, a tick is stamped, "Be the first to join" becomes "1 subscriber". You know how to change the address and how to get off the list. | The card turned green, "+1" rose for 0.8 seconds and "Be the first to join" became "1 subscriber". "Use Update to change it." and Leave stood below the field. |
| 7 | Send another address, then press Leave, wait, press it again and then "Sure?". | Update fills with colour only while the field holds another address. The first is answered with "Your address is saved." Leave only asks, and the question goes away by itself; after "Sure?", beside the number a small −1 rises; it is gone within a second and crosses no word. It is clear that you never were on the list twice, and the field is empty again. | Update was filled only while another address stood in the field, then "Your address is saved." came. Leave asked "Sure?", which went away by itself after 3 seconds. After the second press "−1" rose clear of every word, "You're off the list." came and the field was empty. |
| 8 | Without the mouse: Tab to the field, join with Enter, go on to Leave, press it, wait a second and press "Sure?". | You always see where you are: on Update or in the field after joining, on Join after leaving. | The ring was always in sight: in the field, on Leave after joining and on Join after leaving. |
| 9 | Join again, become a second visitor and join too. | You see how many joined, but no address other than your own. | The second visitor read "2 subscribers" and found only the own address on the page. |
| 10 | Become the author, press Copy emails, paste them into a note, then press Remove on one twice, quickly. Wait, press Remove again and then "Sure?". | The strip at the top and the block "Subscribers" clearly do not belong to the visitors' page. The note holds one address per line. The quick double press only asks "Sure?", and the question goes away by itself. After "Sure?" only that row goes and "Removed." stands in the block. | The strip and the block "Subscribers" stood apart from the page. "Copied 2 emails.", one address per line. The first press only asked "Sure?", which went away by itself after 3.5 seconds. Then only that row went and "Removed." stood in the block. |
| 11 | Open the "Framed" address. | At 375 px the face, the name and all four links are visible without scrolling, and nothing looks squeezed. | At 375 px the face, the name and the four links ended at 463 of 640 px. Nothing was squeezed. |
