# Monsoon Flip

[**Play the game**](https://monsoon-flip.ribbedguild128.chatgpt.site/) · [**Watch the 32-second demo**](https://monsoon-flip.ribbedguild128.chatgpt.site/demo/)

Drive a Mumbai auto-rickshaw through the monsoon. Every gold coin has a blue reflection on the opposite side of the road. Catch both to bank a fare. One tap flips your auto between the two worlds.

[![Monsoon Flip showing a Mumbai auto-rickshaw against a sunset skyline and its blue reflection](demo/title.webp)](https://monsoon-flip.ribbedguild128.chatgpt.site/)

## Your first ride

1. Choose **Start ride**. Your auto drives itself. Stay on the road until the first gold coin reaches you.
2. When the cue says **FLIP FOR BLUE**, tap, click or press **Space**. The first ride waits for you. Catch blue to bank the fare.
3. Watch the next cue. Sometimes a red barrier sits between the two coins. Stay on the clear side until it passes.
4. Reach the finish with at least one of your three hearts. Three fares in a row earn a shield that absorbs one hit.

| Mode | Fares needed | Route |
| --- | --- | --- |
| Start ride | 6 of 10 | A guided opening followed by a randomized route |
| Daily run | 9 of 12 | A faster route shared by everyone, refreshed at midnight in India |

Flip just before catching blue for a timing bonus. You can retry either mode as often as you like.

## Controls

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Flip | Tap or click the play area | **Space** or **Enter** |
| Pause or resume | Pause or Resume button | **P** or **Esc** |
| Toggle sound | Speaker button | **M** |
| Toggle fullscreen | Fullscreen button on the title screen | **F** where supported |

## Run locally

Use a modern browser with HTML Canvas. The game is a static site with all its assets included. There is no build step, account, API key or package install needed to play. Best scores, the sound preference and tutorial progress stay in browser storage when available.

Open a terminal in the folder containing `index.html`. With Python 3 installed, start a local server using the command for your system.

**Windows PowerShell**

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

**macOS or Linux**

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:8000/) or [the demo](http://127.0.0.1:8000/demo/). Press **Ctrl+C** in the terminal to stop the server.

To host the game on a static site, serve `index.html`, `src/` and `assets/` together. Include `demo/` for the gameplay video. All runtime paths are relative, so the same files can live under a project subdirectory.

## Test the game logic

With Node.js 18 or later, run the built-in test runner from the repository root.

```sh
node --test tests/engine.test.cjs
```

The suite simulates both modes at 16, 30, 60 and 120 updates per second. It checks reaction delays, missed pairs, win thresholds, shield use, rapid taps, first-ride guidance, daily routes, losses and a successful retry. These are engine tests. For a visual check, open the game on a phone or desktop and try a ride with the sound muted.

## Source guide

| File | What to change here |
| --- | --- |
| [index.html](index.html) | Game canvas, menus, controls and score display |
| [src/engine.js](src/engine.js) | Route generation, timing, collisions, shields and scoring |
| [src/game.js](src/game.js) | Input, animation, reflections, audio, browser storage and screen transitions |
| [src/art.js](src/art.js) | Pixel lettering, icons, coins and barriers |
| [src/style.css](src/style.css) | Responsive layout, menus and in-game cues |
| [assets/](assets/) | Skyline, auto-rickshaw, soundtrack and Meter font |
| [demo/](demo/) | Standalone video player, preview and gameplay recording |
| [tests/engine.test.cjs](tests/engine.test.cjs) | Repeatable simulations using fixed seeds |
| [tools/build_font.py](tools/build_font.py) | Pixel masks and generator for Meter |

## Artwork and sound

The skyline and rickshaw were generated for Monsoon Flip with ChatGPT image generation. The soundtrack was made with Sound. The game draws the water, rain and pixel effects on canvas and synthesizes short sound effects with Web Audio. The demo shows highlights from a scripted winning ride using the same game engine.

The custom Meter font is included. If you edit its glyphs, install `fonttools` in a Python environment and run `python tools/build_font.py` to regenerate `assets/meter.ttf`.
