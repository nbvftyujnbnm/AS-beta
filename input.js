import { distBetweenPoints } from './utils.js';

/**
 * ユーザー入力を管理するクラス
 */
export class InputManager {
    constructor(joystickContainer, joystickKnob, touchFire, touchMissile) {
        this.keys = {
            ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false,
            KeyA: false, KeyS: false, KeyD: false, KeyW: false, Space: false,
            KeyV: false
        };
        this.virtualPad = { x: 0, y: 0, active: false };

        this.joystickContainer = joystickContainer;
        this.joystickKnob = joystickKnob;
        this.touchFire = touchFire;
        this.touchMissile = touchMissile;

        this.joystickCenterX = 0;
        this.joystickCenterY = 0;
        this.joystickRadius = 0;
        this.joystickKnobRadius = 0;
        this.joystickTouchId = null;
        
        // これらのコールバックは Game クラスから設定される
        this.onPauseToggle = () => {};
        this.onGameStart = () => {};
        this.onFireDown = () => {};
        this.onFireUp = () => {};
        this.onMissileDown = () => {};
        this.onMissileUp = () => {};
    }

    /**
     * イベントリスナーをセットアップします。
     */
    setupListeners() {
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        this.joystickContainer.addEventListener('touchstart', (e) => this.handleJoystickStart(e), { passive: false });
        window.addEventListener('touchmove', (e) => this.handleJoystickMove(e), { passive: false });
        window.addEventListener('touchend', (e) => this.handleJoystickEnd(e), { passive: false });
        window.addEventListener('touchcancel', (e) => this.handleJoystickEnd(e), { passive: false });
        
        this.touchFire.addEventListener('touchstart', (e) => this.handleFireTouch(e, true), { passive: false });
        this.touchFire.addEventListener('touchend', (e) => this.handleFireTouch(e, false), { passive: false });
        
        this.touchMissile.addEventListener('touchstart', (e) => this.handleMissileTouch(e, true), { passive: false });
        this.touchMissile.addEventListener('touchend', (e) => this.handleMissileTouch(e, false), { passive: false });

        this.updateJoystickCenter();
    }

    /**
     * キーボード入力 (押したとき)
     */
    handleKeyDown(e) {
        if (e.code === 'KeyP') {
            e.preventDefault();
            this.onPauseToggle();
            return;
        }

        if (e.code in this.keys) {
            this.keys[e.code] = true;
        }
        
        if (e.code === 'Space') {
            e.preventDefault();
            this.onFireDown(); // Game側でポーズ/スタートを処理
        }
        
        if (e.code === 'KeyV') { // ミサイル
            e.preventDefault();
            this.onMissileDown(); // Game側でポーズ処理
        }
    }

    /**
     * キーボード入力 (離したとき)
     */
    handleKeyUp(e) { 
        if (e.code in this.keys) {
            this.keys[e.code] = false;
        }
        if (e.code === 'Space') {
            this.onFireUp();
        }
        if (e.code === 'KeyV') {
            this.onMissileUp();
        }
    }

    /**
     * 現在の入力状態（移動）を取得します。
     * @returns {{x: number, y: number}} 正規化された入力ベクトル
     */
    getMoveInput() {
        let inputVel = { x: 0, y: 0 };
        // キーボード
        if (this.keys['ArrowUp'] || this.keys['KeyW']) inputVel.y = -1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) inputVel.y = 1;
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) inputVel.x = -1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) inputVel.x = 1;
        
        // ジョイスティック
        if (this.virtualPad.active) {
            inputVel.x = this.virtualPad.x;
            inputVel.y = this.virtualPad.y;
        }
        
        // 正規化 (キーボード斜め移動)
        if (!this.virtualPad.active && (inputVel.x !== 0 || inputVel.y !== 0)) {
            const dist = Math.sqrt(inputVel.x * inputVel.x + inputVel.y * inputVel.y);
            if (dist > 1) {
                inputVel.x /= dist;
                inputVel.y /= dist;
            }
        }
        return inputVel;
    }

    /**
     * 射撃キーが押されているか
     * @returns {boolean}
     */
    isFirePressed() {
        return this.keys['Space'];
    }

    /**
     * ミサイルキーが押されているか
     * @returns {boolean}
     */
    isMissilePressed() {
        return this.keys['KeyV'];
    }
    
    /**
     * ミサイルキーの押下状態をリセット (単発発射用)
     */
    resetMissileKey() {
        this.keys['KeyV'] = false;
    }


    // --- Joystick Handlers ---

    updateJoystickCenter() {
        if (!this.joystickContainer) return;
        try {
            const rect = this.joystickContainer.getBoundingClientRect();
            this.joystickRadius = rect.width / 2;
            this.joystickKnobRadius = this.joystickKnob.getBoundingClientRect().width / 2;
            this.joystickCenterX = rect.left + this.joystickRadius;
            this.joystickCenterY = rect.top + this.joystickRadius;
        } catch (e) {
            console.warn("Could not update joystick center yet.");
        }
    }

    resetJoystick() {
        this.virtualPad.active = false;
        this.virtualPad.x = 0;
        this.virtualPad.y = 0;
        this.joystickTouchId = null;
        this.joystickKnob.style.transition = 'transform 0.1s ease';
        this.joystickKnob.style.transform = 'translate(0px, 0px)';
    }

    handleJoystickStart(e) {
        e.preventDefault();
        if (this.virtualPad.active) return; 
        const touch = e.changedTouches[0];
        this.updateJoystickCenter(); 
        const dist = distBetweenPoints(touch.clientX, touch.clientY, this.joystickCenterX, this.joystickCenterY);
        if (dist <= this.joystickRadius) {
            this.virtualPad.active = true;
            this.joystickTouchId = touch.identifier; 
            this.joystickKnob.style.transition = 'none';
            this.updateJoystick(touch.clientX, touch.clientY);
        }
    }

    handleJoystickMove(e) {
        if (!this.virtualPad.active) return;
        e.preventDefault();
        const touch = Array.from(e.touches).find(t => t.identifier === this.joystickTouchId);
        if (touch) {
            this.updateJoystick(touch.clientX, touch.clientY);
        }
    }

    handleJoystickEnd(e) {
        if (!this.virtualPad.active) return;
        const touch = Array.from(e.changedTouches).find(t => t.identifier === this.joystickTouchId);
        if (touch) {
            this.resetJoystick();
        }
    }

    updateJoystick(clientX, clientY) {
        let deltaX = clientX - this.joystickCenterX;
        let deltaY = clientY - this.joystickCenterY;
        const dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const maxDist = this.joystickRadius - this.joystickKnobRadius; 
        let knobX = deltaX;
        let knobY = deltaY;
        if (dist > maxDist) {
            const angle = Math.atan2(deltaY, deltaX);
            knobX = Math.cos(angle) * maxDist;
            knobY = Math.sin(angle) * maxDist;
            deltaX = knobX;
            deltaY = knobY;
        }
        this.joystickKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;
        this.virtualPad.x = deltaX / maxDist;
        this.virtualPad.y = deltaY / maxDist;
    }

    // --- Fire Handlers ---
    handleFireTouch(e, value) {
        e.preventDefault();
        this.keys['Space'] = value;
        if (value) {
            this.onFireDown();
        } else {
            this.onFireUp();
        }
    }

    handleMissileTouch(e, value) {
        e.preventDefault();
        this.keys['KeyV'] = value;
        if (value) {
            this.onMissileDown();
        } else {
            this.onMissileUp();
        }
    }
}
