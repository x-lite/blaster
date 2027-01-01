namespace Grafix {

    // How long a sprite shows its hit bitmap after being hit, and how long a dying sprite shows it before it goes
    export const HIT_FLASH_MS = 250;

    // Most steps a sprite takes in one frame, so a long stall doesn't make sprites jump across the display
    export const MAX_STEPS_PER_FRAME = 3;

    export class Sprite {

        _id: string;
        _pX: number;
        _pY: number;
        _vX: number;
        _vY: number;
        _bitmap:number [][];
        _hitBitmap:number [][];
        _width: number;
        _height: number;
        _isAlive: boolean;
        _health: number;
        _bounds: number[];
        _deltaSum = 0;      // ms since the last step, not yet spent
        _msPerStep: number; // how often the sprite moves a step, in ms
        _hitUntil = 0;      // runningTime until which the hit bitmap shows
        _lastX: number;     // x when collisions were last checked, to catch sprites that pass through each other
        _tracker: SpriteTracker;
        _isDying: boolean = false;
        _childSpriteCount: number = 0;

        // Only subclasses call this; each has a short constructor of its own
        constructor(id: string, startingX: number, startingY: number, xVelocity: number, yVelocity: number,
                    image: number[][], hitBitmap: number[][], health: number, bounds: number[], msPerStep: number, tracker: SpriteTracker) {
            this._id = id;
            this._pX=startingX;
            this._pY=startingY;
            this._vX=xVelocity;
            this._vY=yVelocity;
            this.setLook(image, hitBitmap);
            this._isAlive = true;
            this._health = health;
            this._bounds = bounds;
            this._msPerStep = msPerStep;
            this._tracker = tracker;
            this._lastX = startingX;
        }

        // The size comes from the normal bitmap; every row is the same width
        setLook(image: number[][], hitBitmap: number[][]) {
            this._bitmap = image;
            this._hitBitmap = hitBitmap;
            this._width = image[0].length;
            this._height = image.length;
        }

        // Called once a frame: fires if it can, then takes a step for each _msPerStep that has passed,
        // so sprites move at the same speed however long a frame takes
        tick(tic: TickInfo) {     

            if(this._isDying) {
                // A dying sprite stops moving and firing, flashes its hit bitmap, then goes
                if(!this.isFlashing()) this.die();
                return;
            }

            if(this.canFire(tic)) {
                this.doFire();
            }

            let steps = this.stepsDue(tic._delta);
            for(let i = 0; i < steps && this._isAlive; i++) {
                this.doMove(tic);
            }
        }

        canFire(tic: TickInfo) {
            return false;
        }
        
        doFire() {
            //no op
        }

        stepsDue(delta: number): number {
            this._deltaSum += delta;
            let steps = Math.idiv(this._deltaSum, this._msPerStep);
            if(steps >= MAX_STEPS_PER_FRAME) {
                this._deltaSum = 0;     // drop the rest of a long stall
                return MAX_STEPS_PER_FRAME;
            }
            this._deltaSum -= steps * this._msPerStep;
            return steps;
        }

        doMove(tic: TickInfo) {
            this._pX = this._pX + this._vX;         
            this._pY = this._pY + this._vY;

            // Turn round when the rightmost pixel reaches bounds[2] or the leftmost reaches bounds[0] (both inclusive)
            if(this._pX + this._width > this._bounds[2] || this._pX <= this._bounds[0]) {
                this._vX = -this._vX
            } 

            if(this._pY + this._height >= this._bounds[3]+1|| this._pY <= this._bounds[1]) {
                this._vY = -this._vY
            } 
        }
        
        //This method will be called if the sprite has been hit (maybe it got hit by a missile, or crashed into a robot!)
        public boom(hitStrength: number) {
            if(!this.canCollide()) return;
            this._health = this._health - hitStrength;
            this._hitUntil = input.runningTime() + HIT_FLASH_MS;
            if(this._health <= 0) this.startDying();
        }

        // Out of health: flash, then go (see tick). LazerRound overrides this to go at once.
        startDying() {
            this._isDying = true;
        }

        die() {
            this._isDying = false;
            this._isAlive = false;
            this._tracker.spriteDied(this);
        }

        isFlashing(): boolean {
            return input.runningTime() < this._hitUntil;
        }

        // No side effects: how often the display is drawn does not change the game
        public getBitmap(): number[][]  {
            return this.isFlashing() ? this._hitBitmap : this._bitmap;
        }

        public getXPosition(): number {
            return this._pX;
        }

        public getYPosition(): number {
            return this._pY;
        }

        public getWidth(): number {
            return this._width;
        }

        public getHeight(): number {
            return this._height;
        }

        public left()  {
            if(this._pX > this._bounds[0]) this._pX = this._pX - 1;
        }
        public right() {
            if(this._pX + this._width <= this._bounds[2]) this._pX = this._pX + 1;
        }

        public up() {
            if(this._pY + this._height <= this._bounds[3]) this._pY = this._pY + 1;
        }

        public down() {
            if(this._pY > this._bounds[1]) this._pY = this._pY - 1;
        }

        public canCollide() {
            return this._isAlive && !this._isDying;
        }

        // Damage dealt to the other sprite for each frame the two overlap: a sprite that stays in contact
        // for several frames, like the tall vBar or a bullet with more health, does more damage
        public getPower(): number {
            return 1;   
        }
        
        newSpriteID() :string {
            return this._id + "::" + (this._childSpriteCount++);
        }
    }
}

// How often each kind of sprite moves a step. These match how fast the game has always played at
// its usual 60 ms frame; they are now true times, so the pace no longer depends on the frame time
const BULLET_MS_PER_STEP = 60;
const PLAYER_MS_PER_STEP = 180;
const RAIDER_MS_PER_STEP = 120;
const VBAR_MS_PER_STEP = 180;

// A shot that flies straight along x and vanishes off either side
class LazerRound extends Grafix.Sprite {

    constructor(id: string, startingX: number, startingY: number, xVelocity: number, image: number[][], health: number, msPerStep: number, tracker: SpriteTracker) {
        super(id, startingX, startingY, xVelocity, 0, image, image, health, _BOUNDS, msPerStep, tracker);
    }

    doMove(tic: TickInfo) {

        this._pX = this._pX + this._vX;         
        this._pY = this._pY + this._vY;

        if(this._pY + this._height > this._bounds[3] || this._pY < this._bounds[1]) {
            this._vY = -this._vY
        } 

        if(this._pX > this._bounds[2] || this._pX < 0) {
            this.die()
        }
    }

    // A spent round just vanishes
    startDying() {
        this.die();
    }

}

