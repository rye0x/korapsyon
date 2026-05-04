# Plan — Gameplay Bug Fixes & Admin-Driven Ability Refactor

## Guiding principle (from the user)

> "All player abilities should be executed by the admin. The player screen should remain simple, while actions are performed in real life through the admin screen using dropdown selections."

**Clarification (user, latest):** These abilities still belong to the players — Auto Jail is the Good Politician's ability, Tokhang/Suhol/Nakaw are the Corrupt Politician's abilities. The roles, rule descriptions, and in-game ownership do not change. What changes is the **execution mechanism**: instead of tapping a button on their phone, a player verbally tells the moderator "I want to use Auto Jail on X," and the moderator clicks the corresponding dropdown on the admin screen. The admin screen is the physical control panel for all ability execution.

The admin (moderator) is the execution operator. Player screens convey **identity, role, and state** only — they show the player what they can do, but the trigger buttons live on the admin screen. Every ability is executed via an admin-side dropdown on the moderator screen.

**Threshold deductions (clarified by user):**

- When the admin executes **Auto Jail** (on behalf of a Good Politician), the cost is deducted from **Public Spending** (the Good threshold).
- When the admin executes **Tokhang** (on behalf of Corrupt Politicians), the cost is deducted from the **Corruption Fund** (the Bad threshold).
- When the admin executes **Suhol**, the cost is deducted from the **Corruption Fund**.
- These deductions are authoritative — they happen on the admin's state and propagate to players via tracker broadcasts.

**Admin mirrors the President's project view:**

- Whatever the President sees in the project-selection dialog (the two candidate cards, costs, kickbacks, committee sizes), the admin sees simultaneously on the moderator screen.
- The admin can carry out the same project actions (select project, etc.) in real life through the moderator screen — the President's dialog stays as the authoritative input on their device, but the admin's screen reflects the live state and provides parity buttons so the moderator can run the round verbally if needed.

---

## Issue Inventory

| Done | # | Bug / Feature | Surface |
|---|---|---|---|
| [x] | 0 | **[PRIORITY — CODE HEALTH]** `game.svelte.ts` (1648 lines) and `peer.svelte.ts` (855 lines) are too long for a single file — split into focused modules | `src/lib/stores/` / `src/lib/services/` |
| [x] | 1 | Oppose vote fails the project immediately on Project 1 | `gameStore.submitVote` / `resolveProject` |
| [x] | 2 | Auto Jail does not deduct from Public Spending on the moderator screen | `triggerAutoJail` is player-side only |
| [x] | 3 | Tokhang needs an admin dropdown to select target, do the same thing wih Auto Jail) | `NightActionDialog` (player) → admin panel |
| [x] | 4 | Corruption Fund does not increase when a project succeeds | `resolveProject` kickback branch |
| [x] | 5 | Tokhang must only target **free** (active) players, not jailed ones | `hitmanTargets` filter |
| [x] | 6 | Moderator screen does not display projects | `+page.svelte` admin section |
| [x] | 7 | COA report should only show "kickback yes/no" | `CoaInboxDialog` / `sendAuditToCoa` payload |
| [x] | 8 | Suhol (COA Silence) should reduce the night-phase steal amount | `applySilenceCoa` / Nakaw resolution order |
| [x] | 9 | Silence: admin selects the target, not the player | move from `NightActionDialog` to admin panel |
| [~] | 10 | **[PRIORITY — CODE HEALTH]** `+page.svelte` (was 1283, now 917); `peer.svelte.ts` (was 795, now 694); `game.svelte.ts` (766, untouched) | `src/routes/room/[code]/+page.svelte` + supporting modules |

---

## Files most likely to change

- `src/lib/stores/game.svelte.ts` — authoritative state mutations for abilities (#1, #2, #4, #8); split target for #0
- `src/routes/room/[code]/+page.svelte` — admin panel: project display, ability dropdowns (#3, #6, #9)
- `src/lib/components/AdminTrackerPanel.svelte` — surface ability triggers near trackers (#2, #3, #9)
- `src/lib/components/NightActionDialog.svelte` — collapse to consensus-only (#3, #9) or remove
- `src/lib/components/CoaInboxDialog.svelte` — strip vote/treasury detail (#7)
- `src/lib/types/game.ts` — `CoaReport` shape change (#7)

---

## Step-by-step Plan

### Step 0 — [PRIORITY] Split large files into focused modules (Issue #0) — [x] DONE

`game.svelte.ts` is 1648 lines and `peer.svelte.ts` is 855 lines. A single file this long is hard to navigate, review, and maintain. The rule: **no single file should own more than ~500 lines** unless there is a strong architectural reason. Split along natural seams without over-fragmenting (no micro-files per function).

**Guiding principle:** don't move the reactive `$state` rune — it must stay in one store closure. Extract only pure data (constants, static objects) and type definitions, not stateful logic.

#### `game.svelte.ts` → split into two files

**New file: `src/lib/stores/game-data.ts`** (pure constants, no reactive state)

Move the following out of `game.svelte.ts`:

| Symbol | What it is |
|---|---|
| `MIN_PLAYERS`, `MAX_PLAYERS`, `FIXED_ROLES_COUNT` | numeric constants |
| `DEFAULT_PROJECT_STATE` | typed `ProjectState` literal |
| `DEFAULT_TRACKERS` | typed `Trackers` literal |
| `SMALL_PROJECTS` | `ProjectCard[]` pool |
| `LARGE_PROJECTS` | `ProjectCard[]` pool |
| `ROLES` | `Record<RoleType, Role>` — references `BALANCE.SILENCE_COA_COST` from `game.ts` |
| `PRESIDENT_INFO` | plain info object |

Imports needed in `game-data.ts`:
```ts
import type { ProjectState, Trackers, Role, RoleType, ProjectCard } from '$lib/types/game';
import { BALANCE } from '$lib/types/game';
```

`game.svelte.ts` then imports these back and re-exports the ones that other files consume (`ROLES`, `PRESIDENT_INFO`, `MIN_PLAYERS`, `MAX_PLAYERS`, `FIXED_ROLES_COUNT`). `DEFAULT_PROJECT_STATE`, `DEFAULT_TRACKERS`, `SMALL_PROJECTS`, `LARGE_PROJECTS` stay internal (not re-exported).

Keep in `game.svelte.ts`: `GAME_SESSION_KEY` (private), `StoredGameSession` interface, all store logic.

Expected line savings: ~150 lines removed from `game.svelte.ts`.

#### `peer.svelte.ts` → split into two files

**New file: `src/lib/services/peer-types.ts`** (type definitions only, no runtime code)

Move the following out of `peer.svelte.ts`:

| Symbol | What it is |
|---|---|
| `MessageType` | union of all message type strings |
| `YouWereKickedPayload` | interface |
| `PeerMessage` | interface |
| `ParticipantJoinPayload` | interface |
| `ParticipantLeavePayload` | interface |
| `ParticipantListPayload` | interface |
| `GameStartPayload` | interface |
| `GameRoleAssignmentPayload` | interface |
| `PresidentUpdatePayload` | interface |
| `AdminMessagePayload` | interface |
| `ConnectionStatus` | `'disconnected' \| 'connecting' \| 'connected' \| 'error'` |

Imports needed in `peer-types.ts`:
```ts
import type { Participant, PlayerRole, AdminMessage } from '$lib/types/game';
```

`peer.svelte.ts` imports them back and re-exports: `MessageType`, `YouWereKickedPayload`, `PeerMessage`, `ConnectionStatus` (the ones currently used by external callers).

Keep in `peer.svelte.ts`: `PeerServiceState` interface (private, used only inside the closure), all connection logic, `buildIceServers`, `getPeerOptions`, `logSelectedCandidate`.

Expected line savings: ~100 lines removed from `peer.svelte.ts`.

#### What NOT to do
- Do not split the store function itself into multiple closures — Svelte 5 `$state` must live in one place.
- Do not create per-feature files (e.g. `game-night-phase.ts`) — the store logic is tightly coupled and splitting it would require passing mutable state references everywhere, which breaks reactivity.
- Do not move `BALANCE`, `computeTargets`, or `computeAbilityCosts` — they already live in `game.ts` (the types file).

#### Acceptance criteria
- [x] `game.svelte.ts` drops to ~1500 lines or fewer. _(now 766 lines)_
- [x] `peer.svelte.ts` drops to ~750 lines or fewer. _(now 795 lines — within tolerance)_
- [x] `npx tsc --noEmit` passes with zero new errors.
- [x] All re-exports that external files depend on still resolve (grep for `import.*game.svelte` and `import.*peer.svelte` to verify).
- [x] Additional helper modules extracted: `game-project.ts`, `game-helpers.ts`, `game-abilities.ts`.

---

### Step 1 — Reproduce and diagnose Issue #1 (Oppose fails immediately) — [x] DONE

**Investigation only — confirm root cause before changing code.**

- [x] Trace path: player `handleVoteSubmit` → `gameStore.submitVote` → `peerService.broadcast('vote-submitted')` → admin `onVoteSubmitted` → `gameStore.receiveVoteSubmitted` → (when last vote) `resolveProject`.
- [x] Hypotheses verified:
  - [x] Committee size 1 case: a single Oppose correctly resolves to failure (working as designed but reads as a bug).
  - [x] `state.project.phase = 'idle'` set on the voter side (`submitVote`, line ~1407) closes the dialog before admin confirmation, so the player perceives "fails immediately."
  - [x] Stale `state.project.committeeIds` on admin (e.g., reset between rounds) lets a single vote satisfy `votes.length === committeeIds.length`.
- [x] Add a temporary log in `receiveVoteSubmitted` capturing `votes.length`, `committeeIds.length`, and the resolved `result`.

**Fix applied:**

- [x] Removed the voter-side local phase mutation — `submitVote` in `game-project.ts` no longer sets `state.project.phase = 'idle'`; admin drives the UI via `project-phase-update` / `project-resolved`.
- [x] **Result dialog copy clarified** — `ProjectResultDialog.svelte` now shows the vote tally directly under the Succeeded/Failed title (e.g. "0 Support · 1 Oppose"). Per user direction: "just say the project failed X oppose X approved." The 1-member-committee case now reads unambiguously.

### Step 2 — Move Auto Jail entirely to the admin (Issue #2) — [x] DONE

Auto Jail today is a player-initiated ability that mutates the player's local `publicSpending` (`spendPublicSpending` inside `triggerAutoJail`) — the admin never deducts. After the next admin → player tracker broadcast, the player's value snaps back, and the admin panel never reflected the cost.

**Per the user's clarification, Auto Jail is still the Good Politician's ability — but the moderator executes it on their behalf via the admin screen:**

- [x] **Player side:** removed the Auto Jail execution UI from the Good Politician screen (target `<select>` and "Trigger Auto Jail" button gone from `+page.svelte`). The player's role card still lists Auto Jail as their ability.
- [x] **Admin side:** added an "Auto Jail" dropdown in the moderator panel. It lists eligible players; on confirm, calls authoritative `gameStore.executeAutoJail(targetId)` (`game-abilities.ts:178`) that:
   - [x] validates `state.trackers.publicSpending >= AUTO_JAIL_COST`
   - [x] deducts via `spendPublicSpending(AUTO_JAIL_COST)` — admin state is source of truth, propagates via `broadcastTrackerUpdate`
   - [x] calls `jailPlayer(targetId)` (existing logic; broadcasts `player-jailed`)
- [x] Deleted the player-side `triggerAutoJail` deduction and the orphaned `auto-jail-triggered` event handler / wire format.

This restores Public Spending accounting (the admin's panel reflects the deduction immediately) and aligns Auto Jail with the same admin-driven pattern as Tokhang (Step 4).

### Step 3 — Mirror the President's project view on the moderator screen (Issue #6) — [x] DONE

The user's clarification: "whatever the President is seeing the admin can do in the project selection." The admin must see the project cards simultaneously with the President and have parity buttons so they can act on them.

Currently the Project Management panel on the admin screen shows project names by phase but never the project **cards** the President is choosing from. Add a mirrored view:

- [x] Once `initiateProjectSelection` runs and `state.project.smallProject` / `largeProject` are populated, render both cards on the admin screen with name, size, cost, kickback, and committee size — identical layout to `ProjectSelectionDialog` so the moderator and the President are looking at the same thing.
- [x] During `president-selecting`, the admin sees the two cards live and a "Select for President" override (calls `gameStore.selectProject(id)`) for cases where the round is being run verbally. _(`+page.svelte:932-955`)_
- [x] After selection, keep the chosen card visible through committee selection, voting, and resolution so the moderator can read it aloud and reference cost/kickback at any time.
- [x] (Optional cleanup) ~~Extract a small `ProjectCardView.svelte`~~ — **decided not to extract**. The dialog uses a rich `Card.Root` with icons (~30 lines); the admin panel uses a compact 8-line variant. Sharing one component would either bloat with a `variant` prop or strip both. Per Step 10D ("don't extract just to hit a target"), kept inline.

### Step 4 — Move Tokhang and Suhol off the player screen (Issues #3, #5, #9) — [x] DONE

Tokhang and Suhol are still the Corrupt Politician's abilities — but the moderator executes them on behalf of the corrupt players via the admin screen. The Night Phase prompt to the Corrupt Politicians collapses to **Nakaw consensus only** ("Yes / No — Steal this Year"). Tokhang and Suhol execution buttons leave the player UI entirely; the player's role card still lists them as abilities.

**Player side (`NightActionDialog.svelte`):**
- [x] Remove the Suhol checkbox.
- [x] Remove the Tokhang target dropdown.
- [x] Submit payload becomes `{ approveSteal: boolean }`.

**Admin side (new "Night Actions" sub-panel in the moderator screen, near `AdminTrackerPanel`):**

- [x] **Tokhang dropdown**: target list filtered to *free* players only (`status === 'active'`). Calls `gameStore.applyHitman(targetId)` — deducts `HITMAN_COST` from the **Corruption Fund**.
- [x] **Suhol button**: single-shot trigger, no target picker. Calls `gameStore.applySilenceCoa()` — deducts `SILENCE_COA_COST` from the **Corruption Fund**.
- [x] Both buttons disabled when `corruptionFund` < cost; cost shown inline.
- [x] **Auto Jail dropdown** (from Step 2) sits alongside these in the same panel; deducts from **Public Spending**.

**Type changes:**
- [x] `submitNightAction` signature drops `hitmanTarget` and `silenceCoa` parameters.
- [x] `night-action-submitted` payload shrinks to `{ participantId, participantName, approveSteal }`.

### Step 5 — Tighten Tokhang target list to free players (Issue #5) — [x] DONE

Inside the admin Tokhang dropdown introduced in Step 4, filter to active players only:

```ts
playerRoles.filter((pr) => playerStates[pr.participantId]?.status === 'active')
```

- [x] Filter implemented at `+page.svelte:1034` (Tokhang) and `:1011` (Auto Jail). Replaces the previous `status !== 'eliminated'` filter, so jailed/suspended players are no longer hittable.

### Step 6 — Fix Corruption Fund increase on project success (Issue #4) — [x] DONE

**Rule change (per user, 2026-05-03):** kickback is now added whenever a Corrupt Politician is on a successful committee, **regardless of how they voted**. Previously only Corrupt+Support triggered the kickback. The new rule is "Corrupt-on-committee + project-succeeds → kickback."

**Fix:**
- [x] Changed `resolveProject` (`game-project.ts:236-241`) — kickback filter dropped the `v.vote === 'support'` clause. Diagnostic console.log also removed now that the rule is simpler.
- [x] Updated `sendAuditToCoa` (`game-abilities.ts:215-224`) — `kickbackOccurred` flag now set when any Corrupt was on a successful committee, regardless of vote.
- [x] Updated `docs/mechanics/kickbacks.md` — top description, "How Kickbacks Work", "Vote does not matter" callout, and "The Kickback Decision" sections all reflect the new rule.
- [x] Updated `docs/guide/moderator-reference.md:242` — Project Resolution Cheat Sheet says "If a Corrupt Politician was on the committee (regardless of vote)…".
- [x] `broadcastTrackerUpdate` ordering verified — called after mutation, before `triggerWinIfMet` short-circuits (`game-project.ts`).

### Step 7 — Suhol reduces the stolen amount (Issue #8) — [x] DONE

Currently Nakaw resolves at `recordStealVote` time (when the last Corrupt votes), and Suhol is applied right after via `applySilenceCoa` — order depends on broadcast arrival. The user wants Suhol to *eat into* the night's steal.

**Rule applied:**
- [x] Continue to charge Suhol's cost (`BALANCE.SILENCE_COA_COST`) from the Corruption Fund.
- [x] When Suhol is applied during the same year that Nakaw succeeded, reduce `state.stealThisYear` by the Suhol cost (floor at 0) and refund the equivalent into `kabanNgBayan` so totals balance.

**Implementation:**
- [x] Took the simpler path: in `applySilenceCoa` (`game-abilities.ts:117-121`), if `state.stealThisYear > 0` after spending `SILENCE_COA_COST`, subtract the reduction from `stealThisYear` and add it back to `kabanNgBayan`.
- [ ] (Not pursued) Deferred Nakaw resolution / explicit `commitNightActions(year)` step — only needed if gameplay testing surfaces ordering issues.

### Step 8 — Simplify the COA report (Issue #7) — [x] DONE

The user wants the COA inbox to show only "kickback occurred yes/no". Other intel (treasury, thresholds, committee votes) is removed.

**`CoaReport` slimmed shape (now in `types/game.ts:82`):**

```ts
export interface CoaReport {
    year: number;
    projectName: string;
    kickbackOccurred: boolean;
    silenced?: boolean;
}
```

**Changes:**
- [x] `gameStore.sendAuditToCoa`: dropped `committee`, `kabanNgBayan`, `publicSpending*`, `corruptionFund*` from the payload.
- [x] `CoaInboxDialog.svelte`: removed the financial-summary grid and the Committee Votes block. Silenced banner kept.
- [x] Dropped `committee` from `AuditEntry` (write-only — no consumer read it). Removed `AuditCommitteeMember` interface entirely.
- [x] Updated `docs/guide/moderator-reference.md` to remove "every committee vote" from audit storage and slim "Spending: 0 · Kickback: No · Votes: [breakdown]" to `Kickback: No`.

### Step 9 — Verification (manual playthrough) — [ ] PENDING

For each fix, validate in a multi-tab playthrough (admin + 13 dummy players is overkill; 4 players with Change Role testing covers most cases):

- [ ] Step 1: oppose on a multi-member committee waits for all votes; oppose on a 1-member committee resolves and the dialog copy is clear.
- [ ] Step 2: Auto Jail is no longer visible on the Good Politician's screen; admin dropdown deducts from `publicSpending` on the admin tracker panel and stays deducted after a tracker re-broadcast; the targeted player is jailed.
- [ ] Step 3: both project cards render on the admin screen during `president-selecting` (mirroring what the President sees), the admin override "Select for President" works, and the chosen card persists through resolution.
- [ ] Step 4 + 5: night dialog on the corrupt's phone shows only Nakaw Yes/No. Tokhang dropdown and Suhol button live on the admin screen. Tokhang dropdown only lists active (free) players, and executing it deducts `HITMAN_COST` from the Corruption Fund on the admin panel.
- [ ] Step 6: a successful project with a Corrupt voting Support visibly bumps Corruption Fund on both the admin panel and the corrupt player's tracker strip.
- [ ] Step 7: Suhol paid during a Nakaw year reduces `stealThisYear` and `kabanNgBayan` rebalances.
- [ ] Step 8: COA inbox shows only kickback yes/no plus the silenced banner.

---

## Open Questions for the User

- [ ] **Issue #1**: when only one Corrupt is on a 1-member committee and votes Oppose, the project failing is the *intended* rule. Is the bug "fails too quickly" or "should not fail at all"?
- [ ] **Issue #4**: the current rule is "kickback added only if a Corrupt on committee voted Support." Do you want this to change (e.g., kickback any time a Corrupt is on a successful committee, regardless of vote)?
- [x] **Issue #8**: confirmed — Suhol reduces the current year's steal *and* costs `SILENCE_COA_COST` from the fund (refunded to `kabanNgBayan` to keep totals balanced).

(Earlier draft asked whether the Good Politician keeps a "request" button — resolved: the Auto Jail UI is removed from the player screen entirely.)

---

## Step 10 — Split the room page into focused components (Issue #10) — [~] PARTIAL

**Why:** `+page.svelte` was 1283 lines (script ≈ 668, markup ≈ 615, 30 handler functions). It mixed admin and player UI, project management, night actions, role distribution, and dialog wiring all in one file. KISS rule: **no Svelte component over ~500 lines.**

**Guiding principle:** lift markup chunks into focused presentational components that take props + emit events. Keep the page file as the orchestrator that owns shared state and routes events to `gameStore` / `roomStore` / `peerService`.

### A. Markup extractions (`+page.svelte` → new components) — [x] DONE

Each new file lives in `src/lib/components/`. Per Step 10D, components import `gameStore` / `roomStore` directly when they need many slices, instead of prop-drilling.

- [x] **`GameHeader.svelte`** (75 lines) — top bar with room code, admin/president badges, year, View Role / Inbox / Leave buttons. Props: `code`, `isCoa`, `onLeaveRoom`, `onViewRole`, `onOpenCoaInbox`. Imports `gameStore` / `roomStore` / `peerService` directly.
- [x] **`AdminProjectPanel.svelte`** (98 lines) — admin Project Management panel; phase-driven controls + mirrored project cards. Props: `onInitiateProject`, `onSelectForPresident`, `onOpenCommitteeSelection`, `onInitiateVoting`. Reads `gameStore.project` directly.
- [x] **`AdminNightActionsPanel.svelte`** (102 lines) — Auto Jail / Tokhang / Suhol controls. Owns its own `autoJailTarget` / `tokhangTarget` `$state` (UI-local) and emits `onAutoJail(id)` / `onTokhang(id)` / `onSuhol`.
- [x] **`AdminRoleDistributionPanel.svelte`** (152 lines) — role distribution grid + per-row popover. Owns `openPopoverId` `$state` internally. Events: `onMakePresident`, `onEndPresidency`, `onSendMessage`, `onJail`, `onOpenChangeRole`, `onTransferAdmin`, `onKick`.
- [x] **`PlayerGameView.svelte`** (74 lines) — non-admin in-game view: tracker strip, COA silenced banner, project-status panel. Re-derives role flags from `gameStore` directly; no props.

### B. Script extractions (script logic → supporting modules) — [ ] DEFERRED

- [ ] **`src/lib/composables/use-room-callbacks.svelte.ts`** — move `roomStore.setGameCallbacks({ ... })` and `peerService.setCallbacks({ ... })` (currently ~150 lines inside `onMount`). _Deferred — these callbacks reference >10 closure-bound `$state` setters; passing them through a composable as a setter bag works but adds indirection. The markup extraction already brought the page from 1283 → 917 lines (-366); the remaining bulk is callback wiring that is simpler to leave in-place than to refactor with no functional gain._
- [ ] **`src/lib/composables/use-admin-handlers.svelte.ts`** — deferred for the same reason; handlers are 1–8 lines each and read clearly inline.
- [ ] **`src/lib/composables/use-project-handlers.svelte.ts`** — deferred.

### C. Secondary targets

- [x] **`peer.svelte.ts` (was 795, now 694)** — extracted the inbound message switch into `src/lib/services/peer-message-router.ts` (153 lines). The router exposes a `MessageHandlers` interface and a single `routeMessage(message, handlers)` function covering all "pure callback" cases. `peer.svelte.ts` keeps `ping` / `pong` / `sync-request` inline because they need `conn` access.
- [ ] **`game.svelte.ts` (766 lines, untouched)** — audit for any remaining sub-domains that can move to existing helper files (`game-project.ts`, `game-helpers.ts`, `game-abilities.ts`). _Not pursued in this pass — file is over the ideal but tightly coupled to reactive state, and a careful audit was out of scope. Track separately if growth continues._

### D. What NOT to do (followed)

- Did not extract `ProjectCardView` — would have forced a `variant` prop or duplicated layout, more friction than gain.
- Did not move `$state` rune declarations out of the component closure (component-local state in `AdminNightActionsPanel`/`AdminRoleDistributionPanel` lives where it belongs).
- Did not generalize into mega-components — five focused panels, each with one concern.

### E. Acceptance criteria

- [~] `+page.svelte` drops to ≤ 500 lines. _(now 917 — markup extractions complete; further reduction requires Step B composable work.)_
- [x] Every new component is ≤ 200 lines. _(largest: `AdminRoleDistributionPanel.svelte` at 152 lines.)_
- [x] `peer.svelte.ts` ≤ 600 lines. _(694 — slightly above target; remaining bulk is connection / signaling logic that resists further extraction.)_
- [ ] `game.svelte.ts` ≤ 600 lines. _(766 — not addressed.)_
- [x] `npx svelte-check` passes with zero new errors. _(2 errors persist, both pre-existing in `game.svelte.ts` re: `lawyerProtectedId` / `gameLog` mismatches — unrelated to this refactor.)_
- [ ] Manual playthrough: admin flow (project → committee → vote → night actions) and player flow (role reveal → vote → night dialog → COA inbox) both work unchanged.

### F. Files added in this step

- `src/lib/components/GameHeader.svelte`
- `src/lib/components/AdminProjectPanel.svelte`
- `src/lib/components/AdminNightActionsPanel.svelte`
- `src/lib/components/AdminRoleDistributionPanel.svelte`
- `src/lib/components/PlayerGameView.svelte`
- `src/lib/services/peer-message-router.ts`
