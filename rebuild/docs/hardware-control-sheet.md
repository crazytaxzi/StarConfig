# Hardware control sheet

What each controller really has, and where that came from. Anything not backed by a source says so.

**Sources**
- **Game**: the controller layouts inside Star Citizen LIVE 5.0.205.51942 (`Data.p4k`, read only). USB names come from here.
- **Maker's manual**: Thrustmaster's and Logitech's own PDFs.
- **Photo**: the maker's product picture.

## In the preview now

| Device | USB name | Movement | Buttons | Checked against |
|---|---|---|---|---|
| Thrustmaster T.16000M | 044F:B10A | Tilt, twist, base wheel | 16 and one hat | Game, manual, photo |
| Thrustmaster Warthog stick | 044F:0402 | Tilt only, no twist | 19 and one hat | Game, manual drawings |
| Thrustmaster Warthog throttle | 044F:0404 | Two levers, friction lever, mini stick | 32 and one hat | Game, manual drawings |
| VKB Gladiator EVO and Omni | 231D:0200, 231D:0201 | See [the VKB sheet](vkb-control-sheet.md) | See the VKB sheet | VKB's documents and photos |

### T.16000M button numbers (right-handed setting)
1 trigger, 2 center thumb, 3 left thumb, 4 right thumb. Left side of the base: 5, 6, 7 on top and 10, 9, 8 below, from the outside in. Right side: 11, 12, 13 on top and 16, 15, 14 below, from the outside in. A switch on the stick swaps the two sides for left-handed use, so the numbers move.

### Warthog stick button numbers
1 trigger, 6 trigger full pull, 2 red button, 3 pinky button, 4 pinky lever, 5 side button. Up, right, down, left: 7 to 10 on the left hat, 11 to 14 on the right hat, 15 to 18 on the thumb hat, 19 is its press.

### Warthog throttle button numbers
1 mini stick press, 2 side hat press, 3 to 6 side hat, 7 and 8 slide switch, 9 and 10 boat switch, 11 and 12 lower switch, 13 and 14 pinky switch, 15 left lever button, 16 and 17 fuel, 18 and 19 engines down, 31 and 32 engines up, 20 APU, 21 silence, 22 and 23 flaps, 24 EAC, 25 radar, 26 autopilot, 27 and 28 mode, 29 and 30 levers pulled to off.

**Not confirmed:** the manual's drawing numbers the slide, boat, lower and pinky switches in pairs. I labelled the first of each pair "forward" and the second "back". That needs a press test on a real one.

**Left out for now:** 29 and 30 (levers pulled to off), and moving the two levers separately.

## Researched

| Device | USB name | Movement | Buttons | Source |
|---|---|---|---|---|
| Logitech X56 stick | Not in the game's files | Tilt, twist, mini stick | Trigger, 3 face buttons, pinky, pinky trigger, 2 hats plus a view hat | Logitech manual and photos |
| Logitech X56 throttle | Not in the game's files | Two levers, mini stick, 4 dials | Up to number 36 | Logitech manual and photos |
| Logitech X52 Pro | Not in the game's files | Tilt, twist, throttle, 2 dials, slider | Two-stage trigger, pinky, 3 toggles, covered launch button, 3-way mode dial, 2 hats | Logitech manual and photos |
| Logitech X52 | Not in the game's files | Close to the X52 Pro, details not checked | Not checked | Photo only |
| Thrustmaster T.Flight Hotas X | 044F:B108 | Tilt, twist, throttle, rocker | 12 and one hat | Game, manual |
| Thrustmaster TWCS throttle | 044F:B687 | Not researched | Not researched | Game (USB name only), no photo yet |
| Thrustmaster T-Rudder pedals | 044F:B679 | Not researched | None expected | Game (USB name only) |
| Logitech G940 | Not in the game's files | Not researched | Not researched | The game ships a layout for it, no photo yet |

## Not researched yet
Virpil, WinWing, CH Products, Turtle Beach, exact steering wheels and exact pedals.

## What nobody has tested
No layout here has been tried on the real device or saved into the game.

## Update: real photos

The preview now uses makers' photos instead of modeled pictures. Sources and usage terms are in photo-sources.md. The Logitech X56 is now in the preview, but by hand-pick only: its USB ID and which toggle sends which button number are unconfirmed. Maker photos are also saved for the TWCS, T.Flight Hotas One and X52, which are not in the preview yet.
