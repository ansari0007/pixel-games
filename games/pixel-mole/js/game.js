/**
 * ============================================================================
 * GAME 26: PIXEL MOLE (Whack-A-Mole — Beginner-Friendly Edition)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How JavaScript controls time using `setInterval` and `setTimeout`.
 * 2. How to generate random numbers and pick random items from an array.
 * 3. How to add and remove CSS classes to trigger animations (`.up`, `.whacked`).
 * 4. How to save high scores in the user's browser using `localStorage`.
 * 5. How to make arcade sound effects using the Web Audio API.
 * 
 * ----------------------------------------------------------------------------
 * GAME RULES:
 * - A 30-second timer counts down to 0.
 * - Moles randomly pop up out of the 9 holes.
 * - Click or tap a mole to whack it and score points (+10 regular, +30 golden).
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. GAME VARIABLES & STATE
       ======================================================================== */

    // All 9 mole HTML elements inside our grid
    const moles = document.querySelectorAll('.mole');

    // DOM text elements for displaying scores and countdown
    const scoreDisplay = document.getElementById('score');
    const timeLeftDisplay = document.getElementById('time-left');
    const highScoreDisplay = document.getElementById('high-score');
    const startBtn = document.getElementById('btn-start');

    // Game tracking numbers
    let score = 0;
    let timeLeft = 30;
    let isPlaying = false;

    // Timers
    let moleTimer = null;       // Controls how often moles pop up
    let countdownTimer = null;  // Controls the 30-second game countdown clock
    let lastHoleIndex = -1;     // Remembers the last hole so the same hole isn't picked twice in a row

    /* ========================================================================
       2. LOCALSTORAGE (Saving high score permanently)
       ========================================================================
       `localStorage` is a built-in browser tool that saves data on the user's
       device even if they close or refresh the tab!
    */
    let highScore = parseInt(localStorage.getItem('pixel_mole_highscore'), 10) || 0;
    highScoreDisplay.textContent = highScore;

    /* ========================================================================
       3. RETRO AUDIO SYNTHESIS
       ======================================================================== */
    function playBeep(freq, type = 'sine', duration = 0.08) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.25, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {
            // Ignore if audio is suspended
        }
    }

    /* ========================================================================
       4. RANDOM SELECTION HELPERS
       ======================================================================== */

    /**
     * Generates a random integer between min (inclusive) and max (inclusive).
     * Formula: Math.floor(Math.random() * (max - min + 1)) + min
     */
    function randomTime(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * Picks a random hole from the 9 holes.
     * Prevents the exact same hole from appearing twice consecutively.
     */
    function pickRandomHole() {
        let index;
        do {
            index = Math.floor(Math.random() * moles.length);
        } while (index === lastHoleIndex);

        lastHoleIndex = index;
        return moles[index];
    }

    /* ========================================================================
       5. MOLE POPUP LOGIC
       ======================================================================== */

    /**
     * Makes a mole pop up out of its hole for a limited time!
     */
    function popMole() {
        if (!isPlaying) return;

        // Choose how long this mole stays up (between 600ms and 1100ms)
        const stayTime = randomTime(600, 1100);
        const mole = pickRandomHole();

        // 20% chance to be a special Golden Mole (worth 30 points instead of 10!)
        const isGolden = Math.random() < 0.20;
        if (isGolden) {
            mole.classList.add('golden');
        } else {
            mole.classList.remove('golden');
        }

        // Reset any previous hit animations
        mole.classList.remove('whacked');

        // Adding the CSS class '.up' causes CSS to animate the mole up!
        mole.classList.add('up');

        // Play a cute pop sound
        playBeep(isGolden ? 600 : 350, 'triangle', 0.05);

        // Set a timer to automatically pull the mole back down after `stayTime`
        setTimeout(() => {
            mole.classList.remove('up');
            mole.classList.remove('golden');
            // If the game is still playing, schedule the next mole!
            if (isPlaying) {
                popMole();
            }
        }, stayTime);
    }

    /* ========================================================================
       6. WHACKING A MOLE (Click / Tap Event)
       ======================================================================== */

    function whack(e) {
        // `e.isTrusted` checks that the click came from a real human, not a cheat script!
        if (!e.isTrusted) return;

        const mole = this;

        // Can only whack a mole that is currently up and hasn't already been whacked
        if (!mole.classList.contains('up') || mole.classList.contains('whacked')) {
            return;
        }

        const isGolden = mole.classList.contains('golden');
        const points = isGolden ? 30 : 10;

        score += points;
        scoreDisplay.textContent = score;

        // Play whack sound (high pitch for golden mole!)
        playBeep(isGolden ? 880 : 520, 'square', 0.1);

        // Add visual hit effect
        mole.classList.add('whacked');

        // Pull the mole down quickly after being struck
        setTimeout(() => {
            mole.classList.remove('up');
            mole.classList.remove('golden');
            mole.classList.remove('whacked');
        }, 150);
    }

    // Attach click and touch listener to every mole
    moles.forEach(mole => {
        mole.addEventListener('click', whack);
        mole.addEventListener('touchstart', whack, { passive: true });
    });

    /* ========================================================================
       7. START & GAME OVER FUNCTIONS
       ======================================================================== */

    function startGame() {
        if (isPlaying) return;

        // Reset variables
        score = 0;
        timeLeft = 30;
        isPlaying = true;

        scoreDisplay.textContent = 0;
        timeLeftDisplay.textContent = timeLeft;
        startBtn.textContent = 'GAME IN PROGRESS...';
        startBtn.disabled = true;

        // Hide any moles that might be up
        moles.forEach(m => m.classList.remove('up', 'golden', 'whacked'));

        // Start popping moles
        popMole();
        popMole(); // Pop 2 moles simultaneously for more fun!

        // Countdown timer runs once every 1000 milliseconds (1 second)
        countdownTimer = setInterval(() => {
            timeLeft--;
            timeLeftDisplay.textContent = timeLeft;

            if (timeLeft <= 0) {
                endGame();
            }
        }, 1000);
    }

    function endGame() {
        isPlaying = false;
        clearInterval(countdownTimer);

        // Pull all moles down
        moles.forEach(m => m.classList.remove('up', 'golden', 'whacked'));

        // Check for new High Score
        if (score > highScore) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            localStorage.setItem('pixel_mole_highscore', highScore);
            playBeep(880, 'sine', 0.4);
            alert(`🎉 NEW HIGH SCORE: ${score} POINTS!`);
        } else {
            alert(`GAME OVER! You scored ${score} points!`);
        }

        startBtn.textContent = 'PLAY AGAIN';
        startBtn.disabled = false;
    }

    // Button Click Listener
    startBtn.addEventListener('click', startGame);

})();

