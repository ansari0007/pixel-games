/**
 * ============================================================================
 * GAME 29: PIXEL FLAP (Starfield, Coins, Particles & Medal Ranks Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Physics Loop: `velocity += gravity`, `bird.y += velocity`, instant `jumpStrength`.
 * 2. Collectible Bonus Coins (`🪙`): Spawned centered inside pipe openings for +5 bonus!
 * 3. Sparkle & Flap Particles + Floating Score Popups (`+1`, `+5 COIN!`).
 * 4. Medal Progression Tiers (`🥉 BRONZE`, `🥈 SILVER`, `🥇 GOLD`, `💎 DIAMOND`).
 * 5. Persistent High Score via `localStorage` + `ArcadeCore` reward integration.
 * ============================================================================
 */
(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS & GAME STATE
       ======================================================================== */
    const canvas = document.getElementById('flap-canvas');
    const ctx = canvas.getContext('2d');
    const WIDTH = 400;
    const HEIGHT = 600;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let gameState = 'START'; // 'START' | 'PLAYING' | 'GAMEOVER'
    let soundEnabled = true;

    let score = 0;
    let highScore = parseInt(localStorage.getItem('pixel_flap_highscore'), 10) || 0;
    const GROUND_Y = HEIGHT - 50;

    // Background parallax starfield
    const stars = Array.from({ length: 28 }, () => ({
        x: Math.random() * WIDTH,
        y: Math.random() * (GROUND_Y - 20),
        size: Math.random() < 0.3 ? 3 : 2,
        spd: 0.3 + Math.random() * 0.5
    }));

    const bird = { x: 85, y: HEIGHT / 2 - 20, width: 28, height: 22, velocity: 0, gravity: 0.37, jumpStrength: -7.2 };

    let pipes = [];
    let coins = [];     // Collectible bonus coins inside pipe gaps!
    let particles = [];
    let popups = [];

    const PIPE_WIDTH = 52;
    const PIPE_GAP = 148;
    const PIPE_SPEED = 2.5;
    let spawnTimer = 0;

    /* ========================================================================
       2. AUDIO SYNTHESIZER
       ======================================================================== */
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

    function spawnBurst(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1 + Math.random() * 3.5;
            particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color, size: 3 });
        }
    }

    /* ========================================================================
       3. JUMP & RESET ACTIONS
       ======================================================================== */
    function flap() {
        if (gameState === 'START') {
            gameState = 'PLAYING';
            bird.velocity = bird.jumpStrength;
            playBeep(460, 'triangle');
            spawnBurst(bird.x, bird.y + bird.height / 2, '#ffe600', 5);
        } else if (gameState === 'PLAYING') {
            bird.velocity = bird.jumpStrength;
            playBeep(460, 'triangle');
            spawnBurst(bird.x, bird.y + bird.height / 2, '#00f0ff', 4);
        } else if (gameState === 'GAMEOVER') {
            resetGame();
        }
    }

    function resetGame() {
        gameState = 'START';
        score = 0;
        bird.y = HEIGHT / 2 - 20;
        bird.velocity = 0;
        pipes = [];
        coins = [];
        particles = [];
        popups = [];
        spawnTimer = 0;
    }

    /* ========================================================================
       4. INPUT LISTENERS
       ======================================================================== */
    window.addEventListener('keydown', e => {
        if (e.code === 'Space' || e.key === 'ArrowUp') {
            e.preventDefault();
            flap();
        }
    });
    canvas.addEventListener('mousedown', flap);
    canvas.addEventListener('touchstart', e => { e.preventDefault(); flap(); }, { passive: false });
    document.getElementById('btn-sound').addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        document.getElementById('btn-sound').textContent = soundEnabled ? '🔊 SOUND' : '🔇 MUTED';
    });

    /* ========================================================================
       5. UPDATE LOOP (Physics, Coins, Obstacles)
       ======================================================================== */
    function update() {
        // Parallax stars always scroll
        for (const s of stars) {
            s.x -= s.spd;
            if (s.x < 0) s.x = WIDTH;
        }

        // Particles & Floating popups update
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.04;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y -= 1.2; pop.life -= 0.025;
            if (pop.life <= 0) popups.splice(i, 1);
        }

        if (gameState !== 'PLAYING') return;

        bird.velocity += bird.gravity;
        bird.y += bird.velocity;

        if (bird.y < 0) { bird.y = 0; bird.velocity = 0; }
        if (bird.y + bird.height >= GROUND_Y) {
            bird.y = GROUND_Y - bird.height;
            triggerGameOver();
            return;
        }

        // Spawn Pipes + 65% chance of spawning a bonus Coin inside the gap!
        spawnTimer++;
        if (spawnTimer >= 106) {
            spawnTimer = 0;
            const topHeight = Math.floor(Math.random() * 210) + 60;
            const bottomY = topHeight + PIPE_GAP;
            pipes.push({ x: WIDTH, topHeight, bottomY, passed: false });

            if (Math.random() < 0.65) {
                coins.push({ x: WIDTH + PIPE_WIDTH / 2, y: topHeight + PIPE_GAP / 2, r: 12, bob: Math.random() * 6 });
            }
        }

        // Update Coins
        for (let i = coins.length - 1; i >= 0; i--) {
            const c = coins[i];
            c.x -= PIPE_SPEED;
            c.bob += 0.12;
            const dist = Math.hypot((bird.x + bird.width / 2) - c.x, (bird.y + bird.height / 2) - c.y);
            if (dist < c.r + 14) {
                score += 5;
                playBeep(1046.5, 'sine', 0.12);
                spawnBurst(c.x, c.y, '#ffe600', 12);
                popups.push({ x: c.x, y: c.y, text: '+5 COIN!', color: '#ffe600', life: 1 });
                coins.splice(i, 1);
                continue;
            }
            if (c.x < -20) coins.splice(i, 1);
        }

        // Update Pipes
        for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i];
            p.x -= PIPE_SPEED;

            if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
                p.passed = true;
                score++;
                playBeep(660, 'sine', 0.08);
                popups.push({ x: bird.x, y: bird.y - 10, text: '+1', color: '#00ff88', life: 1 });
            }

            if (bird.x + bird.width > p.x && bird.x < p.x + PIPE_WIDTH &&
                (bird.y < p.topHeight || bird.y + bird.height > p.bottomY)) {
                triggerGameOver();
                return;
            }

            if (p.x + PIPE_WIDTH < 0) pipes.splice(i, 1);
        }
    }

    function triggerGameOver() {
        gameState = 'GAMEOVER';
        playBeep(170, 'sawtooth', 0.28);
        spawnBurst(bird.x + bird.width / 2, bird.y + bird.height / 2, '#ff007f', 16);

        if (score > highScore) {
            highScore = score;
            localStorage.setItem('pixel_flap_highscore', String(highScore));
        }
        if (window.ArcadeCore) window.ArcadeCore.recordRound(score >= 5, Math.min(35, 8 + score));
    }

    function getMedal(s) {
        if (s >= 50) return '💎 CYBER DIAMOND';
        if (s >= 30) return '🥇 GOLD MEDAL';
        if (s >= 15) return '🥈 SILVER MEDAL';
        if (s >= 5) return '🥉 BRONZE MEDAL';
        return '⭐ KEEP FLAPPING!';
    }

    /* ========================================================================
       6. RENDERING
       ======================================================================== */
    function draw() {
        ctx.fillStyle = '#0c031f';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Stars
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        for (const s of stars) ctx.fillRect(s.x, s.y, s.size, s.size);

        // Pipes
        ctx.fillStyle = '#00ff88';
        ctx.strokeStyle = '#044220';
        ctx.lineWidth = 3;
        for (const p of pipes) {
            ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topHeight); ctx.strokeRect(p.x, 0, PIPE_WIDTH, p.topHeight);
            ctx.fillRect(p.x - 4, p.topHeight - 16, PIPE_WIDTH + 8, 16); ctx.strokeRect(p.x - 4, p.topHeight - 16, PIPE_WIDTH + 8, 16);

            const bh = GROUND_Y - p.bottomY;
            ctx.fillRect(p.x, p.bottomY, PIPE_WIDTH, bh); ctx.strokeRect(p.x, p.bottomY, PIPE_WIDTH, bh);
            ctx.fillRect(p.x - 4, p.bottomY, PIPE_WIDTH + 8, 16); ctx.strokeRect(p.x - 4, p.bottomY, PIPE_WIDTH + 8, 16);
        }

        // Collectible Coins
        for (const c of coins) {
            const cy = c.y + Math.sin(c.bob) * 4;
            ctx.beginPath(); ctx.arc(c.x, cy, c.r, 0, Math.PI * 2);
            ctx.fillStyle = '#ffe600'; ctx.fill();
            ctx.strokeStyle = '#ff8800'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#7a4400'; ctx.font = '9px "Press Start 2P", monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('$', c.x, cy);
        }

        // Ground
        ctx.fillStyle = '#220b42'; ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
        ctx.fillStyle = '#ff007f'; ctx.fillRect(0, GROUND_Y, WIDTH, 4);

        // Bird
        ctx.save();
        ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
        ctx.rotate(Math.min(Math.PI / 4, Math.max(-Math.PI / 4, bird.velocity * 0.08)));
        ctx.fillStyle = '#ffe600'; ctx.fillRect(-bird.width / 2, -bird.height / 2, bird.width, bird.height);
        ctx.fillStyle = '#ffaa00'; ctx.fillRect(-bird.width / 2 + 4, -2, 10, 8);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(2, -bird.height / 2 + 3, 6, 6);
        ctx.fillStyle = '#000000'; ctx.fillRect(5, -bird.height / 2 + 4, 3, 3);
        ctx.fillStyle = '#ff5500'; ctx.fillRect(bird.width / 2 - 2, 0, 8, 7);
        ctx.restore();

        // Particles & Popups
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        ctx.globalAlpha = 1;
        ctx.font = '10px "Press Start 2P", monospace'; ctx.textAlign = 'center';
        for (const pop of popups) {
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x, pop.y);
        }
        ctx.globalAlpha = 1;

        // Score HUD
        ctx.font = '22px "Press Start 2P", monospace';
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
        ctx.fillText(score, WIDTH / 2, 56);

        if (gameState === 'START') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
            ctx.fillRect(0, HEIGHT / 2 - 42, WIDTH, 84);
            ctx.fillStyle = '#ffe600'; ctx.font = '11px "Press Start 2P", monospace';
            ctx.fillText('TAP OR SPACE TO FLY!', WIDTH / 2, HEIGHT / 2 + 4);
        } else if (gameState === 'GAMEOVER') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
            ctx.fillRect(24, HEIGHT / 2 - 105, WIDTH - 48, 210);
            ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 3;
            ctx.strokeRect(24, HEIGHT / 2 - 105, WIDTH - 48, 210);

            ctx.fillStyle = '#ff007f'; ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('GAME OVER', WIDTH / 2, HEIGHT / 2 - 66);

            ctx.fillStyle = '#00ff88'; ctx.font = '9px "Press Start 2P", monospace';
            ctx.fillText(getMedal(score), WIDTH / 2, HEIGHT / 2 - 34);

            ctx.fillStyle = '#ffe600'; ctx.font = '11px "Press Start 2P", monospace';
            ctx.fillText(`SCORE: ${score}  |  BEST: ${highScore}`, WIDTH / 2, HEIGHT / 2 + 8);

            ctx.fillStyle = '#00f0ff'; ctx.font = '9px "Press Start 2P", monospace';
            ctx.fillText('TAP OR SPACE TO FLY AGAIN!', WIDTH / 2, HEIGHT / 2 + 60);
        }
    }

    function loop() {
        update();
        draw();
        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
})();
