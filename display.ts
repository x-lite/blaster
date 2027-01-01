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

    // ---- Text ----
    // A font: its characters, their height, and for each character a width byte then one byte per
    // row, top row first, where bit (width - 1 - c) lights column c. Edit with docs/font.py.
    class Font {
        chars: string;
        height: number;
        glyphs: Buffer;
        constructor(chars: string, height: number, glyphs: Buffer) {
            this.chars = chars;
            this.height = height;
            this.glyphs = glyphs;
        }
    }
    const BIG = new Font("GAMEOVRTDY!UWIN", 7, hex`050e11101711110e050e11111f11111105111b1515111111051f10101e10101f050e11111111110e0511111111110a04051e11111e141211051f040404040404051e11111111111e0511110a040404040101010101010001051111111111110e0511111115151b1103070202020202070511111915131111`);
    const SMALL = new Font("PRESFITOA ", 5, hex`030605060404030605060505030704060407030304020106030704060404030702020207030702020202030705050507030205070505020000000000`);

    // Width in pixels of text, with 1 pixel between characters; characters not in the font are skipped
    function textWidth(font: Font, text: string): number {
        let w = 0;
        for (let i = 0; i < text.length; i++) {
            let g = font.chars.indexOf(text.charAt(i));
            if (g >= 0) w += font.glyphs[g * (font.height + 1)] + 1;
        }
        return w > 0 ? w - 1 : 0;
    }

    // Draw text with its top-left at (x, y), y = 0 at the top; pixels off the display are clipped
    function drawText(font: Font, text: string, x: number, y: number) {
        for (let i = 0; i < text.length; i++) {
            let g = font.chars.indexOf(text.charAt(i));
            if (g < 0) continue;
            let base = g * (font.height + 1);
            let w = font.glyphs[base];
            for (let r = 0; r < font.height; r++) {
                let bits = font.glyphs[base + 1 + r];
                for (let c = 0; c < w; c++) {
                    if (bits & (1 << (w - 1 - c))) MatrixDisplay.plot(x + c, y + r);
                }
            }
            x += w + 1;
        }
    }

    function drawCentred(font: Font, text: string, y: number) {
        drawText(font, text, Math.idiv(DISPLAY_WIDTH - textWidth(font, text), 2), y);
    }

    // Top edge for a block of the given height, centred (or at the top if it is too tall to fit)
    function centredTop(blockHeight: number): number {
        let top = Math.idiv(DISPLAY_HEIGHT - blockHeight, 2);
        return top < 0 ? 0 : top;
    }

    // Clear the display and write two words, one per line, centred. Needs 2 rows of matrices
    // (17 pixels high): on 1 row only the first word shows.
    function showTwoWords(first: string, second: string) {
        MatrixDisplay.clear();
        let top = centredTop(17);
        drawCentred(BIG, first, top);
        drawCentred(BIG, second, top + 10);
        MatrixDisplay.show();
    }

    export function showGameOver() {
        showTwoWords("GAME", "OVER");
    }

    export function showWin() {
        showTwoWords("YOU", "WIN!");
    }

    const PROMPT = "PRESS FIRE TO START";

    /*
     * The opening screen: GET READY! with PRESS FIRE TO START scrolling along underneath.
     * step counts the frames shown so far; each frame moves the message 1 pixel left. Needs 3 rows
     * of matrices (22 pixels high): on fewer, the bottom is cut off.
     */
    export function showIntro(step: number) {
        MatrixDisplay.clear();
        let top = centredTop(22);
        drawCentred(BIG, "GET", top);
        drawCentred(BIG, "READY!", top + 8);
        let pos = step % (DISPLAY_WIDTH + textWidth(SMALL, PROMPT));
        drawText(SMALL, PROMPT, DISPLAY_WIDTH - pos, top + 17);
        MatrixDisplay.show();
    }
}
