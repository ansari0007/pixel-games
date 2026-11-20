/**
 * ============================================================================
 * GAME 28: RETRO PONG (Classic 1972 Arcade — Beginner-Friendly Edition)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How HTML5 Canvas works: clearing the screen, drawing rectangles & text.
 * 2. How the Game Loop works using `requestAnimationFrame`.
 * 3. How 2D movement physics work using X and Y velocity (`x += vx`, `y += vy`).
 * 4. How bounding box collision detection works to bounce the ball off paddles.
 * 5. How to create an automated computer opponent AI that tracks the ball.
 * 6. How to map mouse, touch, and keyboard events into game coordinates.
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS SETUP & CONSTANTS
       ======================================================================== */
    const canvas = document.getElementById('pong-canvas');
    const ctx = canvas.getContext('2d');

    // Virtual resolution of the game arena
    const WIDTH = 640;
    const HEIGHT = 400;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const WINNING_SCORE = 5;

    /* ========================================================================
       2. GAME OBJECTS (State)
       ======================================================================== */

    // Left Paddle: Controlled by the Human Player
    const player = {
        x: 20,
        y: HEIGHT / 2 - 40,
        width: 12,
        height: 80,
        speed: 7,
        score: 0,
        color: '#00f0ff' // Neon Cyan
    };

    // Right Paddle: Controlled by the Computer AI
    const computer = {
        x: WIDTH - 32,
        y: HEIGHT / 2 - 40,
        width: 12,
        height: 80,
        speed: 4.8,     // Slower than player so the game is fair and winnable!
        score: 0,
        color: '#ff007f' // Neon Magenta
    };

    // The Bouncing Ball
    const ball = {
        x: WIDTH / 2,
        y: HEIGHT / 2,
        size: 10,
        vx: 5,           // Horizontal speed (pixels per frame)
        vy: 3,           // Vertical speed (pixels per frame)
        speed: 6,        // Base speed
        color: '#ffe600' // Neon Yellow
    };

    let isGameOver = false;
    let winner = '';

    /* ========================================================================
       3. RETRO AUDIO SYNTHESIS
       ======================================================================== */
    function playBeep(freq, duration = 0.06) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const audioCtx = new AudioContext();
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = 'square';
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
       4. RESET FUNCTIONS
       ======================================================================== */

    /**
     * Resets the ball to the center of the court after a point is scored.
     * @param {number} direction - 1 to serve right towards computer, -1 to serve left towards player
     */
    function resetBall(direction = 1) {
        ball.x = WIDTH / 2;
        ball.y = HEIGHT / 2;
        ball.speed = 6;
        ball.vx = ball.speed * direction;
        // Randomize vertical launch angle slightly
        ball.vy = (Math.random() * 4 - 2);
    }

    /**
     * Restarts the entire match from 0-0.
     */
    function restartMatch() {
        player.score = 0;
        computer.score = 0;
        player.y = HEIGHT / 2 - player.height / 2;
        computer.y = HEIGHT / 2 - computer.height / 2;
        isGameOver = false;
        winner = '';
        resetBall(1);
    }

    /* ========================================================================
       5. USER INPUT HANDLING (Mouse, Touch, Keyboard)
       ======================================================================== */

    // Track keyboard keys
    const keys = {};
    window.addEventListener('keydown', e => { keys[e.key] = true; });
    window.addEventListener('keyup', e => { keys[e.key] = false; });

    // Handle mouse movement directly over canvas
    canvas.addEventListener('mousemove', e => {
        const rect = canvas.getBoundingClientRect();
        // Scale factor between CSS display size and internal canvas coordinate size
        const scaleY = HEIGHT / rect.height;
        const mouseY = (e.clientY - rect.top) * scaleY;
        // Center the player paddle vertically around the mouse cursor
        player.y = mouseY - player.height / 2;
    });

    // Handle mobile touch drag
    canvas.addEventListener('touchmove', e => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const scaleY = HEIGHT / rect.height;
        const touchY = (e.touches[0].clientY - rect.top) * scaleY;
        player.y = touchY - player.height / 2;
    }, { passive: false });

    /* ========================================================================
       6. UPDATE LOGIC (Physics, AI, and Collisions)
       ======================================================================== */
    function update() {
        if (isGameOver) return;

        // 1. Keyboard Controls for Player Paddle
        if (keys['ArrowUp'] || keys['w'] || keys['W']) {
            player.y -= player.speed;
        }
        if (keys['ArrowDown'] || keys['s'] || keys['S']) {
            player.y += player.speed;
        }

        // Clamp player paddle inside the screen boundaries
        if (player.y < 0) player.y = 0;
        if (player.y + player.height > HEIGHT) player.y = HEIGHT - player.height;

        // 2. Computer AI Logic:
        // The computer paddle tries to match its center Y with the ball's Y!
        const computerCenter = computer.y + computer.height / 2;
        if (computerCenter < ball.y - 12) {
            computer.y += computer.speed;
        } else if (computerCenter > ball.y + 12) {
            computer.y -= computer.speed;
        }

        // Clamp computer paddle inside screen boundaries
        if (computer.y < 0) computer.y = 0;
        if (computer.y + computer.height > HEIGHT) computer.y = HEIGHT - computer.height;

        // 3. Move the Ball
        ball.x += ball.vx;
        ball.y += ball.vy;

        // 4. Ball Collision with Top and Bottom Walls
        if (ball.y <= 0) {
            ball.y = 0;
            ball.vy = -ball.vy; // Invert vertical direction
            playBeep(330);
        } else if (ball.y + ball.size >= HEIGHT) {
            ball.y = HEIGHT - ball.size;
            ball.vy = -ball.vy; // Invert vertical direction
            playBeep(330);
        }

        // 5. Ball Collision with Left Paddle (Player)
        if (
            ball.x <= player.x + player.width &&
            ball.x + ball.size >= player.x &&
            ball.y + ball.size >= player.y &&
            ball.y <= player.y + player.height
        ) {
            // Ball hits player paddle!
            // Calculate where on the paddle the ball hit (-1 at top, 0 at center, +1 at bottom)
            const hitOffset = ((ball.y + ball.size / 2) - (player.y + player.height / 2)) / (player.height / 2);
            
            // Reflect horizontally and apply angle deflection
            ball.speed = Math.min(ball.speed + 0.3, 14); // Slightly accelerate ball for excitement!
            ball.vx = Math.abs(ball.speed);
            ball.vy = hitOffset * 6;
            ball.x = player.x + player.width; // Push outside paddle to avoid getting stuck
            playBeep(520);
        }

        // 6. Ball Collision with Right Paddle (Computer)
        if (
            ball.x + ball.size >= computer.x &&
            ball.x <= computer.x + computer.width &&
            ball.y + ball.size >= computer.y &&
            ball.y <= computer.y + computer.height
        ) {
            // Ball hits computer paddle!
            const hitOffset = ((ball.y + ball.size / 2) - (computer.y + computer.height / 2)) / (computer.height / 2);
            ball.speed = Math.min(ball.speed + 0.3, 14);
            ball.vx = -Math.abs(ball.speed);
            ball.vy = hitOffset * 6;
            ball.x = computer.x - ball.size; // Push outside paddle
            playBeep(440);
        }

        // 7. Scoring Points:
        // Case A: Ball goes past left wall (Computer scores!)
        if (ball.x + ball.size < 0) {
            computer.score++;
            playBeep(200, 0.2);
            if (computer.score >= WINNING_SCORE) {
                isGameOver = true;
                winner = 'COMPUTER WINS!';
            } else {
                resetBall(1);
            }
        }
        // Case B: Ball goes past right wall (Player scores!)
        else if (ball.x > WIDTH) {
            player.score++;
            playBeep(700, 0.2);
            if (player.score >= WINNING_SCORE) {
                isGameOver = true;
                winner = 'PLAYER WINS!';
            } else {
                resetBall(-1);
            }
        }
    }

    /* ========================================================================
       7. RENDERING (Drawing the court, paddles, net, and score)
       ======================================================================== */
    function draw() {
        // Clear canvas
        ctx.fillStyle = '#060212';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Draw dotted center net
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(WIDTH / 2, 0);
        ctx.lineTo(WIDTH / 2, HEIGHT);
        ctx.stroke();
        ctx.setLineDash([]); // Reset line dash

        // Draw Scores
        ctx.font = '24px "Press Start 2P", monospace';
        ctx.textAlign = 'center';

        // Player Score (Left)
        ctx.fillStyle = player.color;
        ctx.fillText(player.score, WIDTH / 4, 50);

        // Computer Score (Right)
        ctx.fillStyle = computer.color;
        ctx.fillText(computer.score, (WIDTH / 4) * 3, 50);

        // Draw Player Paddle
        ctx.fillStyle = player.color;
        ctx.fillRect(player.x, player.y, player.width, player.height);

        // Draw Computer Paddle
        ctx.fillStyle = computer.color;
        ctx.fillRect(computer.x, computer.y, computer.width, computer.height);

        // Draw Ball
        ctx.fillStyle = ball.color;
        ctx.fillRect(ball.x, ball.y, ball.size, ball.size);

        // Draw Game Over Banner if finished
        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
            ctx.fillRect(0, HEIGHT / 2 - 50, WIDTH, 100);

            ctx.fillStyle = winner.includes('PLAYER') ? '#00f0ff' : '#ff007f';
            ctx.font = '20px "Press Start 2P", monospace';
            ctx.fillText(winner, WIDTH / 2, HEIGHT / 2 - 6);

            ctx.fillStyle = '#ffe600';
            ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillText('CLICK RESET TO PLAY AGAIN', WIDTH / 2, HEIGHT / 2 + 24);
        }
    }

    /* ========================================================================
       8. MAIN GAME LOOP
       ========================================================================
       `requestAnimationFrame` asks the browser to call `gameLoop` roughly 60
       times per second, matching the monitor's refresh rate!
    */
    function gameLoop() {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }

    // Attach Reset Button listener
    document.getElementById('btn-restart').addEventListener('click', restartMatch);

    // Start loop
    restartMatch();
    requestAnimationFrame(gameLoop);

})();

