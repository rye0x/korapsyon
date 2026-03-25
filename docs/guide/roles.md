# Roles

Every player holds a hidden role card dealt at setup. Roles are never publicly revealed unless a player chooses to share — or is exposed.

## Role Summary

| Role | Team | Count (13p) | Night Action |
|---|---|---|---|
| Good Politician | Good | 2 | None |
| Corrupt Politician | Bad | 2 | Steal from treasury (optional) |
| Lawyer | Good | 1 | Protect one player |
| Ombudsperson | Good | 1 | Investigate one player |
| COA | Good | 1 | Receive audit report |
| Citizen | Good (passive) | 6 | None |

---

## Good Politician

**Team:** Good

May be elected President. May serve on project committees. Votes in jail votes (2 votes if President). No night action — their value is being a trustworthy, kickback-free committee member. Good Politician goal is to get involved in the projects to reach the Public Works Threshold.

::: info Strategic note
Good Politicians are the Corrupt's primary framing target. A Good Politician on their first strike is one vote away from permanent elimination — the Lawyer should prioritize covering them.
:::

---

## Corrupt Politician

**Team:** Bad

May be elected President. May serve on project committees same with Good Politician.

### Mutual Recognition
At setup, before Year 1, all Corrupt Politicians open their eyes to identify each other. This is their only guaranteed coordination window.

### Midnight Transaction *(Hidden Phase, optional — every Year)*
During the Hidden Phase, free (non-jailed) Corrupt Politicians collectively decide whether to steal from the Kaban ng Bayan. Stealing is **not mandatory** — they may skip any Year to avoid suspicion.

| Free Corrupt Politicians | Steal Amount (if they choose to steal) |
|---|---|
| 2 | 4 |
| 1 | 2 |

Stolen amount is added to the **[Corruption Fund tracker](/mechanics/kickbacks)** and deducted from the [Kaban ng Bayan / Treasury](/mechanics/treasury) privately. The public treasury decrease announcement the following Year will reflect it bundled with project costs.

### Project Kickback *(Governance Phase — automatic)*
When a Corrupt Politician is on a successful project committee, the kickback printed on the [project card](/mechanics/projects) is automatically added to the **[Corruption Fund tracker](/mechanics/kickbacks)**. Kickback amounts:

| Project type | Kickback on card |
|---|---|
| Small project | 1 – 2 |
| Large project | 3 – 5 |

### Suppress Audit *(Hidden Phase — costs 1 from steal)*
During their Hidden Phase turn, Corrupt Politicians may choose to suppress the COA's audit for that Year. When suppressed, the COA receives a falsified report:

```
Official spending: 0
Kickback: No
```

**Cost:** Suppress Audit reduces the steal amount by 1 for that Year (2 free → steal 3 instead of 4; 1 free → steal 1 instead of 2). Suppression cannot be used in a Year they chose not to steal.

- Not announced. COA cannot distinguish a real audit from a falsified one.
- May be used any Year the Corrupt choose to steal.
- Moderator records suppression privately.

This is part of the full step-by-step flow in [Moderator Reference](/guide/moderator-reference).

::: warning Strike system
A Corrupt Politician jailed for the first time serves a 3-year suspension. Jailed a second time, they are **permanently eliminated**. If both Corrupt Politicians are permanently eliminated, Good wins immediately.
:::

---

## Lawyer

**Team:** Good

### Legal Protection *(Hidden Phase)*
Each Year, choose one active player to protect. If that player receives a majority jail vote this Year, the jailing is **blocked** — no strike is recorded.

See the detailed strike + elimination rules in [Jail System](/mechanics/jail).

- Protection is secret until triggered.
- Lawyer may protect themselves.
- Protection does not carry over to the next Year.

**Announcement when triggered:**
> *"The attempted jailing of [Name] has failed due to legal protection."*

::: tip Priority targets
Protect Good Politicians on their first strike — a second jail means permanent elimination. Protecting the Ombudsperson before they use Witness is also high value.
:::

---

## Ombudsperson

**Team:** Good

### Investigation *(Hidden Phase)*
Each Year, choose one active player to investigate. The moderator privately reveals their **alignment**: Good-aligned or Bad-aligned.

- Result is for the Ombudsperson only.
- Result expires at the end of the Year.
- Ombudsperson decides whether and when to share during Discussion.

### Witness *(Public Phase — once per game)*
The Ombudsperson may publicly reveal their current Year's investigation result during the Discussion phase. This immediately triggers a **runoff vote** — the table votes only on whether to jail that specific player, separate from the normal jail vote.

This directly ties into the [Jail System](/mechanics/jail).

- Witness can only be used once per game.
- Using Witness publicly identifies the Ombudsperson — they become a high-value target for Bad going forward.
- The normal jail vote still happens after the Witness runoff.
- Lawyer protection applies to the Witness runoff vote as normal.

::: warning Burn your cover wisely
Once Witness is used, the Ombudsperson's identity is known. Time it for when the target is on a first strike or when the game is late enough that the tradeoff is worth it.
:::

---

## COA (Commission on Audit)

**Team:** Good

### Audit Report *(Hidden Phase, Year 2 onward)*
At the start of each Hidden Phase, COA receives last Year's audit from the moderator:

```
Official project spending: [X]
Kickback occurred: Yes / No
Committee votes: [Player]=Support/Oppose, [Player]=Support/Oppose, ...
```

The audit reveals **how each committee member voted** in last Year's project — not just whether a kickback occurred. This is information no one else has. A Corrupt Politician who voted Support to earn a kickback is now traceable by name.

COA does not learn the Midnight Transaction theft amount directly — but can estimate it by comparing the public treasury decrease to the official spending figure.

**Year 1:** COA receives *"No prior audit available."*

COA may share any or all findings during Discussion. They are not required to share anything.

::: tip Strategic use
COA knows who voted Support last Year. A player who was on the committee, voted Support, and a kickback occurred — that's a strong lead. Sharing selectively is more powerful than dumping everything at once.
:::

::: warning Audit reliability
Corrupt Politicians may suppress the audit any Year they steal, at a cost of 1 from their steal amount. When suppressed, COA receives a falsified report — `Spending: 0, Kickback: No, Votes: [blank]` — with no indication of suppression. COA cannot distinguish a real audit from a falsified one, meaning vote breakdown data also carries uncertainty once suppression is suspected.
:::

---

## Citizen

**Team:** Good (passive)

No special abilities. Votes in jail votes, participates in Discussion. Citizens are the bulk of the committee pool — the cover that lets Corrupt Politicians hide in larger committees.