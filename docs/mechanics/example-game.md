# Example Game

A full walkthrough for 13 players demonstrating all mechanics.

It follows the turn structure from [Moderator Reference](/guide/moderator-reference).

## Setup

| Player | Role |
|---|---|
| A | Good Politician |
| B | Good Politician |
| C | Corrupt Politician |
| D | Corrupt Politician |
| E | Lawyer |
| F | Ombudsperson |
| G | COA |
| H–M | Citizens |

**Trackers:** Approved Public Spending = 0, Corruption Fund = 0. Targets: Good = 24, Bad = 20. Kaban ng Bayan is publicly visible but has no meaningful starting value — it grows from revenue each Year and cannot collapse.

**Corrupt Recognition:** C and D open eyes. They choose to steal. Corruption Fund = **4**. Kaban ng Bayan decreases by 4 (noted privately by moderator).

---

## Year 1

**Hidden Phase**
- Lawyer (E): Protects A.
- Ombudsperson (F): Investigates C → **Bad-aligned**.
- COA (G): No prior audit.
- Corrupt: Skip (stole at setup).

**Public Phase**

Revenue: 13 players × 1 = +13. Treasury = 39.

Election: B elected President (2-Year term).

Governance: B picks Large Project (cost 5, kickback 4, committee 5). Selects: A, C, F, H, I.

Votes: A ✓, C ✓, F ✓, H ✓, I ✗ → 4/5 → **succeeds**. Approved Spending = 5. C on committee → Corruption Fund += 4 = **8**. COA report stored: `Spending: 5 · Kickback: Yes`.

Discussion: F hints someone on the committee is Bad-aligned but doesn't use Witness yet.

Jail vote: Majority votes H. Not protected. **H jailed — first strike.** (Returns Year 5.)

Win check: Spending 5/24. Corruption Fund 8/20. No win.

Decrease = 4 (setup theft) + 5 (project) = 9.

---

## Year 2

**Hidden Phase**
- Lawyer (E): Protects D.
- Ombudsperson (F): Investigates D → **Bad-aligned**.
- COA (G): Receives `Spending: 5 · Kickback: Yes · Votes: A=Support, C=Support, F=Support, H=Support, I=Oppose`.
- Corrupt (C, D): Choose to steal. Use Suppress Audit → steal 3 (reduced by 1). Corruption Fund += 3 = **11**. COA gets falsified report.

**Public Phase**

Revenue: 12 active × 1 = +12. Treasury = 44 − 3 = 41.

Announce: *"Decreased by 9 last Year."* (4 theft + 5 project.)

B still President.

Governance: B picks Small Project (cost 2, kickback 1, committee 3). Selects: A, D, J.

Votes: A ✓, D ✓, J ✓ → **succeeds**. Spending = 7. D on committee → Corruption Fund += 1 = **12**. Real COA report stored: `Spending: 2 · Kickback: Yes`. COA receives falsified: `Spending: 0 · Kickback: No`.

COA announces: *"Last Year: spending 0, no kickback."* Table confused — decrease was 9 but no project spending?

Discussion: F now has two Bad-aligned results (C from Year 1, D from Year 2). F decides to use **Witness**:

> *"I am the Ombudsperson. I investigated D this Year. They are Bad-aligned."*

**Witness Runoff Vote:** Table votes on D. D is **protected by Lawyer**. Runoff fails.

> *"The attempted jailing of D has failed due to legal protection."*

Normal jail vote: Majority votes C. Not protected. **C jailed — first strike.** (Returns Year 5.)

Win check: Spending 7/24. Corruption Fund 12/20. No win. F's cover is now blown.

---

## Year 3

**Hidden Phase**
- Lawyer (E): Protects A (A is known Good, no strike yet — protecting a key asset).
- Ombudsperson (F): Investigates B → **Good-aligned** (confirming B safe, Witness used so cover gone anyway).
- COA (G): Receives real Year 2 audit: `Spending: 2 · Kickback: Yes · Votes: A=Support, D=Support, J=Support`. Realizes Year 2 was suppressed — and now sees D voted Support on that small committee.
- Corrupt (D only, C suspended): Choose to steal. Corruption Fund += 2 = **14**.

**Public Phase**

Revenue: 11 active players × 1 = +11 to Kaban ng Bayan.

Announce: *"Decreased by 5 last Year."* (3 suppressed steal + 2 project.)

B's term ends. A elected President.

Governance: A picks Large Project (cost 6, kickback 5, committee 7). A excludes D. Committee: A, B, E, F, G, J, K. All Good/neutral. Project succeeds. No kickback. Spending = 13.

COA announces real Year 2 audit: *"Spending 2, kickback occurred. Votes: A=Support, D=Support, J=Support."* All three voted Support — but only one had a kickback. D was already suspected. This confirms it.

Jail vote: Majority votes D. Not protected. **D jailed — first strike.** (Returns Year 7.)

Win check: Spending 13/24. Corruption Fund 14/20. C and D both on first strike. No win yet.

---

## Year 4

C still suspended. D still suspended. D steals alone on return — not yet.

Revenue: 10 active players × 1 = +10 to Kaban ng Bayan.

Governance: A picks Large Project (cost 5, kickback 3, committee 5). Clean committee. Spending = 18.

Jail vote: D not back yet. Table jails I (Citizen, wrong guess). I — first strike.

Win check: Spending 18/24. No win.

---

## Year 5 — The Decisive Year

C returns from suspension (first strike, publicly known). D still suspended until Year 7.

C chooses to steal. Corruption Fund += 4 = **18**.

Governance: Large Project (cost 6). Spending = 24.

::: warning Good wins
**Good wins by Public Works Threshold.** Approved Public Spending reaches 24.
:::

**Alternate ending:** If the table had been slower on projects, C returns in Year 5 and D in Year 7. Together they steal and accumulate — Corruption Fund could have hit 20 around Year 6–7. The race was real.

---

## Key Moments Illustrated

| Year | Mechanic demonstrated |
|---|---|
| 1 | Optional steal, kickback added to Corruption Fund, alignment-only investigation |
| 2 | Suppress Audit (costs 1), Witness triggers runoff, Lawyer blocks correct runoff |
| 3 | COA detects suppression retroactively, clean committee strategy, D first strike |
| 4 | Game continues with both Corrupt suspended — table size matters |
| 5 | C returns on first strike, Good wins by spending race |