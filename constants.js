// --- Game Constants ---
export const SHIP_SIZE = 15;
export const SHIP_MAX_SPEED = 200;
export const SHIP_MAX_HP = 50; 
export const SHIP_INVINCIBILITY_DUR = 1.5; // 被弾後の無敵時間(秒)
export const SHIP_BLINK_DUR = 0.2; // 無敵中の点滅間隔(秒)

export const BULLET_SPEED = 500;
export const BULLET_MAX = 10;
export const BULLET_LIFESPAN = 1.2; // 弾の生存時間(秒)
export const BASE_BULLET_DAMAGE = 25; 
export const BASE_FIRE_COOLDOWN = 200; // 発射間隔(ms)

// 近接攻撃 (未使用)
export const MELEE_DAMAGE = 50;
export const MELEE_DURATION = 0.15; 
export const MELEE_COOLDOWN = 0.75; 
export const MELEE_RANGE = SHIP_SIZE + 30; 
export const MELEE_ARC = Math.PI / 2.5; 

// NEW: Missile
export const MISSILE_SPEED = 250;
export const MISSILE_TURN_RATE = Math.PI * 2; // 旋回速度 (360 deg/sec)
export const MISSILE_DAMAGE = 75;
export const BASE_MISSILE_AMMO = 5;
export const MISSILE_REGEN_TIME = 5.0; // 1発あたりの再生成時間(秒)
export const MISSILE_COOLDOWN = 0.5; // 発射間隔(秒)

export const ENEMY_NUM = 3; // 初期敵数
export const ENEMY_SPEED = 50; 
export const ENEMY_RADIUS = 20;
export const BASE_ENEMY_BULLET_DAMAGE = 10;
export const ENEMY_BULLET_SPEED = 150;
export const ENEMY_BULLET_RADIUS = 4;

export const LOCKON_ANGLE = 30 * (Math.PI / 180); // ロックオン可能角度 (30度)
export const LOCKON_DISTANCE = 300; // ロックオン可能距離

// NEW: Boss
export const BOSS_LEVEL_INTERVAL = 4; // ボスが出現するレベル間隔 (4, 8, 12...)
export const BASE_BOSS_HP = 5000;
export const BASE_BOSS_SCORE = 5000;

export const ENEMY_TYPES = {
    GRUNT: 'grunt',
    SCOUT: 'scout',
    ARTILLERY: 'artillery',
    TANK: 'tank',
    BOMBER: 'bomber',
    BOSS: 'boss'
};

// Power-Up Constants
export const POWERUP_RADIUS = 8;
export const POWERUP_DURATION_BUFF = 10.0; // 連射・ダメージバフ効果時間(秒)
export const POWERUP_DURATION_SHIELD = 5.0; // シールド効果時間(秒)
export const POWERUP_LIFESTEAL_DURATION = 10.0; // HP吸収効果時間(秒)
export const POWERUP_HEALTH_PACK_AMOUNT = 25; // HP回復量
export const POWERUP_HP_UPGRADE_AMOUNT = 10; // HP最大値増加量
export const POWERUP_BOMB_DAMAGE = 100; // ボムのダメージ
export const POWERUP_AMMO_DAMAGE = 30; // ダメージ強化弾の弾数
export const POWERUP_AMMO_WEAPON = 20; // 武器強化弾の弾数

export const POWERUP_TYPES = { 
    RAPID_FIRE: 'rapid_fire', 
    HEALTH_PACK: 'health_pack',
    DAMAGE_BOOST: 'damage_boost', 
    WEAPON_UPGRADE: 'weapon_upgrade', 
    SHIELD: 'shield', 
    HP_UPGRADE: 'hp_upgrade',
    BOMB: 'bomb',
    LIFESTEAL: 'lifesteal',
    AMMO_REFILL: 'ammo_refill'
};

export const LEVEL_MESSAGE_DURATION = 2.0;
