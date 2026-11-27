/**
 * ============================================================================
 * GAME 25: TIC-TAC-TOE (Beginner-Friendly Retro Arcade Streak Edition)
 * ============================================================================
 * 
 * Welcome! This file is heavily commented so beginners can follow every piece:
 * 1. State management: Tracking the 3x3 board array, turns, difficulty & streak.
 * 2. Win-checking loops across all 8 winning lines.
 * 3. CPU AI Levels:
 *    - 'CHILL': Plays random empty squares.
 *    - 'SMART': Wins when possible, blocks your wins, or takes center.
 *    - 'UNBEATABLE': Uses the classic Minimax algorithm to look ahead!
 * 4. Saving total wins and streaks persistently with `localStorage`.
 * 5. Reporting wins & combos cleanly to `ArcadeCore` for Arcade Coins & XP!
 * ============================================================================
 */
(function () {
    'use strict';

    /* ========================================================================
       1. CONSTANTS & WINNING COMBINATIONS
       ======================================================================== */
    const WINNING_COMBINATIONS = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // 3 Horizontal rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // 3 Vertical columns
        [0, 4, 8], [2, 4, 6]             // 2 Diagonals
    ];

    const DIFFICULTIES = ['CHILL', 'SMART', 'UNBEATABLE'];

    /* ========================================================================
       2. GAME STATE & PERSISTENT STATS
       ======================================================================== */
    let board = ['', '', '', '', '', '', '', '', ''];
    let currentPlayer = 'X';
    let isGameActive = true;
    let vsComputer = true;
    let diffIndex = 1; // Starts on 'SMART'
    let soundEnabled = true;

    let scoreX = 0;
    let scoreO = 0;
    let scoreTies = 0;

    // Persistent Win Streak & Lifetime Wins saved in localStorage
    let winStreak = 0;
    let totalWins = parseInt(localStorage.getItem('tic_tac_toe_wins'), 10) || 0;

    /* ========================================================================
       3. DOM REFERENCES
       ======================================================================== */
    const statusDisplay = document.getElementById('status-display');
    const cells = document.querySelectorAll('.cell');
    const btnRestart = document.getElementById('btn-restart');
    const btnRematch = document.getElementById('btn-rematch');
    const btnMode = document.getElementById('btn-mode');
    const btnDiff = document.getElementById('btn-diff');
    const btnSound = document.getElementById('btn-sound');
    const p2Label = document.getElementById('p2-label');
    const scoreXDisplay = document.getElementById('score-x');
    const scoreODisplay = document.getElementById('score-o');
    const scoreTiesDisplay = document.getElementById('score-ties');
    const streakValEl = document.getElementById('streak-val');
    const totalWinsEl = document.getElementById('total-wins');

    totalWinsEl.textContent = totalWins;

    /* ========================================================================
       4. WEB AUDIO SYNTHESIZER (Zero external audio files needed)
       ======================================================================== */
    let audioCtx = null;
    function playSound(type) {
        if (!soundEnabled) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            if (!audioCtx) audioCtx = new AudioContext();
            if (audioCtx.state === 'suspended') audioCtx.resume();

            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            if (type === 'move') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(currentPlayer === 'X' ? 480 : 340, now);
                gain.gain.setValueAtTime(0.18, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.connect(gain); gain.connect(audioCtx.destination);
                osc.start(now); osc.stop(now + 0.09);
            } else if (type === 'win') {
                // Happy 3-note ascending arpeggio
                [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
                    const o = audioCtx.createOscillator();
                    const g = audioCtx.createGain();
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(freq, now + i * 0.07);
                    g.gain.setValueAtTime(0.22, now + i * 0.07);
                    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
                    o.connect(g); g.connect(audioCtx.destination);
                    o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.19);
                });
            } else if (type === 'tie') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(250, now);
                osc.frequency.linearRampToValueAtTime(160, now + 0.22);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                osc.connect(gain); gain.connect(audioCtx.destination);
                osc.start(now); osc.stop(now + 0.23);
            }
        } catch (e) {}
    }

    /* ========================================================================
       5. CORE GAMEPLAY FUNCTIONS
       ======================================================================== */
    function handleCellPlayed(clickedCell, cellIndex) {
        board[cellIndex] = currentPlayer;
        clickedCell.textContent = currentPlayer;
        clickedCell.classList.add(currentPlayer.toLowerCase(), 'taken');
        playSound('move');
    }

    /**
     * Helper to check if a given board state has a winner.
     * Used both during live checks AND inside the Minimax AI lookahead!
     */
    function getWinnerLine(b) {
        for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
            const [a, c1, c2] = WINNING_COMBINATIONS[i];
            if (b[a] && b[a] === b[c1] && b[a] === b[c2]) {
                return { player: b[a], line: WINNING_COMBINATIONS[i] };
            }
        }
        return null;
    }

    function checkRoundResult() {
        const result = getWinnerLine(board);

        // Case 1: Someone Won!
        if (result) {
            isGameActive = false;
            result.line.forEach(idx => cells[idx].classList.add('win'));
            playSound('win');
            btnRematch.classList.remove('hidden');

            if (result.player === 'X') {
                scoreX++;
                scoreXDisplay.textContent = scoreX;
                winStreak++;
                streakValEl.textContent = winStreak;
                totalWins++;
                totalWinsEl.textContent = totalWins;
                localStorage.setItem('tic_tac_toe_wins', String(totalWins));

                statusDisplay.textContent = winStreak >= 3
                    ? `🔥 PLAYER X ON FIRE! (${winStreak} STREAK)`
                    : 'PLAYER X WINS! 🎉';

                // Award bonus Coins/XP in ArcadeCore
                if (window.ArcadeCore) {
                    window.ArcadeCore.recordRound(true, 15 + winStreak * 3);
                    if (winStreak >= 3) window.ArcadeCore.recordCombo(winStreak);
                }
            } else {
                scoreO++;
                scoreODisplay.textContent = scoreO;
                winStreak = 0;
                streakValEl.textContent = 0;
                statusDisplay.textContent = vsComputer ? 'CPU WINS! 🤖' : 'PLAYER O WINS! 🎉';
                if (window.ArcadeCore) window.ArcadeCore.recordRound(false, 5);
            }
            return;
        }

        // Case 2: Tie Game
        if (!board.includes('')) {
            isGameActive = false;
            scoreTies++;
            scoreTiesDisplay.textContent = scoreTies;
            statusDisplay.textContent = "IT'S A TIE! 🤝";
            playSound('tie');
            btnRematch.classList.remove('hidden');
            if (window.ArcadeCore) window.ArcadeCore.recordRound(false, 8);
            return;
        }

        // Case 3: Switch Turn
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        if (vsComputer && currentPlayer === 'O') {
            statusDisplay.textContent = 'CPU IS THINKING... 🤖';
            isGameActive = false;
            setTimeout(makeComputerMove, 360);
        } else {
            statusDisplay.textContent = `PLAYER ${currentPlayer}'S TURN`;
        }
    }

    /* ========================================================================
       6. COMPUTER AI STRATEGIES (CHILL / SMART / UNBEATABLE MINIMAX)
       ======================================================================== */
    function makeComputerMove() {
        isGameActive = true;
        const diff = DIFFICULTIES[diffIndex];
        let moveIndex = -1;

        if (diff === 'UNBEATABLE') {
            // Minimax guarantees the AI never loses!
            moveIndex = findBestMinimaxMove(board);
        } else if (diff === 'SMART') {
            moveIndex = findImmediateWinningMove('O');
            if (moveIndex === -1) moveIndex = findImmediateWinningMove('X');
            if (moveIndex === -1 && board[4] === '') moveIndex = 4;
        }

        // Fallback for CHILL mode or no tactical move found: pick random empty cell
        if (moveIndex === -1) {
            const open = [];
            for (let i = 0; i < board.length; i++) {
                if (board[i] === '') open.push(i);
            }
            if (open.length > 0) {
                moveIndex = open[Math.floor(Math.random() * open.length)];
            }
        }

        if (moveIndex !== -1) {
            handleCellPlayed(cells[moveIndex], moveIndex);
            checkRoundResult();
        }
    }

    function findImmediateWinningMove(symbol) {
        for (const [a, b, c] of WINNING_COMBINATIONS) {
            const vals = [board[a], board[b], board[c]];
            if (vals.filter(v => v === symbol).length === 2 && vals.includes('')) {
                if (board[a] === '') return a;
                if (board[b] === '') return b;
                return c;
            }
        }
        return -1;
    }

    /**
     * Beginner-friendly Minimax Lookahead:
     * Scores hypothetical future boards: +10 for CPU win, -10 for Player win, 0 tie.
     */
    function minimax(b, depth, isMaximizing) {
        const res = getWinnerLine(b);
        if (res) return res.player === 'O' ? (10 - depth) : (depth - 10);
        if (!b.includes('')) return 0;

        let best = isMaximizing ? -Infinity : Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === '') {
                b[i] = isMaximizing ? 'O' : 'X';
                const score = minimax(b, depth + 1, !isMaximizing);
                b[i] = '';
                best = isMaximizing ? Math.max(best, score) : Math.min(best, score);
            }
        }
        return best;
    }

    function findBestMinimaxMove(b) {
        let bestScore = -Infinity;
        let bestMove = -1;
        for (let i = 0; i < 9; i++) {
            if (b[i] === '') {
                b[i] = 'O';
                const score = minimax(b, 0, false);
                b[i] = '';
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = i;
                }
            }
        }
        return bestMove;
    }

    function restartGame() {
        board = ['', '', '', '', '', '', '', '', ''];
        isGameActive = true;
        currentPlayer = 'X';
        statusDisplay.textContent = "PLAYER X'S TURN";
        btnRematch.classList.add('hidden');
        cells.forEach(cell => {
            cell.textContent = '';
            cell.classList.remove('x', 'o', 'taken', 'win');
        });
    }

    /* ========================================================================
       7. EVENT LISTENERS
       ======================================================================== */
    cells.forEach(cell => {
        cell.addEventListener('click', () => {
            const idx = parseInt(cell.getAttribute('data-index'), 10);
            if (board[idx] !== '' || !isGameActive) return;
            if (vsComputer && currentPlayer !== 'X') return;

            handleCellPlayed(cell, idx);
            checkRoundResult();
        });
    });

    btnRestart.addEventListener('click', restartGame);
    btnRematch.addEventListener('click', restartGame);

    btnDiff.addEventListener('click', () => {
        diffIndex = (diffIndex + 1) % DIFFICULTIES.length;
        btnDiff.textContent = `⚡ ${DIFFICULTIES[diffIndex]}`;
    });

    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });

    btnMode.addEventListener('click', () => {
        vsComputer = !vsComputer;
        btnMode.textContent = vsComputer ? '👥 VS CPU' : '👥 2P LOCAL';
        p2Label.textContent = vsComputer ? 'CPU (O)' : 'PLAYER O';
        btnDiff.style.display = vsComputer ? 'inline-block' : 'none';
        scoreX = 0; scoreO = 0; scoreTies = 0; winStreak = 0;
        scoreXDisplay.textContent = 0;
        scoreODisplay.textContent = 0;
        scoreTiesDisplay.textContent = 0;
        streakValEl.textContent = 0;
        restartGame();
    });

    restartGame();
})();
