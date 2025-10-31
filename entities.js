import * as C from './constants.js';
import { distBetweenPoints } from './utils.js';

// -----------------------------------------------------------------
// FloatingText (ダメージ表示など)
// -----------------------------------------------------------------
export class FloatingText {
    constructor(x, y, text, color, size = 16) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.size = size;
        this.lifespan = 1.0; 
        this.maxLifespan = 1.0;
        this.velY = -30;
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.lifespan / this.maxLifespan;
        ctx.fillStyle = this.color;
        ctx.font = `bold ${this.size}px Orbitron`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 2;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
    update(delta) {
        this.y += this.velY * delta;
        this.lifespan -= delta;
        return this.lifespan > 0;
    }
}

// -----------------------------------------------------------------
// Particle (爆発エフェクトなど)
// -----------------------------------------------------------------
export class Particle {
    constructor(x, y, color, size, speed) {
        this.x = x;
        this.y = y;
        this.r = Math.random() * size + 1;
        this.color = color;
        this.lifespan = 1.0; 
        this.maxLifespan = 1.0;
        const angle = Math.random() * Math.PI * 2;
        const baseSpeed = Math.random() * speed + 20;
        this.vel = {
            x: Math.cos(angle) * baseSpeed,
            y: Math.sin(angle) * baseSpeed
        };
    }
    draw(ctx) {
        ctx.globalAlpha = this.lifespan / this.maxLifespan;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
    update(delta) {
        this.x += this.vel.x * delta;
        this.y += this.vel.y * delta;
        this.vel.x *= 0.98;
        this.vel.y *= 0.98;
        this.lifespan -= delta;
        return this.lifespan > 0;
    }
}

// -----------------------------------------------------------------
// PowerUp (パワーアップアイテム)
// -----------------------------------------------------------------
export class PowerUp {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type; this.r = C.POWERUP_RADIUS;
        switch(type) {
            case C.POWERUP_TYPES.RAPID_FIRE:    this.color = '#ffff33'; this.text = 'R'; break;
            case C.POWERUP_TYPES.HEALTH_PACK:   this.color = '#33ff33'; this.text = 'H'; break;
            case C.POWERUP_TYPES.DAMAGE_BOOST:  this.color = '#ff3333'; this.text = 'D'; break;
            case C.POWERUP_TYPES.WEAPON_UPGRADE:this.color = '#3333ff'; this.text = 'W'; break;
            case C.POWERUP_TYPES.SHIELD:        this.color = '#33ffff'; this.text = 'S'; break;
            case C.POWERUP_TYPES.HP_UPGRADE:    this.color = '#ffffff'; this.text = 'M'; break;
            case C.POWERUP_TYPES.BOMB:          this.color = '#ff6600'; this.text = 'B'; break;
            case C.POWERUP_TYPES.LIFESTEAL:     this.color = '#ff33cc'; this.text = 'L'; break; 
            case C.POWERUP_TYPES.AMMO_REFILL:   this.color = '#999999'; this.text = 'A'; break; 
            default: this.color = '#aaaaaa'; this.text = '?'; break;
        }
    }
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.text, this.x, this.y);
    }
    update(delta) {
        return true; // 常に表示
    }
}


// -----------------------------------------------------------------
// Ship (プレイヤー)
// -----------------------------------------------------------------
export class Ship {
    constructor(x, y, game) {
        this.game = game; // Gameインスタンスへの参照
        this.x = x;
        this.y = y;
        this.r = C.SHIP_SIZE / 2;
        this.angle = 90 / 180 * Math.PI;
        this.vel = { x: 0, y: 0 };
        this.maxSpeed = C.SHIP_MAX_SPEED;
        this.invincible = false;
        this.invincibilityTime = 0;
        this.blinkTime = 0;
        this.visible = true;
        this.maxHp = C.SHIP_MAX_HP; 
        this.hp = this.maxHp;
        this.fireCooldown = C.BASE_FIRE_COOLDOWN;
        
        this.rapidFireTimer = 0;
        this.lifestealTimer = 0;
        
        this.damageBoostAmmo = 0;
        this.weaponUpgradeAmmo = 0;
        
        // --- 近接攻撃用のプロパティ ---
        this.meleeActiveTimer = 0; // 攻撃判定がアクティブな時間
        this.meleeCooldownTimer = 0; // 次の攻撃までのクールダウン
        this.enemiesHitThisMelee = new Set(); // 1回の攻撃で多段ヒットしないように管理
        
        this.hasMissiles = false;
        this.missileAmmo = 0;
        this.maxMissileAmmo = C.BASE_MISSILE_AMMO;
        this.missileRegenTimer = 0;
        this.missileCooldownTimer = 0;
    }

    draw(ctx) {
        if (!this.visible) return;
        if (this.invincible) {
            if (this.invincibilityTime > C.SHIP_INVINCIBILITY_DUR) {
                 ctx.strokeStyle = 'rgba(51, 255, 255, 0.8)';
                 ctx.fillStyle = 'rgba(51, 255, 255, 0.2)';
                 ctx.lineWidth = 2;
                 ctx.beginPath();
                 ctx.arc(this.x, this.y, this.r + 8, 0, Math.PI * 2);
                 ctx.stroke();
                 ctx.fill();
            } else {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            }
        } else {
            ctx.strokeStyle = '#fff';
        }
        
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(
            this.x + this.r * 2 * Math.cos(this.angle),
            this.y - this.r * 2 * Math.sin(this.angle)
        );
        ctx.lineTo(
            this.x - this.r * (Math.cos(this.angle) + Math.sin(this.angle)),
            this.y + this.r * (Math.sin(this.angle) - Math.cos(this.angle))
        );
        ctx.lineTo(
            this.x - this.r * (Math.cos(this.angle) - Math.sin(this.angle)),
            this.y + this.r * (Math.sin(this.angle) + Math.cos(this.angle))
        );
        ctx.closePath();
        ctx.stroke();
        
        // スラスター
        if (this.vel.x !== 0 || this.vel.y !== 0) {
            ctx.fillStyle = '#ff9900';
            ctx.strokeStyle = '#ff3300';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(
                this.x - this.r * (Math.cos(this.angle)),
                this.y + this.r * (Math.sin(this.angle))
            );
            ctx.lineTo(
                this.x - this.r * 2.5 * Math.cos(this.angle),
                this.y + this.r * 2.5 * Math.sin(this.angle)
            );
            ctx.lineTo(
                this.x - this.r * (Math.cos(this.angle)),
                this.y + this.r * (Math.sin(this.angle))
            );
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        
        // --- 斬撃エフェクト描画 (変更) ---
        if (this.meleeActiveTimer > 0) {
            // 攻撃の進行度 (0 -> 1)
            const progress = 1 - (this.meleeActiveTimer / C.MELEE_DURATION);
            // 衝撃波が広がる半径
            const currentRadius = C.MELEE_RANGE * progress;
            // 消えていくアルファ値
            const alpha = 1 - progress;
            
            ctx.save();
            ctx.strokeStyle = `rgba(51, 255, 255, ${alpha * 0.9})`; // 明るいシアン
            ctx.lineWidth = 6;
            ctx.shadowColor = '#33ffff';
            ctx.shadowBlur = 15;
            
            // 自機の向き (this.angle) を中心に円弧を描画
            const startAngle = this.angle - (C.MELEE_ARC / 2);
            const endAngle = this.angle + (C.MELEE_ARC / 2);

            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, startAngle, endAngle);
            ctx.stroke();
            
            // 線の内側にもう一つ細い線を描画してコアに見せる
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = 2;
            ctx.shadowBlur = 5;
            ctx.beginPath();
            ctx.arc(this.x, this.y, Math.max(0, currentRadius - 3), startAngle, endAngle);
            ctx.stroke();
            
            ctx.restore();
        }
    }

    drawPowerUpTimer(ctx) {
        const maxTimer = Math.max(this.rapidFireTimer, this.lifestealTimer);
        if (maxTimer <= 0) return;
        
        const barWidth = 100;
        const barHeight = 10;
        const barX = this.x - barWidth / 2;
        const barY = this.y + this.r + 15;
        
        let percent = maxTimer / C.POWERUP_DURATION_BUFF;
        let color = '#ffff33'; // Rapid Fire
        
        if (maxTimer === this.lifestealTimer) {
            percent = maxTimer / C.POWERUP_LIFESTEAL_DURATION;
            color = '#33ff33'; // Lifesteal
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        ctx.fillStyle = color;
        ctx.fillRect(barX, barY, barWidth * percent, barHeight);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    update(delta, canvasWidth, canvasHeight) {
        // 移動処理
        this.x += this.vel.x * delta;
        this.y += this.vel.y * delta;
        this.clampEdges(canvasWidth, canvasHeight);
        
        // 無敵処理
        if (this.invincibilityTime > 0) {
            this.invincibilityTime -= delta;
            if (this.invincibilityTime <= C.SHIP_INVINCIBILITY_DUR) {
                 this.blinkTime -= delta;
                 if (this.blinkTime <= 0) {
                     this.visible = !this.visible;
                     this.blinkTime = C.SHIP_BLINK_DUR;
                 }
            }
            if (this.invincibilityTime <= 0) {
                this.invincible = false;
                this.visible = true;
            }
        }
        
        // バフタイマー更新
        if (this.rapidFireTimer > 0) {
            this.rapidFireTimer -= delta;
            if (this.rapidFireTimer <= 0) this.fireCooldown = C.BASE_FIRE_COOLDOWN;
        }
        if (this.lifestealTimer > 0) this.lifestealTimer -= delta;
        
        // ミサイルクールダウン
        if (this.missileCooldownTimer > 0) this.missileCooldownTimer -= delta;
        
        // --- NEW: 近接攻撃ロジック ---
        
        // 1. クールダウンタイマーを進める
        if (this.meleeCooldownTimer > 0) {
            this.meleeCooldownTimer -= delta;
        }
        
        // 2. 攻撃がアクティブな場合 (ダメージ判定)
        if (this.meleeActiveTimer > 0) {
            this.meleeActiveTimer -= delta;
            
            // 攻撃範囲内の敵を探す
            this.game.enemies.forEach((enemy, index) => {
                // 既にこの攻撃でヒットした敵は無視
                if (!enemy || this.enemiesHitThisMelee.has(enemy)) return; 

                const dist = distBetweenPoints(this.x, this.y, enemy.x, enemy.y);
                
                // 距離チェック
                if (dist <= C.MELEE_RANGE) {
                    
                    // 角度チェック
                    const angleToEnemy = Math.atan2(enemy.y - this.y, enemy.x - this.x);
                    let diff = angleToEnemy - this.angle;
                    // 角度差を -PI から PI の範囲に正規化
                    while (diff < -Math.PI) diff += 2 * Math.PI;
                    while (diff > Math.PI) diff -= 2 * Math.PI;

                    // 攻撃の円弧 (ARC) に入っているか
                    if (Math.abs(diff) <= C.MELEE_ARC / 2) {
                        // ヒット！
                        this.game.hitEnemy(enemy, index, {x: enemy.x, y: enemy.y}, C.MELEE_DAMAGE);
                        this.enemiesHitThisMelee.add(enemy); // この攻撃での多段ヒット防止
                    }
                }
            });
        }
        // 3. 攻撃がアクティブでなく、クールダウンも終了している場合 (自動トリガー)
        else if (this.meleeCooldownTimer <= 0) {
            
            // 範囲内に敵がいるかチェック
            let enemyInRange = false;
            for (const enemy of this.game.enemies) {
                if (!enemy) continue;
                const dist = distBetweenPoints(this.x, this.y, enemy.x, enemy.y);
                if (dist <= C.MELEE_RANGE) {
                    enemyInRange = true;
                    break;
                }
            }
            
            // 敵がいたら近接攻撃を発動
            if (enemyInRange) {
                this.triggerMelee();
            }
        }
        // --- 近接攻撃ロジックここまで ---

        
        if (this.hasMissiles && this.missileAmmo < this.maxMissileAmmo) {
            this.missileRegenTimer -= delta;
            if (this.missileRegenTimer <= 0) {
                this.missileAmmo++;
                this.missileRegenTimer = C.MISSILE_REGEN_TIME;
                this.game.updateUI(); // UI更新をGameに依頼
            }
        }
        return true;
    }

    clampEdges(canvasWidth, canvasHeight) {
        if (this.x < this.r) this.x = this.r;
        else if (this.x > canvasWidth - this.r) this.x = canvasWidth - this.r;
        
        if (this.y < this.r) this.y = this.r;
        else if (this.y > canvasHeight - this.r) this.y = canvasHeight - this.r;
    }

    // --- NEW: 近接攻撃を発動させるメソッド ---
    triggerMelee() {
        if (this.meleeCooldownTimer > 0) return; // クールダウン中なら発動しない

        // console.log("[DEBUG] Trigger Melee Attack!");
        this.meleeActiveTimer = C.MELEE_DURATION; // 攻撃判定をアクティブに
        this.meleeCooldownTimer = C.MELEE_COOLDOWN; // クールダウン開始
        this.enemiesHitThisMelee.clear(); // ヒットした敵のリストをリセット
        this.game.playSound('melee');
    }

    fire(target) {
        let fireDamage = C.BASE_BULLET_DAMAGE;
        let fireWeapon = 'single';
        
        if (this.damageBoostAmmo > 0) {
            fireDamage = C.BASE_BULLET_DAMAGE * 1.5;
            this.damageBoostAmmo--;
        }
        if (this.weaponUpgradeAmmo > 0) {
            fireWeapon = 'side_shot';
            this.weaponUpgradeAmmo--;
        }
        
        let fireAngle = this.angle;
        if (target) {
            fireAngle = Math.atan2(-(target.y - this.y), target.x - this.x);
        }
        this.game.spawnBullet(new Bullet(this.x, this.y, fireAngle, fireDamage));
        
        if (fireWeapon === 'side_shot') {
            const sideAngle1 = this.angle + (Math.PI / 6); 
            this.game.spawnBullet(new Bullet(this.x, this.y, sideAngle1, fireDamage));
            const sideAngle2 = this.angle - (Math.PI / 6); 
            this.game.spawnBullet(new Bullet(this.x, this.y, sideAngle2, fireDamage));
        }
    }

    fireMissile() {
        if (!this.hasMissiles || this.missileAmmo <= 0 || this.missileCooldownTimer > 0) return false;
        
        this.missileAmmo--;
        this.missileCooldownTimer = C.MISSILE_COOLDOWN;
        if (this.missileRegenTimer <= 0) { 
            this.missileRegenTimer = C.MISSILE_REGEN_TIME;
        }
        
        this.game.spawnMissile(new HomingMissile(this.x, this.y, this.angle + 0.3));
        this.game.spawnMissile(new HomingMissile(this.x, this.y, this.angle - 0.3));
        
        return true;
    }

    reset(canvasWidth, canvasHeight) {
        this.x = canvasWidth / 2;
        this.y = canvasHeight / 2;
        this.vel = { x: 0, y: 0 };
        this.angle = 90 / 180 * Math.PI;
        this.hp = this.maxHp; 
        this.invincible = true; 
        this.invincibilityTime = C.SHIP_INVINCIBILITY_DUR;
        this.visible = true;
        this.removePowerUps();
    }

    applyPowerUp(type) {
        console.log(`[DEBUG] applyPowerUp started. Type: ${type}`);
        this.game.playSound('powerUp');
        let msg = ''; 
        switch(type) {
            case C.POWERUP_TYPES.HEALTH_PACK:
                this.hp = Math.min(this.maxHp, this.hp + C.POWERUP_HEALTH_PACK_AMOUNT);
                msg = `+${C.POWERUP_HEALTH_PACK_AMOUNT} HP`;
                break;
            case C.POWERUP_TYPES.RAPID_FIRE:
                this.rapidFireTimer = C.POWERUP_DURATION_BUFF;
                this.fireCooldown = C.BASE_FIRE_COOLDOWN / 2;
                msg = "RAPID FIRE";
                break;
            case C.POWERUP_TYPES.DAMAGE_BOOST:
                this.damageBoostAmmo += C.POWERUP_AMMO_DAMAGE;
                msg = `+${C.POWERUP_AMMO_DAMAGE} 弾`;
                break;
            case C.POWERUP_TYPES.WEAPON_UPGRADE:
                this.weaponUpgradeAmmo += C.POWERUP_AMMO_WEAPON;
                msg = `+${C.POWERUP_AMMO_WEAPON} 弾`;
                break;
            case C.POWERUP_TYPES.SHIELD:
                this.invincible = true;
                this.invincibilityTime = Math.max(this.invincibilityTime, C.POWERUP_DURATION_SHIELD);
                msg = "シールド";
                break;
            case C.POWERUP_TYPES.HP_UPGRADE:
                this.maxHp += C.POWERUP_HP_UPGRADE_AMOUNT;
                this.hp = this.maxHp;
                msg = `+${C.POWERUP_HP_UPGRADE_AMOUNT} 最大HP`;
                break;
            case C.POWERUP_TYPES.BOMB: 
                msg = "ボム!";
                this.game.clearEnemyBullets();
                this.game.damageAllEnemies(C.POWERUP_BOMB_DAMAGE);
                this.game.playSound('bomb');
                this.game.triggerBombEffect(); // ボムエフェクトを発動
                break;
            case C.POWERUP_TYPES.LIFESTEAL:
                this.lifestealTimer = C.POWERUP_LIFESTEAL_DURATION;
                msg = "HP吸収";
                break;
            case C.POWERUP_TYPES.AMMO_REFILL:
                this.damageBoostAmmo = C.POWERUP_AMMO_DAMAGE;
                this.weaponUpgradeAmmo = C.POWERUP_AMMO_WEAPON;
                if (this.hasMissiles) this.missileAmmo = this.maxMissileAmmo;
                msg = "弾薬全回復";
                break;
        }
        if (msg) this.game.spawnFloatingText(new FloatingText(this.x, this.y - this.r - 10, msg, '#33ffff', 16));
        this.game.updateUI(); 
    }
    
    removePowerUps() {
        this.rapidFireTimer = 0;
        this.fireCooldown = C.BASE_FIRE_COOLDOWN;
        this.damageBoostAmmo = 0;
        this.weaponUpgradeAmmo = 0;
        this.meleeActiveTimer = 0;
        this.meleeCooldownTimer = 0;
        this.lifestealTimer = 0;
    }

    heal(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }

    takeDamage(damage) {
        if (this.invincible) return false;
        
        this.hp -= damage;
        
        if (this.hp <= 0) {
            this.game.gameOver();
        } else {
            this.invincible = true;
            this.invincibilityTime = C.SHIP_INVINCIBILITY_DUR;
            this.visible = true; 
            this.blinkTime = C.SHIP_BLINK_DUR;
        }
        return true;
    }
}

// -----------------------------------------------------------------
// Bullet (プレイヤーの弾)
// -----------------------------------------------------------------
export class Bullet {
    constructor(x, y, angle, damage) {
        this.x = x + 1.5 * C.SHIP_SIZE * Math.cos(angle);
        this.y = y - 1.5 * C.SHIP_SIZE * Math.sin(angle);
        this.vel = {
            x: C.BULLET_SPEED * Math.cos(angle),
            y: -C.BULLET_SPEED * Math.sin(angle)
        };
        this.r = 2;
        this.lifespan = C.BULLET_LIFESPAN;
        this.damage = damage || C.BASE_BULLET_DAMAGE;
    }
    draw(ctx) {
        ctx.fillStyle = '#33ffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
    }
    update(delta) {
        this.x += this.vel.x * delta;
        this.y += this.vel.y * delta;
        this.lifespan -= delta;
        return this.lifespan > 0;
    }
}

// -----------------------------------------------------------------
// HomingMissile (ホーミングミサイル)
// -----------------------------------------------------------------
export class HomingMissile {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.r = 4;
        this.angle = angle;
        this.speed = C.MISSILE_SPEED / 2;
        this.lifespan = 5.0;
        this.target = null;
        this.damage = C.MISSILE_DAMAGE;
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + Math.PI / 2);
        ctx.fillStyle = '#ff9933';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -this.r * 2);
        ctx.lineTo(-this.r, this.r);
        ctx.lineTo(this.r, this.r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
    update(delta, enemies, game) {
        this.lifespan -= delta;
        if (this.speed < C.MISSILE_SPEED) this.speed += 100 * delta;

        if (!this.target || !enemies.includes(this.target)) {
            let minDist = Infinity;
            this.target = null;
            for (const enemy of enemies) {
                const dist = distBetweenPoints(this.x, this.y, enemy.x, enemy.y);
                if (dist < minDist) {
                    minDist = dist;
                    this.target = enemy;
                }
            }
        }

        if (this.target) {
            const targetAngle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
            let diff = targetAngle - this.angle;
            while (diff < -Math.PI) diff += 2 * Math.PI;
            while (diff > Math.PI) diff -= 2 * Math.PI;
            
            const turnAmount = C.MISSILE_TURN_RATE * delta;
            if (Math.abs(diff) < turnAmount) {
                this.angle = targetAngle;
            } else {
                this.angle += Math.sign(diff) * turnAmount;
            }
        }
        
        this.x += Math.cos(this.angle) * this.speed * delta;
        this.y += Math.sin(this.angle) * this.speed * delta;
        
        // 軌跡
        game.spawnParticles(this.x, this.y, '#ff6600', 1, 2, 20);

        return this.lifespan > 0;
    }
}


// -----------------------------------------------------------------
// EnemyBullet (敵の弾 - 通常)
// -----------------------------------------------------------------
export class EnemyBullet {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.vel = {
            x: C.ENEMY_BULLET_SPEED * Math.cos(angle),
            y: -C.ENEMY_BULLET_SPEED * Math.sin(angle)
        };
        this.r = C.ENEMY_BULLET_RADIUS;
        this.damage = C.BASE_ENEMY_BULLET_DAMAGE;
    }
    draw(ctx) {
        ctx.fillStyle = '#ff3333';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
    }
    update(delta, canvasWidth, canvasHeight) {
        this.x += this.vel.x * delta;
        this.y += this.vel.y * delta;
        return !this.isOffscreen(canvasWidth, canvasHeight);
    }
    isOffscreen(canvasWidth, canvasHeight) {
        return (
            this.x + this.r < 0 ||
            this.x - this.r > canvasWidth ||
            this.y + this.r < 0 ||
            this.y - this.r > canvasHeight
        );
    }
}

// -----------------------------------------------------------------
// EnemyBulletSpread (敵の弾 - 拡散)
// -----------------------------------------------------------------
export class EnemyBulletSpread {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.vel = {
            x: C.ENEMY_BULLET_SPEED * Math.cos(angle),
            y: -C.ENEMY_BULLET_SPEED * Math.sin(angle)
        };
        this.r = C.ENEMY_BULLET_RADIUS + 1;
        this.damage = C.BASE_ENEMY_BULLET_DAMAGE;
    }
    draw(ctx) {
        ctx.fillStyle = '#ffff33';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
    }
    update(delta, canvasWidth, canvasHeight) {
        this.x += this.vel.x * delta;
        this.y += this.vel.y * delta;
        return !this.isOffscreen(canvasWidth, canvasHeight);
    }
    isOffscreen(canvasWidth, canvasHeight) {
        return (
            this.x + this.r < 0 ||
            this.x - this.r > canvasWidth ||
            this.y + this.r < 0 ||
            this.y - this.r > canvasHeight
        );
    }
}


// -----------------------------------------------------------------
// Enemy (敵)
// -----------------------------------------------------------------
export class Enemy {
    constructor(x, y, r, targetShip, type, game) {
        this.game = game;
        this.x = x || Math.random() * game.canvasWidth;
        this.y = y || Math.random() * game.canvasHeight;
        this.targetShip = targetShip;
        this.type = type || C.ENEMY_TYPES.GRUNT;
        this.r = r || C.ENEMY_RADIUS;
        this.isBoss = false; 
        this.dropTable = [];
        
        const hpScale = 1 + 0.25 * game.threatLevel;
        const speedScale = 1 + 0.05 * game.threatLevel;

        switch(this.type) {
            case C.ENEMY_TYPES.SCOUT:
                this.maxHp = 50 * hpScale;
                this.speed = C.ENEMY_SPEED * 1.5 * speedScale;
                this.color = '#33ff33'; this.strokeColor = '#99ff99';
                this.fireRate = 0; this.scoreValue = 50; this.collisionDamage = 20;
                this.dropTable = [
                    { type: C.POWERUP_TYPES.HEALTH_PACK, chance: 0.00},
                    { type: C.POWERUP_TYPES.RAPID_FIRE, chance: 0.0},
                    { type: C.POWERUP_TYPES.SHIELD, chance: 1.00 }
                ];
                break;
            case C.ENEMY_TYPES.ARTILLERY:
                this.maxHp = 150 * hpScale;
                this.speed = C.ENEMY_SPEED * 0.5 * speedScale;
                this.color = '#ffcc33'; this.strokeColor = '#ffff99';
                this.fireRate = 3.0; this.scoreValue = 150; this.collisionDamage = 40;
                this.dropTable = [ 
                    { type: C.POWERUP_TYPES.DAMAGE_BOOST, chance: 0},
                    { type: C.POWERUP_TYPES.WEAPON_UPGRADE, chance: 0 },
                    { type: C.POWERUP_TYPES.BOMB, chance: 1.0},
                    { type: C.POWERUP_TYPES.LIFESTEAL, chance: 0}
                ];
                break;
            case C.ENEMY_TYPES.TANK:
                this.maxHp = 300 * hpScale;
                this.speed = C.ENEMY_SPEED * 0.3 * speedScale;
                this.color = '#aaaaaa'; this.strokeColor = '#ffffff';
                this.fireRate = 2.5; this.scoreValue = 200; this.collisionDamage = 50;
                this.r = C.ENEMY_RADIUS * 1.3;
                 this.dropTable = [ 
                    { type: C.POWERUP_TYPES.HP_UPGRADE, chance: 0.1 },
                    { type: C.POWERUP_TYPES.HEALTH_PACK, chance: 0.1 },
                    { type: C.POWERUP_TYPES.AMMO_REFILL, chance: 0.1 },
                    { type: C.POWERUP_TYPES.SHIELD, chance: 0.1 }
                ];
                break;
            case C.ENEMY_TYPES.BOMBER:
                this.maxHp = 75 * hpScale;
                this.speed = C.ENEMY_SPEED * 0.8 * speedScale;
                this.color = '#33ccff'; this.strokeColor = '#99ffff';
                this.fireRate = 0; this.scoreValue = 75; this.collisionDamage = 25;
                this.dropTable = [
                    { type: C.POWERUP_TYPES.BOMB, chance: 0.1 },
                    { type: C.POWERUP_TYPES.AMMO_REFILL, chance: 0.1 }
                ];
                break;
            case C.ENEMY_TYPES.GRUNT:
            default:
                this.maxHp = 100 * hpScale;
                this.speed = C.ENEMY_SPEED * speedScale;
                this.color = '#cc33ff'; this.strokeColor = '#ff99ff';
                this.fireRate = 2.0; this.scoreValue = 100; this.collisionDamage = 30;
                this.dropTable = [ 
                    { type: C.POWERUP_TYPES.HEALTH_PACK, chance: 0.1 },
                    { type: C.POWERUP_TYPES.RAPID_FIRE, chance: 0.05 }
                ];
                break;
        }
        this.hp = this.maxHp;
        
        if (!x && !y && this.targetShip) {
            while (distBetweenPoints(this.x, this.y, this.targetShip.x, this.targetShip.y) < this.r * 2 + this.targetShip.r + 50) {
                this.x = Math.random() * game.canvasWidth;
                this.y = Math.random() * game.canvasHeight;
            }
        }
        this.vel = {
            x: (Math.random() * 2 - 1) * this.speed,
            y: (Math.random() * 2 - 1) * this.speed
        };
        this.fireTimer = Math.random() * this.fireRate;
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.strokeStyle = this.strokeColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        if (this.hp < this.maxHp) {
            const hpBarWidth = this.r * 2;
            const hpBarHeight = 5;
            const hpBarX = this.x - this.r;
            const hpBarY = this.y - this.r - 10;
            const hpPercent = this.hp / this.maxHp;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(hpBarX, hpBarY, hpBarWidth, hpBarHeight);
            ctx.fillStyle = hpPercent > 0.5 ? '#33ff33' : (hpPercent > 0.2 ? '#ffff33' : '#ff3333');
            ctx.fillRect(hpBarX, hpBarY, hpBarWidth * hpPercent, hpBarHeight);
        }
    }

    update(delta, canvasWidth, canvasHeight) {
        this.x += this.vel.x * delta;
        this.y += this.vel.y * delta;
        
        if (this.x < 0 - this.r) this.x = canvasWidth + this.r;
        else if (this.x > canvasWidth + this.r) this.x = 0 - this.r;
        if (this.y < 0 - this.r) this.y = canvasHeight + this.r;
        else if (this.y > canvasHeight + this.r) this.y = 0 - this.r;

        if (this.fireRate > 0) {
            this.fireTimer -= delta;
            if (this.fireTimer <= 0) {
                this.fire();
                this.fireTimer = this.fireRate;
            }
        }
        return true;
    }

    fire() {
        if (!this.targetShip || !this.game.gameRunning) return;
        const angleToShip = Math.atan2(-(this.targetShip.y - this.y), this.targetShip.x - this.x);
        switch(this.type) {
            case C.ENEMY_TYPES.ARTILLERY:
                const spreadAngle = 15 * (Math.PI / 180);
                this.game.spawnEnemyBullet(new EnemyBulletSpread(this.x, this.y, angleToShip - spreadAngle));
                this.game.spawnEnemyBullet(new EnemyBulletSpread(this.x, this.y, angleToShip));
                this.game.spawnEnemyBullet(new EnemyBulletSpread(this.x, this.y, angleToShip + spreadAngle));
                break;
            case C.ENEMY_TYPES.TANK:
                for (let i = 0; i < 3; i++) {
                    const spread = (Math.random() - 0.5) * (Math.PI / 12); 
                    this.game.spawnEnemyBullet(new EnemyBullet(this.x, this.y, angleToShip + spread));
                }
                break;
            case C.ENEMY_TYPES.GRUNT:
            default:
                this.game.spawnEnemyBullet(new EnemyBullet(this.x, this.y, angleToShip));
                break;
        }
    }

    takeDamage(damage) {
        this.hp -= damage;
        return this.hp <= 0;
    }

    onDeath() {
        // 死亡時
        if (this.type === C.ENEMY_TYPES.BOMBER) {
            this.game.spawnBulletCircle(this.x, this.y, 16);
        }
        
        // ドロップ
        for (const drop of this.dropTable) {
            if (Math.random() < drop.chance) {
                this.game.spawnPowerUp(new PowerUp(this.x, this.y, drop.type));
            }
        }
    }
}

// -----------------------------------------------------------------
// Boss (ボス)
// -----------------------------------------------------------------
export class Boss extends Enemy {
    constructor(x, y, targetShip, game) {
        super(x, y, 50, targetShip, C.ENEMY_TYPES.BOSS, game);
        this.isBoss = true;
        this.maxHp = C.BASE_BOSS_HP + (2000 * game.threatLevel);
        this.hp = this.maxHp;
        this.r = 60;
        this.color = '#ff3333';
        this.strokeColor = '#ff9999';
        this.scoreValue = C.BASE_BOSS_SCORE + (1000 * game.threatLevel);
        this.collisionDamage = 100;
        
        this.moveDir = 1;
        this.speed = 100;
        
        this.phase = 1;
        this.phaseTimer = 20.0; 
        this.attackTimer_spread = 2.0;
        this.attackTimer_shotgun = 3.0;
        this.attackTimer_bomber = 5.0;
    }
    
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.strokeStyle = this.strokeColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.x - 20, this.y, 8, 0, Math.PI * 2);
        ctx.arc(this.x + 20, this.y, 8, 0, Math.PI * 2);
        ctx.fill();
    }
    
    update(delta, canvasWidth, canvasHeight) {
        this.x += this.moveDir * this.speed * delta;
        if (this.x < this.r && this.moveDir < 0) this.moveDir = 1;
        if (this.x > canvasWidth - this.r && this.moveDir > 0) this.moveDir = -1;
        
        this.phaseTimer -= delta;
        if (this.phaseTimer <= 0) {
            this.phase++;
            if (this.phase > 3) this.phase = 3; 
            this.phaseTimer = 25.0; 
        }
        
        this.attackTimer_spread -= delta;
        if (this.attackTimer_spread <= 0) {
            this.fireSpread();
            this.attackTimer_spread = (this.phase > 1) ? 1.5 : 2.5; 
        }
        
        if (this.phase >= 2) {
            this.attackTimer_shotgun -= delta;
            if (this.attackTimer_shotgun <= 0) {
                this.fireShotgun();
                this.attackTimer_shotgun = 3.0;
            }
        }
        
        if (this.phase >= 3) {
             this.attackTimer_bomber -= delta;
            if (this.attackTimer_bomber <= 0) {
                this.spawnBomberWave();
                this.attackTimer_bomber = 8.0;
            }
        }
        return true;
    }
    
    fireSpread() {
        const angleToShip = Math.atan2(-(this.targetShip.y - this.y), this.targetShip.x - this.x);
        const spreadAngle = 20 * (Math.PI / 180);
        for (let i = -2; i <= 2; i++) {
            this.game.spawnEnemyBullet(new EnemyBulletSpread(this.x, this.y, angleToShip + i * spreadAngle));
        }
    }
    
    fireShotgun() {
        const angleToShip = Math.atan2(-(this.targetShip.y - this.y), this.targetShip.x - this.x);
        for (let i = 0; i < 5; i++) {
            const spread = (Math.random() - 0.5) * (Math.PI / 8); 
            this.game.spawnEnemyBullet(new EnemyBullet(this.x, this.y, angleToShip + spread));
        }
    }
    
    spawnBomberWave() {
        if (!this.game.isBossBattle) return; 
        this.game.spawnEnemy(new Enemy(this.x - 100, this.y + 50, null, this.targetShip, C.ENEMY_TYPES.BOMBER, this.game));
        this.game.spawnEnemy(new Enemy(this.x + 100, this.y + 50, null, this.targetShip, C.ENEMY_TYPES.BOMBER, this.game));
    }

    onDeath() {
        // ボス撃破
        this.game.playSound('bossExplosion');
        
        // アイテムドロップ
        for(let i=0; i<5; i++) {
            this.game.spawnPowerUp(new PowerUp(this.x + Math.random()*100-50, this.y + Math.random()*100-50, C.POWERUP_TYPES.HEALTH_PACK));
        }
        this.game.spawnPowerUp(new PowerUp(this.x, this.y, C.POWERUP_TYPES.HP_UPGRADE));
    }
}

