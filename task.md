# Bug Fix Plan — Korapsyon

> Status: **✅ ALL ITEMS EXECUTED (2026-05-27).** Typecheck (svelte-check + party
> tsc) clean, production build passes. See "Implementation log" at the bottom for
> exactly what changed per item.

## ✅ Decisions (locked 2026-05-27)

- **Q1 (Public Spending):** Increases **only when a Good Politician is involved**
  in the project. → *Current logic is correct/intended; Issue 4 is a sync/UI
  matter, not a rule change.*
- **Q2 (Vote pass rule):** A project **FAILS if even one committee member
  Opposes.** Success requires **unanimous support** (zero oppose).
  → *This is a real logic bug today (code uses simple majority).*
- **Q3 (Kickback occurred):** True when a **Corrupt Politician is on the
  committee AND the project was approved (succeeded).**
- **Q4 (Admin override):** **Cast-on-behalf only.** Admin can submit a vote for a
  committee member who has technical difficulties, so voting isn't blocked
  waiting on that player. (No outcome-forcing.)

---

## Architectural finding (root of several bugs)

There are **two sources of game truth**:

1. **Server** `party/game-engine.ts` (`room.game`) — the authoritative engine
   that resolves votes, moves trackers, etc.
2. **Admin's browser** `src/lib/stores/game.svelte.ts` — a *mirror* the admin
   builds from broadcasts.

On reconnect, a returning player is **not** synced from the server. Instead the
**admin's mirror** is pushed to them (`room.svelte.ts:140-172`,
`pushFreshStateToConn` → `getGameStateForSync()`). So if the admin's mirror is
stale/diverged (or the admin themselves refreshed), the rejoining player gets a
**wrong** board — including wrong vote results. This is the common cause behind
"shows success on some device" and desynced trackers.

**Cross-cutting fix (recommended):** make the **server** serve its authoritative
`room.game` on join/reclaim, instead of relying on the admin client to push its
mirror. This underpins Issues 1, 5, and B-voting.

---

## Issue 1 + B (session) — Players time out / get dropped and can't rejoin ("game in progress")

**Symptom:** A player who refreshes or whose browser/socket times out is thrown
out, and rejoining is rejected with "game is already in progress" even though
they are part of the running game.

**Root cause:**
- All room state (`participants`, `adminId`, `room.game`) lives **only in
  memory**. Only the `created` flag is persisted (`party/server.ts:42-44`).
  When the PartyKit Durable Object hibernates/evicts (happens when the room goes
  quiet, or just over time), the participant map + reclaim tokens are wiped.
- On return, `reclaim()` finds no record (`party/room.ts:114-141`) → the player
  falls through to the **new-joiner** path → the lobby-only gate
  `canAcceptNewJoin()` rejects them with `GAME_IN_PROGRESS`
  (`party/room.ts:81-84`, `party/server.ts:141-150`).
- (The earlier 30-min TTL + admin-exempt fix only helps while state survives in
  memory; it does nothing after an eviction.)

**Proposed fix:**
1. **Persist authoritative state to DO storage** (`this.room.storage`):
   participants (incl. reclaim tokens + roles), `adminId`, and `room.game`.
   Restore it in `onStart()`. Write-through on every mutation (or debounced).
2. **Identity-based rejoin fallback:** during an in-progress game, allow a join
   whose `persistedParticipantId` matches a `playerRole` in `room.game` to
   rejoin **even if the reclaim token is missing/expired** — they are demonstrably
   part of this game. Re-issue them a fresh reclaim token.
3. On successful (re)join mid-game, **server** sends an authoritative
   `state-sync` from `room.game` (see Architectural finding).

**Risk:** Medium. Storage serialization must stay in sync with the state shape;
needs testing across a forced DO eviction.

---

## Issue 2 — Admin vote override ("Ako na ang magvo-override")

**Symptom / request:** When a committee member is disconnected or unresponsive,
voting stalls (`recordVote` waits for `votes.length === committeeIds.length`,
`game-engine.ts:240-250`) and the admin has no way to resolve it. Admin wants to
cast/override votes.

**Current state:** No admin override exists. During `voting` the admin panel only
shows a progress counter (`AdminProjectPanel.svelte:104-113`).

**Decision: Cast-on-behalf only.**

**Proposed fix:**
- New command `admin-cast-vote { participantId, vote }` in `shared/protocol.ts`,
  gated to admin in `game-commands.ts`. It records a committee member's vote
  through the same `engine.recordVote` path (so the unanimous rule + resolution +
  tracker updates + COA snapshot all apply identically). Reject if the target
  isn't on the committee or already voted.
- Admin UI in the `voting` phase of `AdminProjectPanel.svelte:104-113`: list
  committee members who haven't voted yet, each with **Support / Oppose** buttons
  to cast on their behalf. Make it clear it's an override for players with
  technical difficulties.

**Risk:** Low. New command + admin gate + UI; reuses existing resolution path.

---

## Issue 3 + B (COA) — Wrong information in COA audit

**Symptom:** COA receives an audit with the wrong project / wrong kickback info.

**Root cause:** `generateCoaAudit()` (`game-engine.ts:380-411`) reads the **live**
`state.project.selectedProject` and `state.project.result` at the moment the admin
clicks "Send COA Audit" (`handleSendCoaAudit`, `game-commands.ts:526-536`). By the
time the audit is sent (night/discussion, or after year advance), the project may
have been reset (`resetProject` → blank) or replaced by a new round, so the COA
sees "No project last year" or the wrong project. Kickback detection then runs
against the wrong/blank project.

**Proposed fix:** Snapshot the audit **at project resolution time**
(`resolveProjectInternal`, `game-engine.ts:252-283`): store
`{ year, projectName, kickbackOccurred }` for the just-resolved project on the
state (e.g. `state.lastResolvedAudit`). `generateCoaAudit` reads that snapshot
instead of recomputing from live project state.

**Kickback definition (Q3, locked):** `kickbackOccurred = (result === 'success')
&& a Corrupt Politician was on the committee`. This matches the current detection
(`game-engine.ts:385-394`); the bug is purely the **stale source**, not the
formula. Computing it at resolution time (when committee + result are known) makes
it correct and immune to later resets/year-advance.

**Risk:** Low.

---

## Issue 4 + A — Successful project does NOT add to Public Spending threshold

**Symptom:** A project succeeds but Public Spending doesn't increase, so the good
team can't reach its target.

**Root cause:** `resolveProjectInternal` (`game-engine.ts:263-277`) only adds
`publicSpending += project.cost` **if at least one Good Politician is on the
committee.** If the committee is citizens/corrupt only, a successful project adds
nothing to public spending (corruption fund still gets the kickback if a corrupt
is on it).

**Decision (Q1, locked): this logic is CORRECT/intended** — Public Spending rises
only when a Good Politician is involved. So this is **not** a logic bug.

**What's actually wrong, then:** The reported "didn't increase" is explained by
**two other fixes**, not by changing this rule:
1. **Wrong vote rule (Issue 5):** Many projects were resolving as "success" under
   the buggy majority rule when they should have **failed** (any oppose → fail).
   Once the unanimous rule is in, success happens only on clean unanimous votes,
   and Public Spending movement will line up with expectations.
2. **Tracker desync (Issue 1):** A correct server-side `publicSpending += cost`
   may not have reached every device (missed `tracker-update`, or stale
   admin-mirror sync on reconnect). Fixed by server-authoritative sync.

**Action:** No rule change. Verify tracker reliability after Issues 1 & 5 land.
Optionally add UI text clarifying that only Good-Politician projects raise Public
Spending (so it's not mistaken for a bug).

**Risk:** None for logic (no change); covered by Issues 1 & 5.

---

## Issue 5 + A — Vote result wrong / inconsistent across devices

**Symptoms:**
- "Even when 2 opposed, shows success on **some** device."
- "Succeeded project but not adding to threshold" (→ same as Issue 4).
- "Failed project even when one supported, and didn't add to anything."

**Root cause (two compounding bugs):**
1. **Wrong pass rule (primary).** The engine uses **simple majority**:
   `success` iff `supportCount >= ceil(committeeSize/2)` (`game-engine.ts:256-258`).
   Per Q2 the intended rule is **unanimous support — any single Oppose fails the
   project.** So with 2 opposes on a 5-member committee, majority wrongly returns
   success. This is the core of "2 opposed shows success" and "failed even when one
   supported" (your expectation = fail-on-any-oppose).
2. **Desync (secondary).** A device that missed `project-resolved` during a drop,
   or was re-synced from a stale admin mirror on reconnect, can still show a stale
   result. Result components just render the server `result` field
   (`ProjectResultDialog.svelte`, `AdminProjectPanel.svelte:114-119`).

**Proposed fix:**
1. **Change the rule** in `resolveProjectInternal` (`game-engine.ts:252-283`):
   `result = state.project.votes.every(v => v.vote === 'support') ? 'success'
   : 'failure'` (equivalently: `opposeCount === 0`). Keep the existing
   Public-Spending (good-politician-gated) and Corruption-Fund (corrupt-on-
   committee) effects unchanged — they already key off `success`.
2. **Server-authoritative sync** (Architectural finding + Issue 1) so every device
   shows the same result even across reconnects.

**Risk:** Low. The rule change is a few lines; desync fix shares risk with Issue 1.

---

## Suggested execution order

1. **Issue 5 — vote rule → unanimous (any oppose fails).** Small, high-impact,
   self-contained server change. *Quick win.*
2. **Issue 3 — COA audit snapshot at resolution.** Small, isolated.
3. **Issue 2 — admin cast-on-behalf vote.** New command + admin UI; reuses the
   resolution path so it inherits the new rule + COA snapshot.
4. **Issue 1 — persistence + identity rejoin + server-authoritative sync.**
   Biggest; also eliminates the Issue 5 "some device" desync and the Issue 4
   tracker-sync confusion. *Do last but it's the most important for stability.*
5. **Issue 4 — verify only** (no logic change); optional UI clarification.

All four open questions are now answered (see "Decisions" at top). Ready to
execute on your go-ahead.

---

# New Features (requested 2026-05-27)

> Separate from the bug fixes above. Additive UI/flow work.

## Feature F1 — COA "View Audit Logs" entry point on mobile

**Request:** On the COA player's screen (mobile), add a clear "View Audit Logs"
action to open the audit reports.

**Current state:** The COA inbox dialog (`CoaInboxDialog.svelte`) already works.
Its **only** trigger is an icon-only button in the header
(`GameHeader.svelte:65-76`) whose text label is `hidden sm:inline` — so on phones
it's just a small file icon that's easy to miss, and it only appears once at least
one report exists.

**Proposed fix:**
- Add a prominent **"View Audit Logs (N)"** button inside the COA player's main
  body view (`PlayerGameView.svelte`, shown when `isCoa`), not just the header.
  Wire it to the existing open handler (the route already passes
  `onOpenCoaInbox` → sets `showCoaInbox = true`); thread an `onOpenCoaInbox` prop
  (+ `coaInbox.length`) into `PlayerGameView`.
- **Always** show it whenever the local player is COA, with a "no reports yet"
  empty state (disabled or muted) until the first report arrives (FQ1).
- No logic change to the audit data itself (that's Issue 3).

**Touches:** `PlayerGameView.svelte`, `routes/room/[code]/+page.svelte` (pass prop).
**Risk:** Low (UI only).

---

## Feature F2 — Pre-game role assignment: Random vs Manual

**Request:** Before starting, the admin chooses between **(1) Random** (current)
and **(2) Manual** — admin assigns each player's role.

**Current state:** Roles are always random — `admin-start-game` →
`engine.startGame()` → `generateRoleAssignments()` (`shared/game.ts:430-452`).
Fixed distribution: 2 good-politician, 3 corrupt-politician, 1 lawyer,
1 ombudsperson, 1 COA, and `playerCount − 8` citizens.

**Proposed fix:**
1. **Shared helper:** add `getRoleDistribution(playerCount)` in `shared/game.ts`
   returning the required count per role, so both the manual-mode validator and
   the lobby tally use one source of truth (also lets us de-duplicate the
   hard-coded numbers currently shown in `GameLobby.svelte:95-120`).
2. **Protocol:** extend the start command to carry an optional manual assignment:
   `{ kind: 'admin-start-game'; roleAssignments?: Array<{ participantId: string;
   roleType: RoleType }> }`.
3. **Engine:** `startGame(state, players, manualRoles?)` — if `manualRoles` is
   provided, **validate** it (covers every player exactly once and matches
   `getRoleDistribution` counts exactly); on success use it, else return an error
   to the admin. If absent, keep the current random path. *(The all-online
   requirement for manual mode is enforced client-side at the lobby gate; the
   server still validates the assignment itself.)*
4. **Lobby UI (admin only, `GameLobby.svelte`):** a mode toggle **Random /
   Admin pick**.
   - Random → unchanged Start button (current behavior, no online requirement).
   - Admin pick → a per-player role picker (reuse the role list from
     `ChangeRoleDialog.svelte:17-24`) with a live tally vs required counts.
     **Start disabled** until (a) the assignment matches the standard distribution
     exactly (FQ2) **and** (b) every player is online — no one in "Reconnecting…"
     (FQ3). Show a clear hint when blocked by an offline player. Likely a small new
     component `LobbyRoleAssignment.svelte` to keep `GameLobby` clean.
5. **Client store:** `startGame(manualRoles?)` in `game.svelte.ts:262` forwards
   the assignment in the command.

**Feature decisions (locked 2026-05-27):**
- **FQ1 (F1):** **Always** show the "View Audit Logs" button for the COA, with a
  "no reports yet" empty state until the first report arrives.
- **FQ2 (F2):** **Enforce the exact standard distribution** (2 Good, 3 Corrupt,
  1 Lawyer, 1 Ombudsperson, 1 COA, rest Citizens) in admin-pick mode. Start stays
  disabled until the assignment matches these counts exactly.
- **FQ3 (F2):** In admin-pick mode, **require all players online** before the game
  can start (block start while anyone is "Reconnecting…"), so every player
  receives their assigned role immediately. *(Random mode keeps its current
  behavior — no online requirement.)*

**Touches:** `shared/game.ts`, `shared/protocol.ts`, `party/game-engine.ts`,
`party/game-commands.ts`, `src/lib/stores/game.svelte.ts`, `GameLobby.svelte`,
new `LobbyRoleAssignment.svelte`.
**Risk:** Medium — new command path + validation + lobby UI. The random path
stays the default, so existing flow is unaffected if manual isn't used.

---

## Updated execution order (bugs + features)

1. **Issue 5** — vote rule → unanimous (any oppose fails). ✅
2. **Issue 3** — COA audit snapshot at resolution. ✅
3. **Feature F1** — COA "View Audit Logs" mobile button. ✅
4. **Issue 2** — admin cast-on-behalf vote. ✅
5. **Feature F2** — pre-game Random/Admin-pick role assignment. ✅
6. **Issue 1** — persistence + identity rejoin + server-authoritative sync. ✅
7. **Issue 4** — verify only (no logic change). ✅

---

# Implementation log (2026-05-27)

**Issue 5 — vote rule → unanimous.** `party/game-engine.ts` `resolveProjectInternal`:
success now requires `opposeCount === 0` (was simple majority). Public-Spending
(good-politician-gated) and Corruption-Fund effects unchanged.

**Issue 3 — COA snapshot.** Added `lastResolvedAudit` to `GameState`
(`shared/game.ts`), set at resolution time in `resolveProjectInternal`
(`{ year, projectName, kickbackOccurred }`, kickback = success && corrupt on
committee). `generateCoaAudit` now reads the snapshot, not live project state.

**Feature F1 — COA audit button.** `PlayerGameView.svelte` shows a "View Audit
Logs (N)" card whenever the local player is COA (disabled "no reports yet" until
N>0), wired to `showCoaInbox` via a new `onOpenCoaInbox` prop from the route.

**Issue 2 — admin cast-on-behalf.** New `admin-cast-vote { participantId, vote }`
command (`shared/protocol.ts`), handled via a shared `submitVoteFor()` in
`party/game-commands.ts` (same resolution path). Admin UI: pending-voter list with
Support/Oppose buttons in `AdminProjectPanel.svelte` (`onCastVote` →
`gameStore.adminCastVote`).

**Feature F2 — Random / Admin-pick roles.** `getRoleDistribution()` helper
(`shared/game.ts`); `admin-start-game` carries optional `roleAssignments`;
`startGame()` validates manual assignments against the standard distribution
(`buildManualRoleAssignments`). Lobby: Random/Admin-pick toggle + new
`LobbyRoleAssignment.svelte` (per-player selects, live tally). Start disabled until
counts match **and** all players online (FQ2/FQ3).

**Issue 1 — persistence + rejoin + server sync.**
- `Room.toSnapshot()/restore()` + `RoomSnapshot` (`party/room.ts`); `server.ts`
  restores in `onStart`, write-through `persist()` after every message + on close,
  clears storage on dispose.
- Identity rejoin: `Room.isKnownParticipant()` lets a player/admin in the running
  game rejoin even without a valid reclaim token (bypasses the lobby gate).
- Server-authoritative sync: `syncRejoiningPlayer()` pushes `state-sync` from the
  engine to returning players; the admin's reconnect push is now spectator-only to
  avoid a stale mirror overwriting it.

**Issue 1b — client session durability (the dead-phone fix).** The big real-world
gap: the session (room code/role) lived in **sessionStorage**, which a browser/app
kill wipes — so after a phone died the room page couldn't auto-reconnect and
bounced the player to home. Moved the session to **localStorage** (seat-aware for
dev), so `room/[code]` auto-reconnects on reopen. Added a **"Rejoin game · CODE"**
banner on the play screen (`RoomLobby.svelte`) for when the browser reopens to home
instead of the room URL. Combined with the server persistence + identity rejoin,
a player can now lose power for a long time and still get straight back into the
running game.

**Issue 4 — verified.** No logic change (rule confirmed correct); the reported
"didn't increase" is addressed by Issues 5 (fewer false successes) and 1 (reliable
tracker sync).

# Follow-up fixes (post-demo, 2026-05-27)

> Two client-side reconnect bugs surfaced in the demo that the Issue 1 server work
> did not cover. Both fixed in `ws-client.svelte.ts` + `room.svelte.ts` (no server
> change needed). Typecheck (svelte-check) + production build clean.

**FB1 — Refresh / transient drop bounced the player to the menu.** The room page's
bounce-to-home effect (`room/[code]/+page.svelte:407`) navigates to `/` whenever the
socket is disconnected and we're not flagged "reconnecting". A normal PartySocket
drop (hibernation, ping timeout, network blip, or the gap right after a refresh)
went through `onHostConnectionLost` (`room.svelte.ts`) which cleared `isConnected`
**without** setting `isReconnecting` — so the page read it as a departure and
bounced. *Fix:* a dropped socket now sets `isReconnecting = true` while a session for
the room is still held (shows the "Reconnecting…" overlay, suppresses the bounce);
`onConnectionStatusChange('connected')` clears it on re-open. Terminal exits
(kick/close/leave) clear `code` first, so they still bounce as intended.

**FB2 — Rejoining admin was demoted to a non-admin player.** On reconnect the client
re-derived identity from the volatile per-key localStorage helpers
(`getPersistedParticipantId()` / `getReclaimToken()`), **not** from the StoredSession
that recorded the server-assigned id. When those diverge (PWA/standalone storage,
storage eviction, dev seat suffix) `reclaim` + `isKnownParticipant` both miss and the
returning host falls through to the new-joiner path as a fresh non-admin player.
*Fix:* reconnect identity is now session-authoritative — the server-issued
`reclaimToken` is persisted on `StoredSession`; `reconnectToRoom` sends the session's
`participantId` + `reclaimToken`; and after the first `joined` the ws-client locks
that confirmed identity onto its reconnect intent so every auto-reconnect reuses it.
Since the server keeps `adminId` across hibernation (and `addParticipant` keeps
`isAdmin` whenever the id matches `adminId`), sending the right id keeps the host the
host across a reload.

**FB3 — Dialogs that couldn't be closed (X / Continue / Esc felt dead).** Several
dialogs in `room/[code]/+page.svelte` were forced open by `$effect`s that read
**persistent** game state (`project.phase === 'resolved'`, `winCondition`, a player
on the committee during `voting`, the President during `president-selecting`). Since
closing a dialog doesn't clear that underlying state — and players never reset the
project — the effect re-opened the dialog on the very next reactive tick, so the
close button looked broken and the page underneath stayed unclickable. *Fix:* each of
these now auto-opens **once per distinct state** and then respects the user closing
it: project-result keyed by `year:projectId:result` (`shownResultKey`), win by a
`winShown` latch (reset when `winCondition` clears), committee-vote gated on
`!hasVotedLocally` (phase stays `voting` until everyone votes), and project-selection
by a per-episode `projectSelectionAutoOpened` latch (President can close it to view
the board and re-open via "Resume selection"). A genuinely new result — or a fresh
page mount / reconnect — re-opens as before. The role-reveal, incoming-message,
president-reveal, and COA-inbox dialogs were already fine (their close handlers clear
the source flag).

## Known limitations / follow-ups
- Timer-driven mutations (phase banners, year-advance `setTimeout`s) persist on the
  *next* message, not instantly — an eviction inside that short window could roll a
  transition back until the next action. Acceptable for now; revisit if observed.
- Spectator reconnect still relies on the admin's mirror (server sync covers
  players only). Fine because spectator state is non-authoritative.
- No automated tests in the repo; verified via typecheck + build. Manual playtest
  recommended (esp. vote resolution, COA audit, and a forced reconnect mid-game).
