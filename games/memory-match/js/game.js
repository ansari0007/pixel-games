/**
 * ============================================================================
 * GAME 27: PIXEL FLIP (Memory Card Match — Combo & Multi-Grid Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Dynamic Grid Sizes: Supporting 4x3 (12 cards), 4x4 (16 cards), and 5x4 (20 cards).
 * 2. Initial Flash Peek: Briefly showing cards for 1.1s at round start so beginners
 *    can memorize 1-2 pairs right away for an instant dopamine rush!
 * 3. Combo Multiplier System: Consecutive matches multiply points (`100 * streak`).
 * 4. Fisher-Yates Unbiased Array Shuffle + Persistent High Score (`localStorage`).
 * ============================================================================
 */
(function () {
    'use strict';

    /* ========================================================================
       1. ASSETS & DIFFICULTY CONFIGS
       ======================================================================== */
    const ALL_ICONS = ['🍒', '💎', '🚀', '👾', '🍄', '⚡', '🔔', '⭐', '🔥', '👑'];

    const GRID_CONFIGS = [
        { label: '🧩 4x3 CHILL', pairs: 6, cls: 'grid-3x4' },
        { label: '🧩 4x4 CLASSIC', pairs: 8, cls: '' },
        { label: '🧩 5x4 PRO', pairs: 10, cls: 'grid-5x4' }
    ];

    /* ========================================================================
       2. DOM REFERENCES & GAME STATE
       ======================================================================== */
    const cardsGrid = document.getElementById('cards-grid');
    const scoreDisplay = document.getElementById('score');
    const streakDisplay = document.getElementById('streak');
    const pairsDisplay = document.getElementById('pairs');
    const timerDisplay = document.getElementById('timer');
    const btnRestart = document.getElementById('btn-restart');
    const btnSize = document.getElementById('btn-size');
    const btnSound = document.getElementById('btn-sound');
    const winBanner = document.getElementById('win-banner');
    const winSubtext = document.getElementById('win-subtext');
    const winBestBadge = document.getElementById('win-best-badge');
    const btnPlayAgain = document.getElementById('btn-play-again');

    let configIndex = 1; // Starts on 4x4 CLASSIC
    let soundEnabled = true;

    let score = 0;
    let streak = 0;
    let moves = 0;
    let matchedPairs = 0;
    let elapsedSec = 0;
    let timerInterval = null;
    let hasStartedTimer = false;

    let hasFlippedCard = false;
    let lockBoard = false;
    let firstCard = null;
    let secondCard = null;

    let bestScore = parseInt(localStorage.getItem('memory_match_highscore'), 10) || 0;

    /* ========================================================================
       3. AUDIO SYNTHESIZER
       ======================================================================== */
    let audioCtx = null;
    function playSound(freq, duration = 0.08, type = 'triangle') {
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
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {}
    }

    /* ========================================================================
       4. FISHER-YATES ARRAY SHUFFLE
       ======================================================================== */
    function shuffle(array) {
        let i = array.length;
        while (i !== 0) {
            const rand = Math.floor(Math.random() * i);
            i--;
            [array[i], array[rand]] = [array[rand], array[i]];
        }
        return array;
    }

    /* ========================================================================
       5. BOARD CREATION + BRIEF START PEEK
       ======================================================================== */
    function createBoard() {
        const cfg = GRID_CONFIGS[configIndex];
        cardsGrid.innerHTML = '';
        cardsGrid.className = `cards-grid ${cfg.cls}`;

        clearInterval(timerInterval);
        score = 0;
        streak = 0;
        moves = 0;
        matchedPairs = 0;
        elapsedSec = 0;
        hasStartedTimer = false;
        hasFlippedCard = false;
        lockBoard = true; // Locked briefly during opening peek!
        firstCard = null;
        secondCard = null;

        scoreDisplay.textContent = 0;
        streakDisplay.textContent = 'x1';
        pairsDisplay.textContent = `0/${cfg.pairs}`;
        timerDisplay.textContent = '0s';
        winBanner.classList.add('hidden');

        // Slice just the icons needed for this difficulty, duplicate for pairs, and shuffle!
        const chosenIcons = ALL_ICONS.slice(0, cfg.pairs);
        const deck = shuffle([...chosenIcons, ...chosenIcons]);

        const cardEls = [];
        deck.forEach(icon => {
            const card = document.createElement('div');
            card.classList.add('card', 'flip'); // Start face-up for quick preview!
            card.dataset.icon = icon;

            const front = document.createElement('div');
            front.className = 'card-face front';
            front.textContent = icon;

            const back = document.createElement('div');
            back.className = 'card-face back';
            back.textContent = '?';

            card.appendChild(front);
            card.appendChild(back);
            card.addEventListener('click', flipCard);
            cardsGrid.appendChild(card);
            cardEls.push(card);
        });

        // After 1.1 seconds, flip all cards face-down and let the player begin!
        setTimeout(() => {
            cardEls.forEach(c => c.classList.remove('flip'));
            lockBoard = false;
        }, 1100);
    }

    function startTimerIfNeeded() {
        if (hasStartedTimer) return;
        hasStartedTimer = true;
        timerInterval = setInterval(() => {
            elapsedSec++;
            timerDisplay.textContent = `${elapsedSec}s`;
        }, 1000);
    }

    /* ========================================================================
       6. FLIP & COMBO MATCH LOGIC
       ======================================================================== */
    function flipCard() {
        if (lockBoard || this === firstCard || this.classList.contains('matched')) return;

        startTimerIfNeeded();
        this.classList.add('flip');
        playSound(440, 0.05);

        if (!hasFlippedCard) {
            hasFlippedCard = true;
            firstCard = this;
            return;
        }

        secondCard = this;
        moves++;
        checkForMatch();
    }

    function checkForMatch() {
        const isMatch = firstCard.dataset.icon === secondCard.dataset.icon;
        if (isMatch) {
            firstCard.removeEventListener('click', flipCard);
            secondCard.removeEventListener('click', flipCard);
            firstCard.classList.add('matched');
            secondCard.classList.add('matched');

            streak++;
            const pointsEarned = 100 * streak;
            score += pointsEarned;
            matchedPairs++;

            scoreDisplay.textContent = score;
            streakDisplay.textContent = `x${streak}`;
            pairsDisplay.textContent = `${matchedPairs}/${GRID_CONFIGS[configIndex].pairs}`;

            // Higher celebratory tone with higher combo streak!
            playSound(620 + streak * 85, 0.14, 'sine');
            if (window.ArcadeCore && streak >= 3) window.ArcadeCore.recordCombo(streak);

            resetTurn();

            if (matchedPairs === GRID_CONFIGS[configIndex].pairs) {
                clearInterval(timerInterval);
                setTimeout(showVictory, 420);
            }
        } else {
            // Missed match resets combo streak
            streak = 0;
            streakDisplay.textContent = 'x1';
            lockBoard = true;
            playSound(210, 0.1, 'sawtooth');

            setTimeout(() => {
                if (firstCard) firstCard.classList.remove('flip');
                if (secondCard) secondCard.classList.remove('flip');
                resetTurn();
            }, 680);
        }
    }

    function resetTurn() {
        hasFlippedCard = false;
        lockBoard = false;
        firstCard = null;
        secondCard = null;
    }

    function showVictory() {
        // Time efficiency bonus for fast clears!
        const timeBonus = Math.max(0, (90 - elapsedSec) * 10);
        score += timeBonus;
        scoreDisplay.textContent = score;

        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem('memory_match_highscore', String(bestScore));
        }

        winSubtext.textContent = `Score: ${score} (+${timeBonus} Speed) • ${moves} Moves`;
        winBestBadge.textContent = `🏆 BEST SCORE: ${bestScore}`;
        winBanner.classList.remove('hidden');
        playSound(1046.5, 0.35, 'triangle');

        if (window.ArcadeCore) window.ArcadeCore.recordRound(true, 25);
    }

    /* ========================================================================
       7. LISTENERS & START
       ======================================================================== */
    btnRestart.addEventListener('click', createBoard);
    btnPlayAgain.addEventListener('click', createBoard);

    btnSize.addEventListener('click', () => {
        configIndex = (configIndex + 1) % GRID_CONFIGS.length;
        btnSize.textContent = GRID_CONFIGS[configIndex].label;
        createBoard();
    });

    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });

    createBoard();
})();
