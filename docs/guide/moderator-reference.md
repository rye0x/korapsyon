# Moderator Reference

## Moderator Trackers

| Tracker | What it tracks | Updated when |
|---|---|---|
| Corruption Fund *(private)* | Bad's net wealth: theft + kickbacks minus Suhol and Tokhang spend | After Nakaw, after kickbacks, after every Suhol or Tokhang |
| Current Year treasury drop *(private)* | Amount to announce as last Year's drop next Year | End of Hidden Phase (theft) and end of Governance (project cost if it succeeded) |
| COA audit report *(private)* | Official spending, kickback yes or no, and committee votes | After project resolution |
| Strike counter *(public)* | Per player jail count | After each successful jail |
| Witness used *(private)* | Whether the Ombudsperson has used Witness this game | When invoked |
| Lawyer Save used *(private)* | Whether the Lawyer has used the once per game Save | When invoked |
| President term *(public)* | Year the current President took office | On election; auto ends after 2 Years |

---

## Setup (Before Year 1)

**1. Prepare materials.**
- Open the room in the app and have every player join.
- The admin device runs the moderator side and never holds a role.

Say:
```text
Everyone, silently read your role on your own device.
```

**2. Set win thresholds.**

The app sets these from the player count, but for reference:

| Players | Public Spending target (Good) | Corruption Fund target (Bad) |
|---|---|---|
| 13 | 24 | 20 |
| 14 | 26 | 22 |
| 15 | 28 | 23 |
| 16 | 30 | 25 |

**3. Trackers start at zero.**
- Public Spending = 0
- Corruption Fund = 0
- Every player: 0 strikes, active

**4. Set the Kaban ng Bayan.** The starting number equals the player count.

**5. Role recognition.**

After everyone reads their card, the moderator calls each role one by one to confirm.

```text
Everyone close your eyes.

Good Politicians, open your eyes.
Good Politicians, close your eyes.

Corrupt Politicians, open your eyes and identify each other.
Corrupt Politicians, close your eyes.

Lawyer, open your eyes.
Lawyer, close your eyes.

Ombudsperson, open your eyes.
Ombudsperson, close your eyes.

COA, open your eyes.
COA, close your eyes.

Everyone, open your eyes.
```

---

## Year 1 — Full Sequence

### Hidden Phase

```text
Everyone close your eyes.

Lawyer, open your eyes. Choose one active player to Protect this Year.
You may also choose one player to Save from Tokhang. Save can be used once in the whole game.
Lawyer, close your eyes.

Ombudsperson, open your eyes. Choose one active player to investigate.
[Privately indicate: Good aligned or Bad aligned.]
Ombudsperson, close your eyes.

Good Politicians, open your eyes.
Do any of you wish to trigger Auto Jail? Signal yes or no silently.
(Auto Jail costs half the Public Spending target. It forces a jail vote on a chosen target in the Public Phase.)
Good Politicians, close your eyes.

Corrupt Politicians, open your eyes.
Will you ALL steal this Year? Signal yes or no silently. The vote must be unanimous.
Do any of you wish to use Suhol (silence COA, costs 3 from the Corruption Fund)?
Do any of you wish to use Tokhang (remove a player, costs half the Corruption Fund target)?
Corrupt Politicians, close your eyes.

COA, open your eyes.
No project last year.
COA, close your eyes.

Everyone, open your eyes.
```

If Corrupt steal, record the steal amount (= number of free Corrupt) into the Corruption Fund and pull it from the Kaban ng Bayan privately. Add it to the Year 1 treasury drop tracker.
If Suhol is used, pull 3 from the Corruption Fund and mark COA as silenced this Year.
If Tokhang is used, pull half the Corruption Fund target from the Corruption Fund and remove the target unless the Lawyer Saved them.
If Auto Jail is triggered, pull half the Public Spending target from Public Spending and queue a forced jail vote on the target during the Public Phase (Lawyer Protect can still block).

### Public Phase

**Step 1: Treasury announcement.**
```text
No previous treasury report is available.
```

**Step 2: Release check.** None on Year 1.

**Step 3: Elect President.**
```text
We will now elect a President. The President serves for 2 Years,
cannot be jailed while in office, has 2 votes in the jail vote,
and selects the project committee.
```
After election: `[Name] is President through Year [X].`

**Step 4: Collect revenue.**
```text
All active players (not jailed and not removed) must now pay 1 in revenue.
```
*(Suspended players pay nothing. Removed players are out.)*

**Step 5: Governance.**
```text
President, here are your two project cards. Choose one.
President, choose your committee.
Selected committee members, cast your secret Support or Oppose votes.
```

Resolve:
- **Success** (majority Support): pull project cost from Kaban ng Bayan privately. If a Good Politician on the committee voted Support, raise Public Spending by the project cost. If a Corrupt Politician on the committee voted Support, add the kickback to the Corruption Fund privately and flag next Year's COA report `Kickback: Yes`. Save each member's vote for next Year's COA audit.
  ```text
  The project succeeds.
  ```
- **Failure**: nothing changes. Save the COA report as `Spending: 0 · Kickback: No · Votes: [breakdown]`.
  ```text
  The project has failed.
  ```

**Step 6: Discussion.**
```text
You may now discuss.
```
If the Ombudsperson invokes Witness:
```text
"I am the Ombudsperson. I investigated [Name] this Year. They are [Good/Bad] aligned."
We will now vote to jail [Name] in a Witness runoff vote.
The President's vote counts as 2. Everyone else counts as 1. Majority required.
```
Apply Lawyer Protect to the runoff if it fits, then move on to the normal jail vote.

**Step 7: Jail vote.**
```text
We now vote to jail one player. Active players who are not suspended may vote.
The President's vote counts as 2. Majority required.
```
Apply Lawyer Protect first, then apply the strike rule:

| Outcome | Announcement |
|---|---|
| Lawyer blocks | *"The attempted jailing of [Name] has failed due to legal protection."* |
| First jail (no prior strike) | *"[Name] has been jailed. They will return in 3 Years. This is their first strike."* |
| Second jail (on a first strike) | *"[Name] has been removed from the game."* *(Reveal the role card.)* |
| No majority | *"No player got a majority. No one is jailed this Year."* |

**Step 8: Win check.**
Check removal wins first. If every Corrupt Politician is out, Good wins. If both Good Politicians are out, Bad wins. Then check threshold wins. Public Spending at or above the target gives Good the win. Corruption Fund at or above the target gives Bad the win. If both fire in the same Year, Good wins.

**Step 9: End of year storage (private).**
- Compute the Year 1 treasury drop = theft (if any) + project cost (if the project succeeded).
- Save COA audit inputs for Year 2: official spending, kickback yes or no, and the committee vote list.

---

## Year 2+ — Changes to the Standard Flow

### Hidden Phase

```text
Everyone close your eyes.

Lawyer, open your eyes. Choose one active player to Protect this Year.
Save is still available if it has not been used.
Lawyer, close your eyes.

Ombudsperson, open your eyes. Choose one active player to investigate.
[Privately indicate: Good aligned or Bad aligned.]
Ombudsperson, close your eyes.

Free Corrupt Politicians, open your eyes.
Will you all steal this Year? Signal yes or no silently. Unanimous.
Do any of you wish to use Suhol (3 from the Corruption Fund)?
Do any of you wish to use Tokhang (half the Corruption Fund target)?
Corrupt Politicians, close your eyes.

COA, open your eyes.
[Show last Year's audit card: official spending, kickback yes or no, committee vote list.]
COA, close your eyes.

Everyone, open your eyes.
```

**How to pass the audit to COA in person:**
The app does this for you. The COA player gets an inbox dialog with the report. If you are running paper, write last Year's audit on a notecard and show it silently before COA closes their eyes:
```
Spending: [X]
Kickback: Yes / No
Votes: [Name]=Support/Oppose, [Name]=Support/Oppose, ...
```

If Suhol was used this Year, the COA still sees the real numbers but the app shows a mute banner. The COA cannot speak during Discussion this Year.

**Moderator records (if Corrupt steal):**
- Steal amount = number of free Corrupt Politicians, added to the Corruption Fund.

### Public Phase (opening changes only)

**Step 1: Treasury announcement.**
```text
The Kaban ng Bayan decreased by [X] last Year.
```
`X` = theft (if any) + project cost (if the project succeeded). Players never learn the split.

**Step 2: Release suspended players.**
If a player's suspension ends this Year:
```text
[Name] has served their suspension and is now back. This is their first strike.
```

**Step 3: President check or election.**
- If the term is still going: `The current President remains [Name].`
- If the term ended or there is no President, run the election from Year 1.

Steps 4 to 9 are the same as Year 1.

---

## Quick Reference Reminders

**Steal amounts (when Corrupt choose to steal):**

| Free Corrupt | Steal Amount |
|---|---|
| 3 | 3 |
| 2 | 2 |
| 1 | 1 |

**Jail timing:**

| Jailed in Year | Misses | Returns at start of Year |
|---|---|---|
| Y | Y+1, Y+2 | Y+3 |

**While suspended:** no vote, no night action, no presidency, no committees, no revenue.

**Committee votes needed to succeed:**

| Committee size | Support votes needed |
|---|---|
| 1 | 1 |
| 3 | 2 |
| 5 | 3 |
| 7 | 4 |

---

## Rule Cross References

| Topic | See |
|---|---|
| Strike and removal math, jail vote details | [Jail System](/mechanics/jail) |
| Treasury drop math and COA inference | [Treasury](/mechanics/treasury) |
| Project resolution and Public Spending | [Projects](/mechanics/projects) |
| Kickback amounts and the Corruption Fund | [Kickbacks](/mechanics/kickbacks) |
| Win condition check order | [Win Conditions](/guide/win-conditions) |
