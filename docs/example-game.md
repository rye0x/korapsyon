# Example Game

A full walkthrough for 13 players demonstrating all mechanics including the revised balance rules.

## Setup

**Role assignments:**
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

**Starting trackers:** Kaban ng Bayan = 30 (starting treasury), Approved Public Spending = 0, Bad's Kickback Threshold tracker = 0. Threshold to win: 20.

**Corrupt Recognition:** C and D open eyes, identify each other. They steal **4**. Moderator deducts 4 from treasury privately. Kickback tracker = 4.

---

## Year 1

### Hidden Phase
- **Lawyer (E):** Protects Player A.
- **Ombudsperson (F):** Investigates C → result: **Bad-aligned**.
- **COA (G):** No prior audit available.
- **Corrupt:** Skip (stole at setup).

### Public Phase

**Treasury announce:** No previous Year report available.

**Election:** B elected President (2-Year term).

**Tax:** 13 active players × 1 = +13 to treasury.

**Governance:** B picks Large Project (cost 5, value 6, committee size 5). Selects: A, C, F, H, I.

Votes: A ✓, C ✓, F ✓, H ✓, I ✗ → 4/5 Support → **project succeeds**.

Moderator: treasury −5 = 28. Approved Spending +6 = 6. C on committee → kickback 3. Kickback tracker = 4 + 3 = **7**. COA report stored: `Spending: 5 · Kickback: Yes`.

**Discussion:** F hints someone on that committee felt suspicious but does not reveal role (alignment-only result — knows Bad-aligned is in the committee pool A, C, F, H, I, but F is Good so must be C or H or I). C deflects onto H.

**Jail vote:** Majority votes H. Not protected. **H jailed.** (Returns Year 5.)

**Win check:** Spending 6/24. Kickback tracker 7/20. No win.

**End Year 1:** Decrease = 4 (theft) + 5 (project) = 9.

---

## Year 2

### Hidden Phase
- **Lawyer (E):** Protects D.
- **Ombudsperson (F):** Investigates D → result: **Bad-aligned**.
- **COA (G):** Receives `Spending: 5 · Kickback: Yes`.
- **Corrupt (C, D):** Want to suppress audit this Year (COA has a kickback signal). Steal range 3–5, choose **4**, use Suppress → steal reduced to **3**. Moderator gives COA falsified report. Kickback tracker = 7 + 3 = **10**.

### Public Phase

**Treasury announce:** *"Decreased by 9 last Year."* (4 theft + 5 project.) Treasury = 28 − 3 (Year 2 theft) = but wait — treasury updates happen privately. Announced decrease is Year 1's: 9.

**Tax:** 12 active players (H jailed) × 1 = +12 to treasury.

**Governance:** B picks Small Project (cost 2, value 3, committee size 3). Selects: A, D, J.

Votes: A ✓, D ✓, J ✓ → **project succeeds**. D kickback: 2. Kickback tracker = 10 + 2 = **12**. COA report: `Spending: 2 · Kickback: Yes`.

But COA receives the **falsified** report: `Spending: 0 · Kickback: No`.

**COA announcement:** G shares the falsified audit — *"Last Year's audit shows spending of 0 and no kickback."* Table is confused: treasury decreased 9 but no official spending?

**Discussion:** F knows D is Bad-aligned from investigation. F shares: *"I investigated someone and they are Bad-aligned."* Without naming names, this narrows the pool. C tries to claim F is bluffing.

**Jail vote:** Majority votes D. **Protected by Lawyer.** Jailing blocked.

> *"The attempted jailing of D has failed due to legal protection."*

**Win check:** Spending 9/24. Kickback tracker 12/20. No win.

---

## Year 3

### Hidden Phase
- **Lawyer (E):** Protects F (protecting the Ombudsperson).
- **Ombudsperson (F):** Investigates C → **Bad-aligned** (confirms: two Bad-aligned players found — D from Year 2, C now).
- **COA (G):** Receives falsified `Spending: 0 · Kickback: No` — but this is Year 2's real audit (kickback on small committee A, D, J). COA got the falsified version last year, now gets the real Year 2 audit... wait. Moderator gives real Year 2 audit: `Spending: 2 · Kickback: Yes`.
- **Corrupt (C, D):** Don't suppress this Year (need the steal points). Steal **5**. Kickback tracker = 12 + 5 = **17**.

### Public Phase

**Treasury announce:** *"Decreased by 5 last Year."* (3 after suppression cost + 2 project.)

**Tax:** 12 active players × 1 = +12 to treasury.

**Election:** B's term ends. A elected new President.

**Governance:** A picks Large Project (cost 4, value 5, committee size 7). A excludes C and D. Committee: A, B, E, F, G, J, K. Clean committee. Project succeeds. No kickback. Spending = 14/24.

**COA announcement:** G shares real Year 2 audit: *"Last Year: official spending 2, kickback occurred."* Table realizes Year 2's audit was suppressed — the committee with a kickback was A, D, J. D is named.

**Discussion:** F now publicly names both: *"I've confirmed two Bad-aligned players. Based on COA, one is almost certainly D."* Table has strong case against D.

**Jail vote:** Majority votes D. Not protected this Year. **D jailed.** (Returns Year 7.)

**Win check:** Spending 14/24. Kickback tracker 17/20. Only 3 more needed. D jailed, C free. No dual jail. No win.

---

## Year 4 — The Race

With D jailed, C steals alone (max 3). Kickback tracker = 17 + 3 = **20**.

::: warning Bad wins
**Bad wins by Kickback Threshold.** C's accumulated theft over 4 years (4+3+5+3=15) plus kickbacks (3+2=5) = 20. Threshold reached.
:::

**Alternate ending** (if Good had jailed C instead of D in Year 3): Both Corrupt in jail = Good wins by Dual Incarceration. The Year 3 jail vote was the decisive moment — and the table targeted the wrong one.

---

## Key Moments Illustrated

| Year | Mechanic demonstrated |
|---|---|
| 1 | Kickback tracker starts, alignment-only Ombudsperson result |
| 2 | Suppress Audit (cost 1 steal), falsified COA report confuses table, Lawyer blocks correct jail |
| 3 | Real audit reveals Year 2 suppression retroactively, dual identification, clean committee strategy |
| 4 | Bad wins by Kickback Threshold — the two accumulation counters resolved on the same turn |