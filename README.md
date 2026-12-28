# Your Turn

A short interactive 3D film for the web: one life, told as one game of Ludo.

You follow a single red token. Each square is a year. Some years are slow, some are fast, some send you back to the start.

*Your journey. Your pace. Your turn.*

## How to play

- Tap to open the box. Sound starts there.
- Scroll to walk.
- When the die stops the story, hold to shake it and let go to throw.

It takes about two and a half minutes at a steady scroll.

## Run it

There is nothing to install or build. Serve this folder with any static web server and open `index.html`. It needs an internet connection, because Three.js and the fonts load from the web.

## Files

| File | What it holds |
|---|---|
| `index.html` | The page, the text styles and the start-up code |
| `js/film.js` | The story: timing, camera, light and lines |
| `js/game.js` | The Ludo game: who moves where, and when |
| `js/cast.js` | The tokens |
| `js/dice.js` | The dice throws |
| `js/town.js` | The board and the town |
| `js/craft.js` | Materials and textures |
| `js/threads.js` | The lit paths near the end |
| `js/sound.js` | Sound, all generated in code |

Built with [Three.js](https://threejs.org/).
