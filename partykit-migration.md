# Migration record — WebSocket server → PartyKit

> **Outdated.** Hosted PartyKit shut down on 23 October 2026. The server now
> targets Cloudflare Durable Objects. See
> [docs/realtime-architecture.md](./docs/realtime-architecture.md) and
> [deployment-setup.md](./deployment-setup.md). Kept for history.

**Status:** code port implemented (2026-05-27); pending local smoke test + deploy
**Date:** 2026-05-27
**Owner:** rye0x

This file records *why* we're moving the realtime game server off Fly.io to
PartyKit, the architecture mapping, the open design decisions, and the
file-by-file port plan. Deployment steps live in [deployment-setup.md](./deployment-setup.md).

---

## Background — what the server is

`server/` is a Node + `ws` WebSocket server that is **authoritative** and
**stateful in memory**:

- `server/src/index.ts` — http + ws bootstrap, `/health`, Origin/CORS check, listens on `:8080`.
- `server/src/room.ts` — `Room` (per-game state, participants, reclaim tokens, admin, idle GC) + `RoomRegistry` (all rooms in a `Map`, server-generated 6-char codes).
- `server/src/connection.ts` — envelope dispatcher (`create-room`, `join`, `kick`, `game-command`, …).
- `server/src/game-engine.ts` / `game-commands.ts` — authoritative `GameState` mutators + command handlers.
- `shared/protocol.ts` + `shared/game.ts` — wire types, imported by both client and server.

The client transport is `src/lib/services/ws-client.svelte.ts` — it opens one
raw `WebSocket` to `VITE_WS_URL`, then sends `create-room` / `join` envelopes.

**Hard constraint:** long-lived WS connections + per-room state held in process
memory ⇒ the host must be **always-on** and **single-instance per room** (no
serverless functions, no scale-to-zero, no multi-replica without shared state).

---

## Options evaluated

| Option | Verdict | Reason |
|---|---|---|
| **Fly.io** (original plan) | abandoned | Works, but we kept hitting friction: build-context/working-dir mistakes and finally `requested machine count exceeds organization limit` (org needs a payment method to lift the cap). |
| **Vercel serverless / edge** | impossible as-is | No primitive hosts a persistent `WebSocketServer`; functions are stateless/ephemeral so in-memory rooms can't live there. |
| **Supabase** | rejected | Realtime is transport only (no authoritative compute); would force `GameState` into Postgres + RLS + RPC — a large rewrite that loses the in-memory model. Only worth it if we wanted a DB (accounts/history), which we don't. |
| **Render (free)** | runner-up | Runs our Dockerfile unchanged, free, but free tier sleeps after ~15 min idle (~50s cold wake). Acceptable, zero rewrite. (`render.yaml` was drafted then removed.) |
| **PartyKit** | **chosen** | Serverless-native fit for "rooms of connected players": each party = one Durable Object holding persistent WS + per-room in-memory state. Free tier, no Render-style sleep, runs on Cloudflare's edge. Costs a code port (plumbing only; game logic ports intact). |

---

## Architecture mapping

| Today (`server/`) | On PartyKit (`party/`) |
|---|---|
| `index.ts` (http + ws bootstrap, CORS) | **Removed** — PartyKit boots the server + socket. Origin/CORS check moves to static `onBeforeConnect(request)`. `/health` not needed (platform-managed). |
| `RoomRegistry` (all rooms in a Map, code gen, GC) | **Mostly removed** — PartyKit gives one instance per room id automatically; routing/lifecycle is the platform's job. Idle GC ≈ DO hibernation. |
| `Room` class | Becomes the party `Server` class — same fields (`participants`, `adminId`, `game`), but `this.room.broadcast()` / `conn.send()` instead of holding raw `ws` refs. |
| `connection.ts` dispatcher | Becomes `onMessage(message, sender)`; per-socket state (`participantId`) stored via `conn.setState()` / `conn.state`. |
| `game-engine.ts` / `game-commands.ts` | **Ported nearly verbatim** — pure functions over `GameState`. |
| `shared/protocol.ts` + `game.ts` | **Reused unchanged** (plus `generateRoomCode` moves here — see decision 1). |
| client `ws-client.svelte.ts` (`new WebSocket(VITE_WS_URL)`) | Use `PartySocket` (built-in reconnect); room code goes in the URL/`room` option, not in a `create-room` envelope. Keep the same `ServerEnvelope`/`ClientEnvelope` message shapes so `peer-message-router` and all call sites are untouched. |

---

## Open design decisions

1. **Room-code allocation (the key change).** PartyKit identifies a room by the
   id in the connect URL (`/parties/main/<roomId>`), so the client must know the
   code *before* connecting — but today the server mints it inside `create-room`.
   **Plan:** move `generateRoomCode` (and `ROOM_CODE_ALPHABET`/`LENGTH`) into
   `shared/`, generate the code **client-side** when creating a room, then connect
   to that room id. The first connector who sends `create-room` becomes admin.
   Collision risk is negligible (32^6 ≈ 1B codes, few live rooms).

2. **Distinguishing a real room from a fresh Durable Object.** Connecting to any
   room id instantiates an empty DO, so `join` to a never-created code must still
   return `ROOM_NOT_FOUND`. **Plan:** persist a `created` flag (set on
   `create-room`) in `this.room.storage`; `join` to a party with no `created`
   flag → `ROOM_NOT_FOUND`.

3. **Hibernation / persistence.** DOs hibernate when idle; in-memory fields reset
   on wake. Today rooms already evaporate after `ROOM_IDLE_TTL_MS`, so losing an
   *idle* room is acceptable. For an *active* game we use PartyKit's Hibernation
   API (keep connections alive) and/or persist minimal reclaim state to
   `storage`. **Decision needed:** persist full `GameState` to storage for crash
   resilience, or accept in-memory only (matches current behaviour). Leaning
   in-memory + storage-backed reclaim tokens only.

4. **Heartbeat.** The manual 25s `ws.ping()` in `connection.ts` is unnecessary —
   Cloudflare manages WS liveness. Drop it.

5. **Staging vs prod.** Two named deployments: `korapsyon-staging` (from
   `staging`) and `korapsyon` (from `main`). PartyKit deploys are via CLI/CI, not
   per-branch auto like Vercel.

---

## File-by-file port plan

- [x] `shared/protocol.ts` — `generateRoomCode` added (Web Crypto, browser/Worker safe).
- [x] `party/room.ts` (new) — `Room` ported, backed by `Party.Connection` instead of `ws`; RoomRegistry / idle timers / GC dropped (platform handles eviction). Same public API the engine relies on, plus `dispose()`.
- [x] `party/server.ts` (new) — `Server` class: `onBeforeConnect` (Origin check from `CORS_ORIGIN`), `onConnect`/`onMessage` (ports `handleEnvelope`)/`onClose`. `created` flag persisted to `storage`. Per-socket participantId via `conn.setState`.
- [x] `party/game-engine.ts`, `party/game-commands.ts` — copied from `server/src/`; only `shared/` + sibling import paths changed (no `.js`).
- [x] `partykit.json` (new) — `name: korapsyon`, `main: party/server.ts`, `compatibilityDate`, `vars.CORS_ORIGIN`.
- [x] `src/lib/services/ws-client.svelte.ts` — swapped `new WebSocket(...)` for `PartySocket`; code minted client-side on `createRoom`; connects with `room: <code>`. Re-sends intent on every (re)open (reclaim on reconnect). Public API (`createRoom`/`joinRoom`/etc.) unchanged, so `room.svelte.ts` + `RoomLobby.svelte` call sites untouched.
- [x] `partysocket` added to deps; `partykit` added as a dev dep. `party:dev` / `party:deploy` / `party:deploy:staging` scripts added.
- [ ] **Decisions 1–3 implemented as:** client-side codes (1), `created` storage flag (2), in-memory state + lazy reclaim TTL, no `GameState` persistence (3 — accept idle loss, matches old behaviour).
- [ ] Local `.env`: change `VITE_WS_URL=...` → `VITE_PARTYKIT_HOST=127.0.0.1:1999` (owner to edit; assistant doesn't touch `.env`). Same for `.env.example`.
- [ ] Vercel env: replace `VITE_WS_URL` with `VITE_PARTYKIT_HOST` (host only).
- [x] Deleted `server/` (Fly Node server + `fly.toml` + `Dockerfile`) — it was dead code (nothing in `src/` imported it). Recoverable from git history if ever needed.
- [ ] Still to remove after cutover: the `VITE_WS_URL` / `VITE_TURN_*` vars on Vercel, and the historical Fly references in `plan.md`.

---

## What's been done (2026-05-27)

- Evaluated all options above; chose PartyKit.
- Read/analyzed `server/` + client `ws-client.svelte.ts`; produced the mapping + decisions.
- Wrote this record, rewrote `deployment-setup.md` as a PartyKit + Vercel guide, removed the draft `render.yaml`.
- **Ported the code** (all `[x]` items above). `pnpm install` adds `partysocket@1.x` + `partykit@0.0.115`.
- **Validation:** `pnpm run check` (svelte-check) → 0 errors. Standalone `tsc --noEmit` over `party/*.ts` → 0 errors.
- `server/` (Fly) is left intact and runnable until the PartyKit path passes a live smoke test.

## Next steps

1. Edit `.env` → `VITE_PARTYKIT_HOST=127.0.0.1:1999`.
2. `pnpm party:dev` + `pnpm dev`; create/join a room in two tabs; play a full game.
3. `pnpm party:deploy:staging`; set Vercel Preview `VITE_PARTYKIT_HOST`; smoke test on `staging.playkorapsyon.com`.
4. Promote: `pnpm party:deploy` + Vercel Production var.
5. Delete `server/` and Fly artifacts.
