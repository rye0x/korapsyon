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

Folder-only breakdown of the repo (config files at the root — `package.json`,
`svelte.config.js`, `vite.config.ts`, `partykit.json`, `tsconfig.json`, etc. —
are omitted for clarity):

```
corruption-197/
├── party/                      # PartyKit realtime server (deployed to PartyKit, NOT Vercel)
├── shared/                     # wire protocol + game types — imported by BOTH frontend & server
├── src/                        # SvelteKit frontend (deployed to Vercel)
│   ├── lib/
│   │   ├── assets/             # game artwork
│   │   │   ├── bigproject/     #   large project card art
│   │   │   ├── character/      #   role / character art
│   │   │   ├── mainproject/    #   main project art
│   │   │   └── smallproject/   #   small project card art
│   │   ├── components/         # Svelte UI components
│   │   │   ├── spectator/      #   spectator-view screens
│   │   │   └── ui/             #   shadcn-style primitives (bits-ui)
│   │   │       ├── alert-dialog/
│   │   │       ├── button/
│   │   │       ├── card/
│   │   │       ├── dialog/
│   │   │       ├── popover/
│   │   │       ├── select/
│   │   │       ├── separator/
│   │   │       ├── sonner/
│   │   │       ├── table/
│   │   │       └── tabs/
│   │   ├── services/           # transport client (PartySocket) + message router
│   │   ├── stores/             # Svelte 5 runes state (room store, etc.)
│   │   └── types/              # client-side TypeScript types
│   └── routes/                 # SvelteKit file-based routing (pages)
│       ├── about/              #   credits
│       ├── characters/         #   role / character reference
│       ├── play/               #   lobby — create or join a room
│       ├── projects/           #   project-card reference
│       └── room/
│           └── [code]/         #   the live game room (dynamic, by room code)
├── static/                     # assets served as-is
│   └── sounds/                 #   sound effects
├── docs/                       # VitePress rules & moderator reference
│   ├── .vitepress/             #   VitePress config + theme
│   ├── guide/                  #   how-to-play guide
│   ├── mechanics/              #   detailed game mechanics
│   └── public/                 #   docs static assets
└── e2e/                        # Playwright end-to-end tests
```

Key roles:

- **`party/`** — authoritative game server: `server.ts` (connection + envelope dispatch), `room.ts` (participants / reclaim / broadcast), `game-engine.ts` + `game-commands.ts` (game logic).
- **`shared/`** — single source of truth for the protocol (`protocol.ts`) and game domain (`game.ts`); the frontend imports it via `$shared`, the server via `../shared`.
- **`src/lib/services/`** — `ws-client.svelte.ts` (PartySocket transport) and `peer-message-router.ts`.
- **`src/routes/room/[code]/`** — where an actual game is played.
