# Lastiply — Times-Table Winter Quest

A mobile-first game that teaches children the multiplication table (1–10).
Plain HTML/CSS/JS: no build step, no accounts, no server, no tracking. Progress is saved in the browser.

## Run it

    cd Lastiply
    python3 -m http.server 8080

Then open http://localhost:8080 (on a phone on the same Wi-Fi: http://<your-computer-ip>:8080).
Opening `index.html` directly also works, but offline install needs a server.

## How it works

- **10 winter islands**, one per table, in an easy-to-hard order (1, 10, 2, 5, 3, 4, 9, 6, 7, 8),
  then the **Grand Exam** at the North Pole Castle.
- **Practice**: 10 adaptive questions. Weak facts come back more often; a wrong answer shows the
  answer as a dot grid and the fact is asked again a little later.
- **Exam**: all 10 facts + the 2 weakest again, 15 seconds each, 3 hearts. Passing unlocks the next island.
- **Passing an exam**: fireworks, confetti, a flying sleigh, "Happy New Year / Merry Christmas",
  "Last Christmas" by Wham! from the very beginning (the official video, through YouTube's
  privacy-enhanced embedded player), trophies and a gift box with a new hero. Offline, an original
  jingle plays instead.
- **Gamification**: XP and levels, trophies and leagues, combos, daily streak, daily mission,
  18 collectible heroes with rarities, a snowflake shop, and a 60-second Blizzard Blitz mode.
- **Mastery**: every fact is tracked by accuracy *and* speed. A fact counts as mastered only when
  it is answered right and fast (under 3.5 s), which means it is memorised, not counted.
- **Parents** (press and hold 🔒 for 2 s): 10×10 heat map, facts that need practice, minutes per day,
  exam history, daily goal, sounds, unlock all islands, music test, multiple children.
