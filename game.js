import * as C from './constants.js';
import { distBetweenPoints } from './utils.js';
import { Ship, Enemy, Boss, Bullet, EnemyBullet, EnemyBulletSpread, HomingMissile, Particle, PowerUp, FloatingText } from './entities.js';

/**
 * ゲーム全体のロジックと状態を管理するクラス
 */
export class Game {
    constructor(ctx, canvas, uiManager, audioPlayer, inputManager) {
        this.ctx = ctx;
        this.canvas = canvas;
        this.uiManager = uiManager;
        this.audioPlayer = audioPlayer;
        this.inputManager = inputManager;

        this.canvasWidth = canvas.width;
        this.canvasHeight = canvas.height;

        this.ship = null;
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.homingMissiles = [];
        this.particles = [];
        this.powerUps = [];
        this.floatingTexts = [];
        
        this.score = 0;
        this.level = 0;
        this.threatLevel = 0;
        this.gameRunning = false;
        this.isPaused = false;
        this.isBossBattle = false;
        
        this.lockedTarget = null;
        this.lastTime = 0;
        this.canFire = true;

        // ボムエフェクト用タイマー
        this.bombEffectTimer = 0;
        this.bombEffectMaxTime = 0.8; // ボムエフェクトの時間（秒）
    }

    /**
     * キャンバスのサイズを変更し、ゲーム内座標を更新します。
     */
    resizeCanvas() {
        this.canvasWidth = window.innerWidth;
        this.canvasHeight = window.innerHeight;
        this.canvas.width = this.canvasWidth;
        this.canvas.height = this.canvasHeight;
        this.inputManager.updateJoystickCenter();
    }

    /**
     * ゲームを開始します。
     */
    async startGame() {
        console.log("[DEBUG] startGame executing...");
        await this.audioPlayer.startAudioContext();
        
        this.isPaused = false;
        this.score = 0;
        this.level = 0;
        this.threatLevel = 0;
        this.isBossBattle = false;
        
        this.ship = new Ship(this.canvasWidth / 2, this.canvasHeight / 2, this); 
        this.bullets = []; 
        this.particles = []; 
        this.enemyBullets = []; 
        this.powerUps = []; 
        this.floatingTexts = []; 
        this.homingMissiles = [];
        
        this.spawnEnemies(); 
        this.uiManager.updateUI(this.getGameState()); 
        this.uiManager.hideModal();
        this.gameRunning = true;

        this.uiManager.showLevelMessage("LEVEL 1 START", C.LEVEL_MESSAGE_DURATION);

        this.audioPlayer.playSound('startGame');
        this.audioPlayer.startMusic(false);
        
        this.lastTime = performance.now();
        console.log("[DEBUG] startGame finished. Starting gameLoop.");
        requestAnimationFrame((t) => this.gameLoop(t));
    }

    /**
     * ゲームオーバー処理
     */
    gameOver() {
        console.error("[DEBUG] gameOver executing. Game stopping.");
        this.gameRunning = false; 
        this.isPaused = false; 
        this.isBossBattle = false;
        if (this.ship) this.ship.removePowerUps();
        this.powerUps = [];
        
        this.audioPlayer.stopMusic();
        
        this.uiManager.showModal('GAME OVER', `FINAL SCORE: ${this.score}`, 'PLAY AGAIN');
        this.uiManager.updateUI(this.getGameState()); // Boss HP bar を隠す
        
        if (this.inputManager.virtualPad.active) this.inputManager.resetJoystick();
    }

    /**
     * ポーズ切り替え
     */
    togglePause() {
        if (!this.gameRunning && !this.isPaused) return; 
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            this.gameRunning = false; 
            this.uiManager.showModal('PAUSED', `Current Score: ${this.score}`, 'RESUME');
            this.audioPlayer.pauseMusic();
        } else {
            this.gameRunning = true;
            this.uiManager.hideModal();
            this.audioPlayer.startMusic(this.isBossBattle);
            this.lastTime = performance.now(); 
            requestAnimationFrame((t) => this.gameLoop(t));
        }
    }

    /**
     * 敵をスポーンさせます。
     */
    spawnEnemies() {
        this.enemies = []; 
        
        if (this.level > 0 && this.level % C.BOSS_LEVEL_INTERVAL === 0) {
            // ボス戦
            this.isBossBattle = true;
            const boss = new Boss(this.canvasWidth / 2, 150, this.ship, this);
            this.enemies.push(boss);
            this.uiManager.showLevelMessage("!! ボス接近 !!", 3.0);
            this.audioPlayer.playSound('bossIntro');
            this.audioPlayer.startMusic(true);
        } else {
            // 通常戦
            this.isBossBattle = false;
            let num = C.ENEMY_NUM + this.level;
            for (let i = 0; i < num; i++) {
                let type = C.ENEMY_TYPES.GRUNT;
                const rand = Math.random();
                
                if (this.level > 2 && rand < 0.2) type = C.ENEMY_TYPES.BOMBER;
                else if (this.level > 3 && rand < 0.4) type = C.ENEMY_TYPES.TANK;
                else if (this.level > 2 && rand < 0.6) type = C.ENEMY_TYPES.ARTILLERY;
                else if (this.level > 1 && rand < 0.8) type = C.ENEMY_TYPES.SCOUT;
                
                this.enemies.push(new Enemy(null, null, null, this.ship, type, this));
            }
        }
    }

    /**
     * 次のレベルへ進みます。
     */
    nextLevel() {
        console.log("[DEBUG] All enemies destroyed. Starting next level.");
        this.level++;
        if (this.ship) {
            this.ship.hp = this.ship.maxHp;
            this.ship.invincible = true; 
            this.ship.invincibilityTime = C.SHIP_INVINCIBILITY_DUR;
        }
        this.updateUI();
        this.spawnEnemies();
        this.uiManager.showLevelMessage(this.isBossBattle ? "!! ボス接近 !!" : `LEVEL ${this.level + 1} START`, 2.0);
    }

    /**
     * UI更新のために現在のゲーム状態をまとめます。
     * @returns {object}
     */
    getGameState() {
        return {
            ship: this.ship,
            score: this.score,
            isBossBattle: this.isBossBattle,
            boss: (this.isBossBattle && this.enemies.length > 0) ? this.enemies[0] : null
        };
    }

    /**
     * UIマネージャーにUI更新を依頼します。
     */
    updateUI() {
        this.uiManager.updateUI(this.getGameState());
    }

    /**
     * サウンド再生をオーディオプレイヤーに依頼します。
     * @param {string} type - サウンドの種類
     */
    playSound(type) {
        this.audioPlayer.playSound(type);
    }

    // --- Entity Spawners ---
    spawnBullet(bullet) {
        if (this.bullets.length < C.BULLET_MAX) {
            this.bullets.push(bullet);
        }
    }
    spawnMissile(missile) {
        this.homingMissiles.push(missile);
    }
    spawnEnemyBullet(bullet) {
        this.enemyBullets.push(bullet);
    }
    spawnPowerUp(powerUp) {
        this.powerUps.push(powerUp);
    }
    spawnFloatingText(text) {
        this.floatingTexts.push(text);
    }
    spawnEnemy(enemy) {
        this.enemies.push(enemy);
    }
    spawnParticles(x, y, color, count, size, speed) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color, size, speed));
        }
    }
    spawnBulletCircle(x, y, count = 12) {
        const angleStep = (Math.PI * 2) / count;
        for (let i = 0; i < count; i++) {
            const angle = angleStep * i;
            this.spawnEnemyBullet(new EnemyBullet(x, y, angle));
        }
    }

    // --- Game Logic Methods ---

    /**
     * 敵弾をすべて消去します (ボム用)
     */
    clearEnemyBullets() {
        this.enemyBullets = [];
    }

    /**
     * すべての（ボス以外の）敵にダメージを与えます (ボム用)
     * @param {number} damage - ダメージ量
     */
    damageAllEnemies(damage) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
            let e = this.enemies[j];
            if (e && !e.isBoss) {
                this.hitEnemy(e, j, {x: e.x, y: e.y}, damage);
            }
        }
    }

    /**
     * ボムエフェクトを発動
     */
    triggerBombEffect() {
        this.bombEffectTimer = this.bombEffectMaxTime;
        // 画面中央から大量のパーティクルを発生
        this.spawnParticles(this.canvasWidth / 2, this.canvasHeight / 2, '#ffffff', 50, 5, 300);
        this.spawnParticles(this.canvasWidth / 2, this.canvasHeight / 2, '#ff9933', 50, 4, 400);
    }

    /**
     * ボムエフェクトを描画
     */
    drawBombEffect(ctx) {
        if (this.bombEffectTimer <= 0) return;

        const progress = 1.0 - (this.bombEffectTimer / this.bombEffectMaxTime);
        const radius = progress * this.canvasWidth * 1.2;
        const alpha = 1.0 - progress;

        ctx.save();
        
        // 1. 画面全体のフラッシュ
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        // 2. 衝撃波 (外側)
        ctx.strokeStyle = `rgba(255, 153, 51, ${alpha * 0.8})`; // オレンジ
        ctx.lineWidth = 15;
        ctx.shadowColor = '#ff9933';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(this.canvasWidth / 2, this.canvasHeight / 2, radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // 3. 衝撃波 (内側)
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`; // 白
        ctx.lineWidth = 5;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(this.canvasWidth / 2, this.canvasHeight / 2, Math.max(0, radius - 20), 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.restore();
    }


    /**
     * プレイヤー被弾処理
     * @param {number} damage - 素のダメージ量
     */
    shipHit(damage) {
        const finalDamage = damage + (this.threatLevel * 2);
        
        if (this.ship.takeDamage(finalDamage)) {
            this.playSound('shipExplosion');
            this.spawnFloatingText(new FloatingText(this.ship.x, this.ship.y - this.ship.r, `-${finalDamage}`, "#ff3333", 20));
            this.updateUI();
        }
    }

    /**
     * 敵被弾処理
     * @param {Enemy} enemy - 対象の敵
     * @param {number} index - 敵配列のインデックス
     * @param {{x: number, y: number}} hitPos - ヒットした位置
     * @param {number} damage - ダメージ量
     */
    hitEnemy(enemy, index, hitPos, damage) {
        if (!enemy) return;
        
        const isDead = enemy.takeDamage(damage);
        this.spawnFloatingText(new FloatingText(hitPos.x, hitPos.y, `-${damage}`, "#ffffff", 16));
        
        if (this.ship.lifestealTimer > 0) {
            const heal = Math.ceil(damage * 0.1); 
            this.ship.heal(heal);
            this.spawnFloatingText(new FloatingText(this.ship.x + 10, this.ship.y + 10, `+${heal}`, "#33ff33", 14));
            this.updateUI();
        }

        this.playSound('hit');
        this.spawnParticles(hitPos.x, hitPos.y, '#33ffff', 5, 2, 50);
        
        if (isDead) {
            if (enemy.isBoss) {
                this.destroyBoss(enemy, index);
            } else {
                this.destroyEnemy(enemy, index);
            }
        }
    }

    /**
     * 敵撃破処理
     */
    destroyEnemy(enemy, index) {
        if (!enemy) return;
        
        this.playSound('enemyExplosion');
        this.score += enemy.scoreValue;
        this.spawnParticles(enemy.x, enemy.y, enemy.color, 15, 3, 100);
        if (this.lockedTarget === enemy) this.lockedTarget = null;
        
        enemy.onDeath(); // 死亡時効果
        
        this.enemies.splice(index, 1);
        
        // 修正: gameLoopでレベルアップチェックを行うため、ここから削除
        // if (this.enemies.length === 0 && !this.isBossBattle) {
        //     this.nextLevel();
        // }
    }

    /**
     * ボス撃破処理
     */
    destroyBoss(boss, index) {
        if (!boss) return;
        
        this.audioPlayer.startMusic(false); // 通常BGMに戻す
        
        this.score += boss.scoreValue;
        this.spawnParticles(boss.x, boss.y, boss.color, 100, 5, 200);
        if (this.lockedTarget === boss) this.lockedTarget = null;
        
        boss.onDeath(); // 死亡時効果
        
        this.enemies.splice(index, 1);
        
        this.threatLevel++;
        this.isBossBattle = false;
        
        if (this.ship && !this.ship.hasMissiles) {
            this.ship.hasMissiles = true;
            this.ship.missileAmmo = this.ship.maxMissileAmmo;
            this.spawnFloatingText(new FloatingText(this.ship.x, this.ship.y - 20, "ミサイル 装備!", '#ff9933', 20));
        }
        
        // 次のレベルへ
        this.level++;
        if (this.ship) {
            this.ship.hp = this.ship.maxHp;
            this.ship.invincible = true; 
            this.ship.invincibilityTime = 3.0; 
        }
        this.updateUI();
        this.spawnEnemies(); 
        this.uiManager.showLevelMessage(`LEVEL ${this.level + 1} START`, 2.0);
    }

    /**
     * 衝突判定
     */
    checkCollisions() {
        if (!this.ship) return; 
        
        // 1. プレイヤー vs 敵
        if (!this.ship.invincible) {
            for (const e of this.enemies) {
                if (distBetweenPoints(this.ship.x, this.ship.y, e.x, e.y) < this.ship.r + e.r) {
                    this.shipHit(e.collisionDamage);
                    break; 
                }
            }
        }
        
        // 2. プレイヤー vs 敵弾
        if (!this.ship.invincible) {
            for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
                const eb = this.enemyBullets[i];
                if (distBetweenPoints(this.ship.x, this.ship.y, eb.x, eb.y) < this.ship.r + eb.r) {
                    this.enemyBullets.splice(i, 1); 
                    const damage = eb.damage + (this.threatLevel * 2); // 難易度補正
                    this.shipHit(damage);
                    break;
                }
            }
        }
        
        // 3. プレイヤー弾 vs 敵
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            if (!b) continue;
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const e = this.enemies[j];
                if (!e) continue;
                if (distBetweenPoints(b.x, b.y, e.x, e.y) < e.r + b.r) {
                    this.hitEnemy(e, j, { x: b.x, y: b.y }, b.damage); 
                    this.bullets.splice(i, 1);
                    break;
                }
            }
        }
        
        // 4. プレイヤー vs パワーアップ
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const p = this.powerUps[i];
            if (distBetweenPoints(this.ship.x, this.ship.y, p.x, p.y) < this.ship.r + p.r) {
                this.ship.applyPowerUp(p.type);
                this.powerUps.splice(i, 1);
                break; 
            }
        }
        
        // 5. ミサイル vs 敵
        for (let i = this.homingMissiles.length - 1; i >= 0; i--) {
            const m = this.homingMissiles[i];
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const e = this.enemies[j];
                if (distBetweenPoints(m.x, m.y, e.x, e.y) < e.r + m.r) {
                    this.hitEnemy(e, j, {x: m.x, y: m.y}, m.damage);
                    this.spawnParticles(m.x, m.y, '#ff9933', 15, 3, 100);
                    this.homingMissiles.splice(i, 1);
                    break;
                }
            }
        }
    }

    /**
     * ロックオンターゲットを更新します。
     */
    updateLockOn() {
        let bestTarget = null;
        let minDist = C.LOCKON_DISTANCE;
        this.lockedTarget = null;
        if (!this.ship) return;
        
        const shipAngle = this.ship.angle;
        for (const enemy of this.enemies) {
            const dx = enemy.x - this.ship.x;
            const dy = enemy.y - this.ship.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > C.LOCKON_DISTANCE) continue;
            
            const angleToEnemy = Math.atan2(-dy, dx);
            let diff = angleToEnemy - shipAngle;
            while (diff < -Math.PI) diff += 2 * Math.PI;
            while (diff > Math.PI) diff -= 2 * Math.PI;
            
            if (Math.abs(diff) <= C.LOCKON_ANGLE) {
                if (dist < minDist) {
                    minDist = dist;
                    bestTarget = enemy;
                }
            }
        }
        this.lockedTarget = bestTarget;
    }

    /**
     * 入力に基づいてプレイヤーを処理します。
     */
    processInput() {
        if (!this.ship) return;

        // 移動
        const moveInput = this.inputManager.getMoveInput();
        this.ship.vel.x = moveInput.x * this.ship.maxSpeed;
        this.ship.vel.y = moveInput.y * this.ship.maxSpeed;
        if (moveInput.x !== 0 || moveInput.y !== 0) {
            this.ship.angle = Math.atan2(-moveInput.y, moveInput.x);
        }
        
        // 射撃
        if (this.inputManager.isFirePressed() && this.canFire) {
            this.ship.fire(this.lockedTarget);
            this.playSound('fire');
            this.canFire = false;
            setTimeout(() => { this.canFire = true; }, this.ship.fireCooldown);
        } else if (!this.inputManager.isFirePressed()) {
            this.canFire = true;
        }

        // ミサイル
        if (this.inputManager.isMissilePressed()) {
            if (this.ship.fireMissile()) {
                this.playSound('missile');
            }
            this.inputManager.resetMissileKey(); // 単発
        }
    }

    /**
     * メインゲームループ
     */
    gameLoop(timestamp) {
        if (!this.gameRunning) {
            console.warn("[DEBUG] gameLoop called but gameRunning is false. Stopping loop.");
            return;
        }
        
        try {
            if (this.lastTime === 0) {
                this.lastTime = timestamp;
            }
            
            const delta = (timestamp - this.lastTime) / 1000;
            this.lastTime = timestamp;

            if (delta > 0.5) {
                console.warn(`[DEBUG] High delta detected: ${delta}s. Skipping frame.`);
                requestAnimationFrame((t) => this.gameLoop(t));
                return;
            }

            // --- Update ---
            if (this.bombEffectTimer > 0) {
                this.bombEffectTimer -= delta;
            }
            this.processInput();
            this.uiManager.updateLevelMessage(delta);
            this.updateLockOn();
            
            // 配列を走査しながら更新。updateがfalseを返したら削除 (filterを使う)
            this.bullets = this.bullets.filter(b => b.update(delta));
            this.enemyBullets = this.enemyBullets.filter(eb => eb.update(delta, this.canvasWidth, this.canvasHeight));
            this.particles = this.particles.filter(p => p.update(delta));
            this.floatingTexts = this.floatingTexts.filter(ft => ft.update(delta));
            this.homingMissiles = this.homingMissiles.filter(m => m.update(delta, this.enemies, this));
            this.enemies.forEach(e => e.update(delta, this.canvasWidth, this.canvasHeight));
            this.powerUps.forEach(p => p.update(delta)); // PowerUpは消えない
            if(this.ship) this.ship.update(delta, this.canvasWidth, this.canvasHeight);
            
            // --- Collisions ---
            this.checkCollisions();

            // --- 修正: Level Check ---
            // 敵が全滅したら（ボス戦中でなく、ゲーム実行中なら）次のレベルへ
            if (this.gameRunning && !this.isBossBattle && this.enemies.length === 0) {
                this.nextLevel();
            }
            
            // --- Draw ---
            this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
            
            // ボムエフェクト描画 (背景)
            this.drawBombEffect(this.ctx);

            if(this.ship) {
                this.ship.draw(this.ctx);
                this.ship.drawPowerUpTimer(this.ctx);
            }
            this.enemies.forEach(e => e.draw(this.ctx));
            this.bullets.forEach(b => b.draw(this.ctx));
            this.enemyBullets.forEach(eb => eb.draw(this.ctx));
            this.homingMissiles.forEach(m => m.draw(this.ctx)); 
            this.particles.forEach(p => p.draw(this.ctx));
            this.powerUps.forEach(p => p.draw(this.ctx));
            this.floatingTexts.forEach(ft => ft.draw(this.ctx)); 
            
            this.uiManager.drawReticle(this.ctx, this.lockedTarget);
            this.uiManager.drawLevelMessage(this.ctx, this.canvasWidth, this.canvasHeight);
            
            // 次のフレーム
            requestAnimationFrame((t) => this.gameLoop(t));

        } catch (error) {
            console.error("!!!!!!!!!! FATAL ERROR IN GAME LOOP !!!!!!!!!!!");
            console.error(error);
            console.error("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!");
            this.gameRunning = false;
            this.gameOver();
        }
    }
}

