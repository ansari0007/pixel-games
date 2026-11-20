/**
 * ============================================================================
 * GAME 29: PIXEL FLAP (Beginner-Friendly Flappy Bird Clone)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How gravity and velocity simulate realistic jumping physics!
 * 2. How to spawn obstacles dynamically with random heights.
 * 3. How to detect rectangle collisions (AABB - Axis Aligned Bounding Box).
 * 4. How to manage game states: 'START', 'PLAYING', 'GAMEOVER'.
 * 5. How to draw retro pixel art using canvas fillRect.
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS & SIZING
       ======================================================================== */
    const canvas = document.getElementById('flap-canvas');
    const ctx = canvas.getContext('2d');

    const WIDTH = 400;
    const HEIGHT = 600;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    /* ========================================================================
       2. GAME CONSTANTS & STATE
       ======================================================================== */
    // States: 'START' (waiting for first tap), 'PLAYING', 'GAMEOVER'
    let gameState = 'START';

    let score = 0;
    let highScore = parseInt(localStorage.getItem('pixel_flap_highscore'), 10) || 0;

    // Ground floor height
    const GROUND_Y = HEIGHT - 50;

    // The Bird Player Object
    const bird = {
        x: 80,
        y: HEIGHT / 2 - 20,
        width: 28,
        height: 22,
        velocity: 0,     // Current vertical falling/rising speed
        gravity: 0.38,   // Downward pull added every frame
        jumpStrength: -7.5 // Instant upward burst when jumping
    };

    // Pipe Obstacles Array
    // Each pipe element in the array has: { x, topHeight, bottomY, passed: false }
    let pipes = [];
    const PIPE_WIDTH = 52;
    const PIPE_GAP = 145;    // Vertical opening between top and bottom pipe
    const PIPE_SPEED = 2.4;  // Speed at which pipes scroll left
    let spawnTimer = 0;      // Counter to know when to spawn the next pipe

    /* ========================================================================
       3. RETRO AUDIO SYNTHESIS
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
       4. JUMP & RESET LOGIC
       ======================================================================== */

    /**
     * Called whenever the player clicks, taps, or presses the Spacebar.
     */
    function flap() {
        if (gameState === 'START') {
            // Start the game on first tap!
            gameState = 'PLAYING';
            bird.velocity = bird.jumpStrength;
            playBeep(440, 'triangle');
        } else if (gameState === 'PLAYING') {
            // Apply upward velocity to make the bird jump!
            bird.velocity = bird.jumpStrength;
            playBeep(440, 'triangle');
        } else if (gameState === 'GAMEOVER') {
            // Restart game from beginning
            resetGame();
        }
    }

    function resetGame() {
        gameState = 'START';
        score = 0;
        bird.y = HEIGHT / 2 - 20;
        bird.velocity = 0;
        pipes = [];
        spawnTimer = 0;
    }

    /* ========================================================================
       5. INPUT LISTENERS
       ======================================================================== */
    window.addEventListener('keydown', e => {
        if (e.code === 'Space' || e.key === 'ArrowUp') {
            e.preventDefault();
            flap();
        }
    });

    canvas.addEventListener('mousedown', flap);
    canvas.addEventListener('touchstart', e => {
        e.preventDefault();
        flap();
    }, { passive: false });

    /* ========================================================================
       6. UPDATE (Physics & Collisions)
       ======================================================================== */
    function update() {
        if (gameState !== 'PLAYING') return;

        // 1. Apply Gravity: Increases the downward velocity each frame
        bird.velocity += bird.gravity;
        bird.y += bird.velocity;

        // 2. Ceiling and Ground Collision
        if (bird.y <= 0) {
            bird.y = 0;
            bird.velocity = 0;
        }

        if (bird.y + bird.height >= GROUND_Y) {
            // Hit the ground -> Game Over!
            bird.y = GROUND_Y - bird.height;
            triggerGameOver();
            return;
        }

        // 3. Spawning New Pipes (Every 110 frames ~ 1.8 seconds)
        spawnTimer++;
        if (spawnTimer >= 110) {
            spawnTimer = 0;

            // Choose random height for top pipe between 60px and 280px
            const topHeight = Math.floor(Math.random() * 220) + 60;
            const bottomY = topHeight + PIPE_GAP;

            pipes.push({
                x: WIDTH,
                topHeight: topHeight,
                bottomY: bottomY,
                passed: false
            });
        }

        // 4. Update and Check Pipe Collisions
        for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i];
            p.x -= PIPE_SPEED;

            // Check if player cleared the pipe to earn +1 point
            if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
                p.passed = true;
                score++;
                playBeep(660, 'sine', 0.1);
            }

            // AABB Collision Detection with Top Pipe
            // Bird rectangle vs Top Pipe rectangle [x: p.x, y: 0, w: PIPE_WIDTH, h: p.topHeight]
            if (
                bird.x + bird.width > p.x &&
                bird.x < p.x + PIPE_WIDTH &&
                bird.y < p.topHeight
            ) {
                triggerGameOver();
                return;
            }

            // AABB Collision Detection with Bottom Pipe
            // Bird rectangle vs Bottom Pipe rectangle [x: p.x, y: p.bottomY, w: PIPE_WIDTH, h: GROUND_Y - p.bottomY]
            if (
                bird.x + bird.width > p.x &&
                bird.x < p.x + PIPE_WIDTH &&
                bird.y + bird.height > p.bottomY
            ) {
                triggerGameOver();
                return;
            }

            // Remove pipes that scrolled off the left edge of the screen
            if (p.x + PIPE_WIDTH < 0) {
                pipes.splice(i, 1);
            }
        }
    }

    function triggerGameOver() {
        gameState = 'GAMEOVER';
        playBeep(180, 'sawtooth', 0.25);

        if (score > highScore) {
            highScore = score;
            localStorage.setItem('pixel_flap_highscore', highScore);
        }
    }

    /* ========================================================================
       7. RENDERING (Drawing the Scene)
       ======================================================================== */
    function draw() {
        // Sky Background
        ctx.fillStyle = '#0e0422';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Draw Pipes
        ctx.fillStyle = '#00ff88'; // Neon green pipes
        ctx.strokeStyle = '#044220';
        ctx.lineWidth = 3;

        for (const p of pipes) {
            // Top Pipe
            ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topHeight);
            ctx.strokeRect(p.x, 0, PIPE_WIDTH, p.topHeight);
            // Top Pipe Cap rim
            ctx.fillRect(p.x - 4, p.topHeight - 16, PIPE_WIDTH + 8, 16);
            ctx.strokeRect(p.x - 4, p.topHeight - 16, PIPE_WIDTH + 8, 16);

            // Bottom Pipe
            const bottomHeight = GROUND_Y - p.bottomY;
            ctx.fillRect(p.x, p.bottomY, PIPE_WIDTH, bottomHeight);
            ctx.strokeRect(p.x, p.bottomY, PIPE_WIDTH, bottomHeight);
            // Bottom Pipe Cap rim
            ctx.fillRect(p.x - 4, p.bottomY, PIPE_WIDTH + 8, 16);
            ctx.strokeRect(p.x - 4, p.bottomY, PIPE_WIDTH + 8, 16);
        }

        // Draw Ground
        ctx.fillStyle = '#220b42';
        ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(0, GROUND_Y, WIDTH, 4); // Neon divider line

        // Draw Bird (Pixel Art Yellow Bird)
        ctx.save();
        ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
        // Tilt bird based on velocity: upward tilt when rising, downward tilt when falling!
        const angle = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (bird.velocity * 0.08)));
        ctx.rotate(angle);

        // Bird Body
        ctx.fillStyle = '#ffe600';
        ctx.fillRect(-bird.width / 2, -bird.height / 2, bird.width, bird.height);

        // Wing
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(-bird.width / 2 + 4, -2, 10, 8);

        // Eye
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, -bird.height / 2 + 3, 6, 6);
        ctx.fillStyle = '#000000';
        ctx.fillRect(5, -bird.height / 2 + 4, 3, 3);

        // Beak
        ctx.fillStyle = '#ff5500';
        ctx.fillRect(bird.width / 2 - 2, 0, 8, 7);

        ctx.restore();

        // Draw Score HUD
        ctx.font = '20px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f0ff';
        ctx.fillText(score, WIDTH / 2, 60);
        ctx.shadowBlur = 0;

        // Overlay Messages
        if (gameState === 'START') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(0, HEIGHT / 2 - 40, WIDTH, 80);
            ctx.fillStyle = '#ffe600';
            ctx.font = '12px "Press Start 2P", monospace';
            ctx.fillText('TAP OR SPACE TO FLY!', WIDTH / 2, HEIGHT / 2 + 5);
        } else if (gameState === 'GAMEOVER') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillRect(0, HEIGHT / 2 - 80, WIDTH, 160);

            ctx.fillStyle = '#ff007f';
            ctx.font = '18px "Press Start 2P", monospace';
            ctx.fillText('GAME OVER', WIDTH / 2, HEIGHT / 2 - 30);

            ctx.fillStyle = '#ffe600';
            ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillText(`SCORE: ${score}`, WIDTH / 2, HEIGHT / 2);
            ctx.fillText(`BEST: ${highScore}`, WIDTH / 2, HEIGHT / 2 + 22);

            ctx.fillStyle = '#00f0ff';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('CLICK / TAP TO RETRY', WIDTH / 2, HEIGHT / 2 + 50);
        }
    }

    /* ========================================================================
       8. MAIN GAME LOOP
       ======================================================================== */
    function loop() {
        update();
        draw();
        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);

})();

