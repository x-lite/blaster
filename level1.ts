class Level1 implements Level {

    _baddyManager: SpriteTracker;
    _goodyManager: SpriteTracker;

    _goody: PlayerShip;
    _baddy:Grafix.Sprite;

    RAIDER_STRENGTH: number = 5;
    PLAYER_STRENGTH: number = 10;
    BOSS_STRENGTH: number = 20;

    RAIDERS_BEFORE_BOSS: number = 5;   //One LED on the micro:bit's top row per kill

    _baddiesKilled: number = 0;
    _levelStage: number = 1;

    constructor(baddyManager: SpriteTracker, goodyManager: SpriteTracker) {
        this.reset(baddyManager, goodyManager);
    }

    public reset(baddyManager: SpriteTracker, goodyManager: SpriteTracker) {
        this._baddyManager = baddyManager;
        this._goodyManager = goodyManager;
        this._goody = new PlayerShip(0, Math.idiv(DISPLAY_HEIGHT, 2) - 1, this.PLAYER_STRENGTH, this._goodyManager);
        this._goodyManager.newSprite(this._goody);
        this._baddy = new Raider("Raider", getRandomIntInclusive(MAX_X - 15, MAX_X - 6), getRandomIntInclusive(2, MAX_Y - 4), -1, getRandomIntInclusive(-1, 1), this.RAIDER_STRENGTH, 8, this._goody, this._baddyManager);
        this._baddyManager.newSprite(this._baddy);
        this._baddiesKilled = 0;
        this._levelStage = 1;
        for(let i=0; i<5;i++) {
            led.unplot(i,0)
            led.plot(i,4)
        }
    }

    tick(tickInfo: TickInfo) {
        this.applyCollisions(tickInfo._collisions)

        this._goodyManager.getAll().forEach((sprite: Grafix.Sprite, index: number) => {
            sprite.tick(tickInfo);
        })
        this._baddyManager.getAll().forEach((sprite: Grafix.Sprite, index: number) => {
            sprite.tick(tickInfo);
        })        

        if(this._levelStage == 1) {
            this.stageOneTick(tickInfo)
        } else if(this._levelStage ==2) {
            this.stageTwoTick(tickInfo) 
        }
  
    }
    
    stageOneTick(tickInfo: TickInfo) {
      if(!this._baddy._isAlive) {
            this._baddiesKilled++;
            led.plot(this._baddiesKilled-1, 0);
            if(this._baddiesKilled < this.RAIDERS_BEFORE_BOSS) {
                this._baddy = new Raider("Raider", MAX_X - 5, getRandomIntInclusive(2, MAX_Y - 4), -1, getRandomIntInclusive(-1, 1), this.RAIDER_STRENGTH, 4, this._goody, this._baddyManager);
                this._baddyManager.newSprite(this._baddy);               
            }  else {
                this._baddy = new BombBomb(MAX_X - 6, Math.idiv(DISPLAY_HEIGHT - theBombBomb.length, 2), this.BOSS_STRENGTH, this._goody, this._baddyManager);
                this._baddyManager.newSprite(this._baddy);  
                this._goody._maxActiveShots = 5;
                this._levelStage = 2; 
            }
        }
    }

    stageTwoTick(tickInfo: TickInfo) {
      if(!this._baddy._isAlive) {
          this._levelStage = 3;   // the Bomb Bomb is gone: level won
      }
    }


    applyCollisions(collisions: CollisionInfo[]) {
        collisions.forEach((collision: CollisionInfo, index: number) => {
            collision._spriteA.boom(collision._spriteB.getPower())
            collision._spriteB.boom(collision._spriteA.getPower())
        })
    }

    isComplete():boolean {
        return this._levelStage == 3;
    }

    isFailed():boolean {
        return !this._goody._isAlive;
    }
    
    getName() : string {
        return "Level 1 - Meet the Bomb Bomb!"
    }
}

