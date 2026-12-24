# bugzville-server

One shared town room for BugzVille over WebSocket: join, leave, position
broadcast, heartbeat. A skeleton for the NAS-hosted server. Not deployed
anywhere, and the game does not talk to it yet.

```
npm ci
npm start          # listens on port 8787
npm test           # real server + real WebSocket clients
```

- `../docs/SERVER-PREP.md` the plan, what is proven and what is not
- `PROTOCOL.md` the messages
- `NAS-RUN-NOTES.md` how it would run on a NAS
- `server.js`, `protocol.js` the server
- `test/` the checks, `tools/` a dev-only test page
