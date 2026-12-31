# Moderator Reference

A simple guide for the admin running the table.

## Trackers at a Glance

| Tracker | Public or Private | Notes |
|---|---|---|
| Public Spending | Good only | Goes up when a Good Politician sat on a winning committee (regardless of vote) |
| Corruption Fund | Bad only (private) | Theft + kickbacks. Suhol and Tokhang spend from this |
| Kaban ng Bayan | Public | Drops from theft and project cost. Refilled by yearly revenue |
| Strike counter | Public | 0, 1, or 2 per player |
| President term | Public | 2 Years. Auto ends after the second Year |

## Setup

1. Everyone joins the room. The admin device runs the table and never holds a role.
2. Tell players to read their role on their own screen.
3. Trackers start at zero. Kaban ng Bayan starts at the player count.
4. Run role recognition: each role opens eyes when called, then closes. Corrupt open eyes together to see each other.

## Targets by Player Count

| Players | Public Spending Target | Corruption Fund Target |
|---|---|---|
| 13 | 24 | 20 |
| 14 | 26 | 22 |
| 15 | 28 | 23 |
| 16 | 30 | 25 |

---

## Setup Script (Before Year 1)

Read this out loud, slowly. Pause where players need to act.

```text
Welcome to Korapsyon. Please open the room on your phone and pick a seat name.

Read your role card on your own screen. Do not show it to anyone.

Now everyone, close your eyes.

Corrupt Politicians, open your eyes and quietly look around.
Remember each other. You are a team.
Corrupt Politicians, close your eyes.

Lawyer, open your eyes. I now know who you are.
Lawyer, close your eyes.

Ombudsperson, open your eyes. I now know who you are.
Ombudsperson, close your eyes.

COA, open your eyes. I now know who you are.
COA, close your eyes.

Everyone, open your eyes. We begin Year 1.
```

---

## Year 1 Script

Year 1 has no audit yet and no last Year drop to announce. Everything else runs the same way as later Years.

### Year 1 Night Phase

```text
Everyone, close your eyes.

Lawyer, open your eyes.
Point at one player to Protect this Year.
Protect blocks both jailing and Tokhang on that player.
Lawyer, close your eyes.

Ombudsperson, open your eyes.
Point at one player to investigate.
[I show you Good aligned or Bad aligned on a card.]
Ombudsperson, close your eyes.

Good Politicians, open your eyes.
Do you want to use Auto Jail?
Cost is half the Public Spending target.
This directly jails the target — no table vote is held.
Signal yes or no silently.
Good Politicians, close your eyes.

Corrupt Politicians, open your eyes.
Do you all agree to steal this Year? The vote must be unanimous.
Signal yes or no silently.
Do you want to use Suhol? Cost is 3 from the Corruption Fund. The COA will be silenced for one Discussion.
Do you want to use Tokhang? Cost is half the Corruption Fund target. You may remove a player from the game.
Corrupt Politicians, close your eyes.

COA, open your eyes.
No project last year. There is nothing to audit yet.
COA, close your eyes.

Everyone, open your eyes. We begin the Day Phase.
```

After eyes open, log in private:
- If Corrupt agreed to steal, add the steal amount (= free Corrupt count) to the Corruption Fund and pull from the Kaban ng Bayan.
- If Suhol was used, pull 3 from the Corruption Fund and mark the COA as silenced this Year. Suhol also refunds the Year's steal (up to 3) back to the Kaban ng Bayan.
- If Tokhang was used, pull the cost from the Corruption Fund and remove the target unless the Lawyer Protected them this Year.
- If Auto Jail was used, pull the cost from Public Spending and apply a strike to the target immediately (Lawyer Protect blocks).

### Year 1 Day Phase

```text
There is no treasury report yet. This is the first Year.

We will now elect a President.
The President serves for 2 Years.
The President cannot be jailed while in office.
The President's vote in the jail vote counts as 2.
The President picks the project and the committee.
Please vote for your candidate.

[Announce the winner.]
[Name] is President through Year 2.

All active players, please pay 1 in revenue to the Kaban ng Bayan.
Suspended and removed players pay nothing.

President, here are your two project cards. One small, one large. Choose one.
President, choose your committee. The committee size is on the card.

Committee members, cast your secret vote. Support or Oppose.

[Tally the votes.]
The project [succeeds / fails].

You may now discuss.
[The Ombudsperson may share what they learned this Year. It is normal table talk. They can hint or fully reveal. There is no special vote.]
```

After Discussion, run the jail vote:

```text
We will now hold the jail vote.
Active players who are not suspended may vote.
The President's vote counts as 2. Majority wins.

[Tally the votes. Apply Lawyer Protect first.]
```

Then read the right line from the [Jail Outcomes](#jail-outcomes) table.

End the Year:
- Save the audit for the COA: kickback yes or no.
- Save the treasury drop = theft + project cost (if it succeeded).
- Run the [Win check](/guide/win-conditions).

---

## Year 2 and Beyond Script

From Year 2 on, two new things happen at the start of the day. Everything else is the same.

### Year 2+ Night Phase

```text
Everyone, close your eyes.

Lawyer, open your eyes.
Point at one player to Protect this Year.
Protect blocks both jailing and Tokhang on that player.
Lawyer, close your eyes.

Ombudsperson, open your eyes.
Point at one player to investigate.
[I show you Good aligned or Bad aligned on a card.]
Ombudsperson, close your eyes.

Good Politicians, open your eyes.
Auto Jail this Year, yes or no?
Good Politicians, close your eyes.

Free Corrupt Politicians, open your eyes.
Steal this Year, yes or no? Unanimous.
Suhol, yes or no? Cost is 3 from the Corruption Fund.
Tokhang, yes or no? Cost is half the Corruption Fund target.
Corrupt Politicians, close your eyes.

COA, open your eyes.
[Show last Year's audit. The app delivers it to your inbox.]
[If Suhol was used, the audit still shows the real numbers but you cannot speak in Discussion this Year.]
COA, close your eyes.

Everyone, open your eyes. We begin the Day Phase.
```

### Year 2+ Day Phase

```text
The Kaban ng Bayan decreased by [X] last Year.

[If a player is back from suspension this Year:]
[Name] has served their suspension and is back. This is their first strike.

[If the President's term continues:]
The current President is still [Name].

[If the term ended or there is no President, run a new election as in Year 1.]

All active players, please pay 1 in revenue.

President, here are your two project cards. Choose one.
President, choose your committee.
Committee members, cast your secret vote.

[Tally the votes. Resolve the project.]
The project [succeeds / fails].

You may now discuss.
[The COA may share the audit, unless silenced by Suhol.]
[The Ombudsperson may share their investigation result. It is normal talk, not a special action.]

We will now hold the jail vote.
Active players who are not suspended may vote.
The President's vote counts as 2. Majority wins.
```

End the Year:
- Save the audit for next Year.
- Save the treasury drop.
- Run the win check.
- Move on to the next Year.

---

## Project Resolution Cheat Sheet

When the committee vote ends:

- **Success** (every vote is Support).
  - Pull the project cost from the Kaban ng Bayan privately.
  - If a Good Politician was on the committee (regardless of vote), raise Public Spending by the cost.
  - If a Corrupt Politician was on the committee (regardless of vote), add the kickback to the Corruption Fund and flag next Year's audit `Kickback: Yes`.
  - Say: *"The project succeeds."*
- **Failure** (one Oppose vote is enough).
  - Nothing changes.
  - Save the audit as `Kickback: No`.
  - Say: *"The project has failed."*

---

## Jail Outcomes {#jail-outcomes}

| Outcome | What to say |
|---|---|
| Lawyer Protect blocks | "The attempted jailing of [Name] has failed due to legal protection." |
| First jail | "[Name] has been jailed for 3 Years. First strike." |
| Second jail | "[Name] has been removed from the game." *(reveal the card)* |
| No majority | "No one is jailed this Year." |

---

## Quick Reference

**Steal amount = number of free Corrupt.**

| Free Corrupt | Steal |
|---|---|
| 3 | 3 |
| 2 | 2 |
| 1 | 1 |

**Suspension timing.**

| Jailed in Year | Misses | Returns at start of Year |
|---|---|---|
| Y | Y+1, Y+2 | Y+3 |

**While suspended:** no vote, no night action, no presidency, no committees, no revenue.

**Committee votes needed to win the project:**

| Size | Support needed |
|---|---|
| 1 | 1 |
| 3 | 3 |
| 5 | 5 |
| 7 | 7 |

**Ability costs:**

| Ability | Cost | Source |
|---|---|---|
| Suhol | 3 (also refunds the Year's steal up to 3 back to the Kaban ng Bayan) | Corruption Fund |
| Tokhang | half the Corruption Fund target | Corruption Fund |
| Auto Jail | half the Public Spending target | Public Spending |
| Lawyer Protect | free, every Year | none |

---

## Cross References

| Topic | See |
|---|---|
| Jail and strikes | [Jail System](/mechanics/jail) |
| Treasury and COA inference | [Treasury](/mechanics/treasury) |
| Projects and committees | [Projects](/mechanics/projects) |
| Kickbacks and the fund | [Kickbacks](/mechanics/kickbacks) |
| Win checks | [Win Conditions](/guide/win-conditions) |
