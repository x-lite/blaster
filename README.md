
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

All 12 matrices sit on one chain, arranged as 3 rows of 4: a 32 x 24 pixel display (`MATRICES_PER_ROW`, `MATRIX_ROWS` in `display.ts`).

The middle module is mounted turned 180° so each DOUT sits next to the following DIN and the links between rows are short jumpers. `ROW_ROTATED` in `display.ts` corrects its picture; set an entry to `false` if you mount that row the normal way up.

At start-up each display row lights up in turn, bottom to top. If they light in the wrong order, reorder `ROW_CHAIN_GROUP` in `display.ts`.

## Controls

* Joystick: move
* A: fire
* B: restart

## Build locally

Needs Node.js 18 or newer.

```bash
npx makecode build
```

## Use as Extension

This repository can be added as an **extension** in MakeCode.

* open [https://makecode.microbit.org/](https://makecode.microbit.org/)
* click on **New Project**
* click on **Extensions** under the gearwheel menu
* search for **https://github.com/x-lite/blaster** and import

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
