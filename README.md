# YoWorld Social Game

A browser-based social room game with an isometric-style room, walkable avatar, NPC, chat panel, furniture shop, room editor, and ambient audio.

Five switchable room themes (Galaxy Loft is the default): Galaxy Loft, Cozy Reading, Gamer Hangout, Christmas Cozy, and Sunset Beach. Use the theme buttons in the scene toolbar; your choice is remembered on this device.

More to do: talk to Mia or Leo, pet Ash the dog, collect the moving coin star (+25 coins), cycle outfits in Wardrobe, and buy theme furniture in the Shop — Telescope, Bookshelf, Gaming Desk, and Christmas Tree jump you straight to their room theme.

## Run as an Electron app (desktop)

```sh
npm install
npm start
```

That opens YoWorld in its own 1280×800 desktop window — no browser, no server.
Build a distributable with `npm run dist` (Linux AppImage: `npm run dist:linux`, Windows portable: `npm run dist:win`).

## Run locally (web)

From this directory, start a static server:

```sh
python3 -m http.server 4173
```

Then open <http://localhost:4173>.

## Controls

- Click an open spot on the floor to move your avatar.
- Click Mia to see a dialogue bubble.
- Use the Chat panel to post a local message.
- Open Shop to preview furniture; purchases spend the demo coins.
- Toggle Edit Room and click furniture to interact.
- Use the speaker button to toggle generated ambient audio.
- Use the camera button to toggle photo mode.

This is a front-end prototype. Chat, inventory, coins, and progress are local to the current page and are not backed by a server.
