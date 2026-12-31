# Korapsyon

One-person project. Keep the process light.

- **No staging.** Changes go straight to production once the checks pass. Do not add or suggest a staging server, branch or site.
- The website deploys to Vercel on push to `main`. The game server deploys to Cloudflare with `pnpm party:deploy`. Steps and checks: `deployment-setup.md`.
- The server owns all game state. Design: `docs/realtime-architecture.md`.
- Hosted PartyKit shut down in October 2026. Never use `partykit deploy`.
- Local ports: 5373 or 5273 for the website, 2073 for the game server. Never 5173, which another project uses.
