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
     * Draw every sprite and send the frame. A sprite's y is its bottom row.
     */
    export function render(sprites: Grafix.Sprite[]) {
        MatrixDisplay.clear();
        sprites.forEach((sprite: Grafix.Sprite, index: number) => {
            let bitmap = sprite.getBitmap();
            MatrixDisplay.drawBitmap(bitmap, sprite.getXPosition(), DISPLAY_HEIGHT - sprite.getYPosition() - bitmap.length);
        });
        MatrixDisplay.show();
    }

    // 5x7 letters G A M E O V R, 7 bytes each (top row first, bit 4 = leftmost pixel).
    // A hex buffer, not strings: string handling would not fit in the live editor's size limit.
    const GLYPH_W = 5;
    const GLYPH_H = 7;
    const GLYPHS = hex`0e11101711110e0e11111f111111111b15151111111f10101e10101f0e11111111110e11111111110a041e11111e141211`;

    // Draw the 4 letters at word[first..first+3] (indexes into GLYPHS), top-left at (x, y), y = 0 at the top
    const WORDS = hex`0001020304050306`;   // GAME, OVER
    function drawWord(first: number, x: number, y: number) {
        for (let i = 0; i < 4; i++) {
            for (let r = 0; r < GLYPH_H; r++) {
                let bits = GLYPHS[WORDS[first + i] * GLYPH_H + r];
                for (let c = 0; c < GLYPH_W; c++) {
                    if (bits & (0x10 >> c)) MatrixDisplay.plot(x + i * (GLYPH_W + 1) + c, y + r);
                }
            }
        }
    }

    /*
     * Clear the display and write GAME OVER, one word per line, centred. Needs 2 rows of
     * matrices (17 pixels high): on 1 row only GAME shows.
     */
    export function showGameOver() {
        MatrixDisplay.clear();
        let wordWidth = 4 * (GLYPH_W + 1) - 1;
        let gap = 3;
        let x = Math.idiv(DISPLAY_WIDTH - wordWidth, 2);
        let top = Math.idiv(DISPLAY_HEIGHT - (2 * GLYPH_H + gap), 2);
        if (top < 0) top = 0;
        drawWord(0, x, top);                    // GAME
        drawWord(4, x, top + GLYPH_H + gap);    // OVER
        MatrixDisplay.show();
    }
}
