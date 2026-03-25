# Example Game

A full walkthrough for 13 players demonstrating all mechanics.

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

**Corrupt Recognition:** C and D open eyes, identify each other. They steal **4**. Moderator deducts 4 privately. Year 1 decrease tracker = 4.

---

## Year 1

### Hidden Phase
- **Lawyer (E):** Protects Player A.
- **Ombudsperson (F):** Investigates C → result: **Bad**.
- **COA (G):** No prior audit available.
- **Corrupt:** Skip (stole at setup).

### Public Phase

**Treasury announce:** No previous Year report available.

**Election:** B elected President (2-Year term, ends Year 2).

**Tax:** 13 players × 1 = +13 to treasury.

**Governance:** B picks Large Project (cost 5, value 6, committee size 5). Selects: A, C, F, H, I.

Committee votes: A ✓, C ✓ (wants kickback), F ✓, H ✓, I ✗ → 4/5 Support → **project succeeds**.

Moderator privately: −5 from treasury, +6 to Approved Public Spending. C on committee → kickback 3 generated. COA report stored: `Spending: 5 · Kickback: Yes`.

Announced: *"The project succeeds. Approved Public Spending: 6."*

**Discussion:** F hints suspicion about someone on the committee without revealing role. C deflects by accusing H.

**Jail vote:** Majority votes H. Not protected. **H jailed.** (Returns Year 5.)

**Win check:** No win. Spending = 6/24.

**End Year 1:** Decrease = 4 (theft) + 5 (project) = 9. Store COA report.

---

## Year 2

### Hidden Phase
- **Lawyer (E):** Protects D (a guess — wrong target this time, but defensible).
- **Ombudsperson (F):** Investigates D → result: **Bad**.
- **COA (G):** Receives `Spending: 5 · Kickback: Yes`.
- **Corrupt (C, D):** Steal **3**.

### Public Phase

**Treasury announce:** *"Kaban ng Bayan decreased by 9 last Year."* (4 theft + 5 project.)

**Election:** B still President (Year 2 of 2).

**Tax:** 12 active players × 1 = +12.

**Governance:** B picks Small Project (cost 2, value 3, committee size 3). Selects: A, D, J.

Committee votes: A ✓, D ✓ (kickback), J ✓ → 3/3 → **project succeeds**. Kickback generated for D. COA report: `Spending: 2 · Kickback: Yes`.

**COA announcement:** G reveals publicly — *"Last Year's audit showed official spending of 5, and a kickback occurred."*

**Discussion:** Table knows a Corrupt was in Year 1's committee (A, C, F, H, I). H is jailed; F is Ombudsperson (Good by deduction). Suspicion narrows to C. F also has confirmation D is Bad from this Year — decides to reveal: *"I investigated D. They are Bad."*

**Jail vote:** Majority votes D. D is **protected** by Lawyer (E protected D this Year). Jailing blocked.

> *"The attempted jailing of D has failed due to legal protection."*

**Win check:** No win. Spending = 9/24.

---

## Year 3

### Hidden Phase
- **Lawyer (E):** Protects F (shielding the Ombudsperson).
- **Ombudsperson (F):** Investigates C → **Bad** (confirms Year 1 suspicion).
- **COA (G):** `Spending: 2 · Kickback: Yes` — kickback again, small committee (A, D, J). Narrows to D (A is Good).
- **Corrupt (C, D):** Steal **5** (pushing higher risk).

### Public Phase

**Treasury announce:** *"Kaban ng Bayan decreased by 5 last Year."* (3 theft + 2 project.)

**Election:** B's term ends. A elected new President.

**Tax:** 12 players × 1 = +12.

**Governance:** A picks Large Project (cost 4, value 5, committee size 7). A deliberately excludes C and D. Committee: A, B, E, F, G, J, K — all Good/neutral. Project succeeds. No kickback. COA report: `Spending: 4 · Kickback: No`.

**Discussion:** F reveals C is also Bad. Table now has strong intel on both Corrupt.

**Jail vote:** Majority votes C. Not protected. **C jailed.** (Returns Year 7.)

**Win check:** C jailed, D free. Not both jailed. Spending = 14/24.

---

## Years 4–6 (Summary)

- With C jailed, D steals cautiously (1–2 per Year).
- D attempts to frame F and get them jailed. Lawyer coverage is imperfect — in Year 4, F is jailed.
- Good continues running clean committees under A's presidency. Spending climbs.
- By Year 6: Approved Public Spending reaches 24.

**Good wins by Public Works Threshold.**

---

## Key Moments Illustrated

| Year | Mechanic demonstrated |
|---|---|
| 1 | Setup, first steal, committee kickback, jail vote |
| 2 | COA audit reveal, Ombudsperson exposure, Lawyer blocking a correct jail |
| 3 | Strategic committee exclusion, dual identification of Corrupt |
| 4+ | Endgame pressure, spending race vs. treasury drain |
