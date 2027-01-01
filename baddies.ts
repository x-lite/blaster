// An enemy fighter: bounces round the right of the display (from leftEdge) and fires when level with its target
class Raider extends Grafix.Sprite {

    _target: Grafix.Sprite;
    _firedAmmo: Grafix.Sprite[] = [];

    constructor(id: string, startingX: number, startingY: number, xVelocity: number, yVelocity: number,
                health: number, leftEdge: number, target: Grafix.Sprite, ammoTracker: SpriteTracker) {
        super(id, startingX, startingY, xVelocity, yVelocity, raider, raiderHit, health, [leftEdge, 0, MAX_X, MAX_Y], RAIDER_MS_PER_STEP, ammoTracker)
        this._target = target;
    }

    canFire(tic: TickInfo) : boolean {
        return (this._target.getYPosition() == this._pY && this.getActiveAmmoCount() < 2)
    }

    doFire() {
        let ammo = this.buildAmmo();
        this._firedAmmo.push(ammo);
        this._tracker.newSprite(ammo);

        let filteredList: Grafix.Sprite[] = [];
        this._firedAmmo.forEach((sprite: Grafix.Sprite, index: number) => {
            if(sprite._isAlive) {
                filteredList.push(sprite);
            }
        })
        this._firedAmmo = filteredList;
    }

    buildAmmo(): Grafix.Sprite {
        return new LazerRound(this.newSpriteID(), this._pX, this._pY, -1, bullet, 2, BULLET_MS_PER_STEP, this._tracker);
    }

    getActiveAmmoCount(): number {
        let numberOfActiveAmmo = 0;
        this._firedAmmo.forEach((bullet: Grafix.Sprite, index: number) => {
            if (bullet._isAlive) {
                numberOfActiveAmmo++;
            }
        })
        return numberOfActiveAmmo;
    }
}

// The boss: stays put and fires, in turn, a full-height bar and small raiders that dive at the player
class BombBomb extends Raider {

    _vBar: Grafix.Sprite;
    _barNext = false;   // flips on each shot, so a new bar comes at most every other shot

    constructor(startingX: number, startingY: number, health: number, target: Grafix.Sprite, ammoTracker: SpriteTracker) {
        super("The Bomb Bomb", startingX, startingY, 0, 0, health, 8, target, ammoTracker);
        this.setLook(theBombBomb, theBombBombHit);
    }

    buildAmmo(): Grafix.Sprite {

        this._barNext = !this._barNext;

        if(this._vBar === undefined || !this._vBar._isAlive && this._barNext) {
            this._vBar = new LazerRound(this.newSpriteID(), this._pX+3, 0, -1, vBar, 6, VBAR_MS_PER_STEP, this._tracker);
            return this._vBar;
        }

        return new Raider(this.newSpriteID(), this._pX + 1, getRandomIntInclusive(2, MAX_Y - 4), -1, 1, 3, 4, this._target, this._tracker);
    }

    canFire(tic: TickInfo): boolean {
        let canFire = true;

        //Delay firing by checking that anything fired so far has travelled a few pixels
        this._firedAmmo.forEach((bullet: Grafix.Sprite, index: number) => {
            if (bullet._isAlive && bullet._pX > this._pX - 6) {
                canFire = false;
            }
        })

       return canFire;
    }
}
