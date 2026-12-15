# YoWorld remake — build spec (2026-12-15, Jacob approved)

Copilot prototype is the base. Ryze rebuilds it into a polished, playable room game.

## Must work (verified in one check pass)
- Loads as static site (index.html + styles.css + script.js, no build step)
- 4 switchable room themes, Galaxy Loft is default (Jacob's approved surprise):
  1. Galaxy Loft — night sky, moon window, stars/string lights, telescope, bookshelf, gaming desk
  2. Cozy Reading — green sofa, bookshelves, warm lamps, string lights
  3. Gamer Hangout — neon, gaming desk, bean bags, circuit rug
  4. Christmas Cozy — tree, fireplace + stockings, garland, snow window
- Theme switcher in the scene toolbar; choice persists (localStorage); toast confirms
- Existing mechanics keep working: click floor to walk, click Mia, local chat, shop buys spend coins + advance Decorate quest, Edit Room, photo mode, sound toggle
- Theme-only furniture shows only in its theme(s), is clickable like other furniture
- No external assets; all furniture is CSS shapes like the base game

## Check pass
- node --check script.js, CSS/HTML sanity greps for every theme + furniture hook
- Serve locally and confirm HTTP 200 for /, styles.css, script.js
