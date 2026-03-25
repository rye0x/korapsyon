# Game Flow

## Full Structure

```
SETUP
 ├─ Distribute roles
 └─ Corrupt Recognition + optional first Midnight Transaction

YEAR LOOP (repeat until win condition)
 │
 ├─ HIDDEN PHASE
 │   ├─ 1. Lawyer — choose protection target
 │   ├─ 2. Ombudsperson — investigate one player
 │   ├─ 3. COA — receive prior year audit (Year 2+)
 │   └─ 4. Corrupt Politicians — steal (optional) + optional Suppress Audit
 │
 ├─ PUBLIC PHASE
 │   ├─ 1. Announce previous Year treasury decrease
 │   ├─ 2. Release suspended players (if term ended)
 │   ├─ 3. Elect President (if needed)
 │   ├─ 4. Collect taxes (all active non-jailed players)
 │   ├─ 5. GOVERNANCE
 │   │       ├─ President receives project card (private)
 │   │       ├─ President selects committee (1–7, odd only)
 │   │       ├─ Committee casts secret votes
 │   │       └─ Resolve project
 │   ├─ 6. Discussion + optional Witness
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

1. Moderator prepares role cards, project cards, vote slips, COA notepad, strike tracker, and all trackers (including Corruption Fund = 0).
2. Set privately: Approved Public Spending = 0, Corruption Fund = 0. The Kaban ng Bayan has no fixed starting value — it is unlimited and visible throughout the game.
3. Distribute roles. Players silently read their card.
4. **Corrupt Recognition:** Corrupt Politicians open eyes, identify each other. They may choose to steal for the first Midnight Transaction or skip. If stealing, record 4 in the Corruption Fund and deduct from treasury privately.
5. Corrupt Politicians close eyes. Everyone opens eyes. Game begins.

---

## Hidden Phase

Run with all players' eyes closed.

**Lawyer**
> *"Lawyer, open your eyes. Choose one active player to protect this Year. Lawyer, close your eyes."*

**Ombudsperson**
> *"Ombudsperson, open your eyes. Choose one active player to investigate. Ombudsperson, close your eyes."*

Signal alignment privately: thumbs up = Good-aligned, thumbs down = Bad-aligned.

**COA**

*Year 1:*
> *"COA, open your eyes. No prior audit available. COA, close your eyes."*

*Year 2+:*
> *"COA, open your eyes."*

Show the audit card:
```
Official spending: [X]
Kickback: Yes / No
Committee votes: [Player]=Support, [Player]=Oppose, ...
```

> *"COA, close your eyes."*

**Corrupt Politicians**

*Year 1:* Skip — handled at setup.

*Year 2+:*
> *"Free Corrupt Politicians, open your eyes. Will you steal this Year? Signal yes or no silently."*

If yes:
> *"Suppress Audit this Year? Costs 1 from your steal. Signal yes or no silently."*

- Steal only: record full amount (4 or 2). Add to Corruption Fund. Deduct from treasury.
- Steal + Suppress: record reduced amount (3 or 1). Add to Corruption Fund. Give COA falsified report next phase.
- Skip steal: nothing recorded. No Suppress option.

> *"Corrupt Politicians, close your eyes."*

**End:**
> *"Everyone, open your eyes."*

---

## Public Phase

### 1. Announce Treasury Decrease

*Year 1:* `"No previous Year treasury report is available."`

*Year 2+:* `"The Kaban ng Bayan decreased by [X] last Year."`

X = last Year's theft (if any) + last Year's project cost (if succeeded).

### 2. Release Suspended Players

Check suspension tracker. Players jailed in Year Y return at start of Year Y+4.

> *"[Name] has served their suspension and is now released."*

::: warning First strike reminder
Announce publicly that a returning player is on their **first strike** if this was their first jail. The whole table should know.
:::

### 3. Elect President

If no President or term ended:

> *"We will now elect a President. The President serves for 2 Years, cannot be jailed while in office, has 2 votes in the jail vote, and selects the project committee."*

If still in office:

> *"The current President remains [Name]."*

### 4. Collect Taxes

> *"All active, non-jailed players must now pay 1 in tax."*

Add collected amount to Kaban ng Bayan.

### 5. Governance

1. Give President a private project card: name, cost (= value added to Approved Spending), kickback amount, required committee size.
2. President chooses between two project cards (small or large).
3. President announces committee (1–7 members, odd only, active non-eliminated players).
4. Distribute secret vote slips to committee members only.
5. Collect slips. Count Support vs. Oppose.

**Project succeeds (majority Support):**
- Deduct project cost from Kaban ng Bayan privately.
- Add project cost to Approved Public Spending.
- If any Corrupt on committee: add kickback printed on card to Corruption Fund. Flag COA report `Kickback: Yes`.
- Record each committee member's vote (Support/Oppose) for the COA audit next Year.
- Announce: *"The project succeeds. Approved Public Spending increases by [cost]."*

**Project fails (no majority):**
- Nothing changes.
- Store COA report: `Spending: 0 · Kickback: No · Votes: [breakdown]`.
- Announce: *"The project has failed."*

### 6. Discussion + Witness

> *"You may now discuss publicly."*

Open floor. During Discussion, the Ombudsperson may invoke **Witness**:

> *"I am the Ombudsperson. I investigated [Name] this Year. They are [Good/Bad]-aligned."*

This immediately triggers a **Witness Runoff Vote** — separate from the normal jail vote:

- All active non-jailed players vote only on whether to jail [Name].
- President's vote counts as 2. President cannot be jailed while in office.
- Lawyer protection applies.
- Majority jails [Name] (apply strike rules).
- The normal jail vote still proceeds after.

The Ombudsperson may only use Witness **once per game**.

### 7. Jail Vote

> *"We now vote to jail one player. Active, non-jailed players may vote. The President's vote counts as 2. The President cannot be jailed while in office. A player is jailed only if they receive a majority of all valid votes cast."*

- **No majority:** `"No player received a majority. No one is jailed this Year."`
- **Majority reached:** Check Lawyer protection.
  - Protected: `"The attempted jailing of [Name] has failed due to legal protection."`
  - Not protected: Apply strike rule.
    - **First jail:** `"[Name] has been jailed. They will return in 3 Years. This is their first strike."`
    - **Second jail:** `"[Name] has been permanently eliminated."`
- **Tiebreaker:** Runoff between tied players only.

### 8. Win Check

Check Good conditions first, then Bad. See [Win Conditions](/guide/win-conditions).

---

## End Year

1. Store current Year treasury decrease (theft if any + project cost if succeeded).
2. Store current Year COA report.
3. Reset current Year decrease tracker to 0.
4. Advance Year counter.

> *"Year [X] has ended. Prepare for Year [X+1]."*