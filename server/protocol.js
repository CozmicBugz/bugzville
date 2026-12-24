"use strict";
/* BugzVille town protocol v1 (PROVISIONAL).
   Every guess about the message shape lives in this one file, so if the
   game side wants a different shape this is the only file that changes.
   Human-readable version: PROTOCOL.md. */

const PROTOCOL_VERSION = 1;

/* Matches the game as read from bugzville main ea185a7, v2.14.0 (game.js):
   - player.x / player.y are fractions of the stage, 0..1
   - a.face is one of up/down/left/right
   - player.action is null, sit, wave, dance or sleep */
const FACES = ["down", "up", "left", "right"];
const ACTIONS = ["sit", "wave", "dance", "sleep"];

/* Place ids are NOT hard-coded: the town is being reworked, so the server
   accepts any short lowercase id and just passes it along. */
const PLACE_RE = /^[a-z0-9_-]{1,24}$/;
const DEFAULT_PLACE = "downtown";

const NAME_MAX = 16;
const LOOK_MAX_KEYS = 8;
const LOOK_MAX_LEN = 32;

/* App close codes (4000-4999 is the range WebSocket leaves for apps). */
const CLOSE = {
  NO_HELLO: 4001,
  BAD_VERSION: 4002,
  ROOM_FULL: 4003,
  BAD_MESSAGES: 4007,
  RATE: 4008,
  BAD_ORIGIN: 4009,
};

function clamp01(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }
function round4(n) { return Math.round(n * 10000) / 10000; }

function cleanName(raw) {
  if (typeof raw !== "string") return "Bug";
  /* drop control chars and anything that could break a name tag */
  const s = raw.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, NAME_MAX);
  return s || "Bug";
}

/* look = how the avatar is drawn (skin, hair, shirt, hairStyle, outfit,
   accessory...). The server never interprets it: a small flat map of short
   strings, passed to the other players as-is. */
function cleanLook(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  let n = 0;
  for (const k of Object.keys(raw)) {
    if (n >= LOOK_MAX_KEYS) break;
    if (!/^[A-Za-z0-9_]{1,16}$/.test(k)) continue;
    const v = raw[k];
    if (v === null) { out[k] = null; n++; continue; }
    if (typeof v !== "string" || v.length > LOOK_MAX_LEN) continue;
    out[k] = v.replace(/[\u0000-\u001f\u007f<>]/g, "");
    n++;
  }
  return out;
}

/* Applies the position fields of a hello or move message onto a player.
   Returns null when fine, or a short error code. Nothing is applied when
   any field is bad, so a half-valid message never moves anybody. */
function applyPosition(player, m, requireXY) {
  const next = {};
  if (m.x !== undefined || m.y !== undefined || requireXY) {
    if (typeof m.x !== "number" || typeof m.y !== "number" ||
        !Number.isFinite(m.x) || !Number.isFinite(m.y)) return "bad_xy";
    next.x = round4(clamp01(m.x));
    next.y = round4(clamp01(m.y));
  }
  if (m.face !== undefined) {
    if (!FACES.includes(m.face)) return "bad_face";
    next.face = m.face;
  }
  if (m.action !== undefined) {
    if (m.action !== null && !ACTIONS.includes(m.action)) return "bad_action";
    next.action = m.action;
  }
  if (m.place !== undefined) {
    if (typeof m.place !== "string" || !PLACE_RE.test(m.place)) return "bad_place";
    next.place = m.place;
  }
  Object.assign(player, next);
  return null;
}

function publicPlayer(p) {
  return { id: p.id, name: p.name, look: p.look, place: p.place, x: p.x, y: p.y, face: p.face, action: p.action };
}
function statePlayer(p) {
  return { id: p.id, place: p.place, x: p.x, y: p.y, face: p.face, action: p.action };
}

module.exports = {
  PROTOCOL_VERSION, FACES, ACTIONS, PLACE_RE, DEFAULT_PLACE, NAME_MAX, CLOSE,
  cleanName, cleanLook, applyPosition, publicPlayer, statePlayer,
};
