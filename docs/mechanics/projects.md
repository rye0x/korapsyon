# Projects

Projects are the primary mechanism through which Good advances toward the Approved Public Spending threshold — and through which Bad earns kickbacks into the Corruption Fund.

## Project Card

Each Year the President chooses between **two project cards** (one small, one large). The card contains:

| Field | Description |
|---|---|
| Project name | Flavor only |
| Project cost | Deducted from Kaban ng Bayan if succeeded; also the amount added to Approved Public Spending |
| Kickback | Fixed amount added to the [Corruption Fund](/mechanics/kickbacks) if a Corrupt Politician is on the committee and the project succeeds |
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
4. Record each committee member's vote (Support/Oppose) in the COA audit for next Year.
5. Announce: *"The project succeeds. Approved Public Spending increases by [cost]."*

**Failure:**
1. Nothing changes.
2. Store COA report: `Spending: 0 · Kickback: No · Votes: [breakdown]`.
3. Announce: *"The project has failed."*

## Information Signals

Committee vote breakdowns are recorded every Year — success or failure — and delivered to the COA the following Year. This means:

- A Corrupt who voted Support to earn a kickback is traceable by name in the next audit
- A Corrupt who voted Oppose to sabotage a project is also recorded — a pattern of Oppose votes from the same player across multiple Years is suspicious
- Suppress Audit hides the vote breakdown too — when suppressed, COA receives blank votes, not just a clean kickback result

This makes the Support/Oppose decision genuinely tense for Corrupt Politicians every time they are on a committee.

The full “President chooses → committee votes → project resolves” sequence is spelled out in [Moderator Reference](/guide/moderator-reference).