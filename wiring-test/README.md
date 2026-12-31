# Wiring test

A stand-alone program for checking the 32×24 display, wired as in [../docs/wiring.svg](../docs/wiring.svg). It starts at power-on, runs forever and needs no input.

| Phase | You should see | If not |
|---|---|---|
| Row sweep | Bottom row, then middle, then top, each fully lit | Rows out of order: fix `ROW_CHAIN_GROUP`. A row missing or dead: check the DOUT→DIN link into it |
| Markers | An upright "L" in the bottom-left of each matrix, added left to right, bottom row first | L in the wrong matrix: chain order. L mirrored or rotated: that module is mounted the wrong way round |
| Frame | A 1-pixel border round the whole screen | A gap shows a missing edge row/column |
| Ball | A 6×6 ball bouncing off all four edges, forever | Ball cut, doubled or jumping where it crosses a matrix seam: mapping bug |

## Build

```
cd wiring-test
npx makecode build
```

Copy `built/binary.hex` onto the MICROBIT drive.

`ROW_CHAIN_GROUP` and the pins match `../display.ts`; keep them in step.
