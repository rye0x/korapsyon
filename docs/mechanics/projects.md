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
| S1 | Barangay Health Kits | 2 | 2 | 3 |
| S2 | Crop Insurance | 3 | 2 | 1 |
| S3 | Digital Gadget Procurement | 3 | 2 | 3 |
| S4 | Drainage System | 2 | 1 | 3 |
| S5 | E-Library | 3 | 2 | 1 |
| S6 | Farm Tools Distribution | 2 | 1 | 1 |
| S7 | Fertilizer Subsidy | 3 | 2 | 3 |
| S8 | Hospital Equipment Upgrade | 3 | 1 | 1 |
| S9 | School Supplies Distribution | 2 | 1 | 3 |
| S10 | Sidewalk Improvement | 2 | 1 | 1 |
| S11 | Streetlight Installation | 2 | 2 | 1 |
| S12 | Vaccination Drive | 3 | 1 | 3 |

### Large Projects

| # | Name | Cost or Value | Kickback | Committee Size |
|---|---|---|---|---|
| L1 | Agricultural Modernization Program | 5 | 4 | 7 |
| L2 | Bridge Development | 4 | 4 | 7 |
| L3 | Emergency Response System | 4 | 3 | 5 |
| L4 | Farm-To-Market Roads | 5 | 4 | 7 |
| L5 | Flood Control System | 6 | 5 | 7 |
| L6 | National Irrigation System | 4 | 5 | 7 |
| L7 | Public Hospital Expansion | 6 | 5 | 5 |
| L8 | Railway Feasibility Study | 4 | 3 | 5 |
| L9 | Regional Medical Center | 6 | 4 | 7 |
| L10 | School Renovation | 5 | 3 | 5 |
| L11 | State University Dormitory | 6 | 3 | 5 |
| L12 | Teacher Training Program | 5 | 5 | 5 |

::: info Reading the card
Cost or Value is the same number. It is pulled from the Kaban ng Bayan on success and is added to Public Spending if a Good Politician sat on the committee (regardless of vote). The Kickback column is the bonus added to the Corruption Fund if a Corrupt Politician sat on the committee (regardless of vote) when the project succeeds.
:::

## Committee Selection

- The President picks 1, 3, 5, or 7 members (odd numbers only).
- Only active players (not suspended, not removed) may be picked.
- The President may include themselves.

## Committee Vote

Each chosen committee member casts a secret vote of **Support** or **Oppose**.

- **Every member votes Support:** the project succeeds.
- **Any member votes Oppose:** the project fails. One Oppose vote is enough.

| Committee size | Votes needed to succeed |
|---|---|
| 1 | 1 |
| 3 | 3 |
| 5 | 5 |
| 7 | 7 |

## Resolution

**Success:**
1. The moderator pulls the project cost from the Kaban ng Bayan privately.
2. If a Good Politician was on the committee (regardless of vote), Public Spending goes up by the project cost.
3. If a Corrupt Politician was on the committee (regardless of vote), the kickback printed on the card is added to the Corruption Fund. The COA report is flagged `Kickback: Yes`.
4. Announce: *"The project succeeds."*

**Failure:**
1. Nothing changes.
2. The COA report is saved as `Kickback: No`.
3. Announce: *"The project has failed."*

## Information Signals

The COA receives a per-Year report for the previous project with just the project name and the kickback flag (`Yes` / `No`). Individual committee votes are **not** in the audit.

What that means in play:

- A `Kickback: Yes` flag tells the table at least one Corrupt was on the committee the President picked last Year. The committee composition is public, so suspicion lands on those names.
- The COA cannot prove who voted Support or Oppose. Reasoning about that is open table inference, not data.
- Suhol can silence the COA for one Discussion, but the flag itself stays accurate.

The full flow of "President chooses, committee votes, project resolves" is spelled out in [Moderator Reference](/guide/moderator-reference).
