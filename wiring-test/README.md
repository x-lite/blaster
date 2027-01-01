# Wiring test

A stand-alone program for checking the display (3 rows, 32×24, as shipped), wired as in [../docs/wiring.svg](../docs/wiring.svg). It starts at power-on, runs forever and needs no input. At power-on the micro:bit's own LEDs scroll the version and configured size (`v4 3x4`: rows × matrices per row); if you don't see it, a different build is running. They then show the phase number (0–4), and the phases repeat about every 30 s.

| Phase | You should see | If not |
|---|---|---|
| Self-test | Bottom-right matrix (nearest the micro:bit) fully lit and bright for 3 s | Dark: no 5V at that matrix, grounds not joined, or DIN/CS/CLK not reaching it (check they go to the DIN header, not DOUT). If it lights but nothing else does, see the 3.3V logic note under the diagram |
| Row sweep | Each row fully lit in turn, bottom to top | Rows out of order: the chain doesn't climb from the bottom row a row at a time; rewire it to. A row missing or dead: check the DOUT→DIN link into it |
| Markers | An upright "L" in the bottom-left of each matrix, added left to right, bottom row first | L in the wrong matrix: chain order. A whole row of Ls upside down: that row is mounted the other way up from what `SERPENTINE` expects (every second row, counting from the bottom, turned 180°). One L mirrored: that matrix is fitted the wrong way round on its module |
| Frame | A 1-pixel border round the whole screen | A gap shows a missing edge row/column |
| Ball | A 6×6 ball bouncing off all four edges, forever | Ball cut, doubled or jumping where it crosses a matrix seam: mapping bug |

## Build

```
cd wiring-test
npx makecode build
```

Copy `built/binary.hex` onto the MICROBIT drive.

The configuration block at the top of `main.ts` (`MATRICES_PER_ROW`, `MATRIX_ROWS`, `SERPENTINE`) and the pins match `../display.ts`; keep them in step.
