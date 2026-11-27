/**
 * ============================================================================
 * GAME 33: COIN CATCHER (Gold Rush Fever, Magnets & Diamonds Edition)
 * ============================================================================
 * 
 * Beginner Concepts Explained Inside:
 * 1. Multiple Collectible Types: Gold Coin (+10), Diamond (+50), Magnet (pulls coins!),
 *    Extra Heart (+1 Life), and Bomb (-1 Life & resets combo).
 * 2. Catch Combo Multiplier (`x1`, `x2 GOLD RUSH!`): Chaining 8+ coins ignites Gold Rush!
 * 3. Magnetic Field Physics: Pulls coins horizontally toward the player's basket!
 * 4. Floating Popups, Sparkle Bursts, Sound Toggle & Pause.
 * ============================================================================
 */
(function () {
    'use strict';

    const canvas = document.getElementById('catcher-canvas');
    const ctx = canvas.getContext('2d');
    const WIDTH = 400;
    const HEIGHT = 600;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const scoreDisplay = document.getElementById('score');
    const comboDisplay = document.getElementById('combo');
    const livesDisplay = document.getElementById('lives');
    const highScoreDisplay = document.getElementById('high-score');
    const btnSound = document.getElementById('btn-sound');
    const btnPause = document.getElementById('btn-pause');

    let score = 0;
    let combo = 0;
    let lives = 3;
    let isGameOver = false;
    let isPaused = false;
    let soundEnabled = true;
    let magnetTimer = 0;

    let highScore = parseInt(localStorage.getItem('coin_catcher_highscore'), 10) || 0;
    highScoreDisplay.textContent = highScore;

    const basket = { x: WIDTH / 2 - 38, y: HEIGHT - 60, width: 76, height: 22, speed: 8.5 };

    let items = [];
    let particles = [];
    let popups = [];
    let spawnTimer = 0;
    let baseFallingSpeed = 3.2;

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

    function spawnSparks(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1.5 + Math.random() * 4;
            particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color, size: 3 });
        }
    }

    const keys = {};
    window.addEventListener('keydown', e => {
        keys[e.key] = true;
        if (isGameOver && (e.key === ' ' || e.key === 'Enter')) restartGame();
    });
    window.addEventListener('keyup', e => { keys[e.key] = false; });

    canvas.addEventListener('mousemove', e => {
        if (isGameOver || isPaused) return;
        const rect = canvas.getBoundingClientRect();
        basket.x = (e.clientX - rect.left) * (WIDTH / rect.width) - basket.width / 2;
    });

    canvas.addEventListener('touchmove', e => {
        if (isGameOver || isPaused) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        basket.x = (e.touches[0].clientX - rect.left) * (WIDTH / rect.width) - basket.width / 2;
    }, { passive: false });

    canvas.addEventListener('click', () => { if (isGameOver) restartGame(); });

    function update() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.04;
            if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y -= 1.2; pop.life -= 0.03;
            if (pop.life <= 0) popups.splice(i, 1);
        }

        if (isGameOver || isPaused) return;

        if (magnetTimer > 0) magnetTimer--;
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) basket.x -= basket.speed;
        if (keys['ArrowRight'] || keys['d'] || keys['D']) basket.x += basket.speed;
        basket.x = Math.max(10, Math.min(WIDTH - 10 - basket.width, basket.x));

        // Spawn Falling Objects
        spawnTimer++;
        if (spawnTimer >= 36) {
            spawnTimer = 0;
            const roll = Math.random();
            let type = 'coin';
            if (roll < 0.22) type = 'bomb';
            else if (roll < 0.30) type = 'diamond';
            else if (roll < 0.35) type = 'magnet';
            else if (roll < 0.38 && lives < 4) type = 'heart';

            items.push({
                x: Math.floor(Math.random() * (WIDTH - 60)) + 30,
                y: -16,
                radius: 13,
                speed: baseFallingSpeed + Math.random() * 1.6,
                type
            });
        }

        baseFallingSpeed = 3.2 + Math.min(score * 0.008, 6.2);

        const basketCenter = basket.x + basket.width / 2;
        const mult = combo >= 8 ? 2 : 1;
        comboDisplay.textContent = mult === 2 ? 'x2 RUSH!' : `x1 (${combo})`;

        for (let i = items.length - 1; i >= 0; i--) {
            const item = items[i];
            item.y += item.speed;

            // Magnet Aura gently pulls Coins & Diamonds toward basket!
            if (magnetTimer > 0 && (item.type === 'coin' || item.type === 'diamond')) {
                item.x += (basketCenter - item.x) * 0.07;
            }

            if (
                item.y + item.radius >= basket.y &&
                item.y - item.radius <= basket.y + basket.height &&
                item.x + item.radius >= basket.x &&
                item.x - item.radius <= basket.x + basket.width
            ) {
                if (item.type === 'coin') {
                    combo++;
                    const pts = 10 * (combo >= 8 ? 2 : 1);
                    score += pts;
                    scoreDisplay.textContent = score;
                    playBeep(820 + Math.min(combo * 15, 300), 'sine', 0.08);
                    spawnSparks(item.x, basket.y, '#ffe600', 8);
                    popups.push({ x: item.x, y: basket.y - 8, text: `+${pts}`, color: '#ffe600', life: 1 });
                    if (window.ArcadeCore && combo % 8 === 0) window.ArcadeCore.recordCombo(combo);
                } else if (item.type === 'diamond') {
                    combo++;
                    const pts = 50 * (combo >= 8 ? 2 : 1);
                    score += pts;
                    scoreDisplay.textContent = score;
                    playBeep(1174, 'triangle', 0.14);
                    spawnSparks(item.x, basket.y, '#00f0ff', 16);
                    popups.push({ x: item.x, y: basket.y - 8, text: `💎 +${pts}!`, color: '#00f0ff', life: 1.2 });
                } else if (item.type === 'magnet') {
                    magnetTimer = 420; // ~7 seconds
                    playBeep(660, 'triangle', 0.16);
                    spawnSparks(item.x, basket.y, '#b026ff', 14);
                    popups.push({ x: item.x, y: basket.y - 10, text: '🧲 MAGNET!', color: '#b026ff', life: 1.2 });
                } else if (item.type === 'heart') {
                    lives = Math.min(4, lives + 1);
                    updateLivesDisplay();
                    playBeep(740, 'sine', 0.15);
                    popups.push({ x: item.x, y: basket.y - 10, text: '❤️ +1 LIFE', color: '#00ff88', life: 1.2 });
                } else if (item.type === 'bomb') {
                    combo = 0;
                    lives--;
                    updateLivesDisplay();
                    playBeep(150, 'sawtooth', 0.25);
                    spawnSparks(item.x, basket.y, '#ff0055', 16);
                    popups.push({ x: item.x, y: basket.y - 8, text: '💥 -1 ❤️', color: '#ff0055', life: 1.2 });
                    if (lives <= 0) triggerGameOver();
                }

                items.splice(i, 1);
                continue;
            }

            if (item.y - item.radius > HEIGHT) {
                items.splice(i, 1);
            }
        }
    }

    function updateLivesDisplay() {
        livesDisplay.textContent = lives > 0 ? '❤️'.repeat(lives) : '💀';
    }

    function triggerGameOver() {
        isGameOver = true;
        playBeep(115, 'sawtooth', 0.4);
        if (score > highScore) {
            highScore = score;
            highScoreDisplay.textContent = highScore;
            localStorage.setItem('coin_catcher_highscore', String(highScore));
        }
        if (window.ArcadeCore) window.ArcadeCore.recordRound(score >= 100, Math.min(35, 5 + Math.floor(score / 30)));
    }

    function restartGame() {
        score = 0; combo = 0; lives = 3; magnetTimer = 0;
        items = []; particles = []; popups = [];
        spawnTimer = 0; baseFallingSpeed = 3.2; isGameOver = false; isPaused = false;
        scoreDisplay.textContent = 0;
        comboDisplay.textContent = 'x1';
        btnPause.textContent = '⏸';
        updateLivesDisplay();
    }

    function draw() {
        ctx.fillStyle = '#080216';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Draw Magnet Field Glow if active
        if (magnetTimer > 0) {
            ctx.strokeStyle = 'rgba(176, 38, 255, 0.55)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(basket.x + basket.width / 2, basket.y + basket.height / 2, 58, Math.PI, Math.PI * 2);
            ctx.stroke();
        }

        // Basket (Turns Golden during Gold Rush!)
        ctx.fillStyle = combo >= 8 ? '#ffe600' : '#00f0ff';
        ctx.fillRect(basket.x, basket.y, basket.width, basket.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(basket.x + 4, basket.y + 2, basket.width - 8, 4);

        // Draw Falling Objects
        for (const item of items) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (item.type === 'coin') {
                ctx.beginPath(); ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
                ctx.fillStyle = '#ffe600'; ctx.fill();
                ctx.strokeStyle = '#ff9900'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.font = '10px "Press Start 2P", monospace'; ctx.fillStyle = '#7a4f00';
                ctx.fillText('$', item.x, item.y);
            } else {
                ctx.font = '18px sans-serif';
                const icon = item.type === 'bomb' ? '💣' : (item.type === 'diamond' ? '💎' : (item.type === 'magnet' ? '🧲' : '❤️'));
                ctx.fillText(icon, item.x, item.y);
            }
        }

        // Particles & Popups
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        ctx.globalAlpha = 1;
        ctx.font = '9px "Press Start 2P", monospace'; ctx.textAlign = 'center';
        for (const pop of popups) {
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
        }
        ctx.globalAlpha = 1;

        if (isPaused && !isGameOver) {
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(0, HEIGHT / 2 - 40, WIDTH, 80);
            ctx.fillStyle = '#00f0ff'; ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2 + 6);
        }

        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
            ctx.fillRect(20, HEIGHT / 2 - 75, WIDTH - 40, 150);
            ctx.strokeStyle = '#ff0055'; ctx.lineWidth = 3;
            ctx.strokeRect(20, HEIGHT / 2 - 75, WIDTH - 40, 150);

            ctx.fillStyle = '#ff0055'; ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('GAME OVER!', WIDTH / 2, HEIGHT / 2 - 30);
            ctx.fillStyle = '#ffe600'; ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillText(`SCORE: ${score}  |  BEST: ${highScore}`, WIDTH / 2, HEIGHT / 2 + 4);
            ctx.fillStyle = '#00f0ff'; ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('TAP OR PRESS SPACE TO REPLAY', WIDTH / 2, HEIGHT / 2 + 40);
        }
    }

    function loop() {
        update();
        draw();
        requestAnimationFrame(loop);
    }

    btnSound.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    });
    btnPause.addEventListener('click', () => {
        if (isGameOver) return;
        isPaused = !isPaused;
        btnPause.textContent = isPaused ? '▶' : '⏸';
    });

    requestAnimationFrame(loop);
})();
