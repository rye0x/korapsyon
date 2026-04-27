# Overview

**Updated on April 27, 2026**

**Korapsyon** is a social deduction game for 13 to 16 players set in a fictional Philippine government. Players hold hidden roles. Some are good politicians trying to fund public projects. Others are corrupt politicians who quietly steal while looking honest.

## The Core Loop

The game runs in turns called **Years**. Each Year has two phases:

- **Hidden Phase** for secret night actions (stealing, protecting, investigating, auditing)
- **Public Phase** for governance, open talk, and a jail vote

For the exact moderator script, see [Moderator Reference](/guide/moderator-reference). For the win checks, see [Win Conditions](/guide/win-conditions).

The core tension is **information asymmetry**. The corrupt know each other and act in secret. The good must figure out who is corrupt by reading signals such as treasury changes, project vote patterns, and COA audit reports.

## Design Pillars

**Deception through governance**
Corruption is more than just stealing. It is also about exploiting public projects to earn kickbacks while staying clean on paper.

**Delayed information**
Most evidence of corruption is one Year old by the time it becomes public. The COA reveals last Year's audit, not the current one.

**Asymmetric pressure**
Good must finish enough public works to hit the spending threshold. Bad must quietly fill the Corruption Fund before the team is fully eliminated.

**Stakes grow over time**
Players who are jailed twice are removed from the game. As Years pass, the table shrinks, committees get smaller, and every vote carries more weight.

## Player Count and Targets

The game supports 13 to 16 players. Targets scale with the player count.

| Players | Public Spending Target (Good) | Corruption Fund Target (Bad) |
|---|---|---|
| 13 | 24 | 20 |
| 14 | 26 | 22 |
| 15 | 28 | 23 |
| 16 | 30 | 25 |

## Base Composition (13 players)

| Role | Count |
|---|---|
| Good Politician | 2 |
| Corrupt Politician | 3 |
| Lawyer | 1 |
| Ombudsperson | 1 |
| COA | 1 |
| Citizen | 5 |

::: tip Term Lengths
President term lasts **2 Years**. First jail gives a **3 year suspension**. Second jail removes the player from the game.
:::

## What Is Currently in the App

The Korapsyon web app handles the full table flow for the moderator and players:

- **Lobby and room codes** for joining a game
- **Role reveal** dealt at random when the game starts
- **Trackers** for Public Spending, Corruption Fund, Kaban ng Bayan, and the year counter
- **Project flow** with the President picking a project, the admin building a committee, and committee members casting secret votes
- **Night actions** for free Corrupt to vote on Nakaw, pick a Suhol, or send a Tokhang
- **Jail flow** that applies a strike, suspends a player, or removes them on a second strike
- **COA inbox** that delivers each year's audit straight to the COA player
- **Win check** that fires the moment a side hits its target or removes the other side's politicians
- **Admin transfer** so the moderator role can be passed to another device mid game
