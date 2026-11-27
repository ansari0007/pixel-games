/**
 * ============================================================================
 * GAME 30: CLASSIC SNAKE (Golden Berries, Warp Walls & Speed Tiers)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Solid Walls vs Wrap Portal Mode: Modulo wrapping (`(x + GRID) % GRID`).
 * 2. Timed Golden Bonus Berry (`+50`): Spawns every few apples and fades if missed!
 * 3. Speed Progression: Game subtly speeds up as you eat more apples.
 * 4. Munch Particle Bursts & Floating `+10` / `+50 GOLD!` popups.
 * ============================================================================
 */
(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS & GRID CONFIG
       ======================================================================== */
    const canvas = document.getElementById('snake-canvas');
    const ctx = canvas.getContext('2d');
    const CANVAS_SIZE = 400;
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;

    const GRID_SIZE = 20;
    const TILE_SIZE = CANVAS_SIZE / GRID_SIZE;

    /* ========================================================================
       2. DOM REFERENCES & GAME STATE
       ======================================================================== */
    const scoreDisplay = document.getElementById('score');
    const highScoreDisplay = document.getElementById('high-score');
    const btnRestart = document.getElementById('btn-restart');
    const btnMode = document.getElementById('btn-mode');
    const btnSound = document.getElementById('btn-sound');

    let snake = [];
    let dx = 1, dy = 0, nextDx = 1, nextDy = 0;
    let food = { x: 15, y: 10 };
    let bonusBerry = null; // { x, y, timer: 45 } — Timed Golden Star Berry!
    let applesEaten = 0;

    let wrapWalls = false; // false = solid walls, true = portal edges!
    let soundEnabled = true;

    let score = 0;
    let highScore = parseInt(localStorage.getItem('classic_snake_highscore'), 10) || 0;
    highScoreDisplay.textContent = highScore;

    let particles = [];
    let popups = [];

    let isGameOver = false;
    let gameLoopTimeout = null;

    /* ========================================================================
       3. AUDIO SYNTHESIS
       ======================================================================== */
    let audioCtx = null;
    function playBeep(freq, type = 'square', duration = 0.08) {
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

    function spawnParticles(gx, gy, color, count = 10) {
        const cx = gx * TILE_SIZE + TILE_SIZE / 2;
        const cy = gy * TILE_SIZE + TILE_SIZE / 2;
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1 + Math.random() * 4;
            particles.push({ x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color, size: 3 });
        }
    }

    function findFreeCell() {
        while (true) {
            const x = Math.floor(Math.random() * GRID_SIZE);
            const y = Math.floor(Math.random() * GRID_SIZE);
            const occupied = snake.some(s => s.x === x && s.y === y) ||
                (food.x === x && food.y === y);
            if (!occupied) return { x, y };
        }
    }

    function spawnFood() {
        food = findFreeCell();
    }

    /* ========================================================================
       4. UPDATE TICK
       ======================================================================== */
    function update() {
        if (isGameOver) return;

        dx = nextDx;
        dy = nextDy;

        let nx = snake[0].x + dx;
        let ny = snake[0].y + dy;

        if (wrapWalls) {
            // Portal edge wrapping using modulo arithmetic!
            nx = (nx + GRID_SIZE) % GRID_SIZE;
            ny = (ny + GRID_SIZE) % GRID_SIZE;
        } else if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) {
            triggerGameOver();
            return;
        }

        const newHead = { x: nx, y: ny };

        for (let i = 0; i < snake.length; i++) {
            if (newHead.x === snake[i].x && newHead.y === snake[i].y) {
                triggerGameOver();
                return;
            }
        }

        snake.unshift(newHead);

        // Ate Regular Apple (+10)
        if (newHead.x === food.x && newHead.y === food.y) {
            applesEaten++;
            score += 10;
            scoreDisplay.textContent = score;
            playBeep(620 + Math.min(applesEaten * 15, 300), 'sine', 0.09);
            spawnParticles(food.x, food.y, '#ff0055', 10);
            popups.push({ x: food.x * TILE_SIZE, y: food.y * TILE_SIZE, text: '+10', color: '#00ff88', life: 1 });
            spawnFood();

            // Every 5th apple spawns a rare Golden Bonus Berry!
            if (applesEaten % 5 === 0 && !bonusBerry) {
                const pos = findFreeCell();
                bonusBerry = { x: pos.x, y: pos.y, timer: 42 };
            }
        } else if (bonusBerry && newHead.x === bonusBerry.x && newHead.y === bonusBerry.y) {
            // Ate Timed Golden Berry (+50!)
            score += 50;
            scoreDisplay.textContent = score;
            playBeep(987.77, 'triangle', 0.16);
            spawnParticles(bonusBerry.x, bonusBerry.y, '#ffe600', 18);
            popups.push({ x: bonusBerry.x * TILE_SIZE, y: bonusBerry.y * TILE_SIZE, text: '+50 GOLD!', color: '#ffe600', life: 1.2 });
            if (window.ArcadeCore) window.ArcadeCore.recordCombo(5);
            bonusBerry = null;
        } else {
            snake.pop();
        }

        // Countdown Golden Berry expiration
        if (bonusBerry) {
            bonusBerry.timer--;
            if (bonusBerry.timer <= 0) bonusBerry = null;
        }
    }

    function triggerGameOver() {
        isGameOver = true;
        playBeep(170, 'sawtooth', 0.3);

        if (score > highScore) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            localStorage.setItem('classic_snake_highscore', String(highScore));
        }
        if (window.ArcadeCore) window.ArcadeCore.recordRound(score >= 50, Math.min(35, 8 + Math.floor(score / 10)));
    }

    /* ========================================================================
       5. RENDERING
       ======================================================================== */
    function draw() {
        ctx.fillStyle = '#041209';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // Grid
        ctx.strokeStyle = 'rgba(0, 255, 136, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= CANVAS_SIZE; i += TILE_SIZE) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_SIZE); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(CANVAS_SIZE, i); ctx.stroke();
        }

        // Apple
        ctx.fillStyle = '#ff0055';
        ctx.fillRect(food.x * TILE_SIZE + 2, food.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);

        // Timed Golden Bonus Berry
        if (bonusBerry) {
            ctx.fillStyle = (bonusBerry.timer % 4 < 2) ? '#ffe600' : '#ffaa00';
            ctx.fillRect(bonusBerry.x * TILE_SIZE + 1, bonusBerry.y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        }

        // Snake
        for (let i = 0; i < snake.length; i++) {
            const s = snake[i];
            ctx.fillStyle = i === 0 ? '#00f0ff' : '#00ff88';
            ctx.fillRect(s.x * TILE_SIZE + 1, s.y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        }

        // Particles & Popups
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.08;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size);
            if (p.life <= 0) particles.splice(i, 1);
        }
        ctx.globalAlpha = 1;

        ctx.font = '9px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y -= 1.8; pop.life -= 0.06;
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x + 10, pop.y);
            if (pop.life <= 0) popups.splice(i, 1);
        }
        ctx.globalAlpha = 1;

        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
            ctx.fillRect(20, CANVAS_SIZE / 2 - 64, CANVAS_SIZE - 40, 128);
            ctx.strokeStyle = '#ff0055'; ctx.lineWidth = 3;
            ctx.strokeRect(20, CANVAS_SIZE / 2 - 64, CANVAS_SIZE - 40, 128);

            ctx.fillStyle = '#ff0055'; ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('GAME OVER!', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 22);
            ctx.fillStyle = '#ffffff'; ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillText(`SCORE: ${score}  |  BEST: ${highScore}`, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 8);
            ctx.fillStyle = '#ffe600'; ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('CLICK / PRESS SPACE TO REPLAY', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 38);
        }
    }

    function tick() {
        update();
        draw();
        if (!isGameOver) {
            // Game subtly speeds up from 115ms down to 68ms as you eat apples!
            const currentSpeed = Math.max(68, 115 - Math.floor(applesEaten / 3) * 5);
            gameLoopTimeout = setTimeout(tick, currentSpeed);
        }
    }

    function resetGame() {
        if (gameLoopTimeout) clearTimeout(gameLoopTimeout);
        snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
        dx = 1; dy = 0; nextDx = 1; nextDy = 0;
        applesEaten = 0; bonusBerry = null;
        score = 0; scoreDisplay.textContent = 0;
        particles = []; popups = [];
        isGameOver = false;
        spawnFood();
        tick();
    }

    function changeDirection(newDx, newDy) {
        if (newDx !== 0 && dx === -newDx) return;
        if (newDy !== 0 && dy === -newDy) return;
        nextDx = newDx; nextDy = newDy;
    }

    window.addEventListener('keydown', e => {
        if (isGameOver && (e.key === ' ' || e.key === 'Enter')) { resetGame(); return; }
        switch (e.key) {
            case 'ArrowUp': case 'w': case 'W': changeDirection(0, -1); break;
            case 'ArrowDown': case 's': case 'S': changeDirection(0, 1); break;
            case 'ArrowLeft': case 'a': case 'A': changeDirection(-1, 0); break;
            case 'ArrowRight': case 'd': case 'D': changeDirection(1, 0); break;
        }
    });

    canvas.addEventListener('click', () => { if (isGameOver) resetGame(); });
    document.getElementById('dpad-up').addEventListener('click', () => changeDirection(0, -1));
    document.getElementById('dpad-down').addEventListener('click', () => changeDirection(0, 1));
    document.getElementById('dpad-left').addEventListener('click', () => changeDirection(-1, 0));
    document.getElementById('dpad-right').addEventListener('click', () => changeDirection(1, 0));

    btnRestart.addEventListener('click', resetGame);
    btnMode.addEventListener('click', () => {
        wrapWalls = !wrapWalls;
        btnMode.textContent = wrapWalls ? '🌀 WRAP' : '🧱 WALLS';
        resetGame();
    });
    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });

    resetGame();
})();
