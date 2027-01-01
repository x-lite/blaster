
> Open this page at [https://x-lite.github.io/blaster/](https://x-lite.github.io/blaster/)

# Blaster

A side-scrolling shooter for the BBC micro:bit, drawn on a grid of chained MAX7219 8x8 LED matrices and flown with an analog joystick.

## Hardware

![Breadboard wiring for the 3-row display](docs/wiring.svg)

Regenerate the diagram with `python3 docs/wiring.py docs/wiring.svg`.

| Part | micro:bit pin |
|---|---|
| MAX7219 CS / LOAD | P16 |
| MAX7219 DIN (MOSI) | P15 |
| MAX7219 CLK | P13 |
| (SPI MISO, unused) | P14 |
| Joystick X | P0 |
| Joystick Y | P2 |

All the matrices sit on one chain. As shipped that is 3 rows of 4: a 32 x 24 pixel display. The size and layout are set in the configuration block at the top of `display.ts`: `MATRICES_PER_ROW`, `MATRIX_ROWS` for any number of rows, and `DISPLAY_LAYOUT`. The game scales to the height. The matrices are driven by the [max7219-display](https://github.com/x-lite/max7219-display) MakeCode extension, which also holds the wiring test.

The chain starts at the bottom row and climbs a row at a time. With `DISPLAY_LAYOUT = SerpentineFromBottom`, every second row (counting from the bottom, which is the normal way up) is mounted turned 180°, so each DOUT sits next to the following DIN and the links between rows are short jumpers; the extension turns those rows' picture back. Use `ProgressiveFromBottom` if every row is mounted the normal way up.

At start-up each display row lights up in turn, top to bottom. If they light in another order, the chain isn't wired the way `DISPLAY_LAYOUT` says.

## Playing

The game opens with GET READY! and PRESS FIRE TO START scrolling underneath. Press A to start.

* Joystick: move
* A: start, then fire (2 shots on screen at once; 5 once the boss arrives)
* B: back to GET READY! at any time

Shoot down 5 raiders (the micro:bit's top row counts them) and the Bomb Bomb arrives. It fires full-height bars and small diving raiders. Destroy it and the display shows YOU WIN!; lose your ship and it shows GAME OVER. Press B to play again.

Sprites move at set speeds in milliseconds per step (`BULLET_MS_PER_STEP` and the others at the top of the sprite classes in `sprite.ts`), so the pace stays the same however long a frame takes to draw.

## Build and test locally

Needs Node.js 18 or newer.

```bash
npx makecode build
npm install
npm test
```

`mkc.json` points the build at the live MakeCode editor, which has a tighter program-size limit than beta; the game is close to it. `npm test` runs `tests/run.js`: it runs the game logic in Node with stand-ins for the micro:bit and the display, and checks collisions, hits and dying, losing and winning, the opening screen, B, and that sprite speeds don't depend on the frame time. CI runs the live and beta builds and the tests on every push.

## Edit this project ![Build status badge](https://github.com/x-lite/blaster/workflows/MakeCode/badge.svg)

To edit this repository in MakeCode.

* open [https://makecode.microbit.org/](https://makecode.microbit.org/)
* click on **Import** then click on **Import URL**
* paste **https://github.com/x-lite/blaster** and click import

## Blocks preview

This image shows the blocks code from the last commit in master.
This image may take a few minutes to refresh.

![A rendered view of the blocks](https://github.com/x-lite/blaster/raw/master/.github/makecode/blocks.png)

#### Metadata (used for search, rendering)

* for PXT/microbit
<script src="https://makecode.com/gh-pages-embed.js"></script><script>makeCodeRender("{{ site.makecode.home_url }}", "{{ site.github.owner_name }}/{{ site.github.repository_name }}");</script>
