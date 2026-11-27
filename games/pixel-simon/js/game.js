/**
 * ============================================================================
 * GAME 32: PIXEL SIMON (Dynamic Tempo & Memory Sequence Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Sequence Array Matching: Comparing player taps index-by-index with CPU sequence.
 * 2. Dynamic Tempo Scaling: Every 4 rounds the playback interval gets faster!
 * 3. Instant Diagnostic Feedback: Shows which pad was missed when Game Over happens.
 * 4. Harmonic Web Audio Synthesis + Persistent Best Level (`localStorage`).
 * ============================================================================
 */
(function () {
    'use strict';

    const COLORS = ['green', 'red', 'yellow', 'blue'];
    const FREQUENCIES = { green: 415.30, red: 311.13, yellow: 252.00, blue: 209.00 };

    const pads = document.querySelectorAll('.pad');
    const levelDisplay = document.getElementById('level');
    const speedTag = document.getElementById('speed-tag');
    const bestScoreDisplay = document.getElementById('best-score');
    const hubText = document.getElementById('hub-text');
    const feedbackBar = document.getElementById('feedback-bar');
    const btnStart = document.getElementById('btn-start');
    const btnSound = document.getElementById('btn-sound');

    let gameSequence = [];
    let playerSequence = [];
    let level = 1;
    let isPlayerTurn = false;
    let soundEnabled = true;

    let bestScore = parseInt(localStorage.getItem('pixel_simon_bestscore'), 10) || 0;
    bestScoreDisplay.textContent = bestScore;

    let audioCtx = null;
    function playColorTone(color, duration = 0.25) {
        if (!soundEnabled) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            if (!audioCtx) audioCtx = new AudioContext();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(FREQUENCIES[color] || 300, now);
            gain.gain.setValueAtTime(0.24, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(now); osc.stop(now + duration);
        } catch (e) {}
    }

    function flashPad(color, holdMs = 210) {
        const pad = document.querySelector(`.pad.${color}`);
        if (!pad) return;
        pad.classList.add('lit');
        playColorTone(color, Math.max(0.15, holdMs / 1000));
        setTimeout(() => pad.classList.remove('lit'), holdMs);
    }

    function nextRound() {
        levelDisplay.textContent = level;
        hubText.textContent = 'WATCH!';
        feedbackBar.textContent = 'MEMORIZE THE LIGHT PATTERN...';
        isPlayerTurn = false;
        playerSequence = [];

        // Speed increases smoothly every 4 levels!
        const speedMult = 1 + Math.floor((level - 1) / 4) * 0.2;
        speedTag.textContent = `${speedMult.toFixed(1)}x`;
        const stepMs = Math.max(270, Math.round(540 / speedMult));

        const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
        gameSequence.push(randomColor);

        let step = 0;
        const interval = setInterval(() => {
            flashPad(gameSequence[step], Math.round(stepMs * 0.48));
            step++;
            if (step >= gameSequence.length) {
                clearInterval(interval);
                setTimeout(() => {
                    isPlayerTurn = true;
                    hubText.textContent = 'YOUR TURN!';
                    feedbackBar.textContent = `TAP ${gameSequence.length} COLORS IN ORDER`;
                }, 320);
            }
        }, stepMs);
    }

    function handlePadClick(color) {
        if (!isPlayerTurn) return;
        flashPad(color, 180);
        playerSequence.push(color);

        const idx = playerSequence.length - 1;
        if (playerSequence[idx] !== gameSequence[idx]) {
            triggerGameOver(gameSequence[idx]);
            return;
        }

        if (playerSequence.length === gameSequence.length) {
            isPlayerTurn = false;
            hubText.textContent = 'NICE!';
            feedbackBar.textContent = level % 4 === 0 ? '⚡ TEMPO UP! NEXT LEVEL...' : '✨ PERFECT MEMORY! NEXT LEVEL...';

            if (level > bestScore) {
                bestScore = level;
                bestScoreDisplay.textContent = bestScore;
                localStorage.setItem('pixel_simon_bestscore', String(bestScore));
            }
            if (window.ArcadeCore) {
                window.ArcadeCore.recordRound(true, 10 + level * 2);
                if (level >= 3) window.ArcadeCore.recordCombo(level);
            }

            level++;
            setTimeout(nextRound, 850);
        }
    }

    function triggerGameOver(expectedColor) {
        isPlayerTurn = false;
        hubText.textContent = 'WRONG!';
        feedbackBar.textContent = `💥 EXPECTED ${expectedColor.toUpperCase()}! TAP START TO RETRY`;

        if (soundEnabled) {
            try {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    if (!audioCtx) audioCtx = new AudioContext();
                    const now = audioCtx.currentTime;
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(125, now);
                    gain.gain.setValueAtTime(0.25, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                    osc.connect(gain); gain.connect(audioCtx.destination);
                    osc.start(now); osc.stop(now + 0.36);
                }
            } catch (e) {}
        }

        // Briefly highlight the correct pad so the player learns what they missed!
        setTimeout(() => flashPad(expectedColor, 400), 250);

        btnStart.textContent = 'RETRY';
        btnStart.disabled = false;
    }

    function startGame() {
        gameSequence = [];
        playerSequence = [];
        level = 1;
        btnStart.disabled = true;
        btnStart.textContent = 'ACTIVE';
        nextRound();
    }

    pads.forEach(pad => {
        pad.addEventListener('click', () => handlePadClick(pad.getAttribute('data-color')));
    });
    btnStart.addEventListener('click', startGame);
    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });
})();
