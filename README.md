# Starbind

A controls editor for Star Citizen, for people who would rather play than read a list of 700 actions.

1. **Starbind shows what's plugged in**, with a picture of each controller.
2. **Pick a starting layout**, or keep the controls you have.
3. **Click a button in the picture, or press the real one**, and choose what it should do in plain words.
4. **Save to game.** Your old controls are copied first, and you can go back to any of them.

## What it does for you

- Reads the list of controls from your own copy of the game, so it matches the patch you have.
- Covers flying, on foot, driving, mining, turrets, salvage and floating, and warns you when a button is taken.
- Learns the button numbers of sticks it doesn't know by asking you to press each one, once.
- Changes only what you changed. Everything else in the game's file stays as it was.

Star Citizen writes over its controls file when it closes, so Starbind asks you to close the game before saving.

## Install

Get `Starbind-Setup.exe` from [Releases](https://github.com/crazytaxzi/StarConfig/releases). It needs Windows 10 or 11.

## For developers

| Folder | What's in it |
|---|---|
| `src/Starbind` | The Windows app. `ui/` holds the screens. |
| `src/Starbind.Core` | Reading the game's archive, and reading and saving its keybind file |
| `src/Starbind.Tests` | `dotnet run` checks the file handling. `node screens.js` checks every controller and layout. |
| `src/Starbind.Setup` | The installer |
| `docs` | Where the hardware facts and photos come from |

Build with the .NET 10 SDK: `dotnet publish src/Starbind -c Release`. Open `src/Starbind/ui/index.html` in a browser to see the screens with sample gear.

After a game patch, run `node src/Starbind.Tests/screens.js "%LocalAppData%\Starbind\actions-….json"` to see which names changed.

Starbind is a fan project. It isn't made or endorsed by Cloud Imperium Games or any controller maker.
