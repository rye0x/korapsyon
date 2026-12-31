# Korapsyon redesign

Status key: `[ ]` to do, `[x]` done and checked on screen. Branch: `feat/card-art-redesign`.

## Idea

The interface should look like it came out of the same box as the cards. The table is a sky that changes with the game: **Day** screens are the amber Manila sky, **Night** screens are the navy of the ruined skyline. Anyone can glance at a phone and know which phase it is. Everything else stays quiet.

## Tokens, sampled from the art

| Token | Day | Night | From |
|---|---|---|---|
| background | amber `#f6c945` | navy `#0e1f42` | project card mat, `newbg.png` |
| card | pale mat `#fdf3d0` | `#172d5c` | caption plates, seal ring |
| foreground | ink `#1c1611` | cream `#fbf0cf` | brush border, seal ring |
| primary | royal blue `#1f3a93` | mat yellow `#f3c62f` | barongs, sun rays |
| good | royal blue | light blue | "Good Politician" title |
| corrupt | barong red `#a51d08` | light red | "Bad Politician" title |
| kaban | narra brown `#7a4e00` | yellow | wood frames |

- **Display type:** League Spartan, the closest match to the lettering on the role cards.
- **Body type:** Atkinson Hyperlegible Next, made to be easy to read on a phone across a table.
- **Shape:** solid ink outline, small radius, no soft shadows or blurred glass.
- **Size floor:** 12px text, 16px inputs, 44px touch targets.

## Phases

### 1. Foundation
- [x] WebP copies of the art (149 MB of PNG today); originals stay in place
- [x] One `card-art.ts` in place of four copies of the image maps
- [x] Tokens, fonts, Day and Night themes in `layout.css`
- [x] Buttons, panels, dialogs and fields

### 2. Public pages
- [x] Home and Play: clear sky, solid menu, tight wordmark
- [x] Create, join and spectate share one form
- [x] Characters: full cards in full colour
- [x] Projects: all 22 illustrated projects, by sector
- [x] Credits

### 3. Room
- [x] Lobby: code and QR first, no empty box
- [x] Header, player list, room code
- [x] Player view
- [x] Moderator console in two columns
- [x] Dialogs use the card art

### 4. Big moments
- [x] Day, Night, Year and countdown banners on the skyline
- [x] Spectator screen, including on small screens
- [x] Jailed and silenced screens keep the Leave button reachable

### 5. Checks
- [x] Phone and desktop screenshots of every screen, Day and Night
- [x] Full round played with 13 connected players
- [x] Contrast: every text colour on every background is 4.6:1 or better
- [x] Keyboard and reduced motion: menus, the join form, galleries and dialogs work by keyboard with visible focus; nothing animates with reduced motion on. The room screens use the same buttons, menus and dialogs but were not walked through by keyboard end to end.
- [x] `svelte-check`, ESLint and build no worse than before (1 type error, 29 lint errors)

## Interface bugs fixed along the way
- [x] Share link sent new players to `/room/CODE`, which returns them to the home page
- [x] Enter on "Rejoin game" triggered the highlighted menu item
- [x] Gallery cards could not be reached by keyboard on desktop

## Sync bugs found while testing, fixed on the client
- [x] Players and the TV never stored the Day or Night phase, only showed the banner
- [x] The moderator never learned who was on the committee, so the vote count and voting for an absent player did not work
- [x] The moderator's list kept a player's old role after "Change role"

Still open, handed to the realtime redesign (worktree `realtime-architecture`): the TV keeps a player's old role after "Change role", and the moderator gets no phase banner.

## Not changing
Game rules, server code, network messages and stored session keys.

## Questions for Nathan
- The seal says CXCVII (197) but the credits say CXCVIII (198). Which is right?
- The card says "Bad Politician" but the app says "Corrupt Politician". Keep both?
- Can the original PNGs be removed from the repo once the WebP versions are approved?
