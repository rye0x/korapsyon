# Game Flow

## Full Structure

```
SETUP
 ├─ Distribute roles
 └─ Corrupt Recognition + first Midnight Transaction

YEAR LOOP (repeat until win condition)
 │
 ├─ HIDDEN PHASE
 │   ├─ 1. Lawyer — choose protection target
 │   ├─ 2. Ombudsperson — investigate one player
 │   ├─ 3. COA — receive prior year audit (Year 2+)
 │   └─ 4. Corrupt Politicians — steal + optional Suppress Audit (Year 2+)
 │
 ├─ PUBLIC PHASE
 │   ├─ 1. Announce previous Year treasury decrease
 │   ├─ 2. Release jailed players (if term ended)
 │   ├─ 3. Elect President (if needed)
 │   ├─ 4. Collect taxes (all active non-jailed players)
 │   ├─ 5. GOVERNANCE
 │   │       ├─ President receives project card (private)
 │   │       ├─ President selects committee (1–7, odd only)
 │   │       ├─ Committee casts secret votes
 │   │       └─ Resolve project
 │   ├─ 6. Discussion (open floor)
 │   ├─ 7. Jail Vote
 │   └─ 8. Win Check
 │
 └─ END YEAR
     ├─ Store treasury decrease
     ├─ Store COA report
     └─ Advance Year counter
```

---

## Setup

1. Moderator prepares role cards, project cards, vote slips, COA notepad, and all trackers (including Bad's private Kickback Threshold tracker).
2. Set privately: starting Kaban ng Bayan, Approved Public Spending = 0, Kickback Threshold tracker = 0.
3. Distribute roles. Players silently read their card.
4. **Corrupt Recognition:** Corrupt Politicians open eyes, identify each other, and choose how much to steal for the first Midnight Transaction. Moderator records, deducts from treasury, and adds to Kickback Threshold tracker privately.
5. Corrupt Politicians close eyes. Everyone opens eyes. Game begins.

---

## Hidden Phase

Run with all players' eyes closed.

**Lawyer**
> *"Lawyer, open your eyes. Choose one active player to protect this Year. Lawyer, close your eyes."*

**Ombudsperson**
> *"Ombudsperson, open your eyes. Choose one active player to investigate. Ombudsperson, close your eyes."*

Moderator signals alignment privately: thumbs up = Good-aligned, thumbs down = Bad-aligned.

**COA**

*Year 1:*
> *"COA, open your eyes. No prior audit available. COA, close your eyes."*

*Year 2+:*
> *"COA, open your eyes."* [Show card: Official spending + Kickback yes/no] *"COA, close your eyes."*

**Corrupt Politicians**

*Year 1:* Skip — already stole at setup.

*Year 2+:*
> *"Free Corrupt Politicians, open your eyes. Choose how much to steal."*

Then silently ask if they want to suppress the audit this Year:

> *"Suppress Audit this Year? Signal silently — costs 1 from your steal."*

If yes: reduce steal total by 1. Give COA the falsified report (`Spending: 0 · Kickback: No`) instead of the real one. Record suppression and adjusted theft privately.

> *"Corrupt Politicians, close your eyes."*

Record theft total. Deduct from Kaban ng Bayan. Add theft to Kickback Threshold tracker.

**End:**
> *"Everyone, open your eyes."*

---

## Public Phase

### 1. Announce Treasury Decrease

*Year 1:* `"No previous Year treasury report is available."`

*Year 2+:* `"The Kaban ng Bayan decreased by [X] last Year."`

X = last Year's theft + last Year's project cost.

### 2. Release Jailed Players

Check jail tracker. Jailed in Year Y → returns at start of Year Y+4.

> *"[Name] has served their sentence and is now released."*

### 3. Elect President

If no President or term ended:

> *"We will now elect a President. The President serves for 2 Years, cannot be jailed while in office, has 2 votes in the jail vote, and selects the project committee."*

If still in office:

> *"The current President remains [Name]."*

### 4. Collect Taxes

> *"All active, non-jailed players must now pay 1 in tax."*

Add collected amount to Kaban ng Bayan.

### 5. Governance

1. Give President a private card: treasury status, project name, cost, value, required committee size.
2. President announces committee (1–7 members, odd numbers only, active non-jailed players).
3. Distribute secret vote slips to committee only.
4. Collect slips. Count Support vs. Oppose.

**Project succeeds (majority Support):**
- Deduct project cost from Kaban ng Bayan privately.
- Add project value to Approved Public Spending.
- If any Corrupt on committee: record kickback amount, add to Kickback Threshold tracker, flag COA report `Kickback: Yes`.
- Announce: *"The project succeeds. Approved Public Spending increases by [Y]."*

**Project fails (no majority):**
- Nothing changes.
- COA report: `Official spending: 0, Kickback: No`.
- Announce: *"The project has failed."*

### 6. Discussion

> *"You may now discuss publicly."*

Open floor. No enforced time limit (moderator may impose one).

### 7. Jail Vote

> *"We now vote to jail one player. Active, non-jailed players may vote. The President's vote counts as 2. The President cannot be jailed while in office. A player is jailed only if they receive a majority of all valid votes cast."*

- **No majority:** `"No player received a majority. No one is jailed this Year."`
- **Majority reached:** Check Lawyer protection.
  - Protected: `"The attempted jailing of [Name] has failed due to legal protection."`
  - Not protected: `"[Name] has been jailed."` Update jail tracker.
- **Tiebreaker:** Runoff between tied players only.

### 8. Win Check

Check Good conditions first, then Bad. See [Win Conditions](/guide/win-conditions).

---

## End Year

1. Store current Year treasury decrease (theft + project cost).
2. Store current Year COA report (official spending + kickback yes/no).
3. Reset current Year decrease tracker to 0.
4. Advance Year counter.

> *"Year [X] has ended. Prepare for Year [X+1]."*