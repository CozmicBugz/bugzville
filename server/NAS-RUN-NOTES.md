# Running on a NAS (generic notes, nothing deployed)

These are notes, not a tested install. None of this has been run on a real
NAS. Pick whichever of the two ways the box supports.

## What the box needs

- Either Docker (most Synology, QNAP, Unraid, TrueNAS SCALE boxes have a
  container app), or Node.js 18 or newer.
- About 50 MB of RAM and almost no CPU.
- One free TCP port (default 8787) reachable from the home network.
- No storage: the server writes nothing to disk in this version.

## Way 1: Docker

Copy this `server/` folder to the NAS, then from inside it:

```
docker build -t bugzville-server .
docker run -d --name bugzville-server --restart unless-stopped -p 8787:8787 bugzville-server
```

Or with compose: copy `docker-compose.example.yml` to `docker-compose.yml`
and run `docker compose up -d`. On NAS systems with a container screen
instead of a terminal, the same settings apply: image built from this
folder, port 8787 to 8787, restart policy "unless stopped".

## Way 2: plain Node

```
npm ci --omit=dev
PORT=8787 node server.js
```

To keep it running after a reboot on a Linux box with systemd, see
`bugzville-server.service.example` (edit the folder path and user first).

## Check it is up

From any machine on the same network (swap in the NAS address):

```
curl http://NAS-ADDRESS:8787/health
```

A healthy answer looks like:

```
{"ok":true,"name":"bugzville-server","version":"0.1.0","protocol":1,"players":0,"maxPlayers":32,"uptimeSec":12}
```

To watch it work without the game, start it once with `DEBUG_PAGE=1` and
open `http://NAS-ADDRESS:8787/debug` in two browser tabs. Leave that
setting off for normal running.

## Settings (environment variables)

| name | default | meaning |
|------|---------|---------|
| `PORT` | 8787 | port to listen on |
| `HOST` | 0.0.0.0 | address to listen on |
| `MAX_PLAYERS` | 32 | town size |
| `TICK_MS` | 100 | how often positions go out |
| `HEARTBEAT_MS` | 10000 | how often the server checks each player is alive |
| `ALLOWED_ORIGINS` | (empty = any) | comma list of allowed page origins. The packaged game's origin is `file://` |
| `DEBUG_PAGE` | off | `1` serves the test page at `/debug` |

Bad values stop the server at start with a clear message instead of
running with a wrong setting.

## Keep it on the home network for now

Out of the box this is plain `ws://` with no login. That is fine inside the
house and **not** fine on the open internet. Do not forward the port on the
router. When friends outside the house should join, the two options are:

1. A private mesh VPN between the machines (nothing exposed publicly).
2. A reverse proxy on the NAS that adds TLS (so the game uses `wss://`),
   plus `ALLOWED_ORIGINS` and a join code added to the server first.

Either is a later phase and needs its own go.

## Updating and stopping

- Stop: `docker stop bugzville-server` (or Ctrl+C / `systemctl stop`). The
  server tells every player goodbye before it exits.
- Update: replace the folder, rebuild the image, start again. There is no
  data to migrate.
