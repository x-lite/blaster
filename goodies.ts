// The player's ship, steered by the joystick; fires with A
class PlayerShip extends Grafix.Sprite {

    public _maxActiveShots: number = 2;
    _shots: Grafix.Sprite[] = [];

    constructor(startingX: number, startingY: number, health: number, ammoTracker: SpriteTracker) {
        super("Player", startingX, startingY, 0, 0, rocket, rocketHit, health, _BOUNDS, PLAYER_MS_PER_STEP, ammoTracker)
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
        let ammo = new LazerRound(this.newSpriteID(), this._pX + this._width, this._pY + 1, 1, bullet, 1, BULLET_MS_PER_STEP, this._tracker);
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
