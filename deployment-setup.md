# Deployment Setup — Fly.io + Vercel

Staging-first deployment guide. We'll stand up the WebSocket server on Fly.io against your `staging` branch, validate end-to-end against Vercel preview deploys, and only then promote to production.

## What goes where

```
corruption-197/                   ← repo root, deployed to Vercel as a SvelteKit app
├── shared/                       ← protocol + game types (imported by both)
│   ├── protocol.ts
│   └── game.ts
├── src/                          ← SvelteKit frontend (Vercel)
├── static/                       ← (Vercel)
├── server/                       ← WebSocket server (Fly.io ONLY — Vercel ignores this folder)
│   ├── Dockerfile                ← Fly builds this
│   ├── fly.toml                  ← Fly config (region=sin, no volumes — stateless)
│   ├── package.json              ← server deps (ws, typescript)
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts              ← http + ws bootstrap, listens on :8080
│       ├── connection.ts         ← envelope dispatcher
│       ├── room.ts               ← Room + RoomRegistry
│       ├── game-engine.ts        ← authoritative GameState mutators
│       └── game-commands.ts      ← admin/player command handlers
└── package.json                  ← frontend deps (SvelteKit, etc.)
```

- The **same git repo** holds both the frontend and the server.
- Vercel only builds the SvelteKit project at the repo root; it never touches `server/`.
- Fly only deploys the server, but **builds from the repo root** — the Dockerfile (`server/Dockerfile`) does `COPY server/...` and `COPY shared`, so it needs both folders in the build context. Always run `flyctl` from the repo root; do **not** set a `server` working directory in the launcher.
- Both code paths import from `shared/` so the protocol stays in sync.

> **Prerequisite:** the `server/` and `shared/` folders must exist on whichever branch you point Fly at. They already exist on `feature/websockets` after the Phase 2 work. Merge to `staging` before launching the Fly app.

---

## Two-app pattern (recommended)

We run **two separate Fly apps** from the same repo:

| App name | Branch | URL | Vercel target |
|---|---|---|---|
| `korapsyon-staging` | `staging` | `korapsyon-staging.fly.dev` | Vercel **Preview** deploys |
| `korapsyon` | `main` | `korapsyon.fly.dev` | Vercel **Production** deploy |

Why two apps and not one: a single app means a staging deploy briefly takes your prod game server down while it restarts. Two apps lets you break staging at will.

Both apps share the same Fly config (region=sin, shared-cpu-1x, 256MB) — only the app name and CORS origin differ.

---

## Order of operations

```
1. Merge feature/websockets → staging
2. Stand up Fly app `korapsyon-staging` (this doc, §1–§3)
3. Configure Vercel Preview env var, smoke test from preview URL
4. Iterate on staging until happy
5. Merge staging → main
6. Stand up Fly app `korapsyon` (repeat §1–§3 with prod app name)
7. Configure Vercel Production env var, smoke test
8. (Optional) Custom subdomain (§4)
```

---

## 1. Fly.io launcher — STAGING

Run this from the `staging` branch.

| Field | Value | Notes |
|---|---|---|
| **App name** | `korapsyon-staging` | Becomes `korapsyon-staging.fly.dev`. |
| **Organization** | Personal | |
| **Branch** | `staging` | |
| **Region** | `sin` — Singapore | |
| **Internal port** | `8080` | Must match `EXPOSE 8080` in `server/Dockerfile`. |
| **CPU(s)** | `shared-cpu-1x` | |
| **Memory** | `256MB` | |
| **Database (Managed Postgres)** | **OFF** | Server is stateless. |
| **Working directory** | *(repo root — leave blank)* | The Dockerfile builds from the repo root (`COPY server/...` + `COPY shared`). Do **not** set this to `server`, or the build can't see `shared/`. |
| **Config path** | `server/fly.toml` | |
| **Dockerfile** | `server/Dockerfile` | Set explicitly so detection doesn't scan the wrong folder. |

### Environment variables for STAGING

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `CORS_ORIGIN` | `*` *(for first deploy)* → tighten to your Vercel preview origin once known |

- **Do NOT set `PORT`** — Fly maps it for you. The server listens on `8080`.
- Vercel preview URLs are unpredictable (e.g. `corruption-197-git-staging-rye0x.vercel.app`). Either:
  - Start with `CORS_ORIGIN=*` to unblock smoke testing, then tighten once you know the preview URL pattern; or
  - Use a comma-separated list, e.g. `https://corruption-197-git-staging-rye0x.vercel.app,https://corruption-197.vercel.app`.

### Bootstrap (CLI alternative — if you'd rather skip the web launcher)

Run everything from the **repo root** (NOT from `server/`), with `staging` checked out:

```bash
brew install flyctl
flyctl auth login

# Create the app without the build scanner (it scans the wrong folder otherwise):
flyctl apps create korapsyon-staging --org personal

# Deploy. The trailing `.` makes the build context the repo root, so the
# Dockerfile can COPY both server/ and shared/.
flyctl deploy --config server/fly.toml --app korapsyon-staging .
```

> If you prefer `flyctl launch`, still run it from the repo root and pass the Dockerfile explicitly:
> `flyctl launch --no-deploy --name korapsyon-staging --region sin --org personal --copy-config --dockerfile server/Dockerfile`

---

## 2. `server/fly.toml`

This file is committed to the repo, so we keep **one canonical config** and swap the `app` name when deploying to staging vs prod. The current file is set for production:

```toml
app = "korapsyon"
primary_region = "sin"

[build]
  # Resolved relative to where you run flyctl — i.e. the repo root.
  dockerfile = "server/Dockerfile"

[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = false
  auto_start_machines = true
  min_machines_running = 1   # no cold starts

[[vm]]
  size = "shared-cpu-1x"
  memory = "256mb"
```

When deploying to staging, override the app name on the CLI instead of editing the file. Run from the **repo root** with a trailing `.` so the build context is the repo root:

```bash
flyctl deploy --config server/fly.toml --app korapsyon-staging .
```

For prod:

```bash
flyctl deploy --config server/fly.toml --app korapsyon .
```

(Both apps need to exist in your Fly org first — that's what the launcher / `flyctl launch` step does.)

---

## 3. Vercel — Preview env var for staging

Vercel auto-deploys **every push to every branch** as a Preview deploy. We tell those previews where to find the staging WS server.

> **`VITE_WS_URL` lives on Vercel, never on Fly.** It's a `VITE_*` var baked into the *frontend* build, so it belongs wherever the frontend is built: Vercel (Preview/Production) and your local `.env`. The Fly app runs the *server*, which only reads `CORS_ORIGIN` and `NODE_ENV`.

### Add the env var

Vercel Dashboard → Project → Settings → Environment Variables → New:

| Key | Value | Environments |
|---|---|---|
| `VITE_WS_URL` | `wss://korapsyon-staging.fly.dev` | **Preview** only |
| `VITE_WS_URL` | `wss://korapsyon.fly.dev` | **Production** only |

You can also scope a Preview env var to a specific branch (`staging`) if you want only that branch's previews to hit staging, but defaulting all previews to staging is fine.

**Redeploy after adding** — Vercel bakes `VITE_*` vars at build time, so the existing deploy won't see the new value. Push any commit to `staging` (or click "Redeploy" in the dashboard).

### Local dev (in repo `.env`, not Vercel)

```
VITE_WS_URL=ws://localhost:8080
```

### Env vars to remove from Vercel (after the rollout settles)

These were used by the old WebRTC path. Delete them from the Vercel project once you're confident the new transport is working everywhere:

- `VITE_TURN_USERNAME`
- `VITE_TURN_CREDENTIAL`

---

## 4. Custom subdomain — `ws.<yourdomain>` (optional, do last)

Skip until everything works on `wss://korapsyon.fly.dev`. Then:

### a. Add DNS in Vercel

Vercel Dashboard → Domain → DNS Records → Add:

| Type | Name | Value |
|---|---|---|
| CNAME | `ws` | `korapsyon.fly.dev` |

(Optionally also `ws-staging` → `korapsyon-staging.fly.dev` if you want a stable staging hostname.)

### b. Issue cert in Fly

```bash
flyctl certs add ws.<yourdomain> --app korapsyon
```

Wait ~2 minutes for Let's Encrypt. Verify with:

```bash
flyctl certs show ws.<yourdomain> --app korapsyon
```

### c. Update Vercel env var

Change `VITE_WS_URL` (Production) to `wss://ws.<yourdomain>` and redeploy.

---

## 5. Checklist (in order)

### Staging rollout

- [ ] `shared/` and `server/` folders exist on the `staging` branch (merge `feature/websockets` → `staging`)
- [ ] `flyctl auth login` done locally
- [ ] Local smoke test: `cd server && npm run dev` + `pnpm dev` at root, two browser tabs join over `ws://localhost:8080`
- [ ] Fly launcher (or `flyctl launch`) creates app `korapsyon-staging` from §1
- [ ] First `flyctl deploy --app korapsyon-staging` succeeds; `wss://korapsyon-staging.fly.dev` accepts WS connections
  - Sanity check: `curl https://korapsyon-staging.fly.dev/health` should return `{"ok":true,"rooms":0}`
- [ ] `VITE_WS_URL=wss://korapsyon-staging.fly.dev` added to Vercel for **Preview** environment
- [ ] Push to `staging` → Vercel preview deploy picks up the env var
- [ ] End-to-end smoke test on the preview URL with ≥4 devices (create room, full game)
- [ ] Tighten `CORS_ORIGIN` on the staging Fly app to the preview origin you used

### Promotion to production

- [ ] Merge `staging` → `main`
- [ ] Fly launcher (or `flyctl launch`) creates app `korapsyon` from §1 (use **prod** values: `CORS_ORIGIN=https://<your-prod-vercel-domain>`)
- [ ] `flyctl deploy --app korapsyon` succeeds
- [ ] `VITE_WS_URL=wss://korapsyon.fly.dev` added to Vercel for **Production** environment
- [ ] Vercel production redeployed
- [ ] End-to-end smoke test on production URLs

### Cleanup

- [ ] `VITE_TURN_USERNAME` and `VITE_TURN_CREDENTIAL` removed from Vercel
- [ ] (Optional) CNAME `ws → korapsyon.fly.dev` added in Vercel DNS
- [ ] (Optional) `flyctl certs add ws.<yourdomain>` issued and verified
- [ ] (Optional) `VITE_WS_URL` updated to `wss://ws.<yourdomain>`; Vercel redeployed

---

## What does NOT change

- Vercel project, build command, framework preset, `adapter-vercel`
- Domain registrar (still Vercel)
- SvelteKit routes, components, PWA, service worker
- The fact that Vercel does not see or build the `server/` folder

---

## Troubleshooting

**`flyctl deploy` fails on `COPY shared`** — the Dockerfile expects build context = repo root. Run `flyctl deploy --config server/fly.toml` from the **repo root**, not from inside `server/`.

**WS connects but immediately closes with 403** — `CORS_ORIGIN` doesn't match the browser's `Origin` header. Check the server logs (`flyctl logs --app korapsyon-staging`), they print the rejecting origin. Set `CORS_ORIGIN=*` temporarily to unblock, then narrow down.

**Frontend says "VITE_WS_URL is not set"** —
- *Locally:* add `VITE_WS_URL=ws://localhost:8080` to the repo-root `.env` and restart `pnpm dev` (Vite reads `.env` only at startup).
- *On a Vercel deploy:* the env var was added but the deploy wasn't rebuilt. Trigger a Vercel redeploy (push any commit or click "Redeploy" in the dashboard).

**`flyctl launch` says "Could not find a Dockerfile, nor detect a runtime or framework"** — you ran it from inside `server/` (or with `Working directory: server`). The Dockerfile builds from the repo root. Run flyctl from the repo root and pass `--dockerfile server/Dockerfile`, or skip the scanner with `flyctl apps create` + `flyctl deploy --config server/fly.toml --app <name> .`.

**Game logic acts old-school (host-authored)** — make sure `feature/websockets` (or the merged result) is actually on the deployed branch. Check `git log --oneline staging` for the Phase 2 commits.
