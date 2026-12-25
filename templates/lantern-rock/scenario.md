---
source_sha256: f4bc29d0269a4b5789472a9d62b54d19e5b8274cd917ab6fb27c231296535a5e
manual: todo
---

# Lantern Rock: manual scenario

The browser test proves that runs are played, saved and listed, and that no level is impossible. These steps judge what it cannot: look, feel, both thumbs and the wish to play on.

## Setup

1. `node tests/fixtures.js lantern-rock` starts the page with no runs and prints its addresses. "Visitor" is the page where you become somebody else or the author.
2. Do all steps at 375 px wide in light, then again at 375 px dark, 1280 px light and 1280 px dark. Start the command anew each time. At 375 px play by touch, at 1280 px with the keyboard: A and D turn the light, 1 and 2 are the lamps.
3. No step needs a long run. A light nobody turns goes out in about half a minute, the first night of a voyage lasts 45 seconds. At 375 px a slow swing from side to side, five seconds there and back, holds it; at 1280 px follow the creature nearest to the rock. A scripted browser can read where each one is: `g.fog` has its angle `a` and distance `r`, `g.aim` is where the light points.

## Steps

| # | Do | Expect | Seen |
|---|---|---|---|
| 1 | Open the page, look for three seconds, look away. | You remember a striped lighthouse in glowing fog, and you can say what to do: burn the fog before it reaches the rock. There are two games, and Play, a voyage, is the only filled button. | |
| 2 | Press Quick game and take your hands away until the first creature is at the rock. | One short hint says how to turn the light, at 1280 px with the mouse and with keys, then it goes. You see the creatures come and know which one will be first. The hit is felt, not only counted: the picture answers and one of the three flames at the top right goes out. | |
| 3 | Turn the light to a creature and hold it there: a thumb anywhere on the water at 375 px, A and D at 1280 px. | The beam follows your hand at once and stops where you stop. What stands in it glows, slows down and bursts; the points rise where it was. A second burst right after it counts more, and "×2" says so. | |
| 4 | Pause, go to the menu, press Play and hold the first night of the voyage. | Evening turns into night and night into sunrise while the bar under the points fills, so you feel how long it still takes. At sunrise the rest of the fog dissolves. It is a relief, not just another screen. Burst fog leaves coins you want to catch. | |
| 5 | Read the cards of the day, do what the line above them says, buy one card, press one that is too dear. | The line tells you what the night brings or, the first time a card builds on the water, how the light turns by day: a tap on the sea at 375 px, a click at 1280 px, and that is what happens. Each card says in a few words what you get and what it costs; the dear one looks different before you press it and can still be read. Day, coins and cards stay readable on bright water. If a card builds on the water, a ring shows the place and moves with the light. After buying you see fewer coins, a tick on the card and, for a building, the new thing on the water. | |
| 6 | Start the second night. Hold the light with one thumb and press the wide lamp with the other. Begin the run with that thumb: its first touch on the water fixes the side of the lamps. At 1280 px hold A and press 2. | Both hands work at the same time, the beam never lets go. It becomes broader and changes its color. At 375 px lamps and Flare lie on the side of the free thumb, far enough apart to hit blind. Nothing zooms, scrolls or gets selected. | |
| 7 | Pause in the middle of that night, read the menu, go to the menu and reload the page. | Everything stands still, points and flames stay in sight. The menu tells you that leaving costs only this night, and that a lost flame stays lost. After the reload Continue voyage is the filled button and names your day and coins. | |
| 8 | Continue, start the night, press Tab at 1280 px until the game pauses after the last lamp, press Continue, then take your hands away until the light goes out; a tower you bought can hold a night by itself, then start the next one and wait on. Leave full screen if the game is in it, go to the menu and press About. | It feels like the end of a story, not like an error: the dark sea stays behind the menu, the points are the biggest thing on it, a new best is said in gold. The next game is one press away, but a press meant for the fog in the last moment does not start it. If the game has gone to full screen, a button in words leads out of it. During the game nothing below it comes into sight, by Tab or by a slip of the thumb; About then leads down to the links under the page, all of them readable. | |
| 9 | Open the leaderboard. Then become the author, find the same run, press its Remove, wait until the question goes, then remove it. | Your own run stands out from the others at a glance; name, how far and points are easy to tell apart. A game nobody has played yet says so and does not look broken. In the author's block a row makes sense without the leaderboard beside it, the newest run is on top, Remove first asks "Sure?" where you pressed, and at the end you are told that the run is gone. | |
| 10 | Open the "Framed" address as a new visitor, press Quick game, at 375 px leave full screen and continue, and play until the first hit. | Before the start both games, Leaderboard and Help are in sight without scrolling. In the game the whole rock, the points, the flames, the lamp and Flare are visible, and nothing covers the creatures near the rock. A thumb that slides turns the light and never moves the page around it. | |
