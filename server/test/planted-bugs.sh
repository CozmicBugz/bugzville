#!/usr/bin/env bash
# Planted-bug run: break one thing at a time in a throwaway COPY of the
# server and confirm the test run goes red. The real files are never edited.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
before="$(sha256sum "$ROOT/server.js" "$ROOT/protocol.js" | sha256sum)"
red=0; total=0
plant() {
  local label="$1" file="$2" from="$3" to="$4"
  local tmp; tmp="$(mktemp -d)"
  cp -r "$ROOT/server.js" "$ROOT/protocol.js" "$ROOT/package.json" "$ROOT/test" "$tmp/"
  ln -s "$ROOT/node_modules" "$tmp/node_modules"
  python3 - "$tmp/$file" "$from" "$to" <<'PY'
import sys
p, a, b = sys.argv[1:4]
s = open(p).read()
if s.count(a) != 1:
    print("PLANT FAILED: pattern count", s.count(a)); sys.exit(3)
open(p, "w").write(s.replace(a, b))
PY
  if [ $? -ne 0 ]; then echo "  could not plant: $label"; rm -rf "$tmp"; total=$((total+1)); return; fi
  local out; out="$(cd "$tmp" && node test/run.js 2>&1)"; local code=$?
  total=$((total+1))
  if [ $code -ne 0 ]; then red=$((red+1)); echo "  CAUGHT  $label"; echo "$out" | grep -m2 "FAIL\|CRASH" | sed 's/^/          /'
  else echo "  MISSED  $label"; fi
  rm -rf "$tmp"
}
plant "heartbeat never cuts a silent player" server.js 'if (!ws.bz.alive) {' 'if (false) {'
plant "players get their own position echoed back" server.js 'moved.filter((s) => s.id !== p.id)' 'moved.slice()'
plant "positions are not clamped" protocol.js 'function clamp01(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }' 'function clamp01(n) { return n; }'
plant "leave is never announced" server.js 'broadcast({ t: "leave", id: p.id, reason: reason });' ''
plant "join is never announced" server.js 'broadcast({ t: "join", player: P.publicPlayer(player) }, player.id);' ''
plant "town never fills up" server.js 'if (players.size >= cfg.maxPlayers) {' 'if (false) {'
plant "flood guard off" server.js 'if (ws.bz.windowCount > cfg.maxMsgsPerSec) {' 'if (false) {'
after="$(sha256sum "$ROOT/server.js" "$ROOT/protocol.js" | sha256sum)"
echo "$red of $total planted bugs caught"
[ "$before" = "$after" ] && echo "real files untouched: yes" || echo "real files untouched: NO"
[ "$red" -eq "$total" ] && [ "$before" = "$after" ]
