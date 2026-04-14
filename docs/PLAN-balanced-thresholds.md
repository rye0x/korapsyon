# Plan — Automated Thresholds, Treasury, Jail, and Balance Pass

Scope: extend the existing Svelte game state/peer protocol with automated trackers, admin visibility, role-scoped visibility, and a balanced ability/cost system. No rewrites — additive changes to [src/lib/types/game.ts](../src/lib/types/game.ts), [src/lib/stores/game.svelte.ts](../src/lib/stores/game.svelte.ts), and [src/routes/room/[code]/+page.svelte](../src/routes/room/[code]/+page.svelte), plus a small set of new dialogs/components.

---

## 1. Current state (gaps)

What exists today:

- Role system, president, project selection → committee → vote → resolve flow.
- Project cards carry `cost` (public spending value) and `kickback` (corruption fund value), already fixed per card.
- Admin messaging is **manual free-text** (no structured COA report).
- **No trackers** for Public Spending Threshold, Corruption Fund, Kaban ng Bayan, strikes, or jail state.
- **Abilities are documented but not enforced** — no spend/deduct logic for Hitman, Silence COA, Auto Jail, Witness, Suppress Audit, Protect.
- Committee size is hard-coded per card (1/3/5/7) — not adaptive to remaining player count.
- Corrupt steal amount is documented for 2 Corrupt (2/4) but the code describes 3 Corrupt (split ways) — **rules drift between [skills/rules.md](../skills/rules.md), [static/docs/guide/roles.html](../static/docs/guide/roles.html) and [game.svelte.ts](../src/lib/stores/game.svelte.ts:91)**. Must be unified.
- No per-player jailed/strike state; no admin "Jail" action in the popover menu.

---

## 2. Data model changes

Add to [src/lib/types/game.ts](../src/lib/types/game.ts):

```ts
export type PlayerStatus = 'active' | 'jailed' | 'suspended' | 'eliminated';

export interface PlayerGameState {
  participantId: string;
  status: PlayerStatus;
  strikes: 0 | 1 | 2;
  jailYearsRemaining: number; // 0 when active; 3 on first strike
}

export interface Trackers {
  publicSpending: number;       // Good's race — auto-incremented on project success w/ Good on committee
  publicSpendingTarget: number; // derived from player count (24 @ 13p)
  corruptionFund: number;       // Bad's race — auto-incremented by theft + kickbacks
  corruptionFundTarget: number; // derived from player count (20 @ 13p)
  kabanNgBayan: number;         // treasury — starts at playerCount, taxed yearly
  year: number;
}

export interface AuditEntry {
  year: number;
  projectName: string;
  committee: { id: string; name: string; vote: VoteChoice }[];
  officialSpending: number;   // project.cost if not suppressed, else 0
  kickbackOccurred: boolean;  // true if any Corrupt voted Support on success, unless suppressed
  suppressed: boolean;        // private to admin; COA sees falsified report without this flag
}

// GameState gains:
//   trackers: Trackers
//   players: Record<string, PlayerGameState>
//   audits: AuditEntry[]              // private to admin
//   coaInbox: AuditEntry[]            // what COA has actually received (may be falsified)
//   stealThisYear: number | null      // set during night phase
//   suppressThisYear: boolean
```

---

## 3. Automated thresholds (feature 1–4)

### 3.1 Public Spending Threshold — auto

Trigger: `resolveProject()` when `result === 'success'`.

For each committee member whose role is `good-politician` **or `citizen` (see Q1)**, add `project.cost` to `trackers.publicSpending` — capped at one contribution per successful project (not per good member). Exact rule:

- Project succeeds → `publicSpending += project.cost` **once** if at least one Good-aligned committee member voted Support. This matches the spec: "when a Good Politician is on a successful project → public threshold grows."

### 3.2 Corruption Fund — auto

Trigger: same hook.

- If at least one Corrupt Politician on committee voted Support → `corruptionFund += project.kickback` and mark `kickbackOccurred: true` in the audit entry.
- Theft during Hidden Phase → `corruptionFund += stealAmount` (see §5).

### 3.3 Visibility rules

| Viewer | Sees |
|---|---|
| Admin | Both thresholds, Kaban, all audits, all strikes, full state |
| Good Politician (role card) | `publicSpending / publicSpendingTarget` only |
| Corrupt Politician (role card) | `corruptionFund / corruptionFundTarget` only |
| COA | Inbox of received audits + Kaban (via §7) |
| Citizen / Lawyer / Ombudsperson | Nothing automatic — only what they're told |

Implementation: broadcast a new `tracker-update` peer message with a **filtered payload per recipient**. Each participant's peer connection receives only the fields their role is allowed to see. Admin keeps full state locally.

Add `TrackerStrip.svelte` component shown below the role card, role-scoped.

---

## 4. Threshold deductions (feature 5)

Thresholds only decrease when an **ability is paid**. Abilities become real state mutations, not docstrings.

Proposed unified cost table (balance pass, see §8):

| Ability | Actor | Costs | Effect | When |
|---|---|---|---|---|
| Hitman | Corrupt | **8** from `corruptionFund` | Permanently eliminate target (Lawyer Save may block) | Night |
| Silence COA | Corrupt | **3** from `corruptionFund` | COA receives falsified audit next Year | Night |
| Suppress Audit | Corrupt | **−1 steal** that Year (old rule kept, in addition) | Audit for current Year falsified | Night |
| Auto Jail | Good Politician | **4** from `publicSpending` | Force jail vote on target (bypasses normal queue) | Day, 1×/game per Good |
| Witness | Ombudsperson | free, 1×/game | Reveal investigation + trigger runoff | Day |
| Protect | Lawyer | free, 1×/Year | Block one jailing | Night |
| Save | Lawyer | free, 1×/game | Block one Hitman elimination | Night |

All deductions go through a single `spendFromTracker(side, amount, reason)` reducer that:
1. Validates sufficiency.
2. Mutates the tracker.
3. Emits a filtered `tracker-update` so only the relevant side sees the decrement.
4. Logs a private admin action entry.

---

## 5. Night phase / stealing (feature 6)

Add `nightStore` methods: `initiateNight()`, `submitSteal(amount)`, `submitSuppress(bool)`, `submitHitman(target)`, `submitSilence()`.

Steal rule (unified with rules.md — **resolve Q2**):

```
freeCorrupt = count of corrupt players where status === 'active'
maxSteal    = freeCorrupt           // one coin per free Corrupt
```

Admin UI sends a `night-action-request` message only to **free** Corrupt Politicians with `maxSteal` as a cap. The client dialog enforces `0..maxSteal`. Admin's local reducer applies theft:

```
kabanNgBayan     -= actualSteal
corruptionFund   += actualSteal
```

If any jailed Corrupt returns to `active`, next Night's `maxSteal` recomputes automatically.

---

## 6. Jail system & admin action (feature 8)

### 6.1 Jail a player from the popover

Add a **Jail** button to the existing popover in [src/routes/room/[code]/+page.svelte:586](../src/routes/room/[code]/+page.svelte#L586) (alongside Make President / Send Message / Kick):

```
handleJailPlayer(participantId)
  → confirm dialog
  → gameStore.jailPlayer(id)
    - strikes += 1
    - if strikes === 1: status='suspended', jailYearsRemaining=3
    - if strikes === 2: status='eliminated'
    - Lawyer Protect intercept check
    - broadcast 'player-jailed' (public — strike state is public per win-conditions.md)
    - check win conditions
```

### 6.2 Automatic release

At the start of each Year, decrement `jailYearsRemaining` for all suspended players; when it hits 0, flip to `active`.

### 6.3 Win-condition hook

After every jail or tracker change, call `checkWinConditions()`:
1. Dual Elimination (Good wins)
2. Public Spending ≥ target (Good wins)
3. Good Purge (Bad wins)
4. Corruption Fund ≥ target (Bad wins)

Check order matches [docs/guide/win-conditions.md](../docs/guide/win-conditions.md).

---

## 7. COA automation (feature 9)

Replace the current free-text "Send Message to COA" with a dedicated **"Send Audit to COA"** admin action. The payload is generated from state:

```ts
function buildCoaReport(year): AuditEntry {
  const lastProject = mostRecentResolvedProject(year);
  const suppressed = state.suppressThisYear;
  return {
    year,
    projectName: lastProject.name,
    committee: suppressed ? [] : lastProject.votes.map(...),
    officialSpending: suppressed ? 0 : lastProject.cost,
    kickbackOccurred: suppressed ? false : committeeHasCorruptSupporter(lastProject),
    suppressed, // stripped before sending
  };
}
```

Admin clicks **Send Audit to COA** → the report is sent to the COA player's peer with `suppressed` stripped. COA's UI also displays:
- Kaban ng Bayan current value
- Public spending total 
- Corruption fund total (COA is Good's intelligence hub)
- Kickback yes or no. Remember kickback is only triggered if bad polician is part of it.
- List of members who are part of the project last year as well as who voted yes or no in that project.
- 

Regular per-player free-text `sendAdminMessage` stays for everything else.

---

## 8. Kaban ng Bayan automation (feature 10)

- **Start of game**: `kabanNgBayan = activePlayerCount` (13 @ 13p).
- **Start of each Year**: `kabanNgBayan += countActivePlayers()` (1 coin of tax per free player).
- **Project success**: `kabanNgBayan -= project.cost`.
- **Midnight theft**: `kabanNgBayan -= stealAmount` (silent).
- **Ability payments** (Hitman/Silence) drain the **Corruption Fund**, not Kaban.

Admin sees Kaban live in a new **"Treasury Panel"** card under Project Management. Public announcements of Kaban are moderator-discretion (one-click "Announce Kaban" button broadcasts the current value to everyone).

---

## 9. Ability balancing (feature 7)

Rationale for the table in §4, given 13-player pace (~threshold 20/24 reached around Year 5–6 per [kickbacks.html](../static/docs/mechanics/kickbacks.html)):

- **Hitman 8**: currently 11 in rules.md — unreachable in a 5-year game. 8 makes it a mid-late-game pressure play that costs ~40% of Bad's win bar.
- **Silence COA 3**: up from 2. Silencing is very strong with the new automated audit; 3 makes it a real tradeoff vs. Hitman saving.
- **Auto Jail 4**: new cost on the Good side (previously free). Without a cost, Good Politicians would spam it. 4 ≈ one successful small project, so it feels earned.
- **Protect / Save / Witness** stay free (they're the Good kit's pressure release).

Final numbers need playtesting — expose these in a `BALANCE` constant so the admin can tweak without a redeploy.

---

## 10. Adaptive committee sizing (feature 11)

Today `committeeSize` is hard-coded on the card (1/3/5/7). Change `setCommittee()` to clamp:

```ts
function effectiveCommitteeSize(card, activePlayers) {
  const maxAllowed = Math.max(1, activePlayers - 1); // leave at least the President out? see Q3
  return Math.min(card.committeeSize, maxAllowed);
}
```

And filter the project draw: if `activePlayers < 5`, never draw large projects whose base size is 7. Add a `minPlayers` field per card, or filter by `card.committeeSize <= activePlayers`.

This means eliminations shrink the project pool gracefully instead of locking the admin out of committee selection.

---

## 11. Peer protocol additions

Add message types in [src/lib/services/peer.svelte.ts](../src/lib/services/peer.svelte.ts):

- `tracker-update` (filtered per recipient)
- `player-jailed` (public)
- `night-action-request` (Corrupt only)
- `night-action-result` (admin broadcasts resolved state)
- `coa-audit` (COA only)
- `kaban-announcement` (public, admin-triggered)
- `win-condition-triggered` (public; ends game)

Every new message is additive — no existing handler changes behavior.

---

## 12. UI additions

| New component | Location | Purpose |
|---|---|---|
| `TrackerStrip.svelte` | Top of game area | Role-scoped threshold bar |
| `AdminTrackerPanel.svelte` | Admin sidebar | Full Kaban + both thresholds + year counter |
| `JailConfirmDialog.svelte` | Popover → Jail | Confirm jail + show current strike |
| `NightActionDialog.svelte` | Corrupt players only | Steal amount, suppress toggle, ability selection |
| `CoaInboxDialog.svelte` | COA only | Accumulated audits |
| `SendAuditDialog.svelte` | Admin | One-click "Send Audit to COA" |

Existing popover at [src/routes/room/[code]/+page.svelte:586](../src/routes/room/[code]/+page.svelte#L586) gains a `Jail Player` entry between **Send Message** and **Kick Player**.

---

## 13. Implementation order

1. **Types + state shape** (§2) — no UI. Compile-clean baseline.
2. **Tracker reducers** (§3, §4) + `spendFromTracker`. Unit-testable pure functions.
3. **Kaban automation** (§8) + year advancement helper.
4. **Jail system** (§6) + popover button + win-condition checker.
5. **Project resolve hook** — auto-credit thresholds on success.
6. **Night phase dialog** (§5) — Corrupt-only flow, steal + suppress.
7. **COA automated audit** (§7) — replaces the manual "message to COA" pattern.
8. **Adaptive committee sizing** (§10).
9. **Tracker UI** (§12) — role-scoped visibility.
10. **Balance constants exposed** (§9) + playtest pass.

Each step is shippable independently; stop after any of them and the game still runs.

---

## 14. Open questions (need answers before coding)

1. **Citizens on committees**: per the HTML docs, only Good Politicians count for the public-spending race. But rules.md currently says "number of players" without distinguishing. Should citizen-heavy committees also contribute to `publicSpending`? (I assumed **no** in §3.1 — only Good Politicians count.)

Answer: no the public spending can only be incremented once good politician is involved or part of the project. The cost of the project will be added to their threshold. 

2. **Corrupt count**: the Svelte code generates **3 Corrupt Politicians** ([game.svelte.ts:270](../src/lib/stores/game.svelte.ts#L270)), but [static/docs/guide/roles.html](../static/docs/guide/roles.html) describes **2 Corrupt** with a steal table of 2/4. Which is canonical? All steal-cap math and the "split three ways" wording depend on this. I assumed 3 in §5 with `maxSteal = freeCorrupt` (1 coin per free Corrupt).

Answer: yes maxsteal = freecorupt

3. **Adaptive committee**: when shrinking to small player counts, should the President still be excluded from committees, or may they be auto-added to hit the minimum? (§10 currently leaves President out.)

4. **Auto Jail cost**: does it come from `publicSpending` (my proposal) or a new "civic capital" tracker? Taking from `publicSpending` slows Good's own race, which may feel bad.

Answer: yes the auto jail cost comes or piad using publicspending threshold. No need for new.
