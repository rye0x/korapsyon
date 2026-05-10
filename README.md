# Korapsyon

A web app for **Korapsyon**, a social deduction game for 13 to 16 players set in a fictional Philippine government. Some players are good politicians trying to fund public projects. Others are corrupt politicians quietly stealing while looking honest. Roles are hidden, talk is open, and the truth has to be reasoned out from receipts.

The app runs the full table flow on each player's phone: lobby and room codes, role reveal, year-by-year hidden and public phases, trackers, project voting, night actions, the jail system, and the COA audit inbox.

## Tech Stack

- **[SvelteKit](https://svelte.dev/docs/kit)** with Svelte 5
- **[Tailwind CSS v4](https://tailwindcss.com/)** with `bits-ui` and `tailwind-variants` for components
- **[PeerJS](https://peerjs.com/)** for peer-to-peer room connections
- **[QRCode](https://www.npmjs.com/package/qrcode)** for join links
- **[VitePress](https://vitepress.dev/)** for the rules and moderator docs (in `docs/`)
- **[Vercel](https://vercel.com/)** as the deploy target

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
- `src/lib/` — game logic, components, and shared utilities
- `static/` — static assets (sounds, robots.txt)
- `docs/` — VitePress rules and moderator reference
- `e2e/` — Playwright end-to-end tests
