/**
 * ============================================================================
 * GAME 32: PIXEL SIMON (Simon Says Memory Game — Beginner-Friendly Edition)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How sequence matching works by comparing a computer array and player array.
 * 2. How to play sequences asynchronously with delays using recursion & setTimeout.
 * 3. How to lock user input while the computer is demonstrating the sequence.
 * 4. How to play clean musical pitches using Web Audio API oscillators.
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. COLOR CONSTANTS & FREQUENCIES
       ======================================================================== */
    const COLORS = ['green', 'red', 'yellow', 'blue'];

    // Authentic frequencies for the 4 classic Simon tones (in Hertz)
    const FREQUENCIES = {
        green: 415.30,  // G#4
        red: 311.13,    // D#4
        yellow: 252.00, // B3
        blue: 209.00    // G#3
    };

    /* ========================================================================
       2. DOM REFERENCES
       ======================================================================== */
    const pads = document.querySelectorAll('.pad');
    const levelDisplay = document.getElementById('level');
    const bestScoreDisplay = document.getElementById('best-score');
    const hubText = document.getElementById('hub-text');
    const btnStart = document.getElementById('btn-start');

    /* ========================================================================
       3. GAME STATE
       ======================================================================== */
    let gameSequence = [];   // Array storing the computer's sequence e.g. ['red', 'blue', 'green']
    let playerSequence = []; // Array storing the player's inputs for the current round
    let level = 1;
    let isPlayerTurn = false;
    let isGameOver = false;

    let bestScore = parseInt(localStorage.getItem('pixel_simon_bestscore'), 10) || 0;
    bestScoreDisplay.textContent = bestScore;

    /* ========================================================================
       4. AUDIO SYNTHESIS
       ======================================================================== */
    function playColorTone(color, duration = 0.25) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(FREQUENCIES[color] || 300, now);

            gain.gain.setValueAtTime(0.25, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {
            // Ignore
        }
    }

    /* ========================================================================
       5. FLASHING COLOR PADS
       ======================================================================== */
    function flashPad(color) {
        const pad = document.querySelector(`.pad.${color}`);
        if (!pad) return;

        pad.classList.add('lit');
        playColorTone(color, 0.28);

        setTimeout(() => {
            pad.classList.remove('lit');
        }, 220);
    }

    /* ========================================================================
       6. SEQUENCE PLAYBACK (Computer Turn)
       ======================================================================== */

    /**
     * Adds one new random color to the sequence and plays it for the player.
     */
    function nextRound() {
        levelDisplay.textContent = level;
        hubText.textContent = 'WATCH!';
        isPlayerTurn = false;
        playerSequence = [];

        // Pick random color from ['green', 'red', 'yellow', 'blue']
        const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
        gameSequence.push(randomColor);

        // Play the sequence with a staggered delay
        let step = 0;
        const interval = setInterval(() => {
            flashPad(gameSequence[step]);
            step++;

            if (step >= gameSequence.length) {
                clearInterval(interval);
                // Computer finished playing sequence, now it's the player's turn!
                setTimeout(() => {
                    isPlayerTurn = true;
                    hubText.textContent = 'YOUR TURN!';
                }, 400);
            }
        }, 550);
    }

    /* ========================================================================
       7. PLAYER INPUT HANDLING
       ======================================================================== */
    function handlePadClick(color) {
        // If it's not the player's turn, ignore all clicks!
        if (!isPlayerTurn) return;

        flashPad(color);
        playerSequence.push(color);

        // Check if the latest tapped color matches the computer's sequence
        const currentIndex = playerSequence.length - 1;

        if (playerSequence[currentIndex] !== gameSequence[currentIndex]) {
            // MISSED! Game Over!
            triggerGameOver();
            return;
        }

        // Did player finish the full sequence correctly?
        if (playerSequence.length === gameSequence.length) {
            isPlayerTurn = false;
            hubText.textContent = 'NICE!';

            // Update high score
            if (level > bestScore) {
                bestScore = level;
                bestScoreDisplay.textContent = bestScore;
                localStorage.setItem('pixel_simon_bestscore', bestScore);
            }

            // Move to next level after a brief pause!
            level++;
            setTimeout(nextRound, 1000);
        }
    }

    function triggerGameOver() {
        isPlayerTurn = false;
        isGameOver = true;
        hubText.textContent = 'GAME OVER!';

        // Error buzzer sound
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                const ctx = new AudioContext();
                const now = ctx.currentTime;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(120, now);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.4);
            }
        } catch (e) {}

        btnStart.textContent = 'RETRY';
        btnStart.disabled = false;
    }

    function startGame() {
        gameSequence = [];
        playerSequence = [];
        level = 1;
        isGameOver = false;
        btnStart.disabled = true;
        btnStart.textContent = 'PLAYING...';
        nextRound();
    }

    /* ========================================================================
       8. EVENT LISTENERS
       ======================================================================== */
    pads.forEach(pad => {
        pad.addEventListener('click', () => {
            const color = pad.getAttribute('data-color');
            handlePadClick(color);
        });
    });

    btnStart.addEventListener('click', startGame);

})();

