# Korapsyon: in-game flow redesign

Status key: `[ ]` to do, `[x]` done and checked on screen. Built in the in-game makeover; the notes say where the result differs from the plan.

## What is wrong today

I watched full 13-player rounds on a phone, the moderator's laptop and the TV. The problems that matter most:

1. **The moderator has no script.** Six panels appear at once, and every button is live at every moment. Nothing shows where the round is, what comes next, or what to say to the table. A new moderator cannot run a game without the rules open.
2. **Players are not told what to do.** After the Night or Day banner, a phone says "Listen to the moderator", whatever the role. A Corrupt Politician at Night and a Citizen at Night need different instructions.
3. **Your card is easy to see.** "My card" opens the full card on screen, and anyone next to you can read it.
4. **Dialogs block everyone.** Project results and other pop-ups need "Continue" on every phone, even for players who were not involved.
5. **The look stops at the menu.** The title screens are now a night-time government thriller. The game itself is still the earlier amber and navy design.

## Proposed flow

### Moderator: a round script

- [x] A checklist of the round down the left: Night (Nakaw, Suhol, Tokhang), Day (elect a President, pick a project, choose the committee, vote, send the audit), then the next year
- [x] The current step fills the centre, with **one main button** and a line to read aloud to the table ("Everyone close your eyes. Corrupt Politicians, open your eyes.")
- [x] Steps that are not current can still be opened, because a real table sometimes needs to go back; each step only offers what makes sense there
- [x] Jail, message, change role, transfer and kick move into a "Players" drawer
- [x] Undo sits next to the step that was just completed

### Players: one screen that always says what to do

- [x] A single "Now" screen per phase. It reads the same for every role, because a neighbour can see it; anything secret is in "My file"
- [x] Your card is hidden and **revealed while you hold it**, then hides again when you let go
- [x] Your turn (choosing a project, voting) opens a full-screen sheet; afterwards you see "Your vote is in. 3 of 5 have voted."
- [x] Results appear on the Now screen as a short line instead of a dialog everyone must close
- [x] Jailed and eliminated players see their status on the Now screen. They do not get the TV feed, because it shows every role

### TV: the story of the round

- [x] The same thriller scene as the title screen, changing with the phase: Night is the storm, Day is a grey government morning
- [x] Each event is a short headline (already exists); results stay on screen until the next event

### Look and feel in the game

- [x] Night screens use the title screen's thriller style. Day screens show the same palace in cold morning light
- [x] The cards stay as painted; the interface around them follows the new style

## Order of work

1. Moderator round script (the biggest problem)
2. Player Now screen and hold-to-reveal card
3. Result lines instead of blocking dialogs
4. Day and Night styling across the game
5. TV scene by phase

## Things to coordinate

- The realtime redesign (worktree `realtime-architecture`, moving the server to Cloudflare Durable Objects) changes the room page and the stores. This work touches the same screens. Best order: merge the realtime work first, then build this on top, so the two do not fight.
- Each step needs a full 13-player test round before it ships.
