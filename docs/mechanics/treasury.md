# Treasury (Kaban ng Bayan)

The Kaban ng Bayan is the central resource of the game. It is **always publicly visible** (top-right of play area).

## What Changes It

| Event | Direction | Visibility |
|---|---|---|
| Tax collection | ↑ +1 per active non-jailed player | Public |
| Midnight Transaction (theft) | ↓ hidden amount | Private — announced next Year |
| Project cost (if succeeded) | ↓ hidden amount | Private — announced next Year |

## What Players See

- **Current total** — always visible.
- **Previous Year's total decrease** — announced at the start of each Public Phase (Year 2+).

The decrease figure bundles theft and project cost together. Players cannot tell how much was stolen vs. spent on projects from the public announcement alone.

::: tip The COA gap
The COA's audit reveals official project spending and whether a kickback occurred — but not the theft amount. By subtracting the audit's official spending from the public decrease, the COA (and anyone they share with) can estimate the Midnight Transaction.
:::

## Treasury Collapse

If Kaban ng Bayan reaches **0**, Bad wins immediately. This is checked as part of the [win condition check](/guide/win-conditions) at the end of each Year.

## Treasury Preservation Win

If Kaban ng Bayan reaches or exceeds the target (e.g., 20 for 13 players), Good wins. This requires sustained tax income to outpace both project spending and theft — achievable if projects are chosen carefully and corruption is caught early.
