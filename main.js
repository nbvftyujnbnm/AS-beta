import { Game } from './game.js';
import { UIManager } from './ui.js';
import { InputManager } from './input.js';
import * as Audio from './audio.js';

document.addEventListener('DOMContentLoaded', () => {

    console.log("[DEBUG] DOMContentLoaded. Initializing modular game...");

    // --- DOM Elements ---
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    const domElements = {
        scoreDisplay: document.getElementById('score-display'),
        hpBar: document.getElementById('hp-bar'),
        ammoDisplay: document.getElementById('ammo-display'),
        missileDisplay: document.getElementById('missile-display'),
        touchMissile: document.getElementById('touch-missile'),
        bossHpBarContainer: document.getElementById('boss-hp-bar-container'),
        bossHpBar: document.getElementById('boss-hp-bar'),
        modalOverlay: document.getElementById('modal-overlay'),
        modalTitle: document.getElementById('modal-title'),
        modalScore: document.getElementById('modal-score'),
        startButton: document.getElementById('start-button'),
        joystickContainer: document.getElementById('joystick-container'),
        joystickKnob: document.getElementById('joystick-knob'),
        touchFire: document.getElementById('touch-fire'),
        pauseButton: document.getElementById('pause-button')
    };

    // --- Module Initialization ---
    const uiManager = new UIManager(domElements);
    const audioPlayer = Audio; // audio.js は関数を直接エクスポート
    const inputManager = new InputManager(
        domElements.joystickContainer,
        domElements.joystickKnob,
        domElements.touchFire,
        domElements.touchMissile
    );
    
    const game = new Game(ctx, canvas, uiManager, audioPlayer, inputManager);

    // --- Event Listeners Setup ---
    
    // Resize
    window.addEventListener('resize', () => game.resizeCanvas());
    game.resizeCanvas(); // 初期リサイズ

    // Start/Pause Button
    domElements.startButton.addEventListener('click', () => {
        if (game.isPaused) {
            game.togglePause();
        } else if (!game.gameRunning) {
            game.startGame();
        }
    });
    domElements.pauseButton.addEventListener('click', () => game.togglePause());

    // InputManager にコールバックを接続
    inputManager.onPauseToggle = () => game.togglePause();
    
    inputManager.onFireDown = () => {
        if (game.isPaused) {
            game.togglePause();
        } else if (!game.gameRunning) {
            game.startGame();
        }
    };
    
    inputManager.onMissileDown = () => {
        if (game.isPaused) {
            game.togglePause();
        }
    };
    
    // InputManager のリスナーを起動
    inputManager.setupListeners();

    console.log("[DEBUG] Game initialization complete. Waiting for start.");
});
