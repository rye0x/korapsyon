# Moderator Reference

## Moderator Trackers (what you update while you run)

| Tracker | What it tracks | Updated when |
|---|---|---|
| Corruption Fund (private) | Bad's accumulated wealth (theft + kickbacks) | After each Midnight Transaction; after each successful project with Corrupt on committee |
| Current Year treasury decrease (private) | The amount to announce as last Year’s “decrease” next Year | Hidden phase + governance (theft + successful project cost) |
| COA audit report (private) | Official spending + kickback yes/no + committee vote breakdown (real or falsified) | After project resolution (and after any audit suppression choice) |
| Strike counter (public) | Per-player jail count | After each successful jail |
| Witness used (private) | Whether Ombudsperson has used Witness this game | When invoked |

## Setup (before Year 1)

Pick your player count (9–16). Set the win thresholds from the table:

| Players | Approved Public Spending target (Good) | Corruption Fund target (Bad) |
|---|---|---|
| 9–10 | 16 | 14 |
| 11–12 | 20 | 17 |
| 13–14 | 24 | 20 |
| 15–16 | 28 | 23 |

Set the starting trackers (just “mark 0”):

Set `Approved Public Spending` to `0` and `Corruption Fund` to `0`. Every player starts with `0 strikes`, and is neither suspended nor permanently eliminated. President serves for `2 Years`. First jail means a `3-year suspension` (return at the start of Year `Y+4`), and second jail means permanent elimination immediately.

Set the Kaban ng Bayan number on the board (the actual starting number is only for display).
It is NOT a bankruptcy win condition. What matters is the public signal of “decrease last Year”.

Before Year 1 starts, do Corrupt recognition:

Corrupt Politicians open their eyes, identify each other, then decide whether to do the optional first Midnight Transaction.
If they steal at the start:
If both free Corrupt Politicians steal, theft this Year is `4`. If only one free Corrupt Politician steals, theft this Year is `2`.

Record that steal privately:
Add the steal to `Corruption Fund`, and deduct it from the treasury ledger privately (players never need to know the exact split).

## Turn Flow (one moderator-run sequence per Year)

### Year 1

1. Distribute role cards; players read silently.
2. Midnight Transaction window (Corrupt only, optional).
3. Hidden Phase (everyone else keeps eyes closed).
4. Public Phase (announcement → governance → votes → win check).
5. End-of-year storage (what drives next Year’s public signal + COA audit).

Corrupt recognition + optional first theft (run at step 2):

```text
Corrupt Politicians, open your eyes.
Will you steal on the first Midnight Transaction? Signal yes or no silently.
Corrupt Politicians, close your eyes.
```

If they choose to steal, record the steal amount (2 free Corrupt => 4, 1 free Corrupt => 2) to [Corruption Fund](/mechanics/kickbacks) and deduct it from [Kaban ng Bayan / Treasury](/mechanics/treasury) privately.

What to say / do (script):

```text
Everyone close your eyes.

Lawyer, open your eyes. Choose one player to protect. Lawyer, close your eyes.
Ombudsperson, open your eyes. Choose one player to investigate. Ombudsperson, close your eyes.
COA, open your eyes. No prior audit available. COA, close your eyes.

Everyone, open your eyes.
```

## Full Moderator Voice Script (single flow)

This is the “speak exactly this” script. Use it each Year, swapping placeholders like `[Name]`, `[cost]`, `[X]`, and `[Year]`.

```text
Everyone close your eyes.

Lawyer, open your eyes. Choose one player to protect. Lawyer, close your eyes.
Ombudsperson, open your eyes. Choose one player to investigate. Ombudsperson, close your eyes.

COA, open your eyes.
[Year 1: "No prior audit available."]
[Year 2+: Show audit card — official spending, kickback yes/no, committee vote breakdown.]
COA, close your eyes.

[Year 2+: Free Corrupt Politicians, open your eyes.]
[Year 2+: Will you steal this Year? Signal yes or no silently.]
[Year 2+: If yes: Suppress Audit? Costs 1 from your steal. Signal yes or no silently.]
[Year 2+: Corrupt Politicians, close your eyes.]

Everyone, open your eyes.

[Announce last Year’s treasury decrease]
[Year 1: "No previous treasury report is available."]
[Year 2+: "The Kaban ng Bayan decreased by [X] last Year."]

[Release suspended players (if any). Announce first strike if needed.]

[Elect President if needed.]
[If President already in office: "The current President remains [Name]."]

All active non-jailed players must now pay 1 in revenue.

President, here are your two project cards. Choose one.
President, choose your committee.
Selected committee members, cast your secret Support/Oppose votes.

Resolve the project.
[If succeeded: "The project succeeds. Approved Public Spending increases by [cost]."]
[If succeeded and Corrupt was on the committee: record the kickback privately for next Year’s COA.]
[If failed: "The project has failed."]

You may now discuss.
[Ombudsperson may invoke Witness now.]
[If Witness invoked: run the Witness runoff vote first.]

We will now vote to jail one player.
President vote counts as 2; everyone else counts as 1. Majority required.
Count votes.

Apply Lawyer protection if the majority would jail the protected target.
Apply strike rule: first jail = suspension; second jail = permanent elimination.

Check win conditions.
Year [Year] ends. Prepare for Year [Year+1].
```

Now run the Public Phase in order:

1. Announce:

   ```text
   No previous treasury report is available.
   ```
2. Release check: none on Year 1.
3. Elect first President (President serves for 2 Years; cannot be jailed while in office).
   Say:

   ```text
   We will now elect a President. The President serves for 2 Years, cannot be jailed while in office, has 2 votes in the jail vote, and selects the project committee.
   ```
4. Collect revenue:

   ```text
   All active, non-jailed players must now pay 1 in revenue.
   ```
   ([Treasury](/mechanics/treasury))
   (Suspended players pay nothing; eliminated players are out of the game.)
5. Governance:

   ```text
   President, here are your two project cards. Choose one.
   President, pick your committee.
   Committee members, cast your secret Support/Oppose votes.
   ```
   Then resolve the project. If it succeeds (majority Support):
   ```text
   The project succeeds. Approved Public Spending increases by [cost].
   ```
   If a Corrupt was on the successful committee, record the kickback privately for next Year’s COA. If it fails:
   ```text
   The project has failed.
   ```
   (No spending gain; no kickback is recorded.)
6. Discussion:

   ```text
   You may now discuss.
   ```
   Ombudsperson may invoke [Witness](/guide/roles) once per game. If they do:

   ```text
   “I am the Ombudsperson. I investigated [Name] this Year. They are [Good/Bad]-aligned.”
   “We will now vote to jail [Name] (Witness vote). President vote counts as 2; everyone else counts as 1. Majority required.”
   ```

   If the Lawyer is protecting that named target, the Witness jailing attempt is blocked (no strike is applied). After the Witness vote resolves (jail or not), continue to the normal jail vote.
7. Jail vote:

   ```text
   We now vote to jail one player. Active, non-suspended players may vote. The President’s vote counts as 2. Majority required.
   ```
   Apply Lawyer protection + strike rules immediately (see [Jail System](/mechanics/jail)).
   When you resolve the jail vote, use the following announcements:
   ```text
   If blocked by Lawyer:
   “The attempted jailing of [Name] has failed due to legal protection.”

   If this is their first jail (first strike):
   “[Name] has been jailed. They will return in 3 Years. This is their first strike.”

   If this is their second jail:
   “[Name] has been permanently eliminated.”
   (Reveal their role card as required.)
   ```
8. Win check:
   Check elimination-trigger wins first (if both Corrupt are eliminated => Good wins; if both Good Politicians are eliminated => Bad wins). If neither elimination win triggers, check threshold wins against the Setup table (Good = Approved Public Spending target; Bad = Corruption Fund target). See [Win Conditions](/guide/win-conditions).
9. End-of-year storage (private moderator math):
   Compute “last Year’s treasury decrease” = theft (if any) + successful project cost (if the project succeeded). Store next Year’s COA audit inputs (official spending, whether a kickback occurred, and the committee’s Support/Oppose vote breakdown). If corruption used Suppress Audit last Year, make the stored COA audit falsified as specified.

### Year 2+

The Year structure is the same, but the hidden phase and the opening of the public phase change.

Hidden Phase (what the moderator cues):

```text
COA, open your eyes. Show last Year’s audit card. COA, close your eyes.

Corrupt Politicians, open your eyes. Will you steal this Year? Signal yes or no silently.
If you choose to steal: Suppress Audit? Costs 1 from your steal. Signal yes or no silently.
Corrupt Politicians, close your eyes.
```

Public Phase (what the moderator announces first):

1. Announce:

   ```text
   The Kaban ng Bayan decreased by [X] last Year.
   ```
   Here, `X` is “the theft you did (if any) + the cost of the project if the project succeeded.” Players never get the split; COA does.
2. Release any suspended players (if term ended). If someone is returning from their first jail, announce it as a public first strike.
   ```text
   “[Name] has served their suspension and is now released. This is their first strike.”
   ```
3. Then continue with the same Public Phase steps as Year 1 (elect/confirm President, collect revenue, governance, discussion, jail vote, win check).
   If the President term ended (or there is no President), use the same election line as Year 1. Otherwise confirm:

   ```text
   The current President remains [Name].
   ```

During Discussion, COA may reveal their audit findings (official spending, kickback yes/no, and the committee vote breakdown). If a Corrupt suppressed the audit last year, COA will receive the falsified audit accordingly ([Suppress Audit](/guide/roles)).

When COA reveals, you can cue them with:

```text
COA audit: Official spending = [X]. Kickback = [Yes/No]. Committee votes: [Player]=[Support/Oppose] …
```

---

## Rule Reminders (full details live in the mechanics pages)

For the exact strike/elimination + jail-vote math, see [Jail System](/mechanics/jail).

For what counts as “the treasury decrease” and how COA audit relates to the public signal, see [Treasury](/mechanics/treasury).

For project resolution + where Approved Public Spending and kickbacks are applied, see [Projects](/mechanics/projects) and [Kickbacks](/mechanics/kickbacks).