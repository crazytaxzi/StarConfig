# Starbind rebuild

The design for a ground-up rebuild of Starbind, for the average Star Citizen player. This is a clickable preview, not the finished app. It doesn't touch any game files, and nothing here has been tried on real hardware or saved into the game.

The current app in `src/` works as before, except that it now draws its controllers instead of showing makers' photos.

## Try it

Open `preview/index.html` in a browser. There is nothing to build. It loads one font from Google Fonts.

## What's here

| Folder | What it is |
|---|---|
| `preview/` | The clickable preview |
| `docs/what-complete-means.md` | Every action Star Citizen lets you bind, and how much of it the preview covers |
| `docs/hardware-control-sheet.md` | What each controller has, with sources and what's unconfirmed |
| `docs/vkb-control-sheet.md` | The same for the VKB Gladiator EVO and Omni Throttle, in more detail |
| `docs/photo-sources.md` | Where the controller photos come from and what the makers' terms say |
| `tools/` | Checks for the layouts, and the scripts that prepare the photos |

## Why there are no controller photos here

The design shows the makers' real product photos. They need written permission before they can be shared publicly, so they are left out, and every controller shows as plain labelled buttons instead. `docs/photo-sources.md` has the details.

To see the design with photos, put the prepared images in `preview/img/` and set `PHOTOS` to `true` in `preview/photos.js`. Git ignores that image folder.

## Run the checks

They need Node and Playwright with Chromium. From `rebuild/tools/`:

```
node cover.js                       # every labelled game action is accounted for
node combo.js wart t16 x56 odd      # each mix of gear and starting layout has no clashes
node combo.js pad ps kb evo evoo
node caps.js                        # sticks with missing parts
node gone.js                        # half of a pair unplugged
node nopic.js                       # clicks through every screen
```

These only check the preview against itself.
