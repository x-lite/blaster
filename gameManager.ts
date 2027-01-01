class GameManager {
   
    _sprites: Grafix.Sprite[]; 
    _baddies: Grafix.Sprite[];
    _goodies: Grafix.Sprite[];
    
    _baddyManager: SpriteManager;
    _goodyManager: SpriteManager;
    _levelManager: LevelManager;

    _lastTick: number;

    _buttonAPressed: boolean;
    _buttonBPressed: boolean;

    _pause: number = 50;
    _endShown: boolean;
    _started: boolean;     // false while the GET READY! screen waits for fire (A)
    _introStep: number;
    
    constructor() {
        input.onButtonPressed(Button.A, () => {
            this._buttonAPressed = true;
        })
        input.onButtonPressed(Button.B, () => {
            this._buttonBPressed = true;
        })
       this.reset();
    }

    reset() {
        basic.clearScreen();
        this._baddyManager = new SpriteManager();
        this._goodyManager = new SpriteManager();
        this._levelManager = new LevelManager(this._baddyManager, this._goodyManager);
        this._baddies = [];
        this._goodies = [];
        this._lastTick = input.runningTime();
        this._endShown = false;
        this._started = false;
        this._introStep = 0;
        this._buttonAPressed = false;
        this._buttonBPressed = false;
    }

    /*
     *  Called by main.ts to drive the game
     */
    nextIteration() {

        if(this._buttonBPressed) {
            this.reset();
            return;
        }

        // Opening screen until fire (A) is pressed; that press starts the game without firing a shot
        if(!this._started) {
            if(!this._buttonAPressed) {
                Display.showIntro(this._introStep++);
                basic.pause(this._pause);
                return;
            }
            this._buttonAPressed = false;
            this._started = true;
            this._lastTick = input.runningTime();
        }

        // Level won: a happy face on the micro:bit. Lost: GAME OVER on the matrices. Then wait for B
        let level = this._levelManager.getLevel();
        if(level.isComplete() || level.isFailed()) {
            if(!this._endShown) {
                if(level.isComplete()) {
                    // showLeds, not showIcon: showIcon pulls in the whole icon table, about 2.5 KB
                    basic.showLeds(`
                        . . . . .
                        . # . # .
                        . . . . .
                        # . . . #
                        . # # # .
                        `, 0);
                } else {
                    Display.showGameOver();
                }
                this._endShown = true;
            }
            basic.pause(this._pause);
            return;
        }

        let delta = input.runningTime() - this._lastTick;
        this._lastTick = input.runningTime();
        
        this._baddies = this._baddyManager.getAll();
        this._goodies = this._goodyManager.getAll();
        this._sprites = []
        this._sprites = this._sprites.concat(this._baddies);
        this._sprites = this._sprites.concat(this._goodies);

        let joystickData = this.readJoystick();
        let collisionInfo = this.checkCollisions(); 
        let tickInfo = new TickInfo(delta, joystickData, collisionInfo)
        
        level.tick(tickInfo);
        Display.render(this._sprites); 
        basic.pause(this._pause);
        
    }

    private readJoystick(): JoystickData {
        let aPressed = this._buttonAPressed;
        let bPressed = this._buttonBPressed;
        this._buttonAPressed = false;
        this._buttonBPressed = false;
        return new JoystickData(Joystick.getX(), Joystick.getY(), aPressed, bPressed);
    }

    private checkCollisions(): CollisionInfo[] {

        let collisions: CollisionInfo[] = [];
            
        this._goodies.forEach((goody: Grafix.Sprite, index: number) => {
            this.checkForCollisionWithBaddiesAndAddIfFound(goody, collisions);
        });

        this._sprites.forEach((sprite: Grafix.Sprite, index: number) => {
            sprite._lastX = sprite.getXPosition();
        });

        return collisions;
    }

    private checkForCollisionWithBaddiesAndAddIfFound(obj: Grafix.Sprite, collisions: CollisionInfo[]) {
        this._baddies.forEach((baddy: Grafix.Sprite, index: number) => {
            if(baddy.canCollide() && obj.canCollide()) {
                if(this.spritesOverlap(baddy, obj)) {
                    collisions.push(new CollisionInfo(obj, baddy));
                } 
            }   
        });
    }

    // True if the sprites share a pixel, or have passed through each other since the last check
    // (two sprites closing at 2 pixels a step, like bullets fired at each other, can swap places without ever overlapping)
    private spritesOverlap(spriteA: Grafix.Sprite, spriteB: Grafix.Sprite): boolean {
        let verticalOverlap =
            spriteA.getYPosition() < spriteB.getYPosition() + spriteB.getHeight() &&
            spriteA.getYPosition() + spriteA.getHeight() > spriteB.getYPosition();
        if(!verticalOverlap) return false;

        let aX = spriteA.getXPosition();
        let bX = spriteB.getXPosition();
        let horizontalOverlap = aX < bX + spriteB.getWidth() && aX + spriteA.getWidth() > bX;

        let crossed = (spriteA._lastX < spriteB._lastX && aX > bX) || (spriteA._lastX > spriteB._lastX && aX < bX);

        return horizontalOverlap || crossed;
    }
}

class CollisionInfo {
    public _spriteA: Grafix.Sprite;
    public _spriteB: Grafix.Sprite;
    constructor(objectA: Grafix.Sprite, objectB: Grafix.Sprite) {
        this._spriteA = objectA;
        this._spriteB = objectB;
    }
}

class JoystickData {
    public _x: number;
    public _y: number;
    public _aPressed: boolean;
    public _bPressed: boolean;
    constructor(x: number, y:number, buttonAPressed: boolean, buttonBPressed: boolean) {
        this._x = x;
        this._y =y;
        this._aPressed = buttonAPressed;
        this._bPressed = buttonBPressed;
    }
}

class TickInfo {
    public _delta: number;
    public _joystickData: JoystickData;
    public _collisions: CollisionInfo[];

    constructor(delta: number, joystickData: JoystickData, collisions: CollisionInfo[]) {
        this._delta = delta;
        this._joystickData = joystickData;
        this._collisions = collisions;
    }
}

interface SpriteTracker {
    newSprite(sprite: Grafix.Sprite): void;
    spriteDied(sprite: Grafix.Sprite): void;
    getAll():Grafix.Sprite[];
    clearAll(): void;
}