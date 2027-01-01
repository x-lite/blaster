// Display geometry: MATRIX_ROWS rows of MATRICES_PER_ROW 8x8 MAX7219 matrices, all on one chain.
// Game coordinates: x=0 is the left edge, y=0 is the bottom edge.
//
// ---- Configuration: set these to match the hardware ----
const MATRICES_PER_ROW = 4;  // 4 for the usual 4-in-1 modules
const MATRIX_ROWS = 3;       // any number of rows, 1 or more
// true: every other row is mounted turned 180 degrees (bottom row the normal way up), so each
//       DOUT sits next to the following DIN and the links between rows are short jumpers.
// false: every row the normal way up, with long links from each row's left end to the next row's right end.
const SERPENTINE = true;
// ---------------------------------------------------------

const MATRIX_WIDTH = 8;
const MATRIX_COUNT = MATRICES_PER_ROW * MATRIX_ROWS;
const DISPLAY_WIDTH = MATRICES_PER_ROW * MATRIX_WIDTH;
const DISPLAY_HEIGHT = MATRIX_ROWS * MATRIX_WIDTH;
const MAX_X = DISPLAY_WIDTH - 1;
const MAX_Y = DISPLAY_HEIGHT - 1;
let _BOUNDS: number[] = [0, 0, MAX_X, MAX_Y];

// The chain starts at the bottom row (nearest the micro:bit) and climbs a row at a time.
// Group 0 is the first MATRICES_PER_ROW matrices written, which end up farthest along the chain,
// so the top row is group 0 and the bottom row is group MATRIX_ROWS - 1.
// The start-up pattern lights the rows bottom to top: if they light in another order, the wiring differs.
function rowChainGroup(row: number): number {
    return MATRIX_ROWS - 1 - row;
}

// Whether a display row (0 = bottom) is mounted turned 180 degrees. Only the driver below
// knows about this: game coordinates are the same for every row.
function rowRotated(row: number): boolean {
    return SERPENTINE && row % 2 == 1;
}

namespace Display {

    const _DECODEMODE = 9 // decode mode (1=on, 0-off; for 7-segment display on MAX7219, no usage here)
    const _INTENSITY = 10 // intensity (LED brightness level, 0-15)
    const _SCANLIMIT = 11 // scan limit (number of scanned digits)
    const _SHUTDOWN = 12 // turn on (1) or off (0)
    const _DISPLAYTEST = 15 // force all LEDs light up, no usage here

    let chain: MatrixChain;
  

    export function init(cs: DigitalPin,  mosi: DigitalPin, miso: DigitalPin, sck: DigitalPin) {
        chain = new MatrixChain(cs, mosi, miso, sck);
        chain.showRowOrder();
    }

    export function render(sprites: Grafix.Sprite[]) {
        chain.render(sprites);
    }

    class MatrixChain {

        _pinCS = DigitalPin.P16 // LOAD pin, 0=ready to receive command, 1=command take effect
        _matrixNum = MATRIX_COUNT // number of MAX7219 matrix linked in the chain
        _vramBuilder: VramBuilder = new VramBuilder()
        _cs: DigitalPin;
        _mosi: DigitalPin;
        _miso: DigitalPin;
        _sck: DigitalPin;

        constructor(cs: DigitalPin, mosi: DigitalPin, miso: DigitalPin, sck: DigitalPin) {
            this._cs = cs;
            this._pinCS = cs;
            this._mosi = mosi;
            this._miso = miso;
            this._sck = sck;
            this.activateSpi();
            this._reset();
        }

        /* Activate this module as the one that is writing to SPI */
        public activateSpi() {
            pins.spiPins(this._mosi, this._miso, this._sck)
            pins.spiFormat(8, 3)
            pins.spiFrequency(1000000)
        }

        _reset() {
            this._sendCommandToAll(_SHUTDOWN, 0) // turn off
            this._sendCommandToAll(_DISPLAYTEST, 0) // test mode off
            this._sendCommandToAll(_DECODEMODE, 0) // decode mode off
            this._sendCommandToAll(_SCANLIMIT, 7) // set scan limit to 7 (column 0-7)
            this._sendCommandToAll(_INTENSITY, 5) // set brightness to 5
            this._sendCommandToAll(_SHUTDOWN, 1) // turn on
        }

        /*
         * Render every sprite. Each sprite's bitmap is fetched once per frame (getBitmap()
         * counts down hit-flash frames), then drawn into every matrix it overlaps.
         */
        public render(sprites: Grafix.Sprite[]) {
            let vrams = this._emptyVrams();

            sprites.forEach((sprite: Grafix.Sprite, index: number) => {
                let bitmap = sprite.getBitmap();
                let x = sprite.getXPosition();
                let y = sprite.getYPosition();
                let firstCol = Math.max(0, Math.idiv(x, MATRIX_WIDTH));
                let lastCol = Math.min(MATRICES_PER_ROW - 1, Math.idiv(x + sprite.getWidth() - 1, MATRIX_WIDTH));
                let firstRow = Math.max(0, Math.idiv(y, MATRIX_WIDTH));
                let lastRow = Math.min(MATRIX_ROWS - 1, Math.idiv(y + sprite.getHeight() - 1, MATRIX_WIDTH));
                for (let row = firstRow; row <= lastRow; row++) {
                    for (let col = firstCol; col <= lastCol; col++) {
                        this._vramBuilder.addSprite(bitmap, x, y, col, row, vrams[this._chainIndex(col, row)]);
                    }
                }
            });

            this._write(vrams);
        }

        /* Light each display row in turn, bottom to top, so the chain order can be checked by eye */
        public showRowOrder() {
            for (let row = 0; row < MATRIX_ROWS; row++) {
                let vrams = this._emptyVrams();
                for (let col = 0; col < MATRICES_PER_ROW; col++) {
                    vrams[this._chainIndex(col, row)] = [255, 255, 255, 255, 255, 255, 255, 255];
                }
                this._write(vrams);
                basic.pause(400);
            }
            this._write(this._emptyVrams());
        }

        /* A rotated row runs right to left along the chain */
        _chainIndex(col: number, row: number): number {
            return rowChainGroup(row) * MATRICES_PER_ROW + (rowRotated(row) ? MATRICES_PER_ROW - 1 - col : col);
        }

        _emptyVrams(): number[][] {
            let vrams: number[][] = [];
            for (let m = 0; m < this._matrixNum; m++) {
                vrams.push([0, 0, 0, 0, 0, 0, 0, 0]);
            }
            return vrams;
        }

        /* One LOAD cycle per matrix row: push that row's byte to every matrix in the chain (index 0 first) */
        _write(vrams: number[][]) {
            for (let row = 0; row < MATRIX_WIDTH; row++) {
                pins.digitalWritePin(this._pinCS, 0)
                for (let m = 0; m < this._matrixNum; m++) {
                    pins.spiWrite(MATRIX_WIDTH - row) // row register (8..1)
                    pins.spiWrite(vrams[m][row])
                }
                pins.digitalWritePin(this._pinCS, 1)
            }
        }

        /**
        * (internal function) write command and data to all MAX7219s
        */
        _sendCommandToAll(addressCode: number, data: number) {
            pins.digitalWritePin(this._pinCS, 0) // LOAD=LOW, start to receive commands
            for (let i = 0; i < this._matrixNum; i++) {
                // when a MAX7219 received a new command/data set
                // the previous one would be pushed to the next matrix along the chain via DOUT
                pins.spiWrite(addressCode) // command (8 bits)
                pins.spiWrite(data) //data (8 bits)
            }
            pins.digitalWritePin(this._pinCS, 1) // LOAD=HIGH, commands take effect
        }

    }//End of MatrixChain

    /*
     * Converts sprite bitmaps into the 8 row bytes ("vram") of one 8x8 matrix.
     * col and row give the matrix's place in the display grid, which sets the x and y range it covers.
     * A matrix in a rotated row is drawn upside down and mirrored, so it reads the right way up.
     */
    class VramBuilder {

        public addSprite(bitmap: number[][], xPos: number, yPos: number, col: number, row: number, vram: number[]) {
            let minY = row * MATRIX_WIDTH;
            let rotated = rowRotated(row);
            //Bitmap rows are stored top-down; vram row 0 is the bottom of the matrix
            for (let bitmapRow = 0; bitmapRow < bitmap.length; bitmapRow++) {
                let y = yPos + bitmapRow - minY;
                if (y < 0 || y > 7) continue;
                if (rotated) y = 7 - y;
                //OR into whatever is already in this row
                vram[y] = vram[y] | this._toBitMask(bitmap[bitmap.length - (bitmapRow + 1)], xPos, col, rotated);
            }
        }

        private _toBitMask(bitmapRow: number[], xPos: number, col: number, rotated: boolean): number {
            let bitMask = 0;
            let minX = col * MATRIX_WIDTH;          //First x on this matrix
            let maxX = minX + MATRIX_WIDTH - 1;     //Last x on this matrix

            for (let i = 0; i < bitmapRow.length; i++) {
                let x = xPos + i;
                if (bitmapRow[i] && x >= minX && x <= maxX) {
                    bitMask |= 1 << (rotated ? x - minX : 7 - (x - minX));
                }
            }
            return bitMask;
        }
    }
}
