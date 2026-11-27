/**
 * ============================================================================
 * GAME 26: PIXEL MOLE (Whack-A-Mole — Combo & Fever Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Replacing blocking browser `alert()` with an animated UI Results Modal!
 * 2. Hit Combo Multipliers (`x1` -> `x2` -> `x3` -> `x4 FEVER!`): How chaining hits
 *    without missing multiplies points and accelerates player excitement.
 * 3. Multiple Entity Types: Regular Moles (+10), Golden Moles (+30 & +2s), Bombs (-3s).
 * 4. Floating HTML Popup Badges (`+40!`, `MISS!`) created & auto-cleaned dynamically.
 * ============================================================================
 */
(function () {
    'use strict';

    /* ========================================================================
       1. DOM ELEMENTS & STATE
       ======================================================================== */
    const holes = document.querySelectorAll('.hole');
    const moles = document.querySelectorAll('.mole');
    const scoreDisplay = document.getElementById('score');
    const timeLeftDisplay = document.getElementById('time-left');
    const comboDisplay = document.getElementById('combo');
    const highScoreDisplay = document.getElementById('high-score');
    const feverFill = document.getElementById('fever-fill');
    const feverLabel = document.getElementById('fever-label');
    const startBtn = document.getElementById('btn-start');
    const btnSound = document.getElementById('btn-sound');

    // Game Over Modal elements (non-blocking UI instead of alert!)
    const resultModal = document.getElementById('result-modal');
    const modalNewBest = document.getElementById('modal-new-best');
    const finalScoreEl = document.getElementById('final-score');
    const finalBestEl = document.getElementById('final-best');
    const finalComboEl = document.getElementById('final-combo');
    const finalAccEl = document.getElementById('final-acc');
    const btnPlayAgain = document.getElementById('btn-play-again');

    let score = 0;
    let timeLeft = 30;
    let isPlaying = false;
    let soundEnabled = true;

    // Combo & Accuracy Tracking (adds addictive arcade risk/reward!)
    let combo = 0;
    let maxCombo = 0;
    let totalClicks = 0;
    let totalHits = 0;

    let countdownTimer = null;
    let lastHoleIndex = -1;

    let highScore = parseInt(localStorage.getItem('pixel_mole_highscore'), 10) || 0;
    highScoreDisplay.textContent = highScore;

    /* ========================================================================
       2. AUDIO SYNTHESIZER
       ======================================================================== */
    let audioCtx = null;
    function playBeep(freq, type = 'sine', duration = 0.08) {
        if (!soundEnabled) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            if (!audioCtx) audioCtx = new AudioContext();
            if (audioCtx.state === 'suspended') audioCtx.resume();

            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {}
    }

    /* ========================================================================
       3. HELPERS (Random Time, Multiplier, Floating Popups)
       ======================================================================== */
    function randomTime(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function getComboMultiplier() {
        if (combo >= 12) return 4;
        if (combo >= 7) return 3;
        if (combo >= 3) return 2;
        return 1;
    }

    function updateComboUI() {
        const mult = getComboMultiplier();
        comboDisplay.textContent = `x${mult}`;
        const pct = Math.min(100, Math.round((combo / 12) * 100));
        feverFill.style.width = `${pct}%`;
        feverLabel.textContent = mult >= 4 ? `🔥 FEVER MODE x4 (${combo} STREAK)` : `HIT STREAK: ${combo}`;
    }

    /**
     * Spawns a juicy floating text badge right inside the clicked hole!
     */
    function spawnHolePopup(holeEl, text, color = '#ffe600') {
        const pop = document.createElement('div');
        pop.className = 'hit-popup';
        pop.textContent = text;
        pop.style.color = color;
        holeEl.appendChild(pop);
        setTimeout(() => pop.remove(), 650);
    }

    function pickRandomHole() {
        let index;
        do {
            index = Math.floor(Math.random() * moles.length);
        } while (index === lastHoleIndex || moles[index].classList.contains('up'));
        lastHoleIndex = index;
        return moles[index];
    }

    /* ========================================================================
       4. MOLE SPAWNING LOOP
       ======================================================================== */
    function popMole() {
        if (!isPlaying) return;

        // Slightly speed up pops as combo increases or time shrinks!
        const stayTime = randomTime(560, 1020);
        const mole = pickRandomHole();

        // Pick mole variant: 18% Golden Bonus, 14% Bomb Danger, 68% Normal
        const roll = Math.random();
        mole.classList.remove('golden', 'bomb', 'whacked');
        if (roll < 0.14) {
            mole.classList.add('bomb');
        } else if (roll < 0.32) {
            mole.classList.add('golden');
        }

        mole.classList.add('up');

        setTimeout(() => {
            // If player ignored a normal/golden mole until it hid, reset gently only on bombs?
            // Keeping misses purely on misclicks or expired golden stays forgiving & fun!
            mole.classList.remove('up', 'golden', 'bomb');
            if (isPlaying) {
                popMole();
            }
        }, stayTime);
    }

    /* ========================================================================
       5. WHACK & HOLE MISS CLICK HANDLERS
       ======================================================================== */
    function whack(e) {
        if (!e.isTrusted || !isPlaying) return;
        e.stopPropagation(); // Prevents bubbling to the empty `.hole` miss listener!

        const mole = this;
        const hole = mole.parentElement;

        if (!mole.classList.contains('up') || mole.classList.contains('whacked')) {
            return;
        }

        totalClicks++;

        // CASE A: Clicked a Bomb Mole!
        if (mole.classList.contains('bomb')) {
            combo = 0;
            updateComboUI();
            timeLeft = Math.max(0, timeLeft - 3);
            timeLeftDisplay.textContent = timeLeft;
            playBeep(140, 'sawtooth', 0.25);
            spawnHolePopup(hole, '💥 -3s!', '#ff0055');
            mole.classList.add('whacked');
            setTimeout(() => mole.classList.remove('up', 'bomb', 'whacked'), 140);
            if (timeLeft <= 0) endGame();
            return;
        }

        // CASE B: Hit a Regular or Golden Mole!
        totalHits++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
        const mult = getComboMultiplier();

        const isGolden = mole.classList.contains('golden');
        const basePoints = isGolden ? 30 : 10;
        const points = basePoints * mult;

        if (isGolden) {
            timeLeft += 2;
            timeLeftDisplay.textContent = timeLeft;
        }

        score += points;
        scoreDisplay.textContent = score;
        updateComboUI();

        // Higher musical pitch as combo rises!
        playBeep((isGolden ? 760 : 440) + Math.min(combo * 25, 400), 'square', 0.09);
        spawnHolePopup(hole, isGolden ? `+${points} ⚡+2s` : `+${points}`, isGolden ? '#ffe600' : '#00ff88');

        if (window.ArcadeCore && combo % 5 === 0) {
            window.ArcadeCore.recordCombo(combo);
        }

        mole.classList.add('whacked');
        setTimeout(() => mole.classList.remove('up', 'golden', 'whacked'), 130);
    }

    // Attach listeners to moles
    moles.forEach(mole => {
        mole.addEventListener('pointerdown', whack);
    });

    // Clicking an empty hole counts as a miss and breaks combo!
    holes.forEach(hole => {
        hole.addEventListener('pointerdown', () => {
            if (!isPlaying) return;
            totalClicks++;
            if (combo > 0) {
                combo = 0;
                updateComboUI();
                playBeep(190, 'triangle', 0.07);
                spawnHolePopup(hole, 'MISS!', '#ff88aa');
            }
        });
    });

    /* ========================================================================
       6. START & NON-BLOCKING END GAME MODAL
       ======================================================================== */
    function startGame() {
        if (isPlaying) return;
        score = 0;
        timeLeft = 30;
        combo = 0;
        maxCombo = 0;
        totalClicks = 0;
        totalHits = 0;
        isPlaying = true;

        scoreDisplay.textContent = 0;
        timeLeftDisplay.textContent = timeLeft;
        updateComboUI();
        resultModal.classList.add('hidden');
        startBtn.textContent = 'WHACKING IN PROGRESS...';
        startBtn.disabled = true;

        moles.forEach(m => m.classList.remove('up', 'golden', 'bomb', 'whacked'));

        // Launch 2 active mole spawners
        popMole();
        setTimeout(popMole, 300);

        countdownTimer = setInterval(() => {
            timeLeft--;
            timeLeftDisplay.textContent = Math.max(0, timeLeft);
            if (timeLeft <= 0) endGame();
        }, 1000);
    }

    function endGame() {
        if (!isPlaying) return;
        isPlaying = false;
        clearInterval(countdownTimer);
        moles.forEach(m => m.classList.remove('up', 'golden', 'bomb', 'whacked'));

        const isNewBest = score > highScore;
        if (isNewBest) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            localStorage.setItem('pixel_mole_highscore', String(highScore));
            playBeep(920, 'sine', 0.35);
        } else {
            playBeep(320, 'triangle', 0.25);
        }

        const acc = totalClicks > 0 ? Math.round((totalHits / totalClicks) * 100) : 100;
        finalScoreEl.textContent = score;
        finalBestEl.textContent = highScore;
        finalComboEl.textContent = maxCombo;
        finalAccEl.textContent = `${acc}%`;
        modalNewBest.classList.toggle('hidden', !isNewBest);

        resultModal.classList.remove('hidden');
        startBtn.textContent = '▶ START GAME';
        startBtn.disabled = false;

        if (window.ArcadeCore) window.ArcadeCore.recordRound(score > 0, Math.max(10, Math.round(score / 25)));
    }

    startBtn.addEventListener('click', startGame);
    btnPlayAgain.addEventListener('click', startGame);
    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });
})();
