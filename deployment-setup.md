# Deployment Setup — PartyKit + Vercel

The SvelteKit frontend ships to **Vercel**; the authoritative realtime game
server runs on **PartyKit** (Cloudflare's edge). Staging-first: validate on a
`korapsyon-staging` PartyKit deployment against the staging Vercel frontend,
then promote to `korapsyon` + production.

> **Why not Fly.io?** We hit repeated friction and finally a Fly org machine-count
> limit, and re-evaluated. PartyKit is a better fit for "rooms of connected
> players." The full rationale and options comparison are in
> [partykit-migration.md](./partykit-migration.md).

> **Code port: done.** The `server/` code has been ported to `party/` (room id
> in the connect URL, Origin check in `onBeforeConnect`, `PartySocket` client).
> Typechecks pass; what remains is the local smoke test + deploy below. Details
> in [partykit-migration.md](./partykit-migration.md). The old `server/` (Fly)
> is left intact until the PartyKit path is validated live.

---

## What goes where

```
corruption-197/                   ← repo root, deployed to Vercel as a SvelteKit app
├── shared/                       ← protocol + game types (imported by both)
│   ├── protocol.ts               ← incl. generateRoomCode (moved here for client-side codes)
│   └── game.ts
├── src/                          ← SvelteKit frontend (Vercel)
│   └── lib/services/
│       └── ws-client.svelte.ts   ← uses PartySocket, room code in the URL
├── static/                       ← (Vercel)
├── party/                        ← PartyKit server (deployed to PartyKit, NOT Vercel)
│   ├── server.ts                 ← Server class: onBeforeConnect/onConnect/onMessage/onClose
│   ├── game-engine.ts            ← authoritative GameState mutators
│   └── game-commands.ts          ← admin/player command handlers
├── partykit.json                 ← PartyKit config (name, main, vars)
└── package.json                  ← frontend deps (SvelteKit, partysocket) + partykit dev dep
```

- The **same git repo** holds both. Vercel builds the SvelteKit app at the repo root and ignores `party/`. PartyKit deploys only `party/` (per `partykit.json`'s `main`).
- Both import from `shared/`, so the protocol stays in sync.
- One **party instance = one game room**. PartyKit creates/routes them by room id automatically — there is no `RoomRegistry` and no Dockerfile.

---

## Two-deployment pattern

| Deployment | Branch | URL (host) | Vercel target |
|---|---|---|---|
| `korapsyon-staging` | `staging` | `korapsyon-staging.<user>.partykit.dev` | Vercel **Preview** (`staging.playkorapsyon.com`) |
| `korapsyon` | `main` | `korapsyon.<user>.partykit.dev` | Vercel **Production** (`playkorapsyon.com`) |

`<user>` is your GitHub username on PartyKit (e.g. `rye0x`). Unlike Vercel,
**PartyKit does not auto-deploy per branch** — you run `partykit deploy` (locally
or in CI) for each.

---

## 1. PartyKit setup

```bash
# from the repo root
npm i -D partykit
npm i partysocket          # client-side, used by ws-client.svelte.ts
npx partykit login         # GitHub OAuth
```

### Local dev

```bash
npx partykit dev           # serves on http://127.0.0.1:1999
```

Point the frontend at it via `.env` (see §3).

### Deploy

```bash
# STAGING — override name + CORS origin
npx partykit deploy --name korapsyon-staging \
  --var CORS_ORIGIN=https://staging.playkorapsyon.com

# PROD — uses the name + vars from partykit.json
npx partykit deploy
```

`--name` swaps the subdomain; `--var` overrides a value from `partykit.json` for
that deploy.

---

## 2. `partykit.json`

Canonical config (set for **production**; staging overrides via CLI flags above):

```json
{
  "$schema": "https://www.partykit.io/schema.json",
  "name": "korapsyon",
  "main": "party/server.ts",
  "compatibilityDate": "2025-05-01",
  "vars": {
    "CORS_ORIGIN": "https://playkorapsyon.com"
  }
}
```

- `CORS_ORIGIN` is read in the server's static `onBeforeConnect(request)` to
  check the `Origin` header (the replacement for `server/src/index.ts`'s check).
  Use `*` for the very first smoke test, then tighten.
- Secrets (none today) would go through `npx partykit secret put KEY` instead of `vars`.

---

## 3. Vercel — frontend env var

The client connects with `PartySocket`, which needs the **host** (no protocol).
Replaces the old `VITE_WS_URL`.

Vercel Dashboard → Project → Settings → Environment Variables:

| Key | Value | Environments |
|---|---|---|
| `VITE_PARTYKIT_HOST` | `korapsyon-staging.<user>.partykit.dev` | **Preview** |
| `VITE_PARTYKIT_HOST` | `korapsyon.<user>.partykit.dev` | **Production** |

`VITE_*` is baked at build time → **redeploy after changing** (push to the branch
or click Redeploy).

### Local dev (repo `.env`, not Vercel)

```
VITE_PARTYKIT_HOST=127.0.0.1:1999
```

### Cleanup after cutover

- Remove `VITE_WS_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` from Vercel.
- Delete `server/`, `server/fly.toml`, `server/Dockerfile` from the repo.

---

## 4. Custom domain — `ws.playkorapsyon.com` (optional, do last)

PartyKit supports custom domains via Cloudflare. Skip until everything works on
the `*.partykit.dev` host. Then follow PartyKit's custom-domain docs to attach
`ws.playkorapsyon.com` to the `korapsyon` deployment, add the DNS record in Vercel
(`playkorapsyon.com` → DNS), and set Production `VITE_PARTYKIT_HOST=ws.playkorapsyon.com`.

---

## 5. Checklist

### Code port (done — see partykit-migration.md)

- [x] `generateRoomCode` moved to `shared/protocol.ts`
- [x] `party/server.ts` + `party/room.ts` + `party/game-engine.ts` + `party/game-commands.ts` written
- [x] `partykit.json` added
- [x] `ws-client.svelte.ts` switched to `PartySocket`, code generated client-side
- [x] `partysocket` + `partykit` deps added (typecheck: `pnpm run check` + `tsc` over `party/` both clean)

### Staging rollout

- [ ] `npx partykit login` done
- [ ] Local smoke test: `npx partykit dev` + `pnpm dev`, two tabs create/join a room over `127.0.0.1:1999`
- [ ] `npx partykit deploy --name korapsyon-staging --var CORS_ORIGIN=https://staging.playkorapsyon.com` succeeds
- [ ] `VITE_PARTYKIT_HOST=korapsyon-staging.<user>.partykit.dev` added to Vercel **Preview**; redeploy `staging`
- [ ] End-to-end smoke test on `staging.playkorapsyon.com` with ≥4 devices (create room, full game)
- [ ] Tighten `CORS_ORIGIN` to `https://staging.playkorapsyon.com` if it was `*`

### Promotion to production

- [ ] Merge `staging` → `main`
- [ ] `npx partykit deploy` (prod; `partykit.json` carries name + `CORS_ORIGIN=https://playkorapsyon.com`)
- [ ] `VITE_PARTYKIT_HOST=korapsyon.<user>.partykit.dev` added to Vercel **Production**; redeploy
- [ ] End-to-end smoke test on `playkorapsyon.com`

### Cleanup

- [ ] `VITE_WS_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` removed from Vercel
- [x] `server/` (Fly Node server, incl. `fly.toml` + `Dockerfile`) deleted from repo — fully replaced by `party/`
- [ ] (Optional) custom domain `ws.playkorapsyon.com` attached; `VITE_PARTYKIT_HOST` updated; Vercel redeployed

---

## What does NOT change

- Vercel project, build command, framework preset, `adapter-vercel`
- Domain registrar (still Vercel); `staging.playkorapsyon.com` / `playkorapsyon.com`
- SvelteKit routes, components, PWA, service worker
- The `ServerEnvelope` / `ClientEnvelope` / `PeerMessage` wire shapes and `peer-message-router` — only the *transport* (PartySocket vs raw WS) changes
- The game logic itself (`game-engine`, `game-commands`) — ported nearly verbatim

---

## Troubleshooting

**WS connection rejected (Origin)** — `CORS_ORIGIN` doesn't match the browser's
`Origin`. Check `npx partykit tail --name <deployment>` logs; set `CORS_ORIGIN=*`
temporarily, then narrow.

**Frontend says "VITE_PARTYKIT_HOST is not set"** — locally, add it to `.env` and
restart `pnpm dev`; on Vercel, the var was added but not rebuilt → redeploy.

**`join` to a valid-looking code returns ROOM_NOT_FOUND** — expected if no one ran
`create-room` for that code yet. Connecting instantiates an empty party; the
server only treats it as a real room once `create-room` set the `created` flag
(see decision 2 in the migration doc).

**Room state lost after idle** — Durable Objects hibernate when idle; this matches
the old idle-eviction behaviour. Only *active* rooms must survive; see decision 3
in the migration doc for the hibernation/persistence approach.

**Game logic acts old-school (host-authored)** — make sure the ported `party/`
server is the one deployed, not a stale build. Check `npx partykit tail`.
