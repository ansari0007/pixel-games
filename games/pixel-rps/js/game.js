/**
 * ============================================================================
 * GAME 31: PIXEL RPS (Rock Paper Scissors — Flame Streak & Keyboard Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Rule lookup tables (`BEATS = { rock: 'scissors', ... }`) instead of long `if` chains!
 * 2. Keyboard shortcuts (`1`/`r` for Rock, `2`/`p` for Paper, `3`/`s` for Scissors).
 * 3. Streak Flame Aura visual escalation when winning 3+ in a row.
 * 4. Persistent Best Streak saved in `localStorage` & synced with `ArcadeCore`.
 * ============================================================================
 */
(function () {
    'use strict';

    const CHOICES = ['rock', 'paper', 'scissors'];
    const ICONS = { rock: '🪨', paper: '📄', scissors: '✂️' };
    const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

    const playerHand = document.getElementById('player-hand');
    const cpuHand = document.getElementById('cpu-hand');
    const arenaBox = document.getElementById('arena-box');
    const resultBanner = document.getElementById('result-banner');
    const streakDisplay = document.getElementById('streak');
    const winsDisplay = document.getElementById('wins');
    const bestStreakDisplay = document.getElementById('best-streak');
    const choiceButtons = document.querySelectorAll('.choice-btn');
    const btnSound = document.getElementById('btn-sound');

    let currentStreak = 0;
    let totalWins = 0;
    let bestStreak = parseInt(localStorage.getItem('pixel_rps_beststreak'), 10) || 0;
    bestStreakDisplay.textContent = bestStreak;
    let soundEnabled = true;
    let isShuffling = false;

    let audioCtx = null;
    function playTone(freq, type = 'sine', duration = 0.08) {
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
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(now); osc.stop(now + duration);
        } catch (e) {}
    }

    function playRound(playerChoice) {
        if (isShuffling) return;
        isShuffling = true;

        resultBanner.className = 'result-banner';
        resultBanner.textContent = 'BATTLING...';
        playerHand.textContent = '✊';
        cpuHand.textContent = '✊';

        let shakeCount = 0;
        const shakeInterval = setInterval(() => {
            shakeCount++;
            const offset = (shakeCount % 2 === 0) ? -10 : 0;
            playerHand.style.transform = `translateY(${offset}px)`;
            cpuHand.style.transform = `translateY(${offset}px)`;
            playTone(280 + shakeCount * 30, 'triangle', 0.04);

            if (shakeCount >= 3) {
                clearInterval(shakeInterval);
                playerHand.style.transform = 'none';
                cpuHand.style.transform = 'none';
                const cpuChoice = CHOICES[Math.floor(Math.random() * CHOICES.length)];
                evaluateWinner(playerChoice, cpuChoice);
                isShuffling = false;
            }
        }, 100);
    }

    function evaluateWinner(playerChoice, cpuChoice) {
        playerHand.textContent = ICONS[playerChoice];
        cpuHand.textContent = ICONS[cpuChoice];

        if (playerChoice === cpuChoice) {
            resultBanner.textContent = "DRAW! TRY AGAIN 🤝";
            resultBanner.className = 'result-banner tie';
            playTone(340, 'sine', 0.14);
            return;
        }

        if (BEATS[playerChoice] === cpuChoice) {
            currentStreak++;
            totalWins++;
            streakDisplay.textContent = currentStreak;
            winsDisplay.textContent = totalWins;
            arenaBox.classList.toggle('hot-streak', currentStreak >= 3);

            resultBanner.textContent = currentStreak >= 3
                ? `🔥 x${currentStreak} STREAK! ${playerChoice.toUpperCase()} WINS!`
                : `${playerChoice.toUpperCase()} BEATS ${cpuChoice.toUpperCase()}! 🎉`;
            resultBanner.className = 'result-banner win';
            playTone(620 + Math.min(currentStreak * 50, 350), 'square', 0.2);

            if (currentStreak > bestStreak) {
                bestStreak = currentStreak;
                bestStreakDisplay.textContent = bestStreak;
                localStorage.setItem('pixel_rps_beststreak', String(bestStreak));
            }
            if (window.ArcadeCore) {
                window.ArcadeCore.recordRound(true, 10 + currentStreak * 2);
                if (currentStreak >= 3) window.ArcadeCore.recordCombo(currentStreak);
            }
        } else {
            currentStreak = 0;
            streakDisplay.textContent = 0;
            arenaBox.classList.remove('hot-streak');
            resultBanner.textContent = `${cpuChoice.toUpperCase()} BEATS ${playerChoice.toUpperCase()}! 💥`;
            resultBanner.className = 'result-banner lose';
            playTone(170, 'sawtooth', 0.24);
            if (window.ArcadeCore) window.ArcadeCore.recordRound(false, 4);
        }
    }

    choiceButtons.forEach(btn => {
        btn.addEventListener('click', () => playRound(btn.getAttribute('data-choice')));
    });

    // Beginner-friendly Keyboard Shortcuts: 1/R=Rock, 2/P=Paper, 3/S=Scissors
    window.addEventListener('keydown', e => {
        const k = e.key.toLowerCase();
        if (k === '1' || k === 'r') playRound('rock');
        else if (k === '2' || k === 'p') playRound('paper');
        else if (k === '3' || k === 's') playRound('scissors');
    });

    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });
})();
