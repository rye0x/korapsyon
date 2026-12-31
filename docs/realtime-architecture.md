# Realtime architecture

**Status:** approved on 2026-12-31. Stage 1 is built and tested locally, not deployed. Stage 2 has not started.
**Date:** 2026-12-31

## Summary

- **Hosted PartyKit is gone.** Deploys stopped on 16 October 2026 and the platform shut down on 23 October 2026 ([announcement](https://blog.partykit.io/posts/hosted-platform-shutdown), [migration guide](https://docs.partykit.io/guides/migrate-to-partyserver)). Moving is required, and production multiplayer is probably down until we do.
- **Host:** Cloudflare Workers with Durable Objects, using the `partyserver` library. The free plan should cover 20 games at once. The website stays on Vercel.
- **Sync:** the server owns all state. After every change, it sends each person a complete view of what that person may see. Clients display it and never build their own version.
- **Rollout:** two stages. Stage 1 ports the current server to restore online play. Stage 2 replaces the sync model.

## Requirements

| Requirement | Source |
|---|---|
| 4 to 20 games at once | Nathan |
| Cold start of up to a few seconds is fine | Nathan |
| Hosting: recommend one | Nathan |
| 13 to 16 players, 1 moderator and at most 1 spectator per room, so up to 18 connections | `shared/game.ts`, `party/server.ts` |
| Game rules do not change | Brief |
| `gameStore` and `roomStore` stay stable for the UI branch | Brief |

At the peak, that is 20 rooms and 360 connections.

## Hosting options

Effort is relative: small means mostly plumbing, large means rewriting how the game logic runs.

| Option | Cost | Limits that matter here | Effort |
|---|---|---|---|
| **Cloudflare Durable Objects + `partyserver`** | Free, or from $5/month | Free plan per day: 100,000 requests, 13,000 GB-s, 100,000 rows written ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)) | Small |
| Cloudflare Durable Objects, no library | Same | Same. We would write our own routing and connection handling | Small to medium |
| Node `ws` on Render | Free, or from [$7/month](https://render.com/hosting/nodejs) | Free tier sleeps after 15 minutes and takes [about a minute](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts) to wake, which is over our limit | Medium |
| Node `ws` on Railway | [$5/month](https://docs.railway.com/pricing/plans) minimum on Hobby | One process holds every room, so a restart interrupts all games. Needs added storage | Medium |
| Node `ws` on Koyeb | One free instance | [0.1 vCPU, no volumes, sleeps after 1 hour](https://www.koyeb.com/docs/reference/instances). Wakes in 1 to 5 seconds | Medium |
| Vercel Functions | Function usage, plus Redis | [WebSockets now work](https://vercel.com/docs/functions/websockets), but players in one room can land on different instances and connections close at the function time limit | Large |
| Supabase Realtime | Free, or a paid plan | Free tier allows [200 connections](https://supabase.com/docs/guides/realtime/pricing) and pauses after a week of low activity | Large |
| Ably | Free tier available | Ably's pages list either 200 or 500 free connections. No place to run the game logic | Large |
| Pusher | Free, then [$49/month](https://pusher.com/channels/pricing/) | 100 free connections, about 5 full rooms. No place to run the game logic | Large |
| Liveblocks | Free, then [$30/month](https://liveblocks.io/pricing) | 500 rooms a month on free. Built for shared documents, not secret roles | Large |

The older note in `partykit-migration.md` that Vercel cannot hold WebSockets is out of date. Vercel is still a poor fit, because each room needs a single owner.

## Recommendation

Use Cloudflare Durable Objects through `partyserver`.

- **It matches the game.** One Durable Object is one room. It processes that room's messages in one place and has its own storage.
- **It is the smallest move.** PartyKit ran on the same technology, and PartyKit names `partyserver` as its successor. The `partysocket` client stays.
- **It fits the free plan**, provided idle rooms hibernate:

| Free daily limit | Estimate for 20 full games of 3 hours |
|---|---|
| 100,000 requests | About 7,000. Incoming messages count at 20 to 1 |
| 100,000 rows written | About 10,000, at 500 changes per game and one row each |
| 13,000 GB-s | Low with hibernation. Without it, only about 29 room-hours a day, and 20 games need 60 |

The 500 changes and 3 hours per game are my assumptions. We will measure a real game before launch.

**Trade-offs**

- If a free limit is reached, rooms can fail until 00:00 UTC. The fix is the $5 plan.
- `partyserver` is still version 0.x, so we pin an exact version.
- The server address will be `<name>.<account>.workers.dev`. Using `ws.playkorapsyon.com` would need extra DNS work, so it is not part of this plan.

## Problems found in the current code

The brief listed the sync problems. Reading the code turned up more:

| Problem | Where | Effect |
|---|---|---|
| Every role is sent to every player at game start | `handleStartGame`, `game-start` | Anyone can read all roles in browser dev tools |
| Each vote is sent to everyone with the voter's name | `submitVoteFor`, `vote-submitted` | Secret votes are readable |
| The full game state goes to any player who reconnects | `syncRejoiningPlayer` | Leaks roles, trackers and the log |
| A seat can be taken with only a participant ID, and IDs are sent to everyone | `isKnownParticipant` path, `addParticipant` | Any player can take over the moderator's seat |
| Clients can relay any message to other clients | `broadcast` and `send` envelopes | A player can fake game state on other phones |
| Undo changes browsers but not the server | `handleUndo` in the room page | The "undone" action comes back on the next update |
| Mid-game host transfer swaps roles in browsers but not on the server | `transferAdmin` in `room.svelte.ts` | The server still treats the new host as a player |
| A second tab closes the first, which then reconnects | `reclaim`, `ws-client.svelte.ts` | Two tabs can keep disconnecting each other |
| The server accepts any project card, not just the two offered | `selectProject` | A modified client can pick any project |

## State model

### One source of truth

Each room stores one document:

```ts
interface RoomDocument {
  schemaVersion: number;
  epoch: string;        // new for every created room, so reused codes never mix
  rev: number;          // +1 on every saved change
  gameRev: number;      // +1 only when the game itself changes
  projectRound: number; // +1 for every new project
  participants: SeatRecord[]; // includes each seat's private token
  adminId: string | null;
  game: GameState;
  publicKaban: number;  // last value announced to players
  inboxes: Record<string, PrivateInbox>; // moderator messages, COA reports
  undo: UndoEntry[];
  intro: { startedAt: number; endsAt: number } | null;
  recentCommands: Record<string, CommandResult[]>;
}
```

### Every change follows one path

1. Validate the message and the sender's permission.
2. Copy the document and run the command on the copy, using the existing `game-engine.ts` functions.
3. If it fails, discard the copy and tell the sender.
4. If it succeeds, increase `rev`, save the document, then send every connected person their view.

No handler chooses who gets told about a change. That choice caused the committee, role and phase bugs.

### Full snapshots, not patches

```ts
{ kind: 'snapshot', epoch, rev, serverNow, view, events }
```

- `view` is everything that person may see. The client replaces its state with it.
- `events` only trigger effects such as banners and toasts. Missing one never leaves the screen wrong.
- The client ignores a snapshot older than the one it has.
- Anything a person must not miss, such as a moderator message or an audit, lives in `view`.

A view should be a few kilobytes, and Cloudflare does not charge for outgoing messages. Patches would add complexity without a real benefit.

### Who sees what

One pure function, `viewFor(document, participantId)`, applies this table.

| Data | Moderator | Player | Spectator |
|---|---|---|---|
| Year, phase, President, jail status, winner | Yes | Yes | Yes |
| Roles | All | Own only | All |
| Public Spending and its target | Yes | Good Politicians only | Yes |
| Corruption Fund and its target | Yes | Corrupt Politicians only | Yes |
| Kaban ng Bayan | Live | Last announced value | Live |
| The two offered project cards | Yes | President only | Yes |
| Selected project and project step | Yes | Yes | Yes |
| Committee members | Yes | Members only | Yes |
| Who has voted | Yes | Yes | Yes |
| Vote choices | All, by name | Own vote, then totals without names | All, by name, once resolved |
| COA reports and silenced status | Yes | COA only | No |
| Game log, audits, steal amount | Yes | No | Game log only |
| Seat tokens | No | Own only, when joining | Own only, when joining |

This follows what today's screens show. The difference is that hidden data no longer reaches the browser. The spectator still sees all roles, as today.

## Connections and reconnects

- **Joining:** the server creates the participant ID and a private seat token. The browser stores both.
- **Rejoining:** the token is required. An ID alone no longer works. The token stays the same for the life of the seat, so a lost reply cannot lock someone out.
- **After a drop:** `partysocket` reconnects, the client sends its token, and the server replies with a full snapshot. Players, the moderator and the spectator all use this path.
- **Seat expiry:** seats no longer expire after 30 minutes. They last until the player leaves, is kicked or the room closes.
- **Two tabs:** the newest tab wins. The older one shows "Open in another tab" and stops reconnecting.
- **Dead connections:** the client pings every 30 seconds. Cloudflare can answer without waking the room.
- **Online status:** calculated from live connections, never stored, and sent as a complete list.

Someone who clears their browser data mid-game loses their seat, because the ID and token are stored together. That is also true today.

## Persistence and timers

- The room document is saved as one SQLite row before any update is sent. A restart or hibernation loses nothing that players have seen.
- `schemaVersion` lets a new release upgrade a room saved by an older one.
- A room is deleted after 24 hours without activity.

`setTimeout` keeps a room awake and is lost if it restarts, so Stage 2 removes it:

| Today | New approach |
|---|---|
| Intro slides and countdown | The start time is in the view, and the screen plays the sequence. This survives a refresh |
| Night starts after the intro | A Durable Object alarm, which survives restarts |
| Phase changes 5 seconds after the banner | The phase changes at once, and the banner plays over it |
| New year appears after 5 seconds | The year changes at once, and the banner plays over it |
| Discussion prompt after a project | The event carries a delay, and the screen waits |

## Concurrency

- **Order:** each room handles one command at a time, with no waiting in the middle of a change. Two votes arriving together are simply processed one after the other.
- **Retries:** every command has a unique ID. After a reconnect, the client resends commands that got no reply. The server returns the earlier result instead of running it twice.
- **Double taps and stale screens:** irreversible moderator actions carry the `gameRev` that the moderator was looking at. If the game has changed since, the server refuses and asks them to check again. This stops a double tap on Jail from eliminating a player.
- **Late votes and picks:** these carry `projectRound`, so an old vote cannot count toward a new project.
- **Undo:** becomes a server command that restores the game to just before the action. It keeps today's 30-second window and limit of 10.
- **Host transfer:** becomes one server change that swaps the seats and roles together. It is refused while a project is in progress.
- **Input checks:** the server checks message size, shape and valid targets. The project must be one of the two cards offered.

Checks live in the command layer. `shared/game.ts` logic and the balance values stay as they are.

## Effect on the UI branch

- Components keep the same `gameStore` and `roomStore` getters and actions.
- A new `gameStore.applyView()` becomes the only way server state enters the store.
- Existing callbacks such as `onProjectResolved` still fire, after the new state is applied, so dialogs and toasts keep working.
- The `receive*` methods stay as deprecated no-ops until the UI branch merges.
- For players, `playerRoles` contains only their own role. `presidentName` will read from the participant list instead.
- For players, resolved `project.votes` has no names, but the totals still work.
- `handleUndo` in the room page needs a small edit. That is the one expected overlap with the UI branch.

## Migration plan

### Stage 1: restore online play

1. Add `wrangler.jsonc` with a binding named `Main`, so the client's connection path does not change.
2. Port `party/server.ts` to `partyserver` with today's behaviour, and keep the origin check.
3. Build the server address into the website, so `VITE_PARTYKIT_HOST` is no longer needed.
4. Test locally on ports 5373 (web) and 2073 (server).
5. Deploy to production. There is no staging.

Hibernation is on from Stage 1. A pending `setTimeout` keeps a room awake, so the current timers are safe. The room is now saved after each timer that changes the game, and open sockets are reattached when it wakes.

Testing found two older client bugs, both fixed in Stage 1:

- Players who joined at the same moment could vanish from the moderator's lobby, which kept Start Game disabled.
- A moderator who refreshed during a game kicked themselves out of the room.

The leaks and other sync bugs listed above remain until Stage 2. One limit to know about: if the server restarts during the 33-second intro, night does not start on its own, and the moderator must press the night phase button.

### Stage 2: new sync model

1. Add the room document, the single change path and `viewFor`, with tests.
2. Add the new messages, seat tokens, command IDs and stale checks.
3. Move undo, host transfer and timers to the server.
4. Switch the client stores to `applyView`, then remove client-to-client relays.
5. Remove the unused `partykit` package and `partykit.json`.

Client and server must be released together in Stage 2, because the messages change. Release when no games are running. An old browser tab will be told to refresh.

**Rollback:** redeploy the previous Worker version and the previous Vercel build together. PartyKit is no longer a fallback.

### What Nathan needs to do

- Create or choose a Cloudflare account and run `npx wrangler login`.
- Test on real phones after a deploy.

## Testing

| Level | What it proves |
|---|---|
| Unit tests | Commands are atomic, retries run once, stale actions are refused, undo and transfer are correct |
| Leak tests | Through a full scripted game, no player's view contains another player's role, vote or private tracker |
| Durable Object tests | State survives a restart, alarms fire, and tokens are enforced, using [Cloudflare's Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/) |
| Full round | A moderator and 13 real WebSocket players finish a round. After every step, all views agree with the server |
| Failure tests | Drop players mid-vote, refresh the moderator, open two tabs, restart the server mid-game |
| Load test | 20 local rooms with 18 connections each |
| Project checks | `svelte-check`, ESLint, the build and Playwright |

Playwright starts both servers itself, on ports 5373 and 2073. The full round is `node e2e/realtime-round.mjs`, run while `pnpm party:dev` is running.

## Out of scope

- Game rules. `docs/guide/moderator-reference.md` says a majority passes a project, while the code requires unanimous support. The code follows the decision in `task.md`, so the guide needs a separate fix.
- Accounts, match history and claiming the host seat mid-game.

## Approved decisions

1. **Host:** Cloudflare Durable Objects with `partyserver`, starting on the free plan.
2. **Rollout:** restore online play first, then replace the sync model.
3. **Behaviour changes:** phase and year change as the banner starts, host transfer waits until the current project ends, and rooms are deleted after 24 idle hours.
