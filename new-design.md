# Game System Design Redo (Improvements)

## Purpose
This document defines updated improvements to the current game system. It refines admin control flow, introduces a cinematic spectator system, and expands real-time narrative visibility for system-driven events.

---

## 1. Role System Update

### Roles
- **Good Team (Citizens & aligned roles)**
- **Bad Team (Corrupt Politicians)**
- **Citizens**
- **Admin (Game Controller)**
- **Spectator (Single read-only observer)**

### Spectator Rules
- Only **1 spectator per game**
- Not a playable role and not part of game balance
- Has full visibility of **system-level events only**
- Does not see admin controls or decision inputs
- Sees interpreted outcomes of game logic in real time

---

## 2. Spectator System (Expanded Visibility Layer)

### Core Update
The spectator is no longer a passive viewer of transitions only. It now acts as a **real-time narrative feed of game events**.

Instead of raw UI states, spectator sees **interpreted game storytelling events**.

---

### Spectator Event Feed Types

The following events are now broadcast to spectator view in cinematic text or full-screen micro-animations:

#### Political & Role Events
- “A corrupt politician is making a move…”
- “A good politician has initiated action…”
- “A hidden influence has shifted the balance…”

---

#### Governance Events
- “The President has been elected!”
- “A new administration has taken power…”

---

#### Decision Events
- “The President is choosing a national project…”
- “A strategic decision is being evaluated…”

---

#### Project Outcomes
- “The project has been successfully completed.”
- “The project has failed due to instability.”

---

#### Crisis Events
- “Someone has been eliminated!”
- “A key figure has been removed from the system…”

---

#### Protection Events
- “A player has been protected from harm.”
- “An attack was successfully blocked.”

---

### Spectator Display Style
- Full-screen cinematic text overlays
- Blurred dynamic background of current game state
- Short animated transitions (fade / zoom / flash emphasis)
- Events appear as **story beats, not raw data logs**

---

## 3. Admin System (Unchanged Authority, Improved Clarity)

Admin remains the only controller of:
- Year advancement
- Day/Night phase switching
- Nakaw execution
- Event resolution triggers

All admin actions are translated into:
- Spectator narrative events
- Player-visible phase transitions
- System state updates

---

## 4. Phase System (Refined Cinematic Rules)

### Day Phase
- Full-screen:
  - “DAY PHASE – Year X”
- Duration: **5 seconds**
- Then gameplay resumes

### Night Phase
- Full-screen:
  - “NIGHT PHASE – Year X”
- Duration: **5 seconds**
- Then night logic begins

---

## 5. Year Transition System

Triggered by admin:
- Full-screen cinematic:
  - “YEAR X”
- Used as a global state progression marker
- Spectator receives additional narrative summary if needed

---

## 6. Game Start Introduction Flow

At game start, both admin and spectator screens run a structured intro sequence.

### Slides (3 Total)

1. **Team Good Introduction**
2. **Team Bad Introduction**
3. **Citizens Introduction**

### Behavior
- Each slide uses card-based placeholder UI with the player name.
- Duration: **7 seconds per slide**
- Smooth cinematic transitions

### Final Transition
- Full-screen countdown:
  - “GAME STARTS IN 3… 2… 1…”
  - Show the Screen of Year X Night Phase
  - After the Night Phase like actions of the player in the night phase.
  - Admin will press the Day Phase and it will show the Year X Day Phase
  - In the Day Phase, if the admin clicks like election, the specator sreen will show like a whole screen the president role is open for nomination. 
  - If the admin then now clicks, the voting for president, the specator screen will show the the president voting has begun. 
  - After an admin make someone a president by clicking the Make President button to the player.
  - The spectator screen will show The President for Year X - X is Player Name. Congrats.
  - After that, the spectator screen will show this screen All active players, please pay 1 in revenue to the Kaban ng Bayan. Suspended and removed players pay nothing.
  - Once we have President, the admin can now press the button for start project selection. Once do that, the spectator screwn will show the president is choosing now the project!
  - After chossing the project, the admin will now choose the commitee members based on the command of the president, the spectator screen this time would be like the the committe of project is choosing
  - After finish the choosen commitee members, the vote will commnece and the specator screen would be like the voting for the proejct [name] is beging coduncted.
  - [Tally the votes.]  The project [succeeds / fails]. The spectacor will or announce in its screen the same information that admin knows and that is who votes oppose and sucess. what project is that, what is the pirce, what is the kickback, etc. this information will be show in the spectaro screen.
  - After that I think the duration of each slide or changes in the specator screen is like not changing it will be only changing once there are new information or slide appeared. but how do we know if ther are information or slide appearead? that is the challenge.
  - Now after the project suceed or fail etc etc, the specator screen, player screen,  will have the screen saying You may now discuss on what is happening in our Country. 
  - also can we add a humor filipino or kinda lawyer or senate or hearing words in the spectato srceen or when we are flashing some inforamtino in the screen to have story like gameplay.

---

## 7. Nakaw System (Admin Controlled Only)

### Rule Change
- Nakaw is fully removed from player interaction
- Only accessible via admin panel

### Flow
- Admin clicks “Nakaw”
- Confirmation dialog:
  - Confirm / Skip
- If confirmed:
  - System calculates value based on remaining corrupt politicians
  - Adds value to **Kaban ng Bayan (Corruption Fund)**

---

## 8. State Safety System (Critical Improvement)

### 8.1 Snapshot System
Before any major action:
- System saves full state snapshot:
  - Year
  - Phase
  - Players
  - Roles
  - Funds
  - Pending events

---

### 8.2 Undo System
- Admin can undo last action within limited time window
- Restores full snapshot state

---

### 8.3 Confirmation Gate
Critical actions require:
- Explicit confirmation input
- Delay lock before execution

---

### 8.4 Event Queue System
All admin actions follow:
1. Queue event
2. Validate
3. Preview result
4. Execute
5. Commit state
6. Save snapshot

---

### 8.5 Audit Log
Tracks:
- Action type
- Timestamp
- Admin identity
- Before/after snapshots

---

## 9. Spectator System Summary

Spectator now sees:
- Political movement events
- Role activity (interpreted)
- Elections and leadership changes
- Decision-making processes
- Project outcomes
- Death / elimination events
- Protection events

Spectator does NOT see:
- Admin UI
- Hidden inputs
- Internal system logic
- Raw state data

---

## 10. Overall Game Flow

1. Game initialization
2. Role introduction (3 slides × 7 seconds)
3. Countdown (3 → 2 → 1)
4. Gameplay begins

During gameplay:
- Admin controls all major actions
- Spectator receives cinematic narrative feed
- Players experience phase-based gameplay
- System ensures safety via snapshots + undo window
- All major events are translated into story-driven outputs
