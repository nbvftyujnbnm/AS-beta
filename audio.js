// Tone.js はグローバルにロードされていることを前提とします (index.html の <script> タグ)

let audioReady = false;
let fireSynth, explosionSynth, shipExplosionSynth, startSynth;
let bgmSynth, bgmLoop;
let hitSynth, powerUpSynth, bombSynth, meleeSynth;
let bossMusicLoop, bossIntroSynth, bossExplosionSynth;
let missileSynth;
let bombSynthLow; // ボム用の低音シンセ

/**
 * オーディオエンジンを初期化します。
 */
function initAudio() {
    if (audioReady) return;
    console.log("[DEBUG] initAudio executing...");
    
    explosionSynth = new Tone.PolySynth(Tone.MembraneSynth, {
        volume: -10,
        octaves: 5,
        pitchDecay: 0.05,
        envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.4, attackCurve: "exponential" }
    }).toDestination();

    fireSynth = new Tone.PolySynth(Tone.Synth, {
        volume: -20,
        oscillator: { type: "fmsquare", modulationType: "sawtooth", modulationIndex: 0.5, harmonicity: 0.5 },
        envelope: { attack: 0.01, decay: 0.05, sustain: 0, release: 0.1 }
    }).toDestination();

    hitSynth = new Tone.PolySynth(Tone.Synth, {
        volume: -15,
        oscillator: { type: "sine" },
        envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.1 }
    }).toDestination();
    
    shipExplosionSynth = new Tone.NoiseSynth({
        volume: -5,
        noise: { type: 'brown' },
        envelope: { attack: 0.005, decay: 0.5, sustain: 0.1, release: 0.8 }
    }).toDestination();
    
    startSynth = new Tone.Synth({
        volume: -10,
        oscillator: { type: 'triangle8' },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0.05, release: 0.2 }
    }).toDestination();
    
    powerUpSynth = new Tone.Synth({
        volume: -10,
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0, release: 0.2 }
    }).toDestination();
    
    // ボムシンセ (高音ノイズ) - 変更
    bombSynth = new Tone.NoiseSynth({
        volume: -5,
        noise: { type: 'white', fadeOut: 0.5 },
        envelope: { attack: 0.01, decay: 1.0, sustain: 0, release: 0.5 }
    }).toDestination();
    
    // ボムシンセ (低音爆発) - 追加
    bombSynthLow = new Tone.MembraneSynth({
        volume: 0,
        pitchDecay: 0.08,
        octaves: 2,
        envelope: { attack: 0.02, decay: 0.8, sustain: 0.1, release: 1.0 }
    }).toDestination();
    
    meleeSynth = new Tone.Synth({
        volume: -10,
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0, release: 0.1 },
        filter: { type: 'lowpass', frequency: 2000, Q: 1 }
    }).toDestination();

    missileSynth = new Tone.Synth({
        volume: -15,
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.3 },
        filter: { type: "lowpass", frequency: 3000, Q: 1 }
    }).toDestination();
    
    bossIntroSynth = new Tone.Synth({
        volume: -5,
        oscillator: { type: 'fmsawtooth', modulationType: 'sine', modulationIndex: 10, harmonicity: 0.5 },
        envelope: { attack: 0.5, decay: 1.5, sustain: 0.1, release: 1.0 }
    }).toDestination();
    
    bossExplosionSynth = new Tone.NoiseSynth({
        volume: 0,
        noise: { type: 'brown' },
        envelope: { attack: 0.1, decay: 3.0, sustain: 0.5, release: 2.0 }
    }).toDestination();

    bgmSynth = new Tone.Synth({
        volume: -25, 
        oscillator: { type: 'pulse', width: 0.2 },
        envelope: { attack: 0.01, decay: 0.1, sustain: 0.2, release: 0.1 }
    }).toDestination();
    const bgmNotes = ["C3", "E3", "G3", "E3"];
    let noteIndex = 0;
    bgmLoop = new Tone.Loop(time => {
        let note = bgmNotes[noteIndex % bgmNotes.length];
        bgmSynth.triggerAttackRelease(note, "8n", time);
        noteIndex++;
    }, "4n"); 

    const bossSynth = new Tone.MembraneSynth({
        volume: -20,
        pitchDecay: 0.01,
        octaves: 4,
    }).toDestination();
    const bossPattern = ["C2", ["E2", "G2"], "C2", "C2"];
    let bossNoteIndex = 0;
    bossMusicLoop = new Tone.Loop(time => {
        let note = bossPattern[bossNoteIndex % bossPattern.length];
        bossSynth.triggerAttackRelease(note, "8n", time);
        bossNoteIndex++;
    }, "8n");

    Tone.Transport.bpm.value = 120;
    audioReady = true;
    console.log("[DEBUG] initAudio complete.");
}

/**
 * ユーザー操作によってオーディオコンテキストを開始します。
 */
export async function startAudioContext() {
    if (audioReady) return; 
    try {
        await Tone.start();
        console.log("[DEBUG] Audio Context Started by user action.");
        initAudio();
    } catch (e) {
        console.error("Audio context start failed:", e);
    }
}

export function playSound(type) {
    if (!audioReady) return;
    try {
        switch(type) {
            case 'fire':
                fireSynth.triggerAttackRelease("C5", "16n");
                break;
            case 'missile':
                missileSynth.triggerAttackRelease("A3", "8n");
                break;
            case 'hit':
                hitSynth.triggerAttackRelease("G5", "32n");
                break;
            case 'enemyExplosion':
                explosionSynth.triggerAttackRelease("C2", "8n");
                break;
            case 'shipExplosion':
                // 修正: "2n" (4秒) は長すぎるため、envelope (0.5s) に合わせる
                shipExplosionSynth.triggerAttackRelease(0.5);
                break;
            case 'startGame':
                startSynth.triggerAttackRelease("C4", "8n", Tone.now());
                startSynth.triggerAttackRelease("G4", "8n", Tone.now() + 0.2);
                break;
            case 'powerUp':
                powerUpSynth.triggerAttackRelease("C5", "8n", Tone.now());
                powerUpSynth.triggerAttackRelease("G5", "8n", Tone.now() + 0.1);
                break;
            case 'bomb':
                // 変更: 2つのシンセを鳴らす
                bombSynth.triggerAttackRelease(1.0);
                bombSynthLow.triggerAttackRelease("C1", 1.0, Tone.now() + 0.01);
                break;
            case 'melee':
                meleeSynth.triggerAttackRelease("G2", "8n");
                break;
            case 'bossIntro':
                bossIntroSynth.triggerAttackRelease("C2", "1n");
                break;
            case 'bossExplosion':
                // 修正: "4n" (8秒) は長すぎるため、envelope (3s) に合わせる
                bossExplosionSynth.triggerAttackRelease(3.0);
                break;
        }
    } catch (e) {
        console.error(`Error playing sound ${type}:`, e.message, e.stack);
    }
}

export function startMusic(isBoss = false) {
    if (!audioReady) return;
    Tone.Transport.start();
    if (isBoss) {
        bgmLoop.stop();
        bossMusicLoop.start(1.0);
    } else {
        bossMusicLoop.stop();
        bgmLoop.start(0);
    }
}

export function pauseMusic() {
    if (!audioReady) return;
    Tone.Transport.pause();
}

export function stopMusic() {
    if (!audioReady) return;
    bgmLoop.stop();
    bossMusicLoop.stop();
    Tone.Transport.stop();
    Tone.Transport.cancel();
}

