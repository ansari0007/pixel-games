/**
 * ============================================================================
 * GAME 34: PIXEL MINE (Mini Minesweeper — Beginner-Friendly Edition)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How to generate a 2D grid array `grid[row][col]`.
 * 2. How to randomly place mines without placing duplicates.
 * 3. How to count neighbor mines using 8-directional coordinate offsets.
 * 4. How the "Flood Fill" recursive algorithm automatically uncovers connected blank cells!
 * 5. How to handle right-clicks (`contextmenu` event) and mobile flag toggle buttons.
 * 6. How to evaluate the Win condition (all non-mine cells revealed).
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. GRID & GAME CONSTANTS
       ======================================================================== */
    const ROWS = 8;
    const COLS = 8;
    const TOTAL_MINES = 10;
    const TOTAL_SAFE_CELLS = ROWS * COLS - TOTAL_MINES; // 64 - 10 = 54 cells to win

    /* ========================================================================
       2. DOM REFERENCES
       ======================================================================== */
    const boardEl = document.getElementById('board');
    const minesLeftDisplay = document.getElementById('mines-left');
    const statusMsg = document.getElementById('status-msg');
    const btnFlagMode = document.getElementById('btn-flag-mode');
    const btnRestart = document.getElementById('btn-restart');

    /* ========================================================================
       3. GAME STATE
       ======================================================================== */
    // 2D grid array representing each cell on the board
    // Each cell object contains:
    // { r, c, isMine: false, isRevealed: false, isFlagged: false, neighborCount: 0, el: HTMLElement }
    let grid = [];
    let revealedSafeCount = 0;
    let isGameOver = false;
    let flagMode = false; // When true (on mobile), clicking places a flag instead of digging!

    /* ========================================================================
       4. AUDIO SYNTHESIS
       ======================================================================== */
    function playBeep(freq, type = 'sine', duration = 0.08) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const audioCtx = new AudioContext();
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
        } catch (e) {
            // Ignore
        }
    }

    /* ========================================================================
       5. BOARD GENERATION & MINE PLACEMENT
       ======================================================================== */
    function initGame() {
        boardEl.innerHTML = '';
        grid = [];
        revealedSafeCount = 0;
        isGameOver = false;
        minesLeftDisplay.textContent = TOTAL_MINES;
        statusMsg.textContent = 'FIND ALL 10 MINES!';
        statusMsg.style.color = '#ffe600';

        // 1. Create Empty 8x8 Grid
        for (let r = 0; r < ROWS; r++) {
            grid[r] = [];
            for (let c = 0; c < COLS; c++) {
                const cellBtn = document.createElement('div');
                cellBtn.classList.add('cell');
                cellBtn.dataset.row = r;
                cellBtn.dataset.col = c;

                grid[r][c] = {
                    r,
                    c,
                    isMine: false,
                    isRevealed: false,
                    isFlagged: false,
                    neighborCount: 0,
                    el: cellBtn
                };

                // Left click / tap handler
                cellBtn.addEventListener('click', () => handleCellClick(r, c));

                // Right click handler for placing flags
                cellBtn.addEventListener('contextmenu', e => {
                    e.preventDefault(); // Prevent standard browser right-click menu!
                    toggleFlag(r, c);
                });

                boardEl.appendChild(cellBtn);
            }
        }

        // 2. Randomly Scatter 10 Mines
        let minesPlaced = 0;
        while (minesPlaced < TOTAL_MINES) {
            const randR = Math.floor(Math.random() * ROWS);
            const randC = Math.floor(Math.random() * COLS);

            if (!grid[randR][randC].isMine) {
                grid[randR][randC].isMine = true;
                minesPlaced++;
            }
        }

        // 3. Calculate Neighbor Mine Counts for Every Cell
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (!grid[r][c].isMine) {
                    grid[r][c].neighborCount = countNeighborMines(r, c);
                }
            }
        }
    }

    /**
     * Checks all 8 surrounding neighbors:
     * (-1,-1), (-1,0), (-1,1), (0,-1), (0,1), (1,-1), (1,0), (1,1)
     */
    function countNeighborMines(row, col) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue; // Skip cell itself!
                const nr = row + dr;
                const nc = col + dc;

                // Check bounds
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                    if (grid[nr][nc].isMine) {
                        count++;
                    }
                }
            }
        }
        return count;
    }

    /* ========================================================================
       6. REVEALING CELLS & FLOOD FILL RECURSION
       ======================================================================== */

    function handleCellClick(r, c) {
        if (isGameOver) return;

        // If mobile flag mode is active, clicking toggles a flag
        if (flagMode) {
            toggleFlag(r, c);
            return;
        }

        const cell = grid[r][c];

        // Can't reveal an already revealed or flagged cell
        if (cell.isRevealed || cell.isFlagged) return;

        // CASE 1: Clicked a Mine -> BOOM!
        if (cell.isMine) {
            triggerGameOver(false);
            return;
        }

        // CASE 2: Clicked a Safe Cell
        revealCell(r, c);

        // Check if all safe cells have been uncovered!
        if (revealedSafeCount === TOTAL_SAFE_CELLS) {
            triggerGameOver(true);
        }
    }

    /**
     * Reveals a cell. If its neighbor count is 0, recursively reveals
     * all adjacent cells (Flood Fill algorithm)!
     */
    function revealCell(r, c) {
        // Bounds check
        if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;

        const cell = grid[r][c];

        // Stop if already revealed, flagged, or is a mine
        if (cell.isRevealed || cell.isFlagged || cell.isMine) return;

        // Mark as revealed
        cell.isRevealed = true;
        revealedSafeCount++;
        cell.el.classList.add('revealed');

        playBeep(480, 'triangle', 0.04);

        if (cell.neighborCount > 0) {
            // Display number
            cell.el.textContent = cell.neighborCount;
            cell.el.classList.add(`n${cell.neighborCount}`);
        } else {
            // Count is 0: Automatically reveal all 8 neighbors!
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr !== 0 || dc !== 0) {
                        revealCell(r + dr, c + dc);
                    }
                }
            }
        }
    }

    /* ========================================================================
       7. FLAGGING MINES
       ======================================================================== */
    function toggleFlag(r, c) {
        if (isGameOver) return;
        const cell = grid[r][c];
        if (cell.isRevealed) return;

        cell.isFlagged = !cell.isFlagged;
        cell.el.textContent = cell.isFlagged ? '🚩' : '';
        playBeep(600, 'sine', 0.05);

        // Recalculate remaining mines count
        let flaggedCount = 0;
        for (let row of grid) {
            for (let cl of row) {
                if (cl.isFlagged) flaggedCount++;
            }
        }
        minesLeftDisplay.textContent = Math.max(0, TOTAL_MINES - flaggedCount);
    }

    /* ========================================================================
       8. GAME OVER / VICTORY
       ======================================================================== */
    function triggerGameOver(won) {
        isGameOver = true;

        if (won) {
            statusMsg.textContent = '🎉 YOU WIN! ARENA CLEARED!';
            statusMsg.style.color = '#00ff88';
            playBeep(880, 'square', 0.4);
        } else {
            statusMsg.textContent = '💥 BOOM! MINE DETONATED!';
            statusMsg.style.color = '#ff0055';
            playBeep(120, 'sawtooth', 0.5);

            // Reveal all mines on the board
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const cl = grid[r][c];
                    if (cl.isMine) {
                        cl.el.classList.add('mine');
                        cl.el.textContent = '💣';
                    }
                }
            }
        }
    }

    /* ========================================================================
       9. CONTROLS & LISTENERS
       ======================================================================== */
    btnRestart.addEventListener('click', initGame);

    btnFlagMode.addEventListener('click', () => {
        flagMode = !flagMode;
        btnFlagMode.classList.toggle('active', flagMode);
        btnFlagMode.textContent = flagMode ? '🚩 FLAG' : '⛏️ DIG';
    });

    initGame();

})();

