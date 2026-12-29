# Deployment Setup — PartyKit + Vercel

The SvelteKit frontend ships to **Vercel**; the authoritative realtime game
server runs on **PartyKit** (Cloudflare's edge). Staging-first: validate on a
`korapsyon-staging` PartyKit deployment against the staging Vercel frontend,
then promote to `korapsyon` + production.

> **Why not Fly.io?** We hit repeated friction and finally a Fly org machine-count
> limit, and re-evaluated. PartyKit is a better fit for "rooms of connected
> players." The full rationale and options comparison are in
> [partykit-migration.md](./partykit-migration.md).

> **Code port: done.** The old Fly `server/` has been ported to `party/` (room id
> in the connect URL, Origin check in `onBeforeConnect`, `PartySocket` client) and
> **deleted**. Typechecks pass and the staging server is deployed; what remains is
> the end-to-end smoke test + Vercel wiring below. Details in
> [partykit-migration.md](./partykit-migration.md).

---

## What goes where

```
korapsyon/                        ← repo root, deployed to Vercel as a SvelteKit app
├── shared/                       ← protocol + game types (imported by both)
│   ├── protocol.ts               ← incl. generateRoomCode (moved here for client-side codes)
│   └── game.ts
├── src/                          ← SvelteKit frontend (Vercel)
│   └── lib/services/
│       └── ws-client.svelte.ts   ← uses PartySocket, room code in the URL
├── static/                       ← (Vercel)
├── party/                        ← PartyKit server (deployed to PartyKit, NOT Vercel)
│   ├── server.ts                 ← Server class: onBeforeConnect/onConnect/onMessage/onClose
│   ├── room.ts                   ← Room: participants, reclaim tokens, admin, broadcast
│   ├── game-engine.ts            ← authoritative GameState mutators
│   └── game-commands.ts          ← admin/player command handlers
├── partykit.json                 ← PartyKit config (name, main, vars)
├── .partykit/                    ← local dev storage (gitignored — never commit)
└── package.json                  ← frontend deps (SvelteKit, partysocket) + partykit dev dep
```

- The **same git repo** holds both. Vercel builds the SvelteKit app at the repo root and ignores `party/`. PartyKit deploys only `party/` (per `partykit.json`'s `main`).
- Both import from `shared/` (repo root, so neither side owns it): the frontend via the `$shared` alias, the server via `../shared`. One source of truth for the protocol.
- One **party instance = one game room**. PartyKit creates/routes them by room id automatically — there is no `RoomRegistry` and no Dockerfile.
- `.partykit/` is created by `partykit dev` (local Durable Object storage). It must be gitignored.

---

## Two-deployment pattern

| Deployment | Branch | URL (host) | Vercel target |
|---|---|---|---|
| `korapsyon-staging` | `staging` | `korapsyon-staging.rye0x.partykit.dev` | Vercel **Preview** (`staging.playkorapsyon.com`) |
| `korapsyon` | `main` | `korapsyon.rye0x.partykit.dev` | Vercel **Production** (`playkorapsyon.com`) |

The PartyKit account is `rye0x` (GitHub login), so every host is
`<deployment>.rye0x.partykit.dev`. Unlike Vercel, **PartyKit does not auto-deploy
per branch** — you run `pnpm party:deploy*` (locally or in CI) for each.

---

## 1. PartyKit setup

Deps (`partykit` dev dep + `partysocket`) are already in `package.json` — `pnpm install` covers them. Log in once:

```bash
npx partykit login         # GitHub OAuth (account: rye0x)
```

Convenience scripts are defined in `package.json`:

| Script | Runs |
|---|---|
| `pnpm party:dev` | `partykit dev` — local server on `http://127.0.0.1:1999` |
| `pnpm party:deploy:staging` | deploy as `korapsyon-staging` with `CORS_ORIGIN=https://staging.playkorapsyon.com` |
| `pnpm party:deploy` | deploy prod (`korapsyon`, vars from `partykit.json`) |

`--name` swaps the subdomain; `--var` overrides a `partykit.json` value for that
deploy. Point the frontend at the server via `.env` / Vercel (see §3).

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
  check the `Origin` header (the replacement for the old Fly server's check).
  Comma-separated allow-list, or `*`.
- **`localhost` / `127.0.0.1` (any port) is always allowed**, regardless of
  `CORS_ORIGIN`, so `pnpm party:dev` works against `pnpm dev` without env
  fiddling. A browser can't forge its `Origin`, so this only ever matches a real
  local dev page — production stays restricted to the configured origins.
- Secrets (none today) would go through `npx partykit secret put KEY` instead of `vars`.

---

## 3. Vercel — frontend env var

The client connects with `PartySocket`, which needs the **host** (no protocol).
Replaces the old `VITE_WS_URL`.

Vercel Dashboard → Project → Settings → Environment Variables:

| Key | Value | Environments |
|---|---|---|
| `VITE_PARTYKIT_HOST` | `korapsyon-staging.rye0x.partykit.dev` | **Preview** |
| `VITE_PARTYKIT_HOST` | `korapsyon.rye0x.partykit.dev` | **Production** |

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

- [x] `npx partykit login` done (account `rye0x`)
- [ ] Local smoke test: `pnpm party:dev` + `pnpm dev`, create/join a room. **Use two different browsers or an incognito window** — two tabs in the same browser share `localStorage` and the second reclaims the first's seat.
- [x] `pnpm party:deploy:staging` succeeds → `korapsyon-staging.rye0x.partykit.dev`
- [ ] `VITE_PARTYKIT_HOST=korapsyon-staging.rye0x.partykit.dev` added to Vercel **Preview**; redeploy `staging`
- [ ] End-to-end smoke test on `staging.playkorapsyon.com` with ≥4 devices (create room, full game)
- [ ] `CORS_ORIGIN` is already `https://staging.playkorapsyon.com` (set by `party:deploy:staging`)

### Promotion to production

- [ ] Merge `staging` → `main`
- [ ] `pnpm party:deploy` (prod; `partykit.json` carries name + `CORS_ORIGIN=https://playkorapsyon.com`)
- [ ] `VITE_PARTYKIT_HOST=korapsyon.rye0x.partykit.dev` added to Vercel **Production**; redeploy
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
