# VKB Gladiator EVO and Omni Throttle: control sheet

What Starbind should know about these two sticks, and where each fact came from.
Checked 25 December 2026.

## Which hardware this is

| Fact | Source |
|---|---|
| The PC reports `VKBsim Gladiator EVO R` (231D:0200) and `VKBsim Gladiator EVO L` (231D:0201) | Read from the PC |
| The left one is the Omni Throttle. The name Windows shows doesn't say so | Owner |
| **Gladiator NXT base:** two dials, marked En1 (left) and En2 (right) | VKB firmware guide |
| **Gladiator NXT EVO base:** an up/down switch marked Sw1 on the left, one dial marked En1 on the right | VKB firmware guide |
| VKB publishes separate firmware for the Omni (`_Gladiator_EVO_OTA`) and the straight stick (`_Gladiator_EVO`) | VKB firmware 2.20 package |

One photo of an owner's stick shows the older NXT base (En1 and En2), but its PC names both sticks as EVO, so the preview uses Sw1 and En1. Not yet confirmed on the real base.

## Every control on the Premium grip and EVO base

| VKB label | What it is | Inputs |
|---|---|---|
| Main trigger | Red, two stages | 2 |
| Rapid fire trigger | Black lever ahead of the red trigger | up, down |
| A1 | Mini stick, gridded cap | two axes, or 4 directions, plus a press |
| A2 | Red button | 1 |
| A3 | Center hat, round ringed disc | 4 directions and a press |
| A4 | Top hat, square ribbed cap | 4 directions and a press |
| B1 | Side button | 1 |
| C1 | White thumb hat | 4 directions and a press |
| D1 | Pinky button | 1 |
| F2, F1, F3 | Base buttons, in that order from the left | 3 |
| Sw1 | Base switch, springs back to the middle | up, down |
| En1 | Base dial | up, down |
| Throttle | Middle base wheel with the flat tab | one axis |
| Stick | side to side, push and pull, twist | three axes |

Source: VKB's own template sheets for the Gladiator SCG (RH) and SCG OTA (LH), plus product photos.

**Mini stick press:** by default it switches the mini stick between stick and hat mode. Starbind should leave that press unassigned. Sources: VKB's MSFS 2024 binding sheet ("Switch Ministick from POV to Analog"), Subliminal's review, and Subliminal's Star Citizen bindings.

## How players use the Omni in Star Citizen

- Side to side: slide left and right
- Push and pull: forward and back, or throttle
- Twist: up and down

Sources: Obsidian Squad gear guide, ADI clan forum, and Star Citizen's own `layout_vkb_scg_prem_dual.xml`, which binds the left stick this way (that file is for VKB's Gunfighter base with the same family of grip).

## Button numbers: not settled

These need a button-by-button check on the real sticks before the app relies on them.

- One Gladiator NXT EVO owner's MechWarrior 5 setup uses 6-9, 11-14 and 16-19 as three four-way hats, in the order up, right, down, left.
- Subliminal's Star Citizen bindings use 51-54 for C1 on the right stick (up, right, down, left) and 3 for A2. They go through Joystick Gremlin, so the raw numbers may differ.

- The game's own VKB layout and one owner's current binds both use the mini stick as hat 1, so it is in hat mode at least some of the time.

## Could not check

- Two GitHub projects with VKB button charts (Brimbles/stickmap and w00zla/BindSight). The page reader was rate limited.
- VKB's forum, which did not load.
- Exact size and angle of the Omni arm. It was judged from VKB's photos by eye.

## Links

- [VKB downloads (templates, firmware, manual)](https://vkbsimcontrollers.com/pages/downloads)
- [Subliminal's review](https://subliminal.gg/blog/vkb-gladiator-nxt-evo-review)
- [Subliminal's Star Citizen bindings](https://subs-curated-bindings.github.io/docs/joysticks/vkb-nxt-evo/)
- [MechWarrior 5 setup thread](https://steamcommunity.com/app/784080/discussions/0/4847652375937390761/)
- [Obsidian Squad gear guide](https://obsidiansquad.org/recommended_gear)
- [ADI forum on the Omni](https://adiclanforum.com/t/gladiator-nxt-omnithrottle-configuration/27923)
