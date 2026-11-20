/**
 * ============================================================================
 * GAME 30: CLASSIC SNAKE (Beginner-Friendly Retro Nokia Style)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How a 2D tile grid works (grid columns, grid rows, and cell size).
 * 2. How the snake's body is stored as an array of coordinate objects `[{x, y}, ...]`.
 * 3. How snake movement works: adding a new head (`unshift`) and removing the tail (`pop`).
 * 4. How eating food makes the snake grow (by keeping the tail instead of popping it!).
 * 5. How to detect wall collisions and self-collisions.
 * 6. How to map keyboard arrow keys and on-screen touch D-pad buttons.
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS & GRID CONSTANTS
       ======================================================================== */
    const canvas = document.getElementById('snake-canvas');
    const ctx = canvas.getContext('2d');

    const CANVAS_SIZE = 400;
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;

    // Grid details:
    // A 20x20 grid means 400px / 20 = 20px per square tile!
    const GRID_SIZE = 20; // 20 tiles horizontally and vertically
    const TILE_SIZE = CANVAS_SIZE / GRID_SIZE; // 20px per tile

    /* ========================================================================
       2. DOM REFERENCES
       ======================================================================== */
    const scoreDisplay = document.getElementById('score');
    const highScoreDisplay = document.getElementById('high-score');
    const btnRestart = document.getElementById('btn-restart');

    /* ========================================================================
       3. GAME STATE
       ======================================================================== */
    // The snake body is an array of segments.
    // Index 0 is always the snake's head!
    let snake = [
        { x: 10, y: 10 }, // Head
        { x: 9, y: 10 },  // Body
        { x: 8, y: 10 }   // Tail
    ];

    // Current velocity/direction (dx: horizontal change, dy: vertical change)
    // Initially moving to the right
    let dx = 1;
    let dy = 0;

    // Next direction to apply on the next tick
    // This prevents a bug where tapping two arrow keys quickly causes the snake
    // to reverse into itself before the frame updates!
    let nextDx = 1;
    let nextDy = 0;

    // Food location on the grid
    let food = { x: 15, y: 10 };

    let score = 0;
    let highScore = parseInt(localStorage.getItem('classic_snake_highscore'), 10) || 0;
    highScoreDisplay.textContent = highScore;

    let isGameOver = false;
    let gameLoopTimeout = null;

    // Speed: milliseconds between game steps (lower = faster)
    const GAME_SPEED = 110;

    /* ========================================================================
       4. RETRO AUDIO SYNTHESIS
       ======================================================================== */
    function playBeep(freq, type = 'square', duration = 0.08) {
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
       5. SPAWNING FOOD
       ========================================================================
       Food must appear on a random grid coordinate (0 to 19) that is NOT
       currently occupied by any part of the snake's body!
    */
    function spawnFood() {
        let validPosition = false;
        while (!validPosition) {
            food.x = Math.floor(Math.random() * GRID_SIZE);
            food.y = Math.floor(Math.random() * GRID_SIZE);

            // Verify food didn't spawn inside snake body
            validPosition = !snake.some(segment => segment.x === food.x && segment.y === food.y);
        }
    }

    /* ========================================================================
       6. UPDATE LOGIC (Movement & Collisions)
       ======================================================================== */
    function update() {
        if (isGameOver) return;

        // Apply chosen direction
        dx = nextDx;
        dy = nextDy;

        // Calculate new head position
        const newHead = {
            x: snake[0].x + dx,
            y: snake[0].y + dy
        };

        // 1. Check Wall Collisions
        if (
            newHead.x < 0 || newHead.x >= GRID_SIZE ||
            newHead.y < 0 || newHead.y >= GRID_SIZE
        ) {
            triggerGameOver();
            return;
        }

        // 2. Check Self-Collision (Did the snake bite its own body?)
        for (let i = 0; i < snake.length; i++) {
            if (newHead.x === snake[i].x && newHead.y === snake[i].y) {
                triggerGameOver();
                return;
            }
        }

        // Add the new head to the beginning of the snake array
        snake.unshift(newHead);

        // 3. Check if snake ate the food!
        if (newHead.x === food.x && newHead.y === food.y) {
            score += 10;
            scoreDisplay.textContent = score;
            playBeep(600, 'sine', 0.1);

            // Spawn next food!
            spawnFood();
            // NOTICE: We do NOT call `snake.pop()`, which makes the snake grow by 1 tile!
        } else {
            // Normal move: remove the last tail segment so snake stays the same length
            snake.pop();
        }
    }

    function triggerGameOver() {
        isGameOver = true;
        playBeep(180, 'sawtooth', 0.3);

        if (score > highScore) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            localStorage.setItem('classic_snake_highscore', highScore);
        }
    }

    /* ========================================================================
       7. RENDERING (Drawing the Grid, Snake, and Food)
       ======================================================================== */
    function draw() {
        // Clear background
        ctx.fillStyle = '#041209';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // Draw Subtle Grid Lines
        ctx.strokeStyle = 'rgba(0, 255, 136, 0.05)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= CANVAS_SIZE; x += TILE_SIZE) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, CANVAS_SIZE);
            ctx.stroke();
        }
        for (let y = 0; y <= CANVAS_SIZE; y += TILE_SIZE) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(CANVAS_SIZE, y);
            ctx.stroke();
        }

        // Draw Food (Apple)
        ctx.fillStyle = '#ff0055';
        ctx.fillRect(
            food.x * TILE_SIZE + 2,
            food.y * TILE_SIZE + 2,
            TILE_SIZE - 4,
            TILE_SIZE - 4
        );

        // Draw Snake
        for (let i = 0; i < snake.length; i++) {
            const segment = snake[i];
            const isHead = (i === 0);

            // Head is bright neon cyan, body is neon green
            ctx.fillStyle = isHead ? '#00f0ff' : '#00ff88';

            ctx.fillRect(
                segment.x * TILE_SIZE + 1,
                segment.y * TILE_SIZE + 1,
                TILE_SIZE - 2,
                TILE_SIZE - 2
            );
        }

        // Draw Game Over Screen
        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillRect(0, CANVAS_SIZE / 2 - 50, CANVAS_SIZE, 100);

            ctx.fillStyle = '#ff0055';
            ctx.font = '16px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('GAME OVER!', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 10);

            ctx.fillStyle = '#ffe600';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('CLICK RESET TO PLAY AGAIN', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 20);
        }
    }

    /* ========================================================================
       8. GAME LOOP TICK
       ======================================================================== */
    function tick() {
        update();
        draw();
        if (!isGameOver) {
            gameLoopTimeout = setTimeout(tick, GAME_SPEED);
        }
    }

    function resetGame() {
        if (gameLoopTimeout) clearTimeout(gameLoopTimeout);

        snake = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];
        dx = 1;
        dy = 0;
        nextDx = 1;
        nextDy = 0;
        score = 0;
        scoreDisplay.textContent = score;
        isGameOver = false;

        spawnFood();
        tick();
    }

    /* ========================================================================
       9. INPUT CONTROLS (Direction Changes)
       ======================================================================== */
    function changeDirection(newDx, newDy) {
        // Prevent 180-degree reversal (can't go Left if already moving Right!)
        if (newDx !== 0 && dx === -newDx) return;
        if (newDy !== 0 && dy === -newDy) return;

        nextDx = newDx;
        nextDy = newDy;
    }

    // Keyboard listener
    window.addEventListener('keydown', e => {
        switch (e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                changeDirection(0, -1);
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                changeDirection(0, 1);
                break;
            case 'ArrowLeft':
            case 'a':
            case 'A':
                changeDirection(-1, 0);
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                changeDirection(1, 0);
                break;
        }
    });

    // Touch D-Pad Listeners
    document.getElementById('dpad-up').addEventListener('click', () => changeDirection(0, -1));
    document.getElementById('dpad-down').addEventListener('click', () => changeDirection(0, 1));
    document.getElementById('dpad-left').addEventListener('click', () => changeDirection(-1, 0));
    document.getElementById('dpad-right').addEventListener('click', () => changeDirection(1, 0));

    btnRestart.addEventListener('click', resetGame);

    // Initial Start
    resetGame();

})();

