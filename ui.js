import * as C from './constants.js';

/**
 * UI関連のDOM操作とCanvas描画を管理します。
 */
export class UIManager {
    constructor(domElements) {
        this.scoreDisplay = domElements.scoreDisplay;
        this.hpBar = domElements.hpBar;
        this.ammoDisplay = domElements.ammoDisplay;
        this.missileDisplay = domElements.missileDisplay;
        this.touchMissile = domElements.touchMissile;
        this.bossHpBarContainer = domElements.bossHpBarContainer;
        this.bossHpBar = domElements.bossHpBar;
        this.modalOverlay = domElements.modalOverlay;
        this.modalTitle = domElements.modalTitle;
        this.modalScore = domElements.modalScore;
        this.startButton = domElements.startButton;

        this.levelMessage = '';
        this.levelMessageTimer = 0;
    }

    /**
     * ゲーム内のスコアやHPバーを更新します。
     * @param {object} gameState - ship, score, isBossBattle, boss などの情報
     */
    updateUI(gameState) {
        const { ship, score, isBossBattle, boss } = gameState;
        if (!ship) return;

        this.scoreDisplay.textContent = score;
        
        // HPバー
        const hpPercent = Math.max(0, ship.hp) / ship.maxHp;
        this.hpBar.style.width = `${hpPercent * 100}%`;
        this.hpBar.style.backgroundPosition = `${100 - (hpPercent * 100)}% 50%`;
        
        // 弾薬表示
        let ammoText = '';
        if (ship.damageBoostAmmo > 0) ammoText += `<span style="color: #ff3333;">[D] ${ship.damageBoostAmmo}</span> `;
        if (ship.weaponUpgradeAmmo > 0) ammoText += `<span style="color: #3333ff;">[W] ${ship.weaponUpgradeAmmo}</span> `;
        this.ammoDisplay.innerHTML = ammoText;
        
        // ミサイル表示
        if (ship.hasMissiles) {
            this.touchMissile.style.display = 'flex';
            let missileText = `ミサイル: ${ship.missileAmmo}/${ship.maxMissileAmmo}`;
            if (ship.missileAmmo < ship.maxMissileAmmo) {
                const regenPercent = 100 - Math.floor((ship.missileRegenTimer / C.MISSILE_REGEN_TIME) * 100);
                missileText += ` (${regenPercent}%)`;
            }
            this.missileDisplay.innerHTML = missileText;
        } else {
            this.touchMissile.style.display = 'none';
            this.missileDisplay.innerHTML = '';
        }
        
        // ボスHPバー
        if (isBossBattle && boss) {
            this.bossHpBarContainer.style.display = 'block';
            const bossHpPercent = Math.max(0, boss.hp) / boss.maxHp;
            this.bossHpBar.style.width = `${bossHpPercent * 100}%`;
        } else {
            this.bossHpBarContainer.style.display = 'none';
        }
    }

    /**
     * レベルメッセージを表示します。
     * @param {string} text - 表示するテキスト
     * @param {number} [duration] - 表示時間 (秒)
     */
    showLevelMessage(text, duration) {
        this.levelMessage = text;
        this.levelMessageTimer = duration || C.LEVEL_MESSAGE_DURATION;
    }

    /**
     * レベルメッセージのタイマーを更新します。
     * @param {number} delta - デルタタイム (秒)
     */
    updateLevelMessage(delta) {
        if (this.levelMessageTimer > 0) {
            this.levelMessageTimer -= delta;
        }
    }

    /**
     * レベルメッセージをCanvasに描画します。
     * @param {CanvasRenderingContext2D} ctx - Canvasコンテキスト
     * @param {number} canvasWidth - Canvasの幅
     * @param {number} canvasHeight - Canvasの高さ
     */
    drawLevelMessage(ctx, canvasWidth, canvasHeight) {
        if (this.levelMessageTimer <= 0) return;
        const alpha = Math.min(1, this.levelMessageTimer);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#33ffff';
        ctx.font = 'bold 3rem Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#33ffff';
        ctx.shadowBlur = 10;
        ctx.fillText(this.levelMessage, canvasWidth / 2, canvasHeight / 2 - 40);
        ctx.globalAlpha = 1.0;
        ctx.shadowBlur = 0;
    }

    /**
     * ロックオンレティクルをCanvasに描画します。
     * @param {CanvasRenderingContext2D} ctx - Canvasコンテキスト
     * @param {Enemy} target - ロックオン対象の敵
     */
    drawReticle(ctx, target) {
        if (!target) return;
        const x = target.x;
        const y = target.y;
        const r = target.r + 5;
        ctx.strokeStyle = '#ff3333';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - r - 3, y);
        ctx.lineTo(x + r + 3, y);
        ctx.moveTo(x, y - r - 3);
        ctx.lineTo(x, y + r + 3);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
    }

    /**
     * モーダル画面（スタート、ポーズ、ゲームオーバー）を表示します。
     * @param {string} title - モーダルのタイトル
     * @param {string} scoreText - スコア表示
     * @param {string} buttonText - ボタンのテキスト
     */
    showModal(title, scoreText, buttonText) {
        this.modalTitle.textContent = title;
        this.modalScore.textContent = scoreText;
        this.startButton.textContent = buttonText;
        this.modalOverlay.classList.remove('hidden');
    }

    /**
     * モーダル画面を非表示にします。
     */
    hideModal() {
        this.modalOverlay.classList.add('hidden');
    }
}
