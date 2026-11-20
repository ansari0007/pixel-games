/**
 * ============================================================================
 * GAME 33: COIN CATCHER (Beginner-Friendly Falling Item Arcade)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How to spawn items falling from the top of the canvas at random X positions.
 * 2. How to move player paddle/basket smoothly with mouse, touch, or arrows.
 * 3. How to detect collisions between a basket and falling items (Circle vs Box).
 * 4. How to manage a lives system (3 Hearts) and Game Over state.
 * 5. How to increase speed over time so the game gets progressively challenging!
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS & SIZING
       ======================================================================== */
    const canvas = document.getElementById('catcher-canvas');
    const ctx = canvas.getContext('2d');

    const WIDTH = 400;
    const HEIGHT = 600;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    /* ========================================================================
       2. DOM REFERENCES
       ======================================================================== */
    const scoreDisplay = document.getElementById('score');
    const livesDisplay = document.getElementById('lives');
    const highScoreDisplay = document.getElementById('high-score');

    /* ========================================================================
       3. GAME STATE
       ======================================================================== */
    let score = 0;
    let lives = 3;
    let isGameOver = false;

    let highScore = parseInt(localStorage.getItem('coin_catcher_highscore'), 10) || 0;
    highScoreDisplay.textContent = highScore;

    // The Basket (Controlled by player)
    const basket = {
        x: WIDTH / 2 - 35,
        y: HEIGHT - 60,
        width: 70,
        height: 20,
        speed: 8
    };

    // Array of active falling items
    // Each item is: { x, y, radius, speed, type: 'coin' | 'bomb' }
    let items = [];
    let spawnTimer = 0;
    let baseFallingSpeed = 3.2;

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
       5. INPUT HANDLING (Keyboard, Mouse, Touch)
       ======================================================================== */
    const keys = {};
    window.addEventListener('keydown', e => {
        keys[e.key] = true;
        if (isGameOver && (e.key === ' ' || e.key === 'Enter')) {
            restartGame();
        }
    });
    window.addEventListener('keyup', e => { keys[e.key] = false; });

    // Mouse movement
    canvas.addEventListener('mousemove', e => {
        if (isGameOver) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = WIDTH / rect.width;
        const mouseX = (e.clientX - rect.left) * scaleX;
        basket.x = mouseX - basket.width / 2;
    });

    // Touch slide movement
    canvas.addEventListener('touchmove', e => {
        if (isGameOver) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const scaleX = WIDTH / rect.width;
        const touchX = (e.touches[0].clientX - rect.left) * scaleX;
        basket.x = touchX - basket.width / 2;
    }, { passive: false });

    canvas.addEventListener('click', () => {
        if (isGameOver) restartGame();
    });

    /* ========================================================================
       6. UPDATE LOGIC (Movement, Spawning, & Catching)
       ======================================================================== */
    function update() {
        if (isGameOver) return;

        // 1. Move basket with Arrow keys or A/D
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
            basket.x -= basket.speed;
        }
        if (keys['ArrowRight'] || keys['d'] || keys['D']) {
            basket.x += basket.speed;
        }

        // Clamp basket inside screen borders
        if (basket.x < 10) basket.x = 10;
        if (basket.x + basket.width > WIDTH - 10) basket.x = WIDTH - 10 - basket.width;

        // 2. Spawn new items from top (Every 40 frames ~ 0.65s)
        spawnTimer++;
        if (spawnTimer >= 40) {
            spawnTimer = 0;

            // 75% chance to spawn a Coin, 25% chance to spawn a Bomb!
            const isBomb = Math.random() < 0.25;

            items.push({
                x: Math.floor(Math.random() * (WIDTH - 60)) + 30,
                y: -15,
                radius: 12,
                speed: baseFallingSpeed + Math.random() * 1.5,
                type: isBomb ? 'bomb' : 'coin'
            });
        }

        // Gradually ramp up speed as score increases!
        baseFallingSpeed = 3.2 + Math.min(score * 0.015, 6);

        // 3. Update falling items
        for (let i = items.length - 1; i >= 0; i--) {
            const item = items[i];
            item.y += item.speed;

            // Collision Detection: Did the item hit the basket?
            if (
                item.y + item.radius >= basket.y &&
                item.y - item.radius <= basket.y + basket.height &&
                item.x + item.radius >= basket.x &&
                item.x - item.radius <= basket.x + basket.width
            ) {
                // Item caught!
                if (item.type === 'coin') {
                    score += 10;
                    scoreDisplay.textContent = score;
                    playBeep(880, 'sine', 0.1); // High coin ding
                } else if (item.type === 'bomb') {
                    lives--;
                    updateLivesDisplay();
                    playBeep(160, 'sawtooth', 0.25); // Explosion buzz

                    if (lives <= 0) {
                        triggerGameOver();
                    }
                }

                // Remove caught item
                items.splice(i, 1);
                continue;
            }

            // Remove items that fell off the bottom of the screen
            if (item.y - item.radius > HEIGHT) {
                // If a player misses a coin, no penalty (just lost opportunity!)
                items.splice(i, 1);
            }
        }
    }

    function updateLivesDisplay() {
        let hearts = '';
        for (let i = 0; i < lives; i++) hearts += '❤️';
        livesDisplay.textContent = hearts || '💀';
    }

    function triggerGameOver() {
        isGameOver = true;
        playBeep(120, 'sawtooth', 0.4);

        if (score > highScore) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            localStorage.setItem('coin_catcher_highscore', highScore);
        }
    }

    function restartGame() {
        score = 0;
        lives = 3;
        items = [];
        spawnTimer = 0;
        baseFallingSpeed = 3.2;
        isGameOver = false;

        scoreDisplay.textContent = score;
        updateLivesDisplay();
    }

    /* ========================================================================
       7. RENDERING (Drawing Basket, Coins, and Bombs)
       ======================================================================== */
    function draw() {
        // Clear background
        ctx.fillStyle = '#080216';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Draw Player Basket (Glowing Cyan Box with Lip)
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(basket.x, basket.y, basket.width, basket.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(basket.x + 4, basket.y + 2, basket.width - 8, 4);

        // Draw Falling Items
        for (const item of items) {
            if (item.type === 'coin') {
                // Golden Coin
                ctx.beginPath();
                ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
                ctx.fillStyle = '#ffe600';
                ctx.fill();
                ctx.strokeStyle = '#ff9900';
                ctx.lineWidth = 2.5;
                ctx.stroke();

                // Inner $ sign
                ctx.font = '10px "Press Start 2P", monospace';
                ctx.fillStyle = '#7a4f00';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('$', item.x, item.y);
            } else if (item.type === 'bomb') {
                // Red/Black Bomb
                ctx.beginPath();
                ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
                ctx.fillStyle = '#ff0055';
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.font = '10px "Press Start 2P", monospace';
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('💣', item.x, item.y);
            }
        }

        // Draw Game Over Overlay
        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillRect(0, HEIGHT / 2 - 70, WIDTH, 140);

            ctx.fillStyle = '#ff0055';
            ctx.font = '16px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('GAME OVER!', WIDTH / 2, HEIGHT / 2 - 20);

            ctx.fillStyle = '#ffe600';
            ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillText(`SCORE: ${score}`, WIDTH / 2, HEIGHT / 2 + 10);

            ctx.fillStyle = '#00f0ff';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('CLICK / TAP TO RESTART', WIDTH / 2, HEIGHT / 2 + 38);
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

