/**
 * ============================================================================
 * GAME 25: TIC-TAC-TOE (Beginner-Friendly Retro Arcade Edition)
 * ============================================================================
 * 
 * Welcome to the Tic-Tac-Toe source code!
 * This file is heavily commented so you can understand exactly how each part
 * of a web game works, from tracking state to handling clicks and creating AI.
 * 
 * ----------------------------------------------------------------------------
 * TABLE OF CONTENTS:
 * 1. GAME CONSTANTS & COMBINATIONS
 * 2. GAME STATE VARIABLES
 * 3. DOM ELEMENT SELECTION
 * 4. AUDIO SOUND SYNTHESIZER (Web Audio API)
 * 5. CORE FUNCTIONS (Making moves, checking win/tie, AI logic)
 * 6. EVENT LISTENERS (Handling clicks on cells & buttons)
 * 7. INITIALIZATION (Starting the game)
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. GAME CONSTANTS & COMBINATIONS
       ======================================================================== */

    /**
     * A standard Tic-Tac-Toe board has 9 cells indexed 0 through 8:
     * 
     *   0 | 1 | 2
     *  ---+---+---
     *   3 | 4 | 5
     *  ---+---+---
     *   6 | 7 | 8
     * 
     * To win, a player must own 3 cells in a line.
     * There are exactly 8 possible winning lines:
     * - 3 horizontal rows: [0,1,2], [3,4,5], [6,7,8]
     * - 3 vertical columns: [0,3,6], [1,4,7], [2,5,8]
     * - 2 diagonals: [0,4,8], [2,4,6]
     */
    const WINNING_COMBINATIONS = [
        [0, 1, 2], // Top row
        [3, 4, 5], // Middle row
        [6, 7, 8], // Bottom row
        [0, 3, 6], // Left column
        [1, 4, 7], // Middle column
        [2, 5, 8], // Right column
        [0, 4, 8], // Top-left to bottom-right diagonal
        [2, 4, 6]  // Top-right to bottom-left diagonal
    ];

    /* ========================================================================
       2. GAME STATE VARIABLES
       ========================================================================
       "State" means the data that describes what is happening in the game right now.
       When state changes (e.g. someone clicks a cell), we update the screen!
    */

    // The board state is stored as an array of 9 strings.
    // Each element can be '' (empty), 'X', or 'O'.
    let board = ['', '', '', '', '', '', '', '', ''];

    // 'X' always goes first in classic Tic-Tac-Toe.
    let currentPlayer = 'X';

    // A boolean flag (true/false) that tells us if the round is actively playable.
    // If someone wins or it's a tie, we set this to false so clicks are ignored.
    let isGameActive = true;

    // Game mode: true = playing against computer; false = 2 players on same screen.
    let vsComputer = true;

    // Running scores for the session
    let scoreX = 0;
    let scoreO = 0;
    let scoreTies = 0;

    /* ========================================================================
       3. DOM ELEMENT SELECTION
       ========================================================================
       We use `document.getElementById` and `document.querySelectorAll` to get
       references to the HTML buttons and text on the page so JavaScript can
       read or change them.
    */
    const statusDisplay = document.getElementById('status-display');
    const cells = document.querySelectorAll('.cell');
    const btnRestart = document.getElementById('btn-restart');
    const btnMode = document.getElementById('btn-mode');
    const p2Label = document.getElementById('p2-label');
    const scoreXDisplay = document.getElementById('score-x');
    const scoreODisplay = document.getElementById('score-o');
    const scoreTiesDisplay = document.getElementById('score-ties');

    /* ========================================================================
       4. AUDIO SOUND SYNTHESIZER
       ========================================================================
       Instead of loading external sound files, we generate retro sound effects
       purely with code using the browser's built-in Web Audio API!
    */
    function playSound(type) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const audioCtx = new AudioContext();
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            if (type === 'move') {
                // Short crisp click sound
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(currentPlayer === 'X' ? 440 : 330, now);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (type === 'win') {
                // Rising victory fanfare
                osc.type = 'square';
                osc.frequency.setValueAtTime(523.25, now); // Note C5
                osc.frequency.setValueAtTime(659.25, now + 0.1); // Note E5
                osc.frequency.setValueAtTime(783.99, now + 0.2); // Note G5
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.35);
            } else if (type === 'tie') {
                // Low descending tone for a tie game
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(250, now);
                osc.frequency.linearRampToValueAtTime(150, now + 0.2);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.2);
            }
        } catch (e) {
            // AudioContext not allowed before user interaction in some browsers
        }
    }

    /* ========================================================================
       5. CORE GAME FUNCTIONS
       ======================================================================== */

    /**
     * Called when a player or computer chooses a cell.
     * @param {HTMLElement} clickedCell - The button element that was clicked
     * @param {number} cellIndex - The index (0 to 8) of that cell on the board
     */
    function handleCellPlayed(clickedCell, cellIndex) {
        // 1. Update our JavaScript data array
        board[cellIndex] = currentPlayer;

        // 2. Update the visual HTML button
        clickedCell.textContent = currentPlayer;
        clickedCell.classList.add(currentPlayer.toLowerCase());
        clickedCell.classList.add('taken');

        // Play the move sound effect
        playSound('move');
    }

    /**
     * Checks if the last move resulted in a win, a tie, or if the game continues.
     */
    function checkRoundResult() {
        let roundWon = false;
        let winningLine = null;

        // Loop through all 8 winning combinations
        for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
            const winCondition = WINNING_COMBINATIONS[i];
            const a = board[winCondition[0]];
            const b = board[winCondition[1]];
            const c = board[winCondition[2]];

            // If any cell in this line is empty, it cannot be a winning line
            if (a === '' || b === '' || c === '') {
                continue;
            }

            // If all 3 cells have the exact same symbol, we have a winner!
            if (a === b && b === c) {
                roundWon = true;
                winningLine = winCondition;
                break;
            }
        }

        // Case 1: Someone Won!
        if (roundWon) {
            isGameActive = false;
            highlightWinningCells(winningLine);
            playSound('win');

            if (currentPlayer === 'X') {
                scoreX++;
                scoreXDisplay.textContent = scoreX;
                statusDisplay.textContent = 'PLAYER X WINS! 🎉';
            } else {
                scoreO++;
                scoreODisplay.textContent = scoreO;
                statusDisplay.textContent = vsComputer ? 'CPU WINS! 🤖' : 'PLAYER O WINS! 🎉';
            }
            return;
        }

        // Case 2: Tie Game (No empty spaces left on the board)
        const isBoardFull = !board.includes('');
        if (isBoardFull) {
            isGameActive = false;
            scoreTies++;
            scoreTiesDisplay.textContent = scoreTies;
            statusDisplay.textContent = "IT'S A TIE! 🤝";
            playSound('tie');
            return;
        }

        // Case 3: Round continues, switch turns to the other player!
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';

        // Update the status banner
        if (vsComputer && currentPlayer === 'O') {
            statusDisplay.textContent = "CPU IS THINKING... 🤖";
            // Disable clicks while computer is "thinking"
            isGameActive = false;

            // Add a small 400ms delay so the CPU feels like an opponent
            setTimeout(makeComputerMove, 400);
        } else {
            statusDisplay.textContent = `PLAYER ${currentPlayer}'S TURN`;
        }
    }

    /**
     * Adds the glowing 'win' class to the 3 matching cells.
     */
    function highlightWinningCells(line) {
        line.forEach(index => {
            cells[index].classList.add('win');
        });
    }

    /**
     * Simple Computer AI Logic:
     * 1. If CPU can win in 1 move, make that winning move!
     * 2. If human player is about to win, block them!
     * 3. Take the center spot (index 4) if available.
     * 4. Otherwise, pick any random available empty spot.
     */
    function makeComputerMove() {
        // Re-enable game state
        isGameActive = true;

        // Check 1: Can CPU ('O') win right now?
        let moveIndex = findWinningMove('O');

        // Check 2: Does CPU need to block Player ('X') from winning?
        if (moveIndex === -1) {
            moveIndex = findWinningMove('X');
        }

        // Check 3: Take the center cell (4) if it's open
        if (moveIndex === -1 && board[4] === '') {
            moveIndex = 4;
        }

        // Check 4: Pick a random remaining cell
        if (moveIndex === -1) {
            const availableCells = [];
            for (let i = 0; i < board.length; i++) {
                if (board[i] === '') availableCells.push(i);
            }
            if (availableCells.length > 0) {
                const randomIndex = Math.floor(Math.random() * availableCells.length);
                moveIndex = availableCells[randomIndex];
            }
        }

        // Execute the CPU's chosen move
        if (moveIndex !== -1) {
            const chosenCell = cells[moveIndex];
            handleCellPlayed(chosenCell, moveIndex);
            checkRoundResult();
        }
    }

    /**
     * Helper function to find if a player symbol ('X' or 'O') has 2-in-a-row
     * with the 3rd cell empty.
     */
    function findWinningMove(playerSymbol) {
        for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
            const [a, b, c] = WINNING_COMBINATIONS[i];
            const line = [board[a], board[b], board[c]];

            // Count how many times this symbol appears in the line
            const matchCount = line.filter(val => val === playerSymbol).length;
            const emptyCount = line.filter(val => val === '').length;

            // If 2 are matched and 1 is empty, return the index of the empty cell!
            if (matchCount === 2 && emptyCount === 1) {
                if (board[a] === '') return a;
                if (board[b] === '') return b;
                if (board[c] === '') return c;
            }
        }
        return -1; // No immediate winning move found
    }

    /**
     * Resets the 3x3 board for a fresh round without wiping the score.
     */
    function restartGame() {
        board = ['', '', '', '', '', '', '', '', ''];
        isGameActive = true;
        currentPlayer = 'X';
        statusDisplay.textContent = "PLAYER X'S TURN";

        cells.forEach(cell => {
            cell.textContent = '';
            cell.classList.remove('x', 'o', 'taken', 'win');
        });
    }

    /* ========================================================================
       6. EVENT LISTENERS
       ======================================================================== */

    // Listen for clicks on each of the 9 cells
    cells.forEach(cell => {
        cell.addEventListener('click', () => {
            const cellIndex = parseInt(cell.getAttribute('data-index'), 10);

            // If the cell is already filled OR if the game is over, ignore the click!
            if (board[cellIndex] !== '' || !isGameActive) {
                return;
            }

            // In VS Computer mode, only human ('X') can click!
            if (vsComputer && currentPlayer !== 'X') {
                return;
            }

            handleCellPlayed(cell, cellIndex);
            checkRoundResult();
        });
    });

    // Restart button click
    btnRestart.addEventListener('click', restartGame);

    // Toggle Game Mode button (VS CPU <-> 2 PLAYERS)
    btnMode.addEventListener('click', () => {
        vsComputer = !vsComputer;
        if (vsComputer) {
            btnMode.textContent = '👥 VS CPU';
            p2Label.textContent = 'CPU (O)';
        } else {
            btnMode.textContent = '👥 2 PLAYERS';
            p2Label.textContent = 'PLAYER O';
        }
        // Reset scores on mode change
        scoreX = 0;
        scoreO = 0;
        scoreTies = 0;
        scoreXDisplay.textContent = 0;
        scoreODisplay.textContent = 0;
        scoreTiesDisplay.textContent = 0;
        restartGame();
    });

    /* ========================================================================
       7. INITIALIZATION
       ======================================================================== */
    restartGame();

})();

