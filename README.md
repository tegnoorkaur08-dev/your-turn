# Your Turn

**One life, told as one game of Ludo.** A short interactive 3D film for the web.

### [▶ Play the film](https://tegnoorkaur08-dev.github.io/your-turn/)

It opens in the browser on a computer or a phone, takes about two and a half minutes, and is best with the sound on.

[![An old, brightly printed Ludo box called Your Turn, lying on a wooden table by candlelight](images/box.jpg)](https://tegnoorkaur08-dev.github.io/your-turn/)

## The idea

In Ludo, you wait for a six before you can begin. You move one square at a time. Some turns take you far, and some barely move you. You can be sent back to the start when you were nearly home, and then you roll again.

That is also how a life goes. So this film is one game, and one square is one year.

You follow a single red token from its first step to old age. Other people cross its path and then go their own way: parents, a friend, a partner, a child. Some years are slow, some are fast, and one of them sends red all the way back. Its age never goes back with it.

Everyone on the board has their own journey, at their own pace.

## Moments from the journey

| | |
|:---:|:---:|
| ![A small red token on its first squares, with a yellow token ahead of it](images/slow-years.jpg)<br>**Age 1.** The first small steps | ![Red racing between two other tokens past a paper town](images/fast-years.jpg)<br>**Age 12.** The years start to run |
| ![Red and a light blue token side by side in front of a pink cinema at sunset](images/friends.jpg)<br>**Age 21.** A sunset with a friend | ![Red tipped over in its yard on a dark, rainy board](images/the-fall.jpg)<br>**Age 22.** Back to the start |
| ![Red and a purple token together beside a large die, under a blue sky](images/love.jpg)<br>**Age 30.** Someone to walk with | ![Red, the purple token and a tiny orange token in front of a striped market stall](images/family.jpg)<br>**Age 37.** Three on the path |
| ![Red, now worn, next to the light blue token again on the far side of the board](images/old-friend.jpg)<br>**Age 56.** An old friend, met again | ![A faded, chipped red token on the board at night, with lit windows behind it](images/old-age.jpg)<br>**Age 73.** The last way home |

There is a surprise after this, so the ending is not shown here.

## How to play

1. **Tap** to open the box. The sound starts here.
2. **Scroll** to walk through the years.
3. When the story stops at the die, **hold** to shake it and **let go** to throw.

You don't need to know Ludo.

## How it is made

- **Everything is drawn in code.** The board, the paper town, the tokens and their wear are built with [Three.js](https://threejs.org/). There are no 3D model files.
- **The sound is made in code too:** the dice, the rain, the humming and the music.
- **Scrolling moves time.** The whole film follows how far you have scrolled, so you can also go back.
- **Slow years feel slow.** The scroll gets heavier or lighter with each part of life.
- **The dice tumble and bounce** with real physics before they settle.
- **Red ages.** It grows, then its paint fades and chips, while the light goes from morning to night.
- **It adjusts to your device,** lowering its sharpness a little if the computer or phone can't keep up.

## Run it on your computer

There is nothing to install or build. Download this project, serve the folder with any static web server, and open the address it gives you. For example, with Python:

```
python -m http.server 8000
```

Then open `http://localhost:8000`. You need an internet connection, because Three.js and the fonts load from the web, and a browser with WebGL 2.

## What is in the project

| File | What it holds |
|---|---|
| `index.html` | The page, the text styles and the start-up code |
| `js/film.js` | The story: timing, camera, light and lines |
| `js/game.js` | The Ludo game: who moves where, and when |
| `js/cast.js` | The tokens, the die, the box, the candle and the weather |
| `js/dice.js` | The dice throws |
| `js/town.js` | The town that rises on the board |
| `js/craft.js` | Paper, paint and wood textures |
| `js/threads.js` | Part of the ending |
| `js/sound.js` | All the sound |
| `images/` | The pictures on this page |

---

*Your journey. Your pace. Your turn.*
