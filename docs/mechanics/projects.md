# Projects

Projects are the main way Good pushes toward the Public Spending target. They are also how Bad earns kickbacks into the Corruption Fund.

## Project Card

Each Year the President picks between **two project cards** (one small, one large). Each card has:

| Field | Description |
|---|---|
| Project name | Flavor only |
| Project cost | Pulled from the Kaban ng Bayan if the project succeeds. Also the amount added to Public Spending if a Good Politician sat on the committee (regardless of vote). |
| Kickback | Fixed amount added to the [Corruption Fund](/mechanics/kickbacks) if a Corrupt Politician sat on the committee (regardless of vote). |
| Required committee size | Odd number: 1, 3, 5, or 7 |

::: info Cost = Value
Project cost and project value are the same number. If a project costs 4, the team can earn 4 points of Public Spending. There is no separate value field.
:::

## Small vs Large

| | Small Project | Large Project |
|---|---|---|
| Cost or Value | Lower (2 to 3) | Higher (4 to 6) |
| Kickback on card | 1 to 2 | 3 to 5 |
| Committee size | Smaller (1 to 3) | Larger (5 to 7) |
| Corruption opportunity | Less | More. Bigger pool for Corrupt to hide in |

## Full Project List

These are every project card in the pool right now. Each Year the President is offered one random small card and one random large card.

### Small Projects

| # | Name | Cost or Value | Kickback | Committee Size |
|---|---|---|---|---|
| S1 | Barangay Road Repair | 2 | 1 | 1 |
| S2 | Public School Supplies | 2 | 1 | 3 |
| S3 | Community Health Center | 3 | 1 | 3 |
| S4 | Street Lighting Project | 2 | 2 | 1 |
| S5 | Water System Upgrade | 3 | 2 | 3 |
| S6 | Daycare Center Construction | 3 | 1 | 1 |
| S7 | Flood Control Drainage | 2 | 2 | 3 |
| S8 | Public Market Renovation | 3 | 2 | 3 |

### Large Projects

| # | Name | Cost or Value | Kickback | Committee Size |
|---|---|---|---|---|
| L1 | National Highway Extension | 5 | 4 | 7 |
| L2 | Provincial Hospital Expansion | 4 | 3 | 5 |
| L3 | Mass Transit System | 6 | 5 | 7 |
| L4 | Public University Campus | 5 | 3 | 5 |
| L5 | Irrigation Dam Project | 4 | 3 | 5 |
| L6 | Airport Terminal Upgrade | 6 | 5 | 7 |
| L7 | Seaport Modernization | 5 | 4 | 7 |
| L8 | Disaster Relief Housing | 4 | 3 | 5 |

::: info Reading the card
Cost or Value is the same number. It is pulled from the Kaban ng Bayan on success and is added to Public Spending if a Good Politician sat on the committee (regardless of vote). The Kickback column is the bonus added to the Corruption Fund if a Corrupt Politician sat on the committee (regardless of vote) when the project succeeds.
:::

## Committee Selection

- The President picks 1, 3, 5, or 7 members (odd numbers only).
- Only active players (not suspended, not removed) may be picked.
- The President may include themselves.

## Committee Vote

Each chosen committee member casts a secret vote of **Support** or **Oppose**.

- **Majority Support** (more than half) means the project succeeds.
- **Tie or majority Oppose** means the project fails.

| Committee size | Votes needed to succeed |
|---|---|
| 1 | 1 |
| 3 | 2 |
| 5 | 3 |
| 7 | 4 |

## Resolution

**Success:**
1. The moderator pulls the project cost from the Kaban ng Bayan privately.
2. If a Good Politician was on the committee (regardless of vote), Public Spending goes up by the project cost.
3. If a Corrupt Politician was on the committee (regardless of vote), the kickback printed on the card is added to the Corruption Fund. The COA report is flagged `Kickback: Yes`.
4. Each committee member's vote (Support or Oppose) is saved into next Year's COA audit.
5. Announce: *"The project succeeds."*

**Failure:**
1. Nothing changes.
2. The COA report is saved as `Spending: 0 · Kickback: No · Votes: [breakdown]`.
3. Announce: *"The project has failed."*

## Information Signals

Committee vote breakdowns are saved every Year (success or failure) and delivered to the COA the next Year. This means:

- A Corrupt who voted Support to earn a kickback is traceable by name in the next audit.
- A Corrupt who voted Oppose to sabotage a project is also on record. A pattern of Oppose votes from the same player across many Years looks suspicious.
- The audit is always accurate. Suhol can silence the COA for one Discussion, but the data the COA holds is real.

This makes the Support or Oppose call a real coin flip for Corrupt Politicians every time they sit on a committee.

The full flow of "President chooses, committee votes, project resolves" is spelled out in [Moderator Reference](/guide/moderator-reference).
