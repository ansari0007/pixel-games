/**
 * ============================================================================
 * GAME 28: RETRO PONG (Turbo Rally & Power-Up Orb Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Game Loop (`requestAnimationFrame`), 2D velocity physics, & AABB paddle bounce.
 * 2. Particle Burst System & Neon Ball Trail (array of past positions + particles).
 * 3. Rally Streak Counter: Counts consecutive hits! High rallies heat up the ball!
 * 4. Court Power-Up Orbs: Big Paddle buff & Turbo Speed Smash!
 * 5. Persistent Match Wins saved in `localStorage` & synced with `ArcadeCore`.
 * ============================================================================
 */
(function () {
    'use strict';

    /* ========================================================================
       1. CANVAS & DIFFICULTY CONFIG
       ======================================================================== */
    const canvas = document.getElementById('pong-canvas');
    const ctx = canvas.getContext('2d');
    const WIDTH = 640;
    const HEIGHT = 400;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const WINNING_SCORE = 5;
    const DIFFICULTIES = [
        { name: 'CHILL', aiSpeed: 3.8, startSpeed: 5.2 },
        { name: 'PRO', aiSpeed: 5.1, startSpeed: 6.2 },
        { name: 'TURBO', aiSpeed: 6.4, startSpeed: 7.4 }
    ];

    /* ========================================================================
       2. DOM REFERENCES & GAME STATE
       ======================================================================== */
    const rallyEl = document.getElementById('rally-val');
    const winsEl = document.getElementById('wins-val');
    const btnDiff = document.getElementById('btn-diff');
    const btnSound = document.getElementById('btn-sound');

    let diffIndex = 1; // PRO
    let soundEnabled = true;
    let rallyCount = 0;
    let totalWins = parseInt(localStorage.getItem('retro_pong_wins'), 10) || 0;
    winsEl.textContent = totalWins;

    const player = { x: 20, y: HEIGHT / 2 - 40, width: 12, height: 80, baseHeight: 80, speed: 7.5, score: 0, color: '#00f0ff', bigTimer: 0 };
    const computer = { x: WIDTH - 32, y: HEIGHT / 2 - 40, width: 12, height: 80, baseHeight: 80, speed: 5.1, score: 0, color: '#ff007f', bigTimer: 0 };

    const ball = { x: WIDTH / 2, y: HEIGHT / 2, size: 11, vx: 6, vy: 2, speed: 6.2, trail: [], lastHitter: 'player' };

    // Court Power-Up Orb & Juice Arrays
    let courtOrb = null; // { x, y, r: 14, kind: 'BIG' | 'FAST', pulse: 0 }
    let orbSpawnTimer = 240;
    let particles = [];
    let popups = [];

    let isGameOver = false;
    let winner = '';

    /* ========================================================================
       3. AUDIO SYNTHESIS
       ======================================================================== */
    let audioCtx = null;
    function playBeep(freq, duration = 0.06, type = 'square') {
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

    /* ========================================================================
       4. PARTICLE & POPUP JUICE HELPERS
       ======================================================================== */
    function spawnSparks(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 4.5;
            particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color, size: 2 + Math.random() * 3 });
        }
    }

    function spawnPopup(x, y, text, color = '#ffe600') {
        popups.push({ x, y, text, color, life: 1 });
    }

    /* ========================================================================
       5. RESET & SERVE LOGIC
       ======================================================================== */
    function resetBall(direction = 1) {
        ball.x = WIDTH / 2;
        ball.y = HEIGHT / 2;
        ball.speed = DIFFICULTIES[diffIndex].startSpeed;
        ball.vx = ball.speed * direction;
        ball.vy = (Math.random() * 4 - 2);
        ball.trail = [];
        rallyCount = 0;
        rallyEl.textContent = 0;
    }

    function restartMatch() {
        player.score = 0; computer.score = 0;
        player.height = player.baseHeight; computer.height = computer.baseHeight;
        player.bigTimer = 0; computer.bigTimer = 0;
        player.y = HEIGHT / 2 - player.height / 2;
        computer.y = HEIGHT / 2 - computer.height / 2;
        courtOrb = null; orbSpawnTimer = 220;
        particles = []; popups = [];
        isGameOver = false; winner = '';
        resetBall(1);
    }

    /* ========================================================================
       6. INPUT CONTROLS (Keyboard, Mouse, Touch)
       ======================================================================== */
    const keys = {};
    window.addEventListener('keydown', e => {
        keys[e.key] = true;
        if (isGameOver && (e.key === ' ' || e.key === 'Enter')) restartMatch();
    });
    window.addEventListener('keyup', e => { keys[e.key] = false; });

    canvas.addEventListener('mousemove', e => {
        if (isGameOver) return;
        const rect = canvas.getBoundingClientRect();
        player.y = (e.clientY - rect.top) * (HEIGHT / rect.height) - player.height / 2;
    });

    canvas.addEventListener('touchmove', e => {
        if (isGameOver) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        player.y = (e.touches[0].clientY - rect.top) * (HEIGHT / rect.height) - player.height / 2;
    }, { passive: false });

    canvas.addEventListener('click', () => {
        if (isGameOver) restartMatch();
    });

    /* ========================================================================
       7. GAME UPDATE (Physics, AI, Orbs, Rallies, Scoring)
       ======================================================================== */
    function update() {
        // Update particles & floating popups even after match end for smooth fade
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.04;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y -= 1.0; pop.life -= 0.025;
            if (pop.life <= 0) popups.splice(i, 1);
        }

        if (isGameOver) return;

        // Manage Paddle Big-Size Buff Timers
        if (player.bigTimer > 0) player.bigTimer--;
        player.height += ((player.bigTimer > 0 ? 120 : player.baseHeight) - player.height) * 0.15;
        if (computer.bigTimer > 0) computer.bigTimer--;
        computer.height += ((computer.bigTimer > 0 ? 120 : computer.baseHeight) - computer.height) * 0.15;

        // Keyboard controls
        if (keys['ArrowUp'] || keys['w'] || keys['W']) player.y -= player.speed;
        if (keys['ArrowDown'] || keys['s'] || keys['S']) player.y += player.speed;
        player.y = Math.max(0, Math.min(HEIGHT - player.height, player.y));

        // Computer AI
        computer.speed = DIFFICULTIES[diffIndex].aiSpeed;
        const compCenter = computer.y + computer.height / 2;
        if (compCenter < ball.y - 12) computer.y += computer.speed;
        else if (compCenter > ball.y + 12) computer.y -= computer.speed;
        computer.y = Math.max(0, Math.min(HEIGHT - computer.height, computer.y));

        // Save neon ball trail
        ball.trail.unshift({ x: ball.x, y: ball.y });
        if (ball.trail.length > 8) ball.trail.pop();

        // Move Ball
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Top & Bottom Wall Collisions
        if (ball.y <= 0) {
            ball.y = 0; ball.vy = -ball.vy;
            playBeep(330); spawnSparks(ball.x, 4, '#ffe600', 6);
        } else if (ball.y + ball.size >= HEIGHT) {
            ball.y = HEIGHT - ball.size; ball.vy = -ball.vy;
            playBeep(330); spawnSparks(ball.x, HEIGHT - 4, '#ffe600', 6);
        }

        // Player Paddle Collision
        if (
            ball.vx < 0 &&
            ball.x <= player.x + player.width && ball.x + ball.size >= player.x &&
            ball.y + ball.size >= player.y && ball.y <= player.y + player.height
        ) {
            const hitOffset = ((ball.y + ball.size / 2) - (player.y + player.height / 2)) / (player.height / 2);
            ball.speed = Math.min(ball.speed + 0.35, 14.5);
            ball.vx = Math.abs(ball.speed);
            ball.vy = hitOffset * 6.5;
            ball.x = player.x + player.width;
            ball.lastHitter = 'player';
            rallyCount++;
            rallyEl.textContent = rallyCount;
            playBeep(480 + Math.min(rallyCount * 20, 300));
            spawnSparks(ball.x, ball.y + ball.size / 2, '#00f0ff', 10);
            if (rallyCount >= 5 && rallyCount % 5 === 0) {
                spawnPopup(WIDTH / 2, 90, `🔥 RALLY x${rallyCount}!`, '#ffe600');
                if (window.ArcadeCore) window.ArcadeCore.recordCombo(rallyCount);
            }
        }

        // Computer Paddle Collision
        if (
            ball.vx > 0 &&
            ball.x + ball.size >= computer.x && ball.x <= computer.x + computer.width &&
            ball.y + ball.size >= computer.y && ball.y <= computer.y + computer.height
        ) {
            const hitOffset = ((ball.y + ball.size / 2) - (computer.y + computer.height / 2)) / (computer.height / 2);
            ball.speed = Math.min(ball.speed + 0.3, 14.5);
            ball.vx = -Math.abs(ball.speed);
            ball.vy = hitOffset * 6.5;
            ball.x = computer.x - ball.size;
            ball.lastHitter = 'cpu';
            rallyCount++;
            rallyEl.textContent = rallyCount;
            playBeep(420);
            spawnSparks(ball.x, ball.y + ball.size / 2, '#ff007f', 10);
        }

        // Court Power-Up Orbs Spawning & Pickup
        if (!courtOrb) {
            orbSpawnTimer--;
            if (orbSpawnTimer <= 0) {
                courtOrb = {
                    x: WIDTH / 2 + (Math.random() - 0.5) * 140,
                    y: 70 + Math.random() * (HEIGHT - 140),
                    r: 15,
                    kind: Math.random() < 0.55 ? 'BIG' : 'FAST',
                    pulse: 0
                };
                orbSpawnTimer = 360;
            }
        } else {
            courtOrb.pulse += 0.1;
            const d = Math.hypot((ball.x + ball.size / 2) - courtOrb.x, (ball.y + ball.size / 2) - courtOrb.y);
            if (d < courtOrb.r + ball.size) {
                if (courtOrb.kind === 'BIG') {
                    if (ball.lastHitter === 'player') player.bigTimer = 360;
                    else computer.bigTimer = 360;
                    spawnPopup(courtOrb.x, courtOrb.y, '🛡️ BIG PADDLE!', '#00ff88');
                } else {
                    ball.vx *= 1.28;
                    spawnPopup(courtOrb.x, courtOrb.y, '⚡ TURBO SHOT!', '#ffe600');
                }
                playBeep(880, 0.14, 'triangle');
                spawnSparks(courtOrb.x, courtOrb.y, '#00ff88', 18);
                courtOrb = null;
            }
        }

        // Scoring
        if (ball.x + ball.size < 0) {
            computer.score++;
            playBeep(200, 0.22, 'sawtooth');
            spawnPopup(80, ball.y, '+1 CPU', '#ff007f');
            if (computer.score >= WINNING_SCORE) finishMatch(false);
            else resetBall(1);
        } else if (ball.x > WIDTH) {
            player.score++;
            playBeep(760, 0.22, 'triangle');
            spawnPopup(WIDTH - 80, ball.y, '+1 YOU!', '#00f0ff');
            if (player.score >= WINNING_SCORE) finishMatch(true);
            else resetBall(-1);
        }
    }

    function finishMatch(playerWon) {
        isGameOver = true;
        winner = playerWon ? 'PLAYER WINS!' : 'COMPUTER WINS!';
        if (playerWon) {
            totalWins++;
            winsEl.textContent = totalWins;
            localStorage.setItem('retro_pong_wins', String(totalWins));
        }
        if (window.ArcadeCore) window.ArcadeCore.recordRound(playerWon, playerWon ? 25 : 8);
    }

    /* ========================================================================
       8. RENDERING
       ======================================================================== */
    function draw() {
        ctx.fillStyle = '#05010e';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Net
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.moveTo(WIDTH / 2, 0); ctx.lineTo(WIDTH / 2, HEIGHT); ctx.stroke();
        ctx.setLineDash([]);

        // Scores
        ctx.font = '26px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = player.color; ctx.fillText(player.score, WIDTH / 4, 52);
        ctx.fillStyle = computer.color; ctx.fillText(computer.score, (WIDTH / 4) * 3, 52);

        // Power-Up Orb
        if (courtOrb) {
            ctx.save();
            const rr = courtOrb.r + Math.sin(courtOrb.pulse) * 2.5;
            ctx.beginPath();
            ctx.arc(courtOrb.x, courtOrb.y, rr, 0, Math.PI * 2);
            ctx.fillStyle = courtOrb.kind === 'BIG' ? 'rgba(0, 255, 136, 0.25)' : 'rgba(255, 230, 0, 0.25)';
            ctx.fill();
            ctx.strokeStyle = courtOrb.kind === 'BIG' ? '#00ff88' : '#ffe600';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.font = '12px sans-serif';
            ctx.textBaseline = 'middle';
            ctx.fillText(courtOrb.kind === 'BIG' ? '🛡️' : '⚡', courtOrb.x, courtOrb.y);
            ctx.restore();
        }

        // Ball Trail (heats up during high rallies!)
        const isHot = rallyCount >= 6;
        for (let i = 0; i < ball.trail.length; i++) {
            const pt = ball.trail[i];
            ctx.fillStyle = isHot
                ? `rgba(255, 80, 0, ${(1 - i / ball.trail.length) * 0.45})`
                : `rgba(255, 230, 0, ${(1 - i / ball.trail.length) * 0.35})`;
            ctx.fillRect(pt.x, pt.y, ball.size, ball.size);
        }

        // Paddles & Ball
        ctx.fillStyle = player.color;
        ctx.fillRect(player.x, player.y, player.width, player.height);
        ctx.fillStyle = computer.color;
        ctx.fillRect(computer.x, computer.y, computer.width, computer.height);
        ctx.fillStyle = isHot ? '#ff5500' : '#ffe600';
        ctx.fillRect(ball.x, ball.y, ball.size, ball.size);

        // Sparks & Popups
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        ctx.globalAlpha = 1;

        ctx.font = '10px "Press Start 2P", monospace';
        for (const pop of popups) {
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x, pop.y);
        }
        ctx.globalAlpha = 1;

        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillRect(0, HEIGHT / 2 - 58, WIDTH, 116);
            ctx.fillStyle = winner.includes('PLAYER') ? '#00ff88' : '#ff007f';
            ctx.font = '20px "Press Start 2P", monospace';
            ctx.fillText(winner, WIDTH / 2, HEIGHT / 2 - 10);
            ctx.fillStyle = '#ffe600';
            ctx.font = '9px "Press Start 2P", monospace';
            ctx.fillText('TAP COURT OR PRESS SPACE FOR REMATCH', WIDTH / 2, HEIGHT / 2 + 26);
        }
    }

    function gameLoop() {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }

    document.getElementById('btn-restart').addEventListener('click', restartMatch);
    btnDiff.addEventListener('click', () => {
        diffIndex = (diffIndex + 1) % DIFFICULTIES.length;
        btnDiff.textContent = `⚡ ${DIFFICULTIES[diffIndex].name}`;
        restartMatch();
    });
    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });

    restartMatch();
    requestAnimationFrame(gameLoop);
})();
