# Projects

Projects are the primary mechanism through which Good advances toward the Approved Public Spending threshold — and through which Bad earns kickbacks into the Corruption Fund.

## Project Card

Each Year the President chooses between **two project cards** (one small, one large). The card contains:

| Field | Description |
|---|---|
| Project name | Flavor only |
| Project cost | Deducted from Kaban ng Bayan if succeeded; also the amount added to Approved Public Spending |
| Kickback | Fixed amount added to Corruption Fund if a Corrupt Politician is on the committee and the project succeeds |
| Required committee size | Odd number: 1, 3, 5, or 7 |

::: info Cost = Value
Project cost and project value are the same number. If a project costs 4, it also adds 4 to Approved Public Spending. There is no separate "value" field.
:::

## Small vs. Large

| | Small Project | Large Project |
|---|---|---|
| Cost / Value | Lower (e.g. 2–3) | Higher (e.g. 4–6) |
| Kickback on card | 1 – 2 | 3 – 5 |
| Committee size | Smaller (1–3) | Larger (5–7) |
| Corruption opportunity | Less | More — larger pool for Corrupt to hide in |

## Committee Selection

- President selects 1, 3, 5, or 7 members (odd numbers only).
- Only active, non-suspended, non-eliminated players may be selected.
- The President may include themselves.

## Committee Vote

Each selected committee member receives a secret vote slip and marks **Support** or **Oppose**.

- **Majority Support** (more than half) → project succeeds
- **Tie or majority Oppose** → project fails

| Committee size | Votes needed to succeed |
|---|---|
| 1 | 1 |
| 3 | 2 |
| 5 | 3 |
| 7 | 4 |

## Resolution

**Success:**
1. Moderator deducts project cost from Kaban ng Bayan privately.
2. Approved Public Spending increases by project cost.
3. If any Corrupt on committee: add kickback printed on card to Corruption Fund. Flag COA report `Kickback: Yes`.
4. Announce: *"The project succeeds. Approved Public Spending increases by [cost]."*

**Failure:**
1. Nothing changes.
2. COA report: `Spending: 0 · Kickback: No`.
3. Announce: *"The project has failed."*

## Information Signals

A failed project is suspicious if the Corrupt are suspected to be on the committee — they may have voted Oppose to avoid a kickback signal. A succeeded project with `Kickback: Yes` in the following Year's audit narrows down which committee members are Corrupt.