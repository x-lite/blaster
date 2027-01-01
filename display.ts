// Display: MATRIX_ROWS rows of MATRICES_PER_ROW 8x8 MAX7219 matrices, driven by the
// max7219-display extension (https://github.com/x-lite/max7219-display).
// Game coordinates: x=0 is the left edge, y=0 is the BOTTOM edge. The extension's y=0 is the
// top edge, so render() flips each sprite on the way out.
//
// ---- Configuration: set these to match the hardware ----
const MATRICES_PER_ROW = 4;  // 4 for the usual 4-in-1 modules
const MATRIX_ROWS = 3;       // any number of rows, 1 or more
// SerpentineFromBottom: chain fed into the bottom row, every second row turned 180 degrees (short links).
// ProgressiveFromBottom: every row upright, long links. See the extension's README for the others.
const DISPLAY_LAYOUT = MatrixDisplay.Layout.SerpentineFromBottom;
// ---------------------------------------------------------

const MATRIX_WIDTH = 8;
const DISPLAY_WIDTH = MATRICES_PER_ROW * MATRIX_WIDTH;
const DISPLAY_HEIGHT = MATRIX_ROWS * MATRIX_WIDTH;
const MAX_X = DISPLAY_WIDTH - 1;
const MAX_Y = DISPLAY_HEIGHT - 1;
let _BOUNDS: number[] = [0, 0, MAX_X, MAX_Y];

namespace Display {

    export function init(cs: DigitalPin, mosi: DigitalPin, miso: DigitalPin, sck: DigitalPin) {
        MatrixDisplay.init(MATRICES_PER_ROW, MATRIX_ROWS, DISPLAY_LAYOUT, cs, mosi, miso, sck);
        MatrixDisplay.sweepRows();  // rows light top to bottom: a quick check the layout matches the wiring
    }

    /*
     * Draw every sprite and send the frame. Each sprite's bitmap is fetched once per frame
     * (getBitmap() counts down hit-flash frames). A sprite's y is its bottom row.
     */
    export function render(sprites: Grafix.Sprite[]) {
        MatrixDisplay.clear();
        sprites.forEach((sprite: Grafix.Sprite, index: number) => {
            let bitmap = sprite.getBitmap();
            MatrixDisplay.drawBitmap(bitmap, sprite.getXPosition(), DISPLAY_HEIGHT - sprite.getYPosition() - bitmap.length);
        });
        MatrixDisplay.show();
    }
}
