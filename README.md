# Reverie Wars

A dream-themed miniatures skirmish game that runs in your browser. Summon creatures from your army onto a floating battlefield, fight with custom 3D combat dice, and hold the glowing shrines to score.

**Play:** https://werdna1976.github.io/reverie-wars/

## Features
- Interactive tutorial for first-time players
- Play against the computer (Easy or Normal), or pass-and-play with a friend (the board flips to face each player)
- Figures stand on 3D-style blocks with stats printed on the front and ability badges on the side
- 5x5 battlefield with a scoring row of shrines down the middle
- 27 creatures across 4 color factions (Resolve, Frenzy, Dread, Wonder), each with cost, stats and abilities
- 5 premade armies
- Army builder with a 40-point budget: save in your browser, export to a file, import from a file
- Animated 3D attack and defense dice

## Run it locally
Download or clone the repo and open `index.html` in any modern browser. No install or server needed.

## Files
- `index.html` – page layout and rules text
- `css/style.css` – all styling, including the dice
- `js/data.js` – creatures, factions, board layout, premade armies, rule numbers (edit here to tweak balance)
- `js/game.js` – rules engine
- `js/ai.js` – computer opponent
- `js/dice.js` – dice visuals and sound
- `js/render.js` – board drawing
- `js/builder.js` – army builder and saving
- `js/main.js` – screens and turn flow

An original fan-made game. Not affiliated with any published miniatures game.
