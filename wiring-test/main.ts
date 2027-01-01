// Wiring test for a MAX7219 display of MATRIX_ROWS rows of 4-in-1 modules. Starts at power-on,
// runs forever, needs no input.
//
// VERSION: v4 (2027-01-01) - any number of rows, set below; alternate rows turned 180 degrees.
// At power-on the micro:bit's own LEDs scroll the version and the configured size, e.g. "v4 3x4"
// (rows x matrices per row), then show the phase number 0-4.
// If you don't see "v4" scroll, this is not the build running on the micro:bit.
// The phases repeat, about 30 s a cycle, so you can fix a wire and watch the next cycle.
//
// 0. Self-test: the bottom-right matrix (nearest the micro:bit) goes fully lit for 3 s
//    using the MAX7219's built-in test mode, which needs no set-up.
//                                                         -> checks power, ground and its DIN/CS/CLK
// 1. Rows light bottom to top, one at a time.            -> checks the chain order
// 2. Each matrix gets an "L" in its bottom-left corner,
//    one by one, left to right, bottom row first.        -> checks matrix order and orientation
//    (every L should read upright: bar up the left, bar along the bottom)
// 3. A 1-pixel frame round the whole screen.             -> checks the outer edges
// 4. A 6x6 ball bounces forever, touching every edge.    -> checks bounds and sprites spanning matrices
//
// Geometry, pin choice, chain order, rotation and bit order match ../display.ts. Keep the
// configuration below the same as the one at the top of display.ts.

// ---- Configuration: set these to match the hardware ----
const MATRICES_PER_ROW = 4;  // 4 for the usual 4-in-1 modules
const MATRIX_ROWS = 3;       // any number of rows, 1 or more
const SERPENTINE = true;     // every other row turned 180 degrees (bottom row the normal way up)
// ---------------------------------------------------------

const VERSION = "v4";  // bump with the VERSION line at the top
const MATRIX_WIDTH = 8;
const MATRIX_COUNT = MATRICES_PER_ROW * MATRIX_ROWS;
const DISPLAY_WIDTH = MATRICES_PER_ROW * MATRIX_WIDTH;
const DISPLAY_HEIGHT = MATRIX_ROWS * MATRIX_WIDTH;

const PIN_CS = DigitalPin.P16;
const PIN_MOSI = DigitalPin.P15;
const PIN_MISO = DigitalPin.P14;
const PIN_SCK = DigitalPin.P13;

const BALL = [
    [0, 1, 1, 1, 1, 0],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 0]
];
const BALL_SIZE = 6;

let vrams: number[][] = [];

let rotated: boolean[] = [];

/* The chain climbs from the bottom row, so the top row is group 0, written first */
function rowChainGroup(row: number): number {
    return MATRIX_ROWS - 1 - row;
}

function rowRotated(row: number): boolean {
    return SERPENTINE && row % 2 == 1;
}

/* A rotated row runs right to left along the chain */
function chainIndex(col: number, row: number): number {
    let c = rowRotated(row) ? MATRICES_PER_ROW - 1 - col : col;
    return rowChainGroup(row) * MATRICES_PER_ROW + c;
}

function reverseBits(b: number): number {
    let r = 0;
    for (let i = 0; i < 8; i++) r = (r << 1) | ((b >> i) & 1);
    return r;
}

function clear() {
    vrams = [];
    for (let m = 0; m < MATRIX_COUNT; m++) vrams.push([0, 0, 0, 0, 0, 0, 0, 0]);
}

/* x=0 is the left edge, y=0 the bottom edge, as in the game */
function plot(x: number, y: number) {
    if (x < 0 || x >= DISPLAY_WIDTH || y < 0 || y >= DISPLAY_HEIGHT) return;
    let m = chainIndex(Math.idiv(x, MATRIX_WIDTH), Math.idiv(y, MATRIX_WIDTH));
    let v = vrams[m];
    v[y % MATRIX_WIDTH] = v[y % MATRIX_WIDTH] | (1 << (7 - x % MATRIX_WIDTH));
}

function sendToAll(register: number, data: number) {
    pins.digitalWritePin(PIN_CS, 0);
    for (let m = 0; m < MATRIX_COUNT; m++) {
        pins.spiWrite(register);
        pins.spiWrite(data);
    }
    pins.digitalWritePin(PIN_CS, 1);
}

/*
 * One LOAD cycle per matrix row; chain index 0 is sent first and ends up farthest from the micro:bit.
 * A matrix turned 180 degrees gets its rows in reverse order and each byte's bits reversed.
 */
function show() {
    for (let row = 0; row < MATRIX_WIDTH; row++) {
        pins.digitalWritePin(PIN_CS, 0);
        for (let m = 0; m < MATRIX_COUNT; m++) {
            pins.spiWrite(MATRIX_WIDTH - row);
            pins.spiWrite(rotated[m] ? reverseBits(vrams[m][MATRIX_WIDTH - 1 - row]) : vrams[m][row]);
        }
        pins.digitalWritePin(PIN_CS, 1);
    }
}

/*
 * Display-test mode on the matrix nearest the micro:bit only: every other matrix gets a no-op
 * (register 0). Test mode lights all 64 LEDs at full brightness whatever else has been sent,
 * so this one is a check of power, ground and the wires into that matrix.
 */
function selfTest() {
    pins.digitalWritePin(PIN_CS, 0);
    for (let m = 0; m < MATRIX_COUNT - 1; m++) {
        pins.spiWrite(0);
        pins.spiWrite(0);
    }
    pins.spiWrite(15);
    pins.spiWrite(1);
    pins.digitalWritePin(PIN_CS, 1);
    basic.pause(3000);
    sendToAll(15, 0);
}

function initDisplay() {
    for (let m = 0; m < MATRIX_COUNT; m++) rotated.push(false);
    for (let row = 0; row < MATRIX_ROWS; row++) {
        for (let col = 0; col < MATRICES_PER_ROW; col++) rotated[chainIndex(col, row)] = rowRotated(row);
    }
    pins.digitalWritePin(PIN_CS, 1);
    pins.spiPins(PIN_MOSI, PIN_MISO, PIN_SCK);
    pins.spiFormat(8, 3);
    pins.spiFrequency(1000000);
}

function setUpMatrices() {
    sendToAll(12, 0);  // shutdown
    sendToAll(15, 0);  // display test off
    sendToAll(9, 0);   // no decode
    sendToAll(11, 7);  // scan all 8 rows
    sendToAll(10, 5);  // intensity
    sendToAll(12, 1);  // on
    clear();
    show();
}

function rowSweep() {
    for (let row = 0; row < MATRIX_ROWS; row++) {
        clear();
        for (let y = row * MATRIX_WIDTH; y < (row + 1) * MATRIX_WIDTH; y++) {
            for (let x = 0; x < DISPLAY_WIDTH; x++) plot(x, y);
        }
        show();
        basic.pause(600);
    }
}

function matrixMarkers() {
    clear();
    for (let row = 0; row < MATRIX_ROWS; row++) {
        for (let col = 0; col < MATRICES_PER_ROW; col++) {
            let x0 = col * MATRIX_WIDTH;
            let y0 = row * MATRIX_WIDTH;
            for (let i = 0; i < 5; i++) plot(x0, y0 + i);  // up the left side
            for (let i = 1; i < 3; i++) plot(x0 + i, y0);  // short foot along the bottom
            show();
            basic.pause(300);
        }
    }
    basic.pause(1000);
}

function frame() {
    clear();
    for (let x = 0; x < DISPLAY_WIDTH; x++) {
        plot(x, 0);
        plot(x, DISPLAY_HEIGHT - 1);
    }
    for (let y = 0; y < DISPLAY_HEIGHT; y++) {
        plot(0, y);
        plot(DISPLAY_WIDTH - 1, y);
    }
    show();
    basic.pause(1500);
}

function drawBall(bx: number, by: number) {
    // BALL rows are top-down, so the last row sits at y = by
    for (let r = 0; r < BALL_SIZE; r++) {
        for (let c = 0; c < BALL_SIZE; c++) {
            if (BALL[r][c]) plot(bx + c, by + BALL_SIZE - 1 - r);
        }
    }
}

const MAX_BX = DISPLAY_WIDTH - BALL_SIZE;
const MAX_BY = DISPLAY_HEIGHT - BALL_SIZE;

/* About 20 s of ball. 27 x-positions and 19 y-positions: with steps of 1 the path drifts across the screen */
function bounce() {
    let bx = 0;
    let by = 0;
    let dx = 1;
    let dy = 1;
    for (let step = 0; step < 468; step++) {
        clear();
        drawBall(bx, by);
        show();
        bx += dx;
        by += dy;
        if (bx <= 0 || bx >= MAX_BX) dx = -dx;
        if (by <= 0 || by >= MAX_BY) dy = -dy;
        basic.pause(40);
    }
}

basic.showString(VERSION + " " + MATRIX_ROWS + "x" + MATRICES_PER_ROW);
initDisplay();

basic.forever(() => {
    basic.showNumber(0);
    selfTest();
    setUpMatrices();  // again each cycle, so a matrix connected mid-run gets set up too
    basic.showNumber(1);
    rowSweep();
    basic.showNumber(2);
    matrixMarkers();
    basic.showNumber(3);
    frame();
    basic.showNumber(4);
    bounce();
});
