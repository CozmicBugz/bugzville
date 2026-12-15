# YoWorld Social Game

A browser-based social room game prototype with an isometric-style room, walkable avatar, NPC, chat panel, furniture shop, room editor, and ambient audio.

## Run locally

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
