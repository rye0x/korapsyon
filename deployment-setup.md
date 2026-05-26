# Deployment Setup — Fly.io + Vercel

Step-by-step values to enter and changes to make when wiring up the WebSocket server on Fly.io and reconfiguring the SvelteKit frontend on Vercel.

## What goes where

```
corruption-197/                   ← repo root, deployed to Vercel as a SvelteKit app
├── shared/                       ← protocol types (imported by both frontend and server)
│   └── protocol.ts
├── src/                          ← SvelteKit frontend (Vercel)
├── static/                       ← (Vercel)
├── server/                       ← WebSocket server (Fly.io ONLY — Vercel ignores this folder)
│   ├── Dockerfile                ← Fly builds this
│   ├── fly.toml                  ← Fly config (region=sin, mount=/data, etc.)
│   ├── package.json              ← server deps (ws, better-sqlite3, typescript)
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts              ← http + ws bootstrap, listens on :8080
│       ├── room.ts               ← Room + RoomRegistry
│       └── envelope.ts           ← control protocol
└── package.json                  ← frontend deps (SvelteKit, etc.)
```

- The **same git repo** holds both the frontend and the server.
- Vercel only builds the SvelteKit project at the repo root; it never touches `server/`.
- Fly only builds `server/` (we set `Working directory: server` in the launcher).
- Both code paths import from `shared/` so the protocol stays in sync.

> **Prerequisite:** the `server/` subfolder (containing `Dockerfile`, `package.json`, `tsconfig.json`, `fly.toml`, and `src/index.ts`) must exist on the branch you point Fly at. This subfolder is the **entire WebSocket server**, completely separate from the SvelteKit frontend at the repo root. Vercel ignores it; Fly only builds it. Don't deploy before that code is in the repo.

---

## 1. Fly.io launcher — field-by-field

| Field | Value | Notes |
|---|---|---|
| **App name** | `korapsyon` | Becomes `korapsyon.fly.dev` — your initial WS endpoint. |
| **Organization** | Personal | |
| **Branch** | `feature/websockets` (during dev) → `main` (after merge) | The `server/` folder must exist on this branch. |
| **Region** | `sin` — Singapore | |
| **Internal port** | `8080` | Must match `EXPOSE 8080` in `server/Dockerfile` and the server's `listen(8080)`. |
| **CPU(s)** | `shared-cpu-1x` | |
| **Memory** | `256MB` | |
| **Database (Managed Postgres)** | **OFF** | Plan uses SQLite on a Fly Volume — do NOT enable Managed Postgres. |
| **Working directory** | `server` | Repo root is the SvelteKit frontend; Fly should only build the `server/` subfolder. |
| **Config path** | `server/fly.toml` | |

### Environment variables to add in the launcher

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DB_PATH` | `/data/corruption.db` |
| `CORS_ORIGIN` | `https://<your-vercel-production-domain>` |

- **Do NOT set `PORT`** — Fly maps the internal port for you. The server just listens on `8080`.
- `DB_PATH` points at the Fly Volume mount (`/data`).
- `CORS_ORIGIN` is used by the server to reject WS upgrades from origins other than your site. Without it, anyone can open a socket to your game server.

### Create the Fly Volume (one-time, before first deploy)

The launcher does **not** create volumes. Run this in your terminal:

```bash
flyctl volumes create corruption_data --region sin --size 1 --app korapsyon
```

The volume name (`corruption_data`) must match `[mounts].source` in `server/fly.toml`.

---

## 2. `server/fly.toml`

`flyctl launch` generates this — edit it to look like:

```toml
app = "korapsyon"
primary_region = "sin"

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
  destination = "/data"
```

Then deploy:

```bash
cd server
flyctl deploy
```

---

## 3. Vercel — what to change

### Add environment variable

Vercel Dashboard → Project → Settings → Environment Variables → New:

| Key | Value | Environments |
|---|---|---|
| `VITE_WS_URL` | `wss://korapsyon.fly.dev` | Production + Preview |

**Redeploy after adding** — Vercel bakes `VITE_*` vars at build time, so the existing deploy won't see the new value.

### Local dev (in repo `.env`, not Vercel)

```
VITE_WS_URL=ws://localhost:8080
```

### Env vars to remove from Vercel (after Phase 1 lands)

These were used by the old WebRTC path. Once `peerjs` is removed from the frontend they're dead weight — delete them from the Vercel project:

- `VITE_TURN_USERNAME`
- `VITE_TURN_CREDENTIAL`

(The cutover is hard, not gradual — there is no dual-transport flag. Phase 1 of the migration deletes `peer.svelte.ts` and the `peerjs` dependency outright.)

---

## 4. Custom subdomain — `ws.<yourdomain>` (optional, do last)

Skip until everything works on `wss://korapsyon.fly.dev`. Then:

### a. Add DNS in Vercel

Vercel Dashboard → Domain → DNS Records → Add:

| Type | Name | Value |
|---|---|---|
| CNAME | `ws` | `korapsyon.fly.dev` |

### b. Issue cert in Fly

```bash
flyctl certs add ws.<yourdomain> --app korapsyon
```

Wait ~2 minutes for Let's Encrypt to issue. Check status with:

```bash
flyctl certs show ws.<yourdomain> --app korapsyon
```

### c. Update Vercel env var

Change `VITE_WS_URL` to `wss://ws.<yourdomain>` (Production + Preview) and redeploy Vercel.

---

## 5. Checklist (in order)

- [ ] `shared/` folder created at repo root with `protocol.ts`
- [ ] `server/` folder built and committed to `feature/websockets` (contains its own `package.json`, `tsconfig.json`, `Dockerfile`, `fly.toml`, `src/`)
- [ ] Frontend swapped from `peer.svelte.ts` → `ws-client.svelte.ts`; `peerjs` removed from root `package.json`
- [ ] Local smoke test: `cd server && pnpm dev` + `pnpm dev` at root, two browser tabs join a room over `ws://localhost:8080`
- [ ] `flyctl auth login` done locally
- [ ] `flyctl volumes create corruption_data --region sin --size 1 --app korapsyon`
- [ ] Launcher form filled in with the values in §1
- [ ] First `flyctl deploy` succeeds; `wss://korapsyon.fly.dev` accepts WS connections
- [ ] `VITE_WS_URL=wss://korapsyon.fly.dev` added to Vercel (Prod + Preview)
- [ ] Vercel redeployed
- [ ] End-to-end smoke test from production URLs with ≥4 devices
- [ ] Phase 2 from `plan.md` complete (server-authoritative game logic, leaderboard persistence)
- [ ] `VITE_TURN_USERNAME` and `VITE_TURN_CREDENTIAL` removed from Vercel
- [ ] CNAME `ws → korapsyon.fly.dev` added in Vercel DNS
- [ ] `flyctl certs add ws.<yourdomain>` issued and verified
- [ ] `VITE_WS_URL` updated to `wss://ws.<yourdomain>`; Vercel redeployed

---

## What does NOT change

- Vercel project, build command, framework preset, `adapter-vercel`
- Domain registrar (still Vercel)
- SvelteKit routes, components, PWA, service worker
- `package.json` deps (until step 7 of `plan.md`)
