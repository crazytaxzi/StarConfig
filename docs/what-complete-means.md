# What "complete" means for Starbind

Measured on 25 December 2026 from Star Citizen 5.0.205.51942 (LIVE), read straight from the installed game. Nothing in the game folder was changed.

## Actions

The game's own control list (`Data\Libs\Config\defaultProfile.xml`, inside `Data.p4k`) holds **1,096 actions in 50 groups**. **746 of them have a player-facing label**. The rest are mostly debug, menu and internal controls.

Many of the 746 are the same job listed several ways, such as "toggle", "on" and "off", or a short and a long press. Grouped into jobs a player would recognize, the preview now covers all 746, checked group by group by count:

| | |
|---|---|
| Everyday actions, set up for you | 116 across seven places (some repeat between places) |
| More you can add | 238 jobs, folded away and searchable |

Places: flying, on foot, driving, mining, in a turret, salvage, floating in space.

The match is by count per group, not yet by linking each job to the game's internal action name. That link is needed before the real app can save anything. The plain-word descriptions were written from the game's labels and still need a check by someone who plays.

Design consequence: Starbind should read this list from the player's own installed game. Then it matches their version, and a patch that adds actions doesn't leave the app behind.

## Hardware

Star Citizen ships its own starting layouts for these: Logitech G940, Thrustmaster Warthog (with and without pedals), Saitek/Logitech X52, X52 Pro, X55 and X56, Thrustmaster T16000M (single, dual, and with the TWCS throttle), Thrustmaster T.Flight HOTAS X, VKB dual SCG Premium, and VKB dual GNX Premium. There is also a GameGlass layout.

These are a first hardware list with evidence behind it. It isn't everything players use. Virpil, WinWing and others still need a researched list.

The game's VKB dual SCG layout uses the left stick exactly as an Omni is used: side to side slides, push and pull is forward and back, twist is up and down.

## Still to prove

- Which button number each VKB control sends. The hats appear to come in blocks of five (6-10, 11-15, 21-25) and the mini stick appears as hat 1, but this needs pressing each button on a real stick.
- Whether a file saved by the new app loads cleanly in 5.0.
