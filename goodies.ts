class XWing extends Grafix.Sprite {

    public _maxActiveShots: number = 2;
    _shots: Grafix.Sprite[] = [];

    constructor(id: string, startingX: number, startingY: number, xVelocity: number, yVelocity: number, image: number[][], 
                isBaddy: boolean, strength: number, bounds: number[], hitBitmap: number[][],
                 ammoTracker: SpriteTracker) {
        super(id, startingX, startingY, xVelocity, yVelocity, image, isBaddy, strength, bounds, hitBitmap, 150, ammoTracker)
    }
    

    public doMove(tic: TickInfo) {
        if(tic._joystickData._x == -1) {
            this.left()
        } else if (tic._joystickData._x  == 1) {
            this.right();
        }
        if(tic._joystickData._y  == -1) {
            this.down()
        } else if (tic._joystickData._y == 1) {
            this.up();
        }
    }

    public canFire(tic: TickInfo) : boolean {
        return tic._joystickData._aPressed && this.activeShotCount() < this._maxActiveShots
    }

    public doFire() {
        let ammo = new LazerRound(this.newSpriteID(), this._pX + this._width, this._pY + 1, 1, 0, bullet, this._isBaddy, 1, this._bounds, bullet, 10, this._tracker);
        this._tracker.newSprite(ammo);
        this._shots.push(ammo);
    }

    activeShotCount(): number {
        let live: Grafix.Sprite[] = [];
        this._shots.forEach((shot: Grafix.Sprite, index: number) => {
            if(shot._isAlive) live.push(shot);
        });
        this._shots = live;
        return live.length;
    }
}

