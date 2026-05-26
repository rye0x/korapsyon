# Corruption-197 — WebRTC → WebSockets Migration Plan

Migrate the realtime layer from PeerJS/WebRTC (P2P DataChannels + PeerJS cloud signaling) to an authoritative WebSocket server hosted on Fly.io. Frontend stays on Vercel; domain stays at Vercel as registrar.

---

## Current State

| Part | Current |
|---|---|
| Frontend | SvelteKit on Vercel (`adapter-vercel`) |
| Realtime | PeerJS v1.5.5 — WebRTC DataChannels, PeerJS cloud signaling, Metered TURN/STUN |
| Backend | None (host browser is authoritative — admin peer = source of truth) |
| Domain | Bought & DNS-managed via Vercel |
| Key files | `src/lib/services/peer.svelte.ts`, `peer-message-router.ts`, `peer-types.ts`, `src/lib/stores/room.svelte.ts` |

### Why migrate

- **Host fragility:** admin peer is the source of truth — if their tab dies, the room dies.
- **NAT/TURN cost & flakiness:** `buildIceServers()` (`peer.svelte.ts:46`) wires Metered TURN; signaling-server WebSocket drops force `peer.reconnect()` (`peer.svelte.ts:271`).
- **No anti-cheat:** clients can spoof any message — there's no server to validate moves, votes, or night actions.
- **Mid-game spectator joins, reconnection, persistence** all get easier with a server.

---

## Target Architecture

```
Vercel (unchanged)                Fly.io (new)
├── SvelteKit frontend     ←──→   └── Node.js WebSocket server
│   src/ (rewrite peer.* )         server/
└── Domain DNS                       ├── rooms in memory (Map<roomCode, Room>)
    └── CNAME: ws → fly app          └── authoritative game state
```

- Frontend deployment is **unchanged** — still Vercel, still `adapter-vercel`.
- WS server lives in the **same repo** under `server/`, deployed independently to Fly.io.
- Vercel ignores `server/` automatically (not part of the SvelteKit build).
- Fly.io machines stay warm (no cold-starts on the shared-cpu-1x tier when `min_machines_running = 1`).

### Monorepo layout

```
corruption-197/
├── shared/                       # NEW — protocol types shared between client & server
│   └── protocol.ts               # MessageType union, envelopes, payloads
├── src/                          # SvelteKit frontend (Vercel)
│   ├── lib/services/
│   │   ├── ws-client.svelte.ts   # NEW — replaces peer.svelte.ts
│   │   ├── peer-message-router.ts # KEEP — message dispatch (transport-agnostic)
│   │   └── peer-types.ts         # KEEP — re-exports from $shared for back-compat
│   └── lib/stores/room.svelte.ts # UPDATE — call ws-client instead of peer
├── server/                       # NEW — Fly.io
│   ├── src/
│   │   ├── index.ts              # bare node:http + ws bootstrap
│   │   ├── room.ts               # Room class + RoomRegistry
│   │   ├── envelope.ts           # client/server control protocol
│   │   └── game/                 # (Phase 2) authoritative game logic
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── fly.toml
├── package.json                  # unchanged (peerjs removed in step 6)
└── vercel.json                   # unchanged
```

---

## Protocol

The existing `MessageType` union in `src/lib/services/peer-types.ts` is already a clean message envelope and can be reused verbatim on both sides. Only the **transport** changes (DataChannel → WebSocket) and the **authority model** changes (admin browser → server).

### Envelope (unchanged)

```ts
interface WSMessage {
  type: MessageType;        // existing union from peer-types.ts
  payload: unknown;
  timestamp: number;
}
```

### Control envelope (client ↔ server) — wraps the existing PeerMessage

```ts
// Client → Server
type ClientEnvelope =
  | { kind: 'create-room'; payload: { displayName; participantId?; isSpectator? } }
  | { kind: 'join'; payload: { roomCode; displayName; participantId?; reclaimToken?; isSpectator? } }
  | { kind: 'leave' }
  | { kind: 'broadcast'; message: PeerMessage; excludeSelf?: boolean }
  | { kind: 'send'; to: string; message: PeerMessage }   // route to one participant
  | { kind: 'kick'; targetParticipantId: string; reason?: string }
  | { kind: 'close-room'; reason?: string };

// Server → Client
type ServerEnvelope =
  | { kind: 'joined'; participantId; reclaimToken; isAdmin; room: { code; participants } }
  | { kind: 'error'; code: 'ROOM_NOT_FOUND' | 'ROOM_FULL' | 'GAME_IN_PROGRESS'; message }
  | { kind: 'peer-joined'; participant }
  | { kind: 'peer-left'; participantId }
  | { kind: 'relay'; message: PeerMessage }              // a PeerMessage from another peer
  | { kind: 'kicked'; reason? }
  | { kind: 'room-closed'; reason? };
```

- **Server-assigned room codes.** First admin sends `create-room`; server picks a unique 6-char code and returns it. Eliminates the PeerJS `unavailable-id` collision retry loop currently in `peer.svelte.ts:207`.
- **Reclaim tokens.** Server issues a UUID on first `join`. Client persists it in `localStorage` (so refreshes and tab-close survive). On reconnect, send the same `reclaimToken` + `participantId` to claim the same seat.
- **Persistent participant identity.** Participant IDs move from `sessionStorage` → `localStorage` so the same person shows up consistently across game sessions — required for the leaderboard.
- **Spectators may only join while `room.phase === 'lobby'`** (Phase 2 — once the server holds phase). Any `join` with `isSpectator: true` after the game has started is rejected with `{ kind: 'error', code: 'GAME_IN_PROGRESS' }` and the socket is closed.

### Authority split — what moves to the server

These message types become **server-authored** (server validates + broadcasts; clients can no longer fabricate them):

- `game-start`, `game-role-assignment` — server shuffles + assigns roles
- `president-update`, `year-advanced`, `phase-banner`, `intro-slide`, `intro-countdown`
- `project-resolved`, `project-phase-update`, `tracker-update`
- `player-jailed`, `coa-audit`, `kaban-announcement`, `win-condition-triggered`, `coa-silenced`, `role-changed`
- `you-were-kicked`
- `state-sync`, `spectator-sync`, `spectator-event`
- `admin-transfer`, `admin-transfer-notice`

These stay **client-initiated** (server validates, then broadcasts the resolved result):

- `project-selection-request` / `project-selected` (admin only)
- `vote-request` / `vote-submitted`
- `night-action-request` / `night-action-submitted`
- `admin-message`

Drop client-side: `ping`/`pong` (replaced by WS native ping frames + heartbeat interval).

---

## What Changes in the Frontend

Minimal surface area — only the transport layer is rewritten. The router (`peer-message-router.ts`) and stores keep working because they're already keyed on `MessageType`.

### 1. Replace `peer.svelte.ts` with `ws-client.svelte.ts`

Mirror the existing public API so callers in `room.svelte.ts` and `routes/room/[code]/+page.svelte` need only an import swap:

```ts
// src/lib/services/ws-client.svelte.ts
export interface WsClient {
  status: ConnectionStatus;               // same union as before
  connect(roomCode: string, role: 'admin'|'player'|'spectator'): Promise<void>;
  send(type: MessageType, payload: unknown): void;
  disconnect(): void;
  onMessage(handler: (m: PeerMessage) => void): void;
  onStatusChange(handler: (s: ConnectionStatus) => void): void;
}
```

Internals:
- `new WebSocket(import.meta.env.VITE_WS_URL + '?room=' + roomCode + '&token=' + reclaimToken)`
- Exponential backoff reconnect (1s → 2s → 4s → max 10s, cap 5 attempts before surfacing `error`)
- Native `ws.send(JSON.stringify(...))`; native `onmessage` → JSON.parse → handler
- Heartbeat: send `{ type: 'ping' }` every 25s; if no message in 45s, force reconnect

### 2. Delete WebRTC plumbing

- `peer.svelte.ts` — entire file
- `buildIceServers`, `logSelectedCandidate`, `getPeerOptions` — gone
- `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` env vars — remove from Vercel
- `peerjs` from `package.json`

### 3. Env vars

```bash
# .env (local dev)
VITE_WS_URL=ws://localhost:8787

# Vercel (production)
VITE_WS_URL=wss://ws.<yourdomain>
```

### 4. Routing in `peer-message-router.ts`

No structural change. Each `case` keeps doing exactly what it does today — it's now reacting to server broadcasts instead of host-peer broadcasts. The router doesn't need to know.

---

## What Gets Built in `server/`

Node 20 + bare `node:http` + `ws` (no Fastify, no socket.io — we have our own typed envelope and only a handful of HTTP read endpoints for the leaderboard). TypeScript with `tsx` for dev, `tsc` for build.

### `server/src/index.ts`

- HTTP upgrade handler — parse `roomCode` + `reclaimToken` from query string
- Reject unknown roomCodes for non-admin joiners (`{ type: 'error', code: 'ROOM_NOT_FOUND' }` → close)
- Per-connection: attach to a `Room`, register heartbeat, dispatch messages

### `server/src/room.ts`

```ts
class Room {
  code: string;
  adminId: string;                  // current admin (transferable)
  participants: Map<string, Participant>;
  phase: 'lobby' | 'intro' | 'day' | 'night' | 'resolved' | 'ended';
  year: number;
  state: GameState;                 // moved from client stores
  reclaimTokens: Map<string, string>; // participantId → token

  handleMessage(participantId: string, msg: WSMessage): void;
  broadcast(msg: WSMessage, except?: string): void;
  sendTo(participantId: string, msg: WSMessage): void;
  startGame(): void;                // shuffles roles, emits intro sequence
  resolveProject(...): void;
  advanceYear(): void;
  // …mirror everything in src/lib/stores/game.svelte.ts that's currently host-authored
}
```

### `server/src/game/`

Port the host-authoritative logic from these client files (they become server-side, with client retaining only display/animation hooks):

- `src/lib/stores/game.svelte.ts` (turn/phase machine)
- `src/lib/stores/game-helpers.ts`
- `src/lib/stores/game-abilities.ts`
- `src/lib/stores/game-snapshots.svelte.ts`
- `src/lib/stores/spectator.svelte.ts` event emission

Clients keep these files as **view models** that consume `state-sync` / `spectator-sync` payloads.

### Persistence

**Active rooms: in-memory only.** A Fly machine restart kills active games — acceptable given the current PeerJS setup also can't survive a host refresh.

**Completed games + leaderboard: persisted.** When a game ends (`win-condition-triggered`), the server writes a snapshot:

```ts
interface GameSnapshot {
  id: string;                    // ulid
  roomCode: string;
  endedAt: number;
  durationMs: number;
  year: number;                  // final year reached
  winningAlignment: RoleAlignment;
  participants: Array<{
    displayName: string;
    role: RoleType;
    alignment: RoleAlignment;
    survived: boolean;
    won: boolean;
  }>;
  events: SpectatorEvent[];      // full event log for replay
}
```

Stack:
- **SQLite + Fly Volume** mounted at `/data`, accessed via `better-sqlite3`. Single-node, zero ops, fits the single-machine deployment.
- Schema:
  - `games` — one row per completed game (snapshot JSON in a `payload` column + indexed columns for queries)
  - `leaderboard_entries` — one row per (player displayName, role, outcome); aggregated via SQL views for the leaderboard UI
- Read endpoints (HTTP, not WS — keeps the WS protocol clean):
  - `GET /api/games/:id` → full snapshot for replay
  - `GET /api/leaderboard?window=all|month|week` → ranked list
- The frontend talks to these via `fetch(import.meta.env.VITE_WS_URL.replace('ws','http') + '/api/...')`.

`fly.toml` needs a `[mounts]` block — see config below.

### Concurrency / scale targets

- Max 16 players + N spectators per room (existing limit)
- Single Fly machine, `shared-cpu-1x` / 256MB → comfortably handles dozens of concurrent rooms
- Stick to one machine until needed; scaling to multiple requires sticky-routing by roomCode (Fly's `fly-replay` header makes this easy later)

---

## Deployment

### Dockerfile (`server/Dockerfile`)

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY package.json ./
ENV PORT=8080
EXPOSE 8080
CMD ["node", "dist/index.js"]
```

### `server/fly.toml`

```toml
app = "corruption-197-ws"
primary_region = "sin"      # Singapore

[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = false
  auto_start_machines = true
  min_machines_running = 1   # no cold starts

[[vm]]
  size = "shared-cpu-1x"
  memory = "256mb"

[[mounts]]
  source = "corruption_data"
  destination = "/data"      # SQLite db lives here
```

Create the volume once before the first deploy (must be in the same region as the app):

```bash
flyctl volumes create corruption_data --region sin --size 1
```

### Domain — Vercel DNS + Fly custom domain

1. In Fly: `flyctl certs add ws.<yourdomain>` (Fly issues a Let's Encrypt cert)
2. In Vercel DNS for `<yourdomain>`:

   | Type  | Name | Value                       |
   |-------|------|-----------------------------|
   | CNAME | ws   | `corruption-197-ws.fly.dev` |

3. Wait for the cert (usually <5min), then `wss://ws.<yourdomain>` is live.

---

## Migration Order

1. **Scaffold `server/`** — `npm init`, install `ws`, TypeScript config, hello-world WS that echoes JSON. Confirm `wscat -c ws://localhost:8787` round-trips.
2. **Port protocol types** — copy relevant types from `src/lib/services/peer-types.ts` and `src/lib/types/game.ts` into `server/src/protocol.ts` (or share via a `shared/` folder + path aliases).
3. **Build `Room` skeleton** — join/leave/list, reclaim token, broadcast helper. Test with two browser tabs against localhost.
4. **Write `ws-client.svelte.ts`** with the same public API as the current peer service.
5. **Swap `room.svelte.ts`** to use the new client. Verify lobby (join, list, leave, kick) works end-to-end against localhost.
6. **Move game logic server-side**, one phase at a time:
   - Role assignment & `game-start`
   - Project selection & voting
   - Night actions
   - Year advance & win conditions
   At each step, the corresponding client store becomes a **view of server state** rather than a driver.
7. **Delete `peer.svelte.ts`, `peerjs` dep, TURN env vars.** Run `pnpm typecheck` + `pnpm test:e2e`.
8. **Deploy to Fly.io**:
   ```bash
   brew install flyctl
   flyctl auth login
   cd server
   flyctl launch --no-deploy   # generates fly.toml — edit it to add [mounts] + region=sin
   flyctl volumes create corruption_data --region sin --size 1
   flyctl deploy
   ```
9. **Add `VITE_WS_URL=wss://corruption-197-ws.fly.dev`** to Vercel env (Preview + Production). Redeploy.
10. **Smoke test on prod URLs** with 4+ devices, including a refresh-mid-game reclaim test.
11. **Cut over the subdomain**: add Vercel DNS CNAME `ws → corruption-197-ws.fly.dev`, run `flyctl certs add ws.<yourdomain>`, switch `VITE_WS_URL` to the subdomain, redeploy.

---

## What Does NOT Change

- SvelteKit project structure, routes, components, i18n, PWA, service worker
- `adapter-vercel`, `vercel.json`, Vercel build/deploy pipeline
- Domain registrar (still Vercel)
- `peer-message-router.ts` dispatch logic (only its transport)
- `peer-types.ts` `MessageType` union (server reuses it)
- Spectator UX, animations, sound, flavor text

---

## Risk & Rollback

- **Risk:** server outage = whole game dies (vs. PeerJS where a P2P mesh can limp on). Mitigation: `min_machines_running = 1`, Fly health checks, alerting via Fly's built-in dashboard.
- **Risk:** porting game logic introduces regressions. Mitigation: server stays a thin relay first (Phase 1), then game logic moves server-side phase-by-phase (Phase 2). Each Phase 2 step is independently testable.
- **Rollback:** revert the merge commit. The branch boundary between Phase 1 (transport swap) and Phase 2 (authoritative logic) is the natural rollback point — Phase 1 is small enough to revert cleanly if needed.

---

## Cost

- Fly.io: 1× `shared-cpu-1x` / 256MB machine, always-on ≈ $2-3/mo with the included free allowance covering most or all of it. No bandwidth concerns at expected scale.
- Vercel: unchanged.
- Drop Metered TURN if you were paying for it — STUN-only fallback for any leftover WebRTC isn't needed once `peerjs` is removed.

---

## Decisions Locked In

- **Spectators:** lobby-only join, no mid-game public link. Late-arrivers get `GAME_IN_PROGRESS`.
- **Persistence:** completed-game snapshots + leaderboard in SQLite on a Fly Volume mounted at `/data`. No persistence for active rooms.
- **Region:** `sin` (Singapore).
