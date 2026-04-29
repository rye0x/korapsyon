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

| # | Bug / Feature | Surface |
|---|---|---|
| 0 | **[PRIORITY — CODE HEALTH]** `game.svelte.ts` (1648 lines) and `peer.svelte.ts` (855 lines) are too long for a single file — split into focused modules | `src/lib/stores/` / `src/lib/services/` |
| 1 | Oppose vote fails the project immediately on Project 1 | `gameStore.submitVote` / `resolveProject` |
| 2 | Auto Jail does not deduct from Public Spending on the moderator screen | `triggerAutoJail` is player-side only |
| 3 | Tokhang needs an admin dropdown to select target, do the same thing wih Auto Jail) | `NightActionDialog` (player) → admin panel |
| 4 | Corruption Fund does not increase when a project succeeds | `resolveProject` kickback branch |
| 5 | Tokhang must only target **free** (active) players, not jailed ones | `hitmanTargets` filter |
| 6 | Moderator screen does not display projects | `+page.svelte` admin section |
| 7 | COA report should only show "kickback yes/no" | `CoaInboxDialog` / `sendAuditToCoa` payload |
| 8 | Suhol (COA Silence) should reduce the night-phase steal amount | `applySilenceCoa` / Nakaw resolution order |
| 9 | Silence: admin selects the target, not the player | move from `NightActionDialog` to admin panel |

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

### Step 0 — [PRIORITY] Split large files into focused modules (Issue #0)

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
- `game.svelte.ts` drops to ~1500 lines or fewer.
- `peer.svelte.ts` drops to ~750 lines or fewer.
- `npx tsc --noEmit` passes with zero new errors.
- All re-exports that external files depend on still resolve (grep for `import.*game.svelte` and `import.*peer.svelte` to verify).

---

### Step 1 — Reproduce and diagnose Issue #1 (Oppose fails immediately)

**Investigation only — confirm root cause before changing code.**

- Trace path: player `handleVoteSubmit` → `gameStore.submitVote` → `peerService.broadcast('vote-submitted')` → admin `onVoteSubmitted` → `gameStore.receiveVoteSubmitted` → (when last vote) `resolveProject`.
- Hypotheses to verify:
  - Committee size 1 case: a single Oppose correctly resolves to failure (working as designed but reads as a bug).
  - `state.project.phase = 'idle'` set on the voter side (`submitVote`, line ~1407) closes the dialog before admin confirmation, so the player perceives "fails immediately."
  - Stale `state.project.committeeIds` on admin (e.g., reset between rounds) lets a single vote satisfy `votes.length === committeeIds.length`.
- Add a temporary log in `receiveVoteSubmitted` capturing `votes.length`, `committeeIds.length`, and the resolved `result`.

**Fix candidates (apply only the one that matches the diagnosis):**

- If voter-side phase mutation is the culprit: remove the local `state.project.phase = 'idle'` from `submitVote` and instead let the admin's `project-phase-update` broadcast drive UI.
- If committee size 1 is intended-but-confusing: clarify the result dialog copy ("Project failed — Oppose vote on a 1-member committee").

### Step 2 — Move Auto Jail entirely to the admin (Issue #2)

Auto Jail today is a player-initiated ability that mutates the player's local `publicSpending` (`spendPublicSpending` inside `triggerAutoJail`) — the admin never deducts. After the next admin → player tracker broadcast, the player's value snaps back, and the admin panel never reflected the cost.

**Per the user's clarification, Auto Jail is still the Good Politician's ability — but the moderator executes it on their behalf via the admin screen:**

1. **Player side:** **remove** the Auto Jail execution UI from the Good Politician screen (the target `<select>` and "Trigger Auto Jail" button in `+page.svelte`). The player's role card still lists Auto Jail as their ability so they know they have it. In play, the Good Politician tells the moderator verbally and the moderator clicks on the admin screen.
2. **Admin side:** add an "Auto Jail" dropdown in the moderator panel (grouped with other ability controls in Step 4). It lists eligible players; on confirm, calls a new authoritative `gameStore.executeAutoJail(targetId)` that:
   - validates `state.trackers.publicSpending >= AUTO_JAIL_COST`
   - deducts via `spendPublicSpending(AUTO_JAIL_COST)` — admin's state is the source of truth, so the deduction sticks and propagates via `broadcastTrackerUpdate`
   - calls `jailPlayer(targetId)` (existing logic; broadcasts `player-jailed`)
3. Delete the player-side `triggerAutoJail` deduction and the now-orphaned `auto-jail-triggered` event handler / wire format.

This restores Public Spending accounting (the admin's panel reflects the deduction immediately) and aligns Auto Jail with the same admin-driven pattern as Tokhang (Step 4).

### Step 3 — Mirror the President's project view on the moderator screen (Issue #6)

The user's clarification: "whatever the President is seeing the admin can do in the project selection." The admin must see the project cards simultaneously with the President and have parity buttons so they can act on them.

Currently the Project Management panel on the admin screen shows project names by phase but never the project **cards** the President is choosing from. Add a mirrored view:

- Once `initiateProjectSelection` runs and `state.project.smallProject` / `largeProject` are populated, render both cards on the admin screen with name, size, cost, kickback, and committee size — identical layout to `ProjectSelectionDialog` so the moderator and the President are looking at the same thing.
- During `president-selecting`, the admin sees the two cards live (read-only — the President is the authoritative chooser) and a "Pick on behalf of President" override (calls `gameStore.selectProject(id)`) for cases where the round is being run verbally.
- After selection, keep the chosen card visible through committee selection, voting, and resolution so the moderator can read it aloud and reference cost/kickback at any time.
- Extract a small `ProjectCardView.svelte` shared by `ProjectSelectionDialog` and the admin panel to keep the visuals in sync.

### Step 4 — Move Tokhang and Suhol off the player screen (Issues #3, #5, #9)

Tokhang and Suhol are still the Corrupt Politician's abilities — but the moderator executes them on behalf of the corrupt players via the admin screen. The Night Phase prompt to the Corrupt Politicians collapses to **Nakaw consensus only** ("Yes / No — Steal this Year"). Tokhang and Suhol execution buttons leave the player UI entirely; the player's role card still lists them as abilities.

**Player side (`NightActionDialog.svelte`):**
- Remove the Suhol checkbox.
- Remove the Tokhang target dropdown.
- Submit payload becomes `{ approveSteal: boolean }`.

**Admin side (new "Night Actions" sub-panel in the moderator screen, near `AdminTrackerPanel`):**

- **Tokhang dropdown**: target list filtered to *free* players only (`status === 'active'`, exclude self / admin / Lawyer-protected only at apply time, exclude eliminated **and suspended**). Calls `gameStore.applyHitman(targetId)` — which already deducts `HITMAN_COST` from the **Corruption Fund** as the user requires.
- **Suhol button**: single-shot trigger, no target picker (target is always the COA player). Calls `gameStore.applySilenceCoa()` — already deducts `SILENCE_COA_COST` from the **Corruption Fund**.
- Both buttons disabled when `corruptionFund` < cost; show cost inline.
- **Auto Jail dropdown** (from Step 2) sits alongside these in the same panel; it deducts from **Public Spending**. Grouping all admin abilities here keeps the moderator's eyes in one place.

**Type changes:**
- `submitNightAction` signature drops `hitmanTarget` and `silenceCoa` parameters.
- `night-action-submitted` payload shrinks to `{ participantId, participantName, approveSteal }`.

### Step 5 — Tighten Tokhang target list to free players (Issue #5)

Inside the admin Tokhang dropdown introduced in Step 4, filter to:

```ts
playerRoles.filter((pr) => {
    if (pr.participantId === adminId) return false;
    const ps = playerStates[pr.participantId];
    return ps?.status === 'active'; // exclude suspended AND eliminated
});
```

This replaces the existing `status !== 'eliminated'` filter, which lets jailed players be hit.

### Step 6 — Fix Corruption Fund increase on project success (Issue #4)

Diagnosis: in `resolveProject`, the kickback branch only adds to `corruptionFund` when a Corrupt Politician on the committee voted **Support** *and* the project succeeded. Per `docs/mechanics/kickbacks.md`, that is correct. The user's report likely points to one of:

- The admin's `state.playerRoles` lookup not matching the vote's `participantId` because of role reassignment (Change Role testing utility) or stale state.
- The kickback being added but `broadcastTrackerUpdate` not reaching corrupt clients before `triggerWinIfMet` short-circuits.

**Fix:**
1. Add an admin-only console log of `{ committeeCorrupt, kickbackToAdd, before, after }` inside `resolveProject` to confirm the math runs.
2. Ensure `broadcastTrackerUpdate` is called *after* the mutation (it already is — verify ordering vs. `triggerWinIfMet`).
3. If the bug is the `Change Role` testing path: add a defensive resync of `state.playerRoles` in `changePlayerRole` (already updates the array, but verify subsequent `resolveProject` reads the latest).
4. If the user actually means "Corruption Fund increases too rarely" — a design question, not a bug. Confirm with user before changing the rule.

Tackle this *after* Step 1's diagnostic harness is in place to avoid speculative fixes.

### Step 7 — Suhol reduces the stolen amount (Issue #8)

Currently Nakaw resolves at `recordStealVote` time (when the last Corrupt votes), and Suhol is applied right after via `applySilenceCoa` — order depends on broadcast arrival. The user wants Suhol to *eat into* the night's steal.

**Proposed rule:**
- Continue to charge Suhol's cost (currently `BALANCE.SILENCE_COA_COST = 3`) from the Corruption Fund.
- When Suhol is applied during the same year that Nakaw succeeds, reduce `state.stealThisYear` by the Suhol cost (floor at 0) and refund the difference into `kabanNgBayan` so totals balance.

**Implementation:**
- Defer Nakaw resolution: `recordStealVote` collects votes but stops short of mutating trackers. A new `commitNightActions(year)` admin action runs *after* all night UI is closed and applies Nakaw, then Suhol, in order.
- Or simpler: keep current ordering, but in `applySilenceCoa`, if `state.stealThisYear > 0` and Suhol is paid this same year, subtract `SILENCE_COA_COST` from `corruptionFund` *and* return the equivalent to `kabanNgBayan`.

Pick the simpler path unless gameplay testing shows ordering issues. **Confirm rule with the user before implementation** — the existing balance docs (`docs/mechanics/kickbacks.md`) describe Suhol as a flat Corruption Fund cost, so this is a design change, not just a bug fix.

### Step 8 — Simplify the COA report (Issue #7)

The user wants the COA inbox to show only "kickback occurred yes/no". Other intel (treasury, thresholds, committee votes) is removed.

**`CoaReport` slimmed shape:**

```ts
export interface CoaReport {
    year: number;
    projectName: string;
    kickbackOccurred: boolean;
    silenced?: boolean;
}
```

**Changes:**
- `gameStore.sendAuditToCoa`: drop `committee`, `kabanNgBayan`, `publicSpending*`, `corruptionFund*` from the payload.
- `CoaInboxDialog.svelte`: remove the financial-summary grid and the Committee Votes block. Keep the silenced banner.
- Drop `committee` from `AuditEntry` if the admin-only audit log no longer needs it (verify no other consumer).
- Update `docs/mechanics/` if the spec mentioned the richer report.

### Step 9 — Verification

For each fix, validate in a multi-tab playthrough (admin + 13 dummy players is overkill; 4 players with Change Role testing covers most cases):

- [ ] Step 1: oppose on a multi-member committee waits for all votes; oppose on a 1-member committee resolves and the dialog copy is clear.
- [ ] Step 2: Auto Jail is no longer visible on the Good Politician's screen; admin dropdown deducts from `publicSpending` on the admin tracker panel and stays deducted after a tracker re-broadcast; the targeted player is jailed.
- [ ] Step 3: both project cards render on the admin screen during `president-selecting` (mirroring what the President sees), the admin override "Pick on behalf of President" works, and the chosen card persists through resolution.
- [ ] Step 4 + 5: night dialog on the corrupt's phone shows only Nakaw Yes/No. Tokhang dropdown and Suhol button live on the admin screen. Tokhang dropdown only lists active (free) players, and executing it deducts `HITMAN_COST` from the Corruption Fund on the admin panel.
- [ ] Step 6: a successful project with a Corrupt voting Support visibly bumps Corruption Fund on both the admin panel and the corrupt player's tracker strip.
- [ ] Step 7 (if approved): Suhol paid during a Nakaw year reduces `stealThisYear` and `kabanNgBayan` rebalances.
- [ ] Step 8: COA inbox shows only kickback yes/no plus the silenced banner.

---

## Open Questions for the User

Before implementation, please confirm:

1. **Issue #1**: when only one Corrupt is on a 1-member committee and votes Oppose, the project failing is the *intended* rule. Is the bug "fails too quickly" or "should not fail at all"?
2. **Issue #4**: the current rule is "kickback added only if a Corrupt on committee voted Support." Do you want this to change (e.g., kickback any time a Corrupt is on a successful committee, regardless of vote)?
3. **Issue #8**: confirm Suhol should reduce the *current year's* steal vs. just costing 3 from the fund (current behavior).

(Earlier draft asked whether the Good Politician keeps a "request" button — resolved: per your latest message, the Auto Jail UI is removed from the player screen entirely.)

I'll wait for your answers on the three questions above before touching code beyond the diagnostic logging in Step 1.
