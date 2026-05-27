# Korapsyon

A web app for **Korapsyon**, a social deduction game for 13 to 16 players set in a fictional Philippine government. Some players are good politicians trying to fund public projects. Others are corrupt politicians quietly stealing while looking honest. Roles are hidden, talk is open, and the truth has to be reasoned out from receipts.

The app runs the full table flow on each player's phone: lobby and room codes, role reveal, year-by-year hidden and public phases, trackers, project voting, night actions, the jail system, and the COA audit inbox.

## Tech Stack

- **[SvelteKit](https://svelte.dev/docs/kit)** with Svelte 5
- **[Tailwind CSS v4](https://tailwindcss.com/)** with `bits-ui` and `tailwind-variants` for components
- **[PartyKit](https://www.partykit.io/)** runs the authoritative realtime game server (one party = one game room, on Cloudflare's edge); the frontend connects over WebSockets with **[partysocket](https://www.npmjs.com/package/partysocket)**
- **[QRCode](https://www.npmjs.com/package/qrcode)** for join links
- **[VitePress](https://vitepress.dev/)** for the rules and moderator docs (in `docs/`)
- **[Vercel](https://vercel.com/)** hosts the SvelteKit frontend; **PartyKit** hosts the server

> The game is **server-authoritative**: all state (roles, trackers, voting,
> jail, COA audits) lives and mutates on the PartyKit server in `party/`, not in
> any player's browser. Clients send commands and render what the server
> broadcasts back. (This replaced an earlier peer-to-peer/WebRTC prototype.)

## Developing

Install dependencies with `pnpm install`, then start a dev server:

```sh
pnpm dev

# or start the server and open the app in a new browser tab
pnpm dev -- --open
```

## Building

Create a production build:

```sh
pnpm build
```

Preview the production build with `pnpm preview`.

## Realtime server (PartyKit)

The game server lives in `party/` and is deployed separately from the frontend.
For local development run it alongside the SvelteKit dev server:

```sh
pnpm party:dev    # PartyKit server on http://127.0.0.1:1999
pnpm dev          # SvelteKit frontend on http://localhost:5173
```

Point the frontend at the server with a repo-root `.env`:

```
VITE_PARTYKIT_HOST=127.0.0.1:1999
```

Deploy the server (requires `npx partykit login` once):

```sh
pnpm party:deploy:staging   # → korapsyon-staging.<user>.partykit.dev
pnpm party:deploy           # production → korapsyon.<user>.partykit.dev
```

The Vercel frontend then points at the deployed host via the `VITE_PARTYKIT_HOST`
environment variable (Preview → staging host, Production → prod host). Full
deploy walkthrough: **[deployment-setup.md](deployment-setup.md)**. Background on
why PartyKit: **[partykit-migration.md](partykit-migration.md)**.

> Local testing tip: two tabs in the *same* browser share `localStorage`, so the
> second one reclaims the first's seat (correct for real play — one device, one
> seat). Test create/join with **two different browsers or an incognito window**.

## Testing

```sh
pnpm test         # unit tests (Vitest)
pnpm test:e2e     # end-to-end tests (Playwright)
pnpm check        # type check with svelte-check
pnpm lint         # prettier + eslint
```

## Docs Site

The how-to-play and moderator reference live in `docs/` as a VitePress site. From `docs/`:

```sh
pnpm dev          # serve docs locally
pnpm build        # build static docs site
```

The entry point for players is [`docs/index.md`](docs/index.md).

## Project Structure

- `src/routes/` — SvelteKit pages: lobby, room, play, characters, about
- `src/lib/` — components, stores, and the `partysocket` transport client (`src/lib/services/ws-client.svelte.ts`)
- `shared/` — wire protocol (`protocol.ts`) + game domain types (`game.ts`), imported by **both** the frontend (`$shared`) and the PartyKit server. Lives at the repo root so it has no single owner.
- `party/` — the authoritative PartyKit server: `server.ts` (connection + dispatch), `room.ts` (room/participants/reclaim), `game-engine.ts` + `game-commands.ts` (game logic)
- `partykit.json` — PartyKit deploy config
- `static/` — static assets (sounds, icons, manifest, robots.txt)
- `docs/` — VitePress rules and moderator reference
- `e2e/` — Playwright end-to-end tests
