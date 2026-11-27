/**
 * ============================================================================
 * GAME 34: PIXEL MINE (Mini Minesweeper — Safe First-Click & Timer Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Safe First-Click Guarantee: Mines are generated ONLY AFTER your first tap,
 *    excluding your clicked cell and its 8 immediate neighbors!
 * 2. Multi-Difficulty Grids: 8x8 (10 mines), 10x10 (16 mines), 12x12 (24 mines).
 * 3. Recursive Flood Fill: Clicking a 0-mine tile cascades cleanly outward.
 * 4. Persistent Wins Counter (`localStorage`) + Best Time + `ArcadeCore` Trophies!
 * ============================================================================
 */
(function () {
    'use strict';

    const PRESETS = [
        { label: '📐 8x8 EASY', size: 8, mines: 10 },
        { label: '📐 10x10 MED', size: 10, mines: 16 },
        { label: '📐 12x12 HARD', size: 12, mines: 24 }
    ];

    const boardEl = document.getElementById('board');
    const minesLeftDisplay = document.getElementById('mines-left');
    const timerDisplay = document.getElementById('timer');
    const winsDisplay = document.getElementById('wins');
    const statusMsg = document.getElementById('status-msg');
    const btnDiff = document.getElementById('btn-diff');
    const btnFlagMode = document.getElementById('btn-flag-mode');
    const btnRestart = document.getElementById('btn-restart');
    const btnSound = document.getElementById('btn-sound');

    let presetIndex = 0;
    let ROWS = 8;
    let COLS = 8;
    let TOTAL_MINES = 10;

    let grid = [];
    let revealedSafeCount = 0;
    let minesGenerated = false; // Becomes true ONLY on player's very first click!
    let isGameOver = false;
    let flagMode = false;
    let soundEnabled = true;

    let elapsedSec = 0;
    let timerInterval = null;
    let totalWins = parseInt(localStorage.getItem('pixel_mine_wins'), 10) || 0;
    winsDisplay.textContent = totalWins;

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
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain); gain.connect(audioCtx.destination);
            osc.start(now); osc.stop(now + duration);
        } catch (e) {}
    }

    function initGame() {
        const preset = PRESETS[presetIndex];
        ROWS = preset.size;
        COLS = preset.size;
        TOTAL_MINES = preset.mines;

        clearInterval(timerInterval);
        elapsedSec = 0;
        timerDisplay.textContent = '0s';
        minesGenerated = false;
        revealedSafeCount = 0;
        isGameOver = false;

        minesLeftDisplay.textContent = TOTAL_MINES;
        statusMsg.textContent = 'TAP ANY TILE (1ST CLICK IS SAFE!)';
        statusMsg.style.color = '#ffe600';

        boardEl.innerHTML = '';
        boardEl.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
        grid = [];

        for (let r = 0; r < ROWS; r++) {
            grid[r] = [];
            for (let c = 0; c < COLS; c++) {
                const cellBtn = document.createElement('div');
                cellBtn.className = 'cell';
                cellBtn.style.fontSize = ROWS >= 12 ? '8px' : (ROWS >= 10 ? '9px' : '11px');

                grid[r][c] = { r, c, isMine: false, isRevealed: false, isFlagged: false, neighborCount: 0, el: cellBtn };

                cellBtn.addEventListener('click', () => handleCellClick(r, c));
                cellBtn.addEventListener('contextmenu', e => {
                    e.preventDefault();
                    toggleFlag(r, c);
                });

                boardEl.appendChild(cellBtn);
            }
        }
    }

    /**
     * Generates mines AFTER the first click so the starting area is always clean!
     */
    function placeMinesSafely(safeRow, safeCol) {
        let placed = 0;
        while (placed < TOTAL_MINES) {
            const rr = Math.floor(Math.random() * ROWS);
            const cc = Math.floor(Math.random() * COLS);

            // Protect clicked cell + its 8 immediate neighbors!
            const inSafeZone = Math.abs(rr - safeRow) <= 1 && Math.abs(cc - safeCol) <= 1;
            if (!inSafeZone && !grid[rr][cc].isMine) {
                grid[rr][cc].isMine = true;
                placed++;
            }
        }

        // Compute neighbor counts
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (!grid[r][c].isMine) {
                    grid[r][c].neighborCount = countNeighborMines(r, c);
                }
            }
        }

        minesGenerated = true;
        timerInterval = setInterval(() => {
            elapsedSec++;
            timerDisplay.textContent = `${elapsedSec}s`;
        }, 1000);
    }

    function countNeighborMines(row, col) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = row + dr, nc = col + dc;
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].isMine) {
                    count++;
                }
            }
        }
        return count;
    }

    function handleCellClick(r, c) {
        if (isGameOver) return;
        if (flagMode) { toggleFlag(r, c); return; }

        const cell = grid[r][c];
        if (cell.isRevealed || cell.isFlagged) return;

        // First click initializes mines safely & starts timer!
        if (!minesGenerated) {
            placeMinesSafely(r, c);
            statusMsg.textContent = 'CLEAR THE FIELD!';
        }

        if (cell.isMine) {
            triggerGameOver(false);
            return;
        }

        revealCell(r, c);

        const safeTarget = ROWS * COLS - TOTAL_MINES;
        if (revealedSafeCount === safeTarget) {
            triggerGameOver(true);
        }
    }

    function revealCell(r, c) {
        if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
        const cell = grid[r][c];
        if (cell.isRevealed || cell.isFlagged || cell.isMine) return;

        cell.isRevealed = true;
        revealedSafeCount++;
        cell.el.classList.add('revealed');
        playBeep(480, 'triangle', 0.04);

        if (cell.neighborCount > 0) {
            cell.el.textContent = cell.neighborCount;
            cell.el.classList.add(`n${cell.neighborCount}`);
        } else {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr !== 0 || dc !== 0) revealCell(r + dr, c + dc);
                }
            }
        }
    }

    function toggleFlag(r, c) {
        if (isGameOver) return;
        const cell = grid[r][c];
        if (cell.isRevealed) return;

        cell.isFlagged = !cell.isFlagged;
        cell.el.textContent = cell.isFlagged ? '🚩' : '';
        playBeep(620, 'sine', 0.05);

        let flaggedCount = 0;
        for (const row of grid) {
            for (const cl of row) if (cl.isFlagged) flaggedCount++;
        }
        minesLeftDisplay.textContent = Math.max(0, TOTAL_MINES - flaggedCount);
    }

    function triggerGameOver(won) {
        isGameOver = true;
        clearInterval(timerInterval);

        if (won) {
            totalWins++;
            winsDisplay.textContent = totalWins;
            localStorage.setItem('pixel_mine_wins', String(totalWins));
            statusMsg.textContent = `🎉 CLEARED IN ${elapsedSec}s!`;
            statusMsg.style.color = '#00ff88';
            playBeep(880, 'square', 0.35);

            // Auto-flag all mines visually on victory!
            for (const row of grid) {
                for (const cl of row) {
                    if (cl.isMine) cl.el.textContent = '🚩';
                }
            }
            if (window.ArcadeCore) window.ArcadeCore.recordRound(true, 25 + presetIndex * 10);
        } else {
            statusMsg.textContent = '💥 BOOM! TAP RESET TO TRY AGAIN';
            statusMsg.style.color = '#ff0055';
            playBeep(125, 'sawtooth', 0.45);
            for (const row of grid) {
                for (const cl of row) {
                    if (cl.isMine) { cl.el.classList.add('mine'); cl.el.textContent = '💣'; }
                }
            }
            if (window.ArcadeCore) window.ArcadeCore.recordRound(false, 5);
        }
    }

    btnRestart.addEventListener('click', initGame);
    btnDiff.addEventListener('click', () => {
        presetIndex = (presetIndex + 1) % PRESETS.length;
        btnDiff.textContent = PRESETS[presetIndex].label;
        initGame();
    });
    btnFlagMode.addEventListener('click', () => {
        flagMode = !flagMode;
        btnFlagMode.classList.toggle('active', flagMode);
        btnFlagMode.textContent = flagMode ? '🚩 FLAG' : '⛏️ DIG';
    });
    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });

    initGame();
})();
