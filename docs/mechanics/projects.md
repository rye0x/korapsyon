# Projects

Projects are the primary mechanism through which Good advances toward the Approved Public Spending threshold — and through which Bad earns kickbacks.

## Project Card (President-only)

Each Year the President receives a private card showing:

| Field | Description |
|---|---|
| Project name | Flavor only |
| Project cost | Deducted from Kaban ng Bayan if it succeeds |
| Project value | Added to Approved Public Spending if it succeeds |
| Required committee size | Odd number between 1 and 7 |

The President chooses between **two projects** (small or large) each Year.

## Small vs. Large

| | Small Project | Large Project |
|---|---|---|
| Cost | Lower | Higher |
| Value | Lower | Higher |
| Committee size | Smaller | Larger |
| Corruption opportunity | Less | More (larger pool for Corrupt to hide in) |

## Committee Selection

- President selects 1, 3, 5, or 7 members (odd numbers only).
- Only active, non-jailed players may be selected.
- The President may include themselves.

## Committee Vote

Each selected committee member receives a secret vote slip and marks **Support** or **Oppose**.

- **Majority Support** (more than half) → project succeeds
- **Tie or majority Oppose** → project fails

::: warning Voting rule clarification
An earlier version used "1 Oppose = project fails." The current rule is **majority vote**. This gives Corrupt Politicians the choice between sabotaging a project (vote Oppose) or passing it to earn a kickback — a more interesting decision. Confirm with design team before locking.
:::

## Resolution

**Success:**
1. Moderator privately deducts project cost from Kaban ng Bayan.
2. Approved Public Spending increases by project value.
3. If any Corrupt Politician was on the committee, a kickback is generated and recorded privately.
4. COA report stored for next Year: `Official spending: [cost] · Kickback: Yes/No`
5. Announced publicly: *"The project succeeds. Approved Public Spending increases by [Y]."*

**Failure:**
1. Nothing changes.
2. COA report stored: `Official spending: 0 · Kickback: No`
3. Announced: *"The project has failed."*

## Information Signals

A failed project tells the table nothing directly, but a pattern of failures (especially on committees the Corrupt are suspected to be on) can be informative. A succeeded project with a kickback is revealed one Year later through the COA audit.

## Actual Projects Details
