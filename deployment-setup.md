# Deployment setup: Cloudflare + Vercel

The website runs on **Vercel**. The game server in `party/` runs on **Cloudflare
Workers with Durable Objects**, one object per room. The reasons are in
[docs/realtime-architecture.md](./docs/realtime-architecture.md).

**There is no staging.** This is a one-person project, so changes go straight to
production once the checks below pass. Do not add a staging Worker, branch or site.

| Part | Where | How it deploys |
|---|---|---|
| Website | Vercel, `playkorapsyon.com` | Automatically, on push to `main` |
| Game server | Cloudflare Worker `korapsyon` | `pnpm party:deploy`, run by hand |

## Local development

```bash
pnpm install
pnpm party:dev   # game server on http://127.0.0.1:2073
pnpm dev         # website
```

The website finds the local server by itself. Set `VITE_REALTIME_HOST` in `.env` only
to use a different server.

Two tabs in one browser share the same seat. Add `?seat=2` to the URL, or use a
private window, to test a second player.

## Deploy

1. Run the checks below.
2. If `party/` or `shared/` changed, run `pnpm party:deploy`. It needs
   `npx wrangler login` once. Avoid deploying while a game is running.
3. Merge to `main`. Vercel deploys the website.
4. Create a room on `playkorapsyon.com` to confirm it connects.

The production server address is `PRODUCTION_HOST` in
`src/lib/services/ws-client.svelte.ts`. Vercel needs no variables for it.

## Settings

`wrangler.jsonc` holds the Worker's name, Durable Object binding and variables.

- `CORS_ORIGIN` is a comma-separated list of websites allowed to connect. Localhost is
  always allowed.
- The binding must stay named `Main`. It is part of the connection URL,
  `/parties/main/<room code>`.

## Checks

```bash
pnpm party:check                 # server types
pnpm check                       # website types
pnpm test:e2e                    # browser tests, starts both servers
node e2e/realtime-round.mjs      # 13-player round, needs pnpm party:dev running
```

## Troubleshooting

- **Connection refused with 403:** the site's address is missing from `CORS_ORIGIN`.
- **Room not found:** nobody has created a room with that code, or it was closed.
- **Live logs:** `npx wrangler tail`.
- **Undo a bad deploy:** `npx wrangler rollback`.
