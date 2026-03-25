# Roles

Every player holds a hidden role card dealt at setup. Roles are never publicly revealed unless a player chooses to share — or is exposed.

## Role Summary

| Role | Team | Count (13p) | Night Action |
|---|---|---|---|
| Good Politician | Good | 2 | None |
| Corrupt Politician | Bad | 2 | Steal from treasury |
| Lawyer | Good | 1 | Protect one player |
| Ombudsperson | Good | 1 | Investigate one player |
| COA | Good | 1 | Receive audit report |
| Citizen | Good (passive) | 6 | None |

---

## Good Politician

**Team:** Good

May be elected President. May serve on project committees. Votes in jail votes (2 votes if President). No night action — their value is being a trustworthy, kickback-free committee member.

::: info Strategic note
Good Politicians are the corrupt's primary framing target. Being accused falsely is a real risk.
:::

---

## Corrupt Politician

**Team:** Bad

### Mutual Recognition
At setup, before Year 1, all Corrupt Politicians open their eyes to identify each other. This is their only guaranteed coordination window.

### Midnight Transaction *(Hidden Phase, every Year)*
Free (non-jailed) Corrupt Politicians collectively choose how much to steal from the Kaban ng Bayan.

| Free Corrupt Politicians | Steal Range |
|---|---|
| 2 | 3 – 5 |
| 1 | 1 – 3 |

See [Open Issues](/design/issues#steal-range) for the design debate on why a range exists.

### Project Kickback *(Public Phase — Governance)*
When a Corrupt Politician is on a successful project committee, they earn a **kickback** — a hidden bonus counted toward the Bad team's treasury target. Kickback is variable and always larger than a Good Politician's share.

### Suppress Audit *(Hidden Phase — once per game)*
During the Hidden Phase, after deciding their steal amount, free Corrupt Politicians may collectively choose to use **Suppress Audit**. When used, the COA receives a falsified report that Year:

```
Official spending: 0
Kickback: No
```

- The suppression is never announced — the COA cannot tell a real audit from a falsified one.
- Once-per-game. Cannot be used again after it is spent.
- Moderator records usage privately.

This ability exists to counter the COA's information advantage. Even a clean audit result carries doubt after the Corrupt have used suppression — or might use it.

::: warning Jailed state
A jailed Corrupt Politician loses their night stealing action. If **both** are jailed simultaneously, Good wins immediately.
:::

---

## Lawyer

**Team:** Good

### Legal Protection *(Hidden Phase)*
Each Year, choose one active player to protect. If that player receives a majority jail vote this Year, the jailing is **blocked**.

- Protection is secret until triggered.
- Lawyer may protect themselves.
- Protection does **not** carry over to the next Year.

**Announcement when triggered:**
> *"The attempted jailing of [Name] has failed due to legal protection."*

::: tip
Protecting the Ombudsperson or COA is often high-value — these roles hold private information the good side needs.
:::

---

## Ombudsperson

**Team:** Good

### Investigation *(Hidden Phase)*
Each Year, choose one active player to investigate. The moderator privately reveals: **Good** or **Bad**.

- Result is for the Ombudsperson only — no automatic public announcement.
- Result is visible only for that Year (disappears at Year end in digital play).
- Ombudsperson decides whether and when to share findings during Discussion.

::: warning
If the Ombudsperson reveals results every Year, the Corrupt can identify them by process of elimination and target them for jailing.
:::

---

## COA (Commission on Audit)

**Team:** Good

### Audit Report *(Hidden Phase, Year 2 onward)*
At the start of each Hidden Phase, COA receives last Year's audit from the moderator:

```
Official project spending: [X]
Kickback occurred: Yes / No
```

The COA does **not** learn the Midnight Transaction amount — only the project side. The public treasury decrease announcement includes both, so COA can subtract to estimate theft.

**Year 1:** COA receives *"No prior audit available."*

COA may share findings during Discussion. They are not required to.

::: warning Audit reliability
The Corrupt Politicians have a once-per-game **Suppress Audit** ability. When used, the COA receives a falsified report (`Spending: 0 · Kickback: No`) with no indication it was suppressed. COA cannot distinguish a real clean audit from a falsified one — meaning even a `Kickback: No` result carries uncertainty once the table suspects suppression may have been used.
:::

---

## Citizen

**Team:** Good (passive)

No special abilities. Votes in jail votes, pays taxes, participates in Discussion. Citizens are the noise that makes deduction harder — and the pool from which the President builds committees.