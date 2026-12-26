// Display geometry: MATRIX_COUNT 8x8 MAX7219 matrices on one chain, treated as one long strip
const MATRIX_WIDTH = 8;
const MATRIX_COUNT = 12;
const DISPLAY_WIDTH = MATRIX_COUNT * MATRIX_WIDTH;
const MAX_X = DISPLAY_WIDTH - 1;
let _BOUNDS: number[] = [0, 0, MAX_X, 7];

namespace Display {

    const _DECODEMODE = 9 // decode mode (1=on, 0-off; for 7-segment display on MAX7219, no usage here)
    const _INTENSITY = 10 // intensity (LED brightness level, 0-15)
    const _SCANLIMIT = 11 // scan limit (number of scanned digits)
    const _SHUTDOWN = 12 // turn on (1) or off (0)
    const _DISPLAYTEST = 15 // force all LEDs light up, no usage here

    let displayRowOne: DisplayRow;
    let activeDisplayRow: DisplayRow;
  

    export function init(cs: DigitalPin,  mosi: DigitalPin, miso: DigitalPin, sck: DigitalPin) {
        displayRowOne = new DisplayRow("1", cs, mosi, miso, sck);
        activeDisplayRow = displayRowOne;
    }

    export function render(sprites: Grafix.Sprite[]) {
        activeDisplayRow.render(sprites);
    }

    class DisplayRow {

        _pinCS = DigitalPin.P16 // LOAD pin, 0=ready to receive command, 1=command take effect
        _matrixNum = MATRIX_COUNT // number of MAX7219 matrix linked in the chain
        _vramBuilder: VramBuilder = new VramBuilder()
        _cs: DigitalPin;
        _mosi: DigitalPin;
        _miso: DigitalPin;
        _sck: DigitalPin;

        constructor(id: string, cs: DigitalPin, mosi: DigitalPin, miso: DigitalPin, sck: DigitalPin) {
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
            let vrams: number[][] = [];
            for (let m = 0; m < this._matrixNum; m++) {
                vrams.push([0, 0, 0, 0, 0, 0, 0, 0]);
            }

            sprites.forEach((sprite: Grafix.Sprite, index: number) => {
                let bitmap = sprite.getBitmap();
                let x = sprite.getXPosition();
                let firstMatrix = Math.max(0, Math.idiv(x, MATRIX_WIDTH));
                let lastMatrix = Math.min(this._matrixNum - 1, Math.idiv(x + sprite.getWidth() - 1, MATRIX_WIDTH));
                for (let m = firstMatrix; m <= lastMatrix; m++) {
                    this._vramBuilder.addSprite(bitmap, x, sprite.getYPosition(), m, vrams[m]);
                }
            });

            // One LOAD cycle per row: push that row's byte to every matrix in the chain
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

    }//End of DisplayRow

    /*
     * Converts sprite bitmaps into the 8 row bytes ("vram") of one 8x8 matrix.
     * matrixId is the matrix's index along the display; it sets the x range it covers.
     */
    class VramBuilder {

        public addSprite(bitmap: number[][], xPos: number, yPos: number, matrixId: number, vram: number[]) {
            //Bitmap rows are stored top-down; vram row 0 is the bottom of the display
            for (let bitmapRow = 0; bitmapRow < bitmap.length; bitmapRow++) {
                let y = yPos + bitmapRow;
                if (y < 0 || y > 7) continue;
                //OR into whatever is already in this row
                vram[y] = vram[y] | this._toBitMask(bitmap[bitmap.length - (bitmapRow + 1)], xPos, matrixId);
            }
        }

        private _toBitMask(bitmapRow: number[], xPos: number, matrixId: number): number {
            let bitMask = 0;
            let minX = matrixId * MATRIX_WIDTH;     //First x on this matrix
            let maxX = minX + MATRIX_WIDTH - 1;     //Last x on this matrix

            for (let i = 0; i < bitmapRow.length; i++) {
                let x = xPos + i;
                if (bitmapRow[i] && x >= minX && x <= maxX) {
                    bitMask |= 1 << (7 - (x - minX));
                }
            }
            return bitMask;
        }
    }
}
