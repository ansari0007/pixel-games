/**
 * ============================================================================
 * GAME 31: PIXEL RPS (Rock Paper Scissors — Beginner-Friendly Edition)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How conditional logic (`if / else if / else`) decides the winner of a duel.
 * 2. How to use an object dictionary to map keys to icons and names.
 * 3. How to create simulated suspense with `setInterval` before showing the CPU's pick.
 * 4. How to track win streaks and save records in `localStorage`.
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. GAME CHOICES & RULES
       ======================================================================== */
    const CHOICES = ['rock', 'paper', 'scissors'];

    // Icon dictionary to display emojis
    const ICONS = {
        rock: '🪨',
        paper: '📄',
        scissors: '✂️'
    };

    /**
     * Winning Rules Dictionary:
     * - 'rock' beats 'scissors'
     * - 'paper' beats 'rock'
     * - 'scissors' beats 'paper'
     */
    const BEATS = {
        rock: 'scissors',
        paper: 'rock',
        scissors: 'paper'
    };

    /* ========================================================================
       2. DOM REFERENCES
       ======================================================================== */
    const playerHand = document.getElementById('player-hand');
    const cpuHand = document.getElementById('cpu-hand');
    const resultBanner = document.getElementById('result-banner');
    const streakDisplay = document.getElementById('streak');
    const winsDisplay = document.getElementById('wins');
    const bestStreakDisplay = document.getElementById('best-streak');
    const choiceButtons = document.querySelectorAll('.choice-btn');

    /* ========================================================================
       3. GAME STATE
       ======================================================================== */
    let currentStreak = 0;
    let totalWins = 0;
    let bestStreak = parseInt(localStorage.getItem('pixel_rps_beststreak'), 10) || 0;
    bestStreakDisplay.textContent = bestStreak;

    let isShuffling = false; // Disables clicking during the animation

    /* ========================================================================
       4. RETRO AUDIO SYNTHESIS
       ======================================================================== */
    function playTone(freq, type = 'sine', duration = 0.08) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.2, now);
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
       5. ROUND RESOLUTION LOGIC
       ======================================================================== */
    function playRound(playerChoice) {
        if (isShuffling) return;
        isShuffling = true;

        // Reset display while shaking
        resultBanner.className = 'result-banner';
        resultBanner.textContent = 'BATTLING...';
        playerHand.textContent = '✊';
        cpuHand.textContent = '✊';

        // Add shake animation
        playerHand.style.transform = 'translateY(-10px)';
        cpuHand.style.transform = 'translateY(-10px)';

        let shakeCount = 0;
        const shakeInterval = setInterval(() => {
            shakeCount++;
            const offset = (shakeCount % 2 === 0) ? -10 : 0;
            playerHand.style.transform = `translateY(${offset}px)`;
            cpuHand.style.transform = `translateY(${offset}px)`;
            playTone(280, 'triangle', 0.04);

            if (shakeCount >= 4) {
                clearInterval(shakeInterval);
                playerHand.style.transform = 'none';
                cpuHand.style.transform = 'none';

                // Pick random CPU choice
                const cpuChoice = CHOICES[Math.floor(Math.random() * CHOICES.length)];
                evaluateWinner(playerChoice, cpuChoice);
                isShuffling = false;
            }
        }, 120);
    }

    /**
     * Determines whether player won, lost, or tied!
     */
    function evaluateWinner(playerChoice, cpuChoice) {
        // Reveal choices on screen
        playerHand.textContent = ICONS[playerChoice];
        cpuHand.textContent = ICONS[cpuChoice];

        // Case 1: TIE!
        if (playerChoice === cpuChoice) {
            resultBanner.textContent = "IT'S A DRAW! 🤝";
            resultBanner.className = 'result-banner tie';
            playTone(330, 'sine', 0.15);
            return;
        }

        // Case 2: PLAYER WINS!
        // We look up what playerChoice beats: if it matches cpuChoice, player wins!
        if (BEATS[playerChoice] === cpuChoice) {
            currentStreak++;
            totalWins++;
            streakDisplay.textContent = currentStreak;
            winsDisplay.textContent = totalWins;

            resultBanner.textContent = `${playerChoice.toUpperCase()} BEATS ${cpuChoice.toUpperCase()}! YOU WIN! 🎉`;
            resultBanner.className = 'result-banner win';
            playTone(660, 'square', 0.2);

            // Update Best Streak record in localStorage
            if (currentStreak > bestStreak) {
                bestStreak = currentStreak;
                bestStreakDisplay.textContent = bestStreak;
                localStorage.setItem('pixel_rps_beststreak', bestStreak);
            }
        }
        // Case 3: CPU WINS!
        else {
            currentStreak = 0;
            streakDisplay.textContent = 0;

            resultBanner.textContent = `${cpuChoice.toUpperCase()} BEATS ${playerChoice.toUpperCase()}! CPU WINS! 💥`;
            resultBanner.className = 'result-banner lose';
            playTone(180, 'sawtooth', 0.25);
        }
    }

    /* ========================================================================
       6. BUTTON LISTENERS
       ======================================================================== */
    choiceButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const choice = btn.getAttribute('data-choice');
            playRound(choice);
        });
    });

})();

