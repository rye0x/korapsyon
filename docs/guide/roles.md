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
Good Politicians are the Corrupt's primary framing target. Being accused falsely is a real risk — the Corrupt will work to manufacture suspicion against them from Year 1.
:::

---

## Corrupt Politician

**Team:** Bad

### Mutual Recognition
At setup, before Year 1, all Corrupt Politicians open their eyes to identify each other. This is their only guaranteed coordination window.

### Midnight Transaction *(Hidden Phase, every Year)*
Free (non-jailed) Corrupt Politicians collectively choose how much to steal from the Kaban ng Bayan. The stolen amount is added to their private **Kickback Threshold tracker**.

| Free Corrupt Politicians | Steal Range |
|---|---|
| 2 | 3 – 5 |
| 1 | 1 – 3 |

The natural deterrent against always stealing max is the **public treasury decrease announcement** — a consistently large decrease on a year with a small or failed project signals heavy theft.

### Project Kickback *(Public Phase — Governance)*
When a Corrupt Politician is on a successful project committee, they earn a **kickback** added to their Kickback Threshold tracker. Kickback is variable and always larger than a Good Politician's per-head share.

### Suppress Audit *(Hidden Phase — costs 1 steal)*
During their Hidden Phase turn, Corrupt Politicians may choose to suppress the COA's audit for that Year. When suppressed, the COA receives a falsified report:

```
Official spending: 0
Kickback: No
```

**Cost:** The Corrupt Politicians must sacrifice **1 point from their steal amount** to fund the suppression. If only 1 Corrupt is free (steal range 1–3), suppressing reduces their effective steal by 1.

- Suppression is not announced. The COA cannot distinguish a real audit from a falsified one.
- May be used **any Year** — not once-per-game. The cost is the balancing factor.
- Moderator records suppression privately and adjusts the theft total accordingly.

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
Protecting the Ombudsperson or COA is high-value in early Years. Protecting a suspected-but-unconfirmed Good Politician later is often better when the Corrupt have narrowed their framing.
:::

---

## Ombudsperson

**Team:** Good

### Investigation *(Hidden Phase)*
Each Year, choose one active player to investigate. The moderator privately reveals the player's **alignment** only: **Good-aligned** or **Bad-aligned** — not their specific role.

- Result is for the Ombudsperson only.
- Result expires at the end of the Year.
- Ombudsperson decides whether and when to share findings during Discussion.

::: warning Alignment, not role
The Ombudsperson learns whether a player is on the Good or Bad team — not whether they are specifically a Corrupt Politician, Lawyer, COA, etc. A Citizen and a Good Politician both return "Good-aligned." This reduces how much a single investigation can confirm.
:::

::: warning Identity risk
If the Ombudsperson reveals results every Year, the Corrupt can identify them by process of elimination and target them for jailing. Timing the reveal is a key skill.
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

The COA does **not** learn the Midnight Transaction amount — only the project side. By subtracting the audit's official spending from the public treasury decrease, COA can estimate what was stolen.

**Year 1:** COA receives *"No prior audit available."*

COA may share findings during Discussion. They are not required to.

::: warning Audit reliability
Corrupt Politicians may use **Suppress Audit** any Year at the cost of 1 steal point. When used, COA receives a falsified report (`Spending: 0 · Kickback: No`) with no indication of suppression. COA cannot distinguish a real clean audit from a falsified one — any `Kickback: No` year carries uncertainty.
:::

---

## Citizen

**Team:** Good (passive)

No special abilities. Votes in jail votes, participates in Discussion. Citizens make up the bulk of the committee pool — the noise that gives Corrupt Politicians cover to hide in larger committees.