// Sprite bitmaps: one byte per row, top row first; bit (width - 1 - c) lights column c.
// Kept as hex rather than nested array literals, which compile to one instruction sequence per pixel
// and would not fit in the live editor's size limit.
function rowsToBitmap(width: number, rows: Buffer): number[][] {
    let bitmap: number[][] = [];
    for (let r = 0; r < rows.length; r++) {
        let line: number[] = [];
        for (let c = 0; c < width; c++) line.push((rows[r] >> (width - 1 - c)) & 1);
        bitmap.push(line);
    }
    return bitmap;
}

let rocket = rowsToBitmap(3, hex`040304`);   // the player's ship
let rocketHit = rowsToBitmap(3, hex`070507`);   // the ship, hit
let raider = rowsToBitmap(3, hex`070207`);   // enemy fighter
let raiderHit = rowsToBitmap(4, hex`090e0b0e`);   // enemy fighter, hit

let vBar: number[][] = [];
for (let i = 0; i < DISPLAY_HEIGHT; i++) vBar.push([1]);

let bullet = [[1]]

let theBombBomb = rowsToBitmap(7, hex`3e415541415d413e`);   // the Bomb Bomb
let theBombBombHit = rowsToBitmap(7, hex`3e4155414149553e`);   // the Bomb Bomb, hit
