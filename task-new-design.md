# Task Plan — New Design Implementation

This plan translates `new-design.md` into ordered phases with concrete checklists, mapped against the current codebase (`src/routes`, `src/lib/services`, `src/lib/stores`, `src/lib/components`).

---

## Current-State Snapshot (what already exists)

- **Routes:** `/play` (lobby entry) and `/room/[code]` (the single in-room screen that currently switches between admin and player views).
- **Services:** `peer.svelte.ts` (PeerJS wrapper, heartbeat, broadcast), `peer-types.ts` (already declares a `spectator-sync` message type and `isSpectator?: boolean` on `Participant`), `peer-message-router.ts` (already has an `onSpectatorSync` slot — but no producer or consumer is wired).
- **Stores:** `room.svelte.ts` (room/peer membership), `game.svelte.ts` (top-level game state, year/phase, transfer), `game-data.ts` (roles/projects/balance), `game-helpers.ts` (role gen, win check), `game-project.ts` (project flow), `game-abilities.ts` (Nakaw/Tokhang/Suhol/Auto-Jail). The `GamePhase` union is `'lobby' | 'role-reveal' | 'day' | 'night' | 'voting' | 'ended'`.
- **Components:** Admin panels (`AdminProjectPanel`, `AdminNightActionsPanel`, `AdminTrackerPanel`, `AdminRoleDistributionPanel`), player dialogs (`NightActionDialog`, `CommitteeVoteDialog`, etc.), shared UI in `components/ui/*`.

### Gaps vs `new-design.md`
- No spectator screen, route, or join flow. Spectator type stub exists but is unused.
- No cinematic overlay system (day/night/year/intro).
- Nakaw is currently **player-driven** (corrupt politicians submit a vote via `NightActionDialog`). Design wants it **admin-only** with confirm/skip.
- No snapshot/undo/audit-log scaffolding (only per-event session save in `game.svelte.ts`).
- No structured intro flow (3 team slides + countdown).
- No "Day Phase" admin trigger; only Year/Night currently broadcast.

---

## Phase 0 — Foundations & Decisions (do first, blocks everything)

- [x] Decide spectator join model: **flag at join time** in `RoomLobby` + `isSpectator: true` participant flag, single-spectator enforcement on admin side.
- [x] Extend `GamePhase` — kept `phase` for game logic and added a separate `cinematicOverlay: CinematicOverlay | null` field to `GameState`.
- [x] Inventory every admin action that should produce a spectator beat — output: `SpectatorEvent` discriminated union in `peer-types.ts`.
- [x] Confirm Nakaw redesign: admin-only `executeNakaw(confirmed)` in `game-abilities.ts`.

---

## Phase 1 — Spectator Participant Plumbing

Goal: a second class of participant exists in the room with capped count = 1, with read-only data flow.

- [x] **types/game.ts** — kept `isSpectator` boolean on `Participant`; single-spectator invariant enforced in `handleAdminParticipantJoin`.
- [x] **stores/room.svelte.ts** — added `joinAsSpectator(code, name)`; rejects if a spectator already exists.
- [x] **services/peer.svelte.ts** — admin-side guard in `handleAdminParticipantJoin` rejects a 2nd spectator.
- [x] **components/RoomLobby.svelte** — added "Watch as Spectator" button + dialog.
- [x] **routes/room/[code]/+page.svelte** — branches to `<SpectatorView />` when `isSpectator`.
- [x] **components/ParticipantsList.svelte** — spectator badge, excluded from player count.
- [x] **stores/game.svelte.ts** — `getPlayersExcludingAdmin()` filters `!p.isAdmin && !p.isSpectator`.

---

## Phase 2 — Spectator Event Bus

Goal: a single typed channel from admin → spectator screen for narrative beats. No raw state leaks.

- [x] **services/peer-types.ts** — added `SpectatorEvent` discriminated union + message types `spectator-event | phase-banner | intro-slide | intro-countdown`.
- [x] **services/peer-message-router.ts** — wired `spectator-event`, `phase-banner`, `intro-slide`, `intro-countdown` cases.
- [x] **services/peer.svelte.ts** — added `onSpectatorEvent`, `onPhaseBanner`, `onIntroSlide`, `onIntroCountdown` callbacks + `setCallbacks` wiring.
- [x] **stores/game.svelte.ts** — `emitSpectator(event)` wrapper targeting spectator peer.
- [x] Hook emits into existing actions:
  - [x] `setPresident` → `governance`
  - [x] `endPresidency` → `governance`
  - [x] `initiateProjectSelection` → `decision`
  - [x] `selectProject` → `decision`
  - [x] `setCommittee` → `decision`
  - [x] `initiateVoting` → `decision`
  - [x] project resolved → `project-outcome` + delayed `discussion-open`
  - [x] `applyHitman` → `crisis`
  - [x] `jailPlayer` → `crisis`
  - [x] `advanceYear` → `year-banner` + `kaban-collection`
  - [x] `executeNakaw` → `political-move`
  - [x] `triggerWinIfMet` → `crisis`

---

## Phase 3 — Spectator UI (Cinematic Layer)

Goal: full-screen story-beat renderer driven by the event bus, with no admin controls visible.

- [x] **stores/spectator.svelte.ts** — `spectatorStore` with `activeEvent`, `enqueue`, `clear`.
- [x] **components/SpectatorView.svelte** — subscribes to `spectatorStore.activeEvent`, routes to sub-components; shows passive info bar (room code, phase, trackers).
- [x] **components/spectator/CinematicBanner.svelte** — text overlay with color-coded theme per event type.
- [x] **components/spectator/IntroSlide.svelte** — team card with player names list + 80ms stagger.
- [x] **components/spectator/Countdown.svelte** — 3→2→1 scale animation.
- [x] **components/spectator/ProjectOutcome.svelte** — tally screen (votes, cost, kickback).
- [x] **components/spectator/DiscussionPrompt.svelte** — open-floor card.
- [x] **lib/spectator-flavor.ts** — Filipino-senate flavor strings keyed by event type.
- [ ] Background: blurred snapshot of the game board behind cinematic overlays (stretch goal).
- [x] Animations: `fade`, `fly`, `scale` transitions from `svelte/transition`.
- [x] **Hold rule:** `spectatorStore` replaces `activeEvent` on each new `enqueue` — event stays until next arrives.

---

## Phase 4 — Cinematic Phase System (player + spectator)

Goal: explicit Day/Night/Year banners on **all** screens (not just spectator), 5-second hold.

- [x] **components/PhaseBanner.svelte** — shared 5s full-screen overlay for player AND spectator.
- [x] **stores/game.svelte.ts** — `enterDayPhase()` / `enterNightPhase()` — broadcast `phase-banner`, set `cinematicOverlay`, emit spectator beat, set `state.phase` after 5s.
- [x] **components/AdminTrackerPanel.svelte** — added **Day Phase** and **Night Phase** buttons.
- [x] **routes/room/[code]/+page.svelte** — renders `PhaseBanner` for admin (`gameStore.cinematicOverlay`) and for players (`playerBannerOverlay` set via `onPhaseBanner`).
- [x] **Year transition** — `advanceYear` already sets `cinematicOverlay` (year-banner) + emits spectator event.

---

## Phase 5 — Game Start Intro Sequence

Goal: scripted 3-slide intro + countdown on game start, visible to both spectator and players.

- [x] **stores/game.svelte.ts** — `buildIntroSlides()` builds 3 team slides from role assignments.
- [x] **stores/game.svelte.ts** — `scheduleIntroSequence()` runs 3×7s slides → 3×1s countdown → `enterNightPhase()`.
- [x] **stores/game.svelte.ts** — `startGame()` calls `scheduleIntroSequence()` after roles are broadcast.
- [x] Broadcast `intro-slide` / `intro-countdown` events to all peers during intro.
- [x] **routes/room/[code]/+page.svelte** — `onIntroSlide` / `onIntroCountdown` wired to `showPlayerBanner()` for non-admin players.
- [x] After countdown, automatically calls `enterNightPhase()` (phase-banner: night, Year 1).

---

## Phase 6 — Nakaw Refactor (admin-only)

Goal: remove player-side Nakaw vote; admin clicks a single "Nakaw" button with confirm/skip per design §7.

- [x] **components/AdminNightActionsPanel.svelte** — Nakaw button + confirm/skip AlertDialog.
- [x] **stores/game-abilities.ts** — `executeNakaw(confirmed)` transfers min(freeCorrupt, kaban) to corruption fund + emits spectator beat.
- [x] `NightActionDialog` not present in page — corrupt players not prompted.
- [x] `night-action-request` not broadcast from `advanceYear`.

---

## Phase 7 — State Safety System

Goal: snapshot/undo/confirmation/audit per design §8.

### 7.1 Snapshot
- [x] **stores/game-snapshots.svelte.ts** — `takeSnapshot` / `popLatest` / `canUndo` (30s window) / max 10 stack.
- [x] Snapshots taken before Jail, Auto Jail, Tokhang, Nakaw, Year advance.

### 7.2 Undo
- [x] **components/AdminUndoButton.svelte** — visible within the 30s undo window, shows label.
- [x] Undo: `importGameState` + broadcast `state-sync` to all peers.

### 7.3 Confirmation Gates
- [x] Tokhang, Nakaw, and Advance Year all have `AlertDialog` confirm gates.
- [ ] Add delay-lock (button disabled 1s after open) to prevent double-tap (stretch).

### 7.4 Event Queue (stretch — skipped)
- [ ] `stores/game-event-queue.ts` — optional future work.

### 7.5 Audit Log
- [x] **components/AdminAuditLogPanel.svelte** — collapsible panel showing all `AuditEntry[]` (year, project, kickback flag). Wired into admin game view.

---

## Phase 8 — Cross-Cutting Polish

- [x] **Reconnect:** `emitSpectator` caches `lastSpectatorEvent` in game store; on spectator rejoin, `spectator-sync` payload includes `lastEvent`; spectator side enqueues it via `onSpectatorSync`.
- [x] **State sync on rejoin** — `spectator-sync` sends both `gameState` (trackers/phase) and `lastEvent` (last beat).
- [x] Make sure spectator route is excluded from admin-transfer flow (guarded in `onAdminTransfer` and `onStateSync` handlers in page).
- [ ] Sound: `lib/sounds.ts` — add cinematic sting hooks for phase/year banners (optional, but matches the cinematic intent).

---

## Phase 9 — QA & Sign-off

- [ ] Manual playtest: 13 players + 1 admin + 1 spectator. Verify every spectator beat fires once and only once.
- [ ] Verify undo restores both admin and player views consistently.
- [ ] Verify Nakaw flow is fully admin-driven; no leftover dialog on corrupt players.
- [ ] Verify intro sequence runs end-to-end on a cold start.
- [ ] Verify reconnect (refresh) of spectator mid-game shows a sensible beat, not a blank screen.
- [ ] Update `CLAUDE.md` (if present) with the spectator + safety changes.

---

## Suggested Execution Order

1. **Phase 0** — lock decisions.
2. **Phases 1 + 2 in parallel** — plumbing + event bus (independent of UI).
3. **Phase 3** — spectator UI on top of the bus.
4. **Phase 4** — phase banners (player + spectator share component).
5. **Phase 6** — Nakaw refactor (small, isolated, valuable).
6. **Phase 5** — intro sequence (depends on banners + spectator).
7. **Phase 7** — safety system (cross-cuts everything; do last so it covers the new actions).
8. **Phase 8 + 9** — polish + QA.
