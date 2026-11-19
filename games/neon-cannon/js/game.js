/* ==========================================================================
   NEON CANNON — Pure HTML5 Canvas & Web Audio API
   Retro Synthwave Physics Ball Blaster
   ========================================================================== */

(function () {
    'use strict';

    // --- Audio Engine (Procedural SFX & Synth) ---
    class CannonAudio {
        constructor() {
            this.ctx = null;
            this.enabled = true;
            this.masterVolume = 0.35;

            const saved = localStorage.getItem('neon_cannon_sound');
            if (saved !== null) {
                this.enabled = saved === 'true';
            }
        }

        init() {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        toggleSound() {
            this.enabled = !this.enabled;
            localStorage.setItem('neon_cannon_sound', this.enabled);
            return this.enabled;
        }

        playTone(freq, duration, type = 'sine', decay = true, vol = 1.0) {
            if (!this.enabled || !this.ctx) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = type;
                osc.frequency.setValueAtTime(freq, now);

                const finalVol = this.masterVolume * vol;
                gain.gain.setValueAtTime(finalVol, now);
                if (decay) {
                    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
                }

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + duration);
            } catch (e) {}
        }

        playLaser() {
            if (!this.enabled || !this.ctx) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(750, now);
                osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);

                gain.gain.setValueAtTime(this.masterVolume * 0.28, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.09);
            } catch (e) {}
        }

        playHit() {
            if (!this.enabled || !this.ctx) return;
            this.playTone(320, 0.04, 'triangle', true, 0.2);
        }

        playShatter() {
            if (!this.enabled || !this.ctx) return;
            try {
                const now = this.ctx.currentTime;

                // White noise burst
                const bufferSize = this.ctx.sampleRate * 0.18;
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
                }

                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(800, now);
                filter.frequency.exponentialRampToValueAtTime(100, now + 0.18);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(this.masterVolume * 0.6, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.ctx.destination);
                noise.start(now);
            } catch (e) {}
        }

        playCoin() {
            if (!this.enabled || !this.ctx) return;
            this.playTone(987.77, 0.08, 'sine', true, 0.4);
            setTimeout(() => this.playTone(1318.51, 0.14, 'sine', true, 0.4), 60);
        }

        playPowerup() {
            if (!this.enabled || !this.ctx) return;
            [440, 659.25, 880, 1174.66].forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.18, 'triangle', true, 0.5), i * 40);
            });
        }

        playShieldBreak() {
            if (!this.enabled || !this.ctx) return;
            this.playTone(600, 0.2, 'sawtooth', true, 0.6);
            this.playTone(200, 0.3, 'sine', true, 0.5);
        }

        playGameOver() {
            if (!this.enabled || !this.ctx) return;
            const freqs = [300, 270, 240, 200, 150];
            freqs.forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.25, 'sawtooth', true, 0.6), i * 80);
            });
        }
    }

    // --- Particle System ---
    class ParticleSystem {
        constructor() {
            this.particles = [];
            this.popups = [];
        }

        spawnShatter(x, y, color = '#00f0ff', count = 18) {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const spd = Math.random() * 260 + 60;
                this.particles.push({
                    x, y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd - 60,
                    size: Math.random() * 5 + 3,
                    color: color,
                    alpha: 1.0,
                    life: Math.random() * 0.4 + 0.3,
                    gravity: 600,
                    rot: Math.random() * Math.PI,
                    vrot: (Math.random() - 0.5) * 8
                });
            }
        }

        spawnSparks(x, y, color = '#ffffff', count = 6) {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const spd = Math.random() * 120 + 40;
                this.particles.push({
                    x, y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd,
                    size: Math.random() * 3 + 2,
                    color: color,
                    alpha: 1.0,
                    life: 0.2,
                    gravity: 200
                });
            }
        }

        spawnScorePopup(x, y, text, color = '#ffea00') {
            this.popups.push({
                x, y,
                text,
                color,
                vy: -60,
                alpha: 1.0,
                life: 0.7
            });
        }

        update(dt) {
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.gravity) p.vy += p.gravity * dt;
                if (p.vrot) p.rot += p.vrot * dt;
                p.alpha -= dt / p.life;
                if (p.alpha <= 0) {
                    this.particles.splice(i, 1);
                }
            }

            for (let i = this.popups.length - 1; i >= 0; i--) {
                const pop = this.popups[i];
                pop.y += pop.vy * dt;
                pop.alpha -= dt / pop.life;
                if (pop.alpha <= 0) {
                    this.popups.splice(i, 1);
                }
            }
        }

        draw(ctx) {
            ctx.save();
            for (const p of this.particles) {
                ctx.save();
                ctx.fillStyle = p.color;
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 6;
                if (p.rot !== undefined) {
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.rot);
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                } else {
                    ctx.fillRect(p.x, p.y, p.size, p.size);
                }
                ctx.restore();
            }

            for (const pop of this.popups) {
                ctx.save();
                ctx.font = '10px "Press Start 2P"';
                ctx.fillStyle = pop.color;
                ctx.globalAlpha = Math.max(0, pop.alpha);
                ctx.shadowColor = pop.color;
                ctx.shadowBlur = 8;
                ctx.textAlign = 'center';
                ctx.fillText(pop.text, pop.x, pop.y);
                ctx.restore();
            }
            ctx.restore();
        }

        clear() {
            this.particles.length = 0;
            this.popups.length = 0;
        }
    }

    // --- Main Game Class ---
    class NeonCannonGame {
        constructor() {
            this.canvas = document.getElementById('game-canvas');
            this.ctx = this.canvas.getContext('2d');
            this.audio = new CannonAudio();
            this.particles = new ParticleSystem();

            // Virtual standard vertical resolution
            this.V_WIDTH = 540;
            this.V_HEIGHT = 800;
            this.canvas.width = this.V_WIDTH;
            this.canvas.height = this.V_HEIGHT;

            this.GROUND_Y = 730;

            // Cannon state
            this.cannon = {
                x: this.V_WIDTH / 2,
                y: this.GROUND_Y,
                w: 48,
                h: 36,
                targetX: this.V_WIDTH / 2,
                speed: 680,
                hasShield: false,
                spreadTimer: 0,
                rapidTimer: 0
            };

            this.lasers = [];
            this.asteroids = [];
            this.drops = []; // coins and powerups

            // Game state
            this.state = 'READY'; // READY, PLAYING, PAUSED, GAMEOVER
            this.score = 0;
            this.highScore = parseInt(localStorage.getItem('neon_cannon_highscore') || '0', 10);
            this.coins = 0;
            this.wave = 1;
            this.waveRemainingSpawns = 0;
            this.spawnTimer = 0;
            this.fireTimer = 0;

            // Keyboard input
            this.keys = { left: false, right: false };

            this.lastTime = performance.now();

            this.initDOM();
            this.initEvents();
            this.resetGame();

            requestAnimationFrame((t) => this.loop(t));
        }

        initDOM() {
            this.statScore = document.getElementById('stat-score');
            this.statWave = document.getElementById('stat-wave');
            this.statCoins = document.getElementById('stat-coins');
            this.timerSpread = document.getElementById('timer-spread');
            this.timerRapid = document.getElementById('timer-rapid');
            this.timerShield = document.getElementById('timer-shield');
            this.btnSound = document.getElementById('btn-sound');
            this.btnPause = document.getElementById('btn-pause');
            this.btnRestart = document.getElementById('btn-restart');
            this.touchPrompt = document.getElementById('touch-prompt');

            if (this.btnSound) {
                this.btnSound.textContent = this.audio.enabled ? '🔊 SOUND' : '🔇 MUTED';
            }
        }

        initEvents() {
            // Keyboard
            window.addEventListener('keydown', (e) => {
                if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                    this.keys.left = true;
                } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                    this.keys.right = true;
                } else if (e.code === 'Space' || e.code === 'Enter') {
                    this.onPointerStart();
                } else if (e.code === 'KeyP' || e.code === 'Escape') {
                    this.togglePause();
                } else if (e.code === 'KeyR') {
                    this.resetGame();
                }
            });

            window.addEventListener('keyup', (e) => {
                if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                    this.keys.left = false;
                } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                    this.keys.right = false;
                }
            });

            // Touch / Mouse Pointer Navigation
            const container = document.getElementById('game-container');

            const updatePointerX = (clientX) => {
                const rect = this.canvas.getBoundingClientRect();
                const scaleX = this.V_WIDTH / rect.width;
                const canvasX = (clientX - rect.left) * scaleX;
                this.cannon.targetX = Math.max(28, Math.min(this.V_WIDTH - 28, canvasX));
            };

            container.addEventListener('pointerdown', (e) => {
                if (e.target.closest('.action-btn') || e.target.closest('.back-btn')) return;
                e.preventDefault();
                this.audio.init();
                updatePointerX(e.clientX);
                this.onPointerStart();
            });

            container.addEventListener('pointermove', (e) => {
                if (this.state === 'PLAYING') {
                    updatePointerX(e.clientX);
                }
            });

            // HUD Buttons
            if (this.btnSound) {
                this.btnSound.addEventListener('click', () => {
                    const enabled = this.audio.toggleSound();
                    this.btnSound.textContent = enabled ? '🔊 SOUND' : '🔇 MUTED';
                });
            }

            if (this.btnPause) {
                this.btnPause.addEventListener('click', () => this.togglePause());
            }

            if (this.btnRestart) {
                this.btnRestart.addEventListener('click', () => this.resetGame());
            }
        }

        onPointerStart() {
            if (this.state === 'READY') {
                this.state = 'PLAYING';
                if (this.touchPrompt) this.touchPrompt.style.display = 'none';
            } else if (this.state === 'GAMEOVER') {
                this.resetGame();
            } else if (this.state === 'PAUSED') {
                this.togglePause();
            }
        }

        resetGame() {
            this.state = 'READY';
            this.score = 0;
            this.coins = 0;
            this.wave = 1;
            this.lasers.length = 0;
            this.asteroids.length = 0;
            this.drops.length = 0;
            this.particles.clear();

            this.cannon.x = this.V_WIDTH / 2;
            this.cannon.targetX = this.V_WIDTH / 2;
            this.cannon.hasShield = false;
            this.cannon.spreadTimer = 0;
            this.cannon.rapidTimer = 0;

            this.initWave(1);
            this.updateHUD();

            if (this.touchPrompt) this.touchPrompt.style.display = 'flex';
            if (this.btnPause) this.btnPause.textContent = '⏸ PAUSE';
        }

        initWave(w) {
            this.wave = w;
            this.waveRemainingSpawns = 6 + w * 3;
            this.spawnTimer = 0.5;
            this.updateHUD();
        }

        spawnAsteroid() {
            const side = Math.random() < 0.5 ? -1 : 1;
            const startX = side === -1 ? 60 : this.V_WIDTH - 60;
            const tier = Math.min(4, Math.floor(Math.random() * 3) + (this.wave > 3 ? 2 : 1));

            // HP scales with tier and wave
            const baseHp = tier === 4 ? 40 : tier === 3 ? 24 : tier === 2 ? 12 : 6;
            const hp = Math.floor(baseHp * (1 + (this.wave - 1) * 0.25));

            this.asteroids.push(this.createAsteroid(startX, 80, tier, hp, side * (Math.random() * 80 + 70)));
        }

        createAsteroid(x, y, tier, hp, vx) {
            const radius = tier === 4 ? 44 : tier === 3 ? 34 : tier === 2 ? 24 : 16;
            const bounceHeights = [0, 480, 540, 600, 650]; // max apex height based on tier

            // Colors based on tier
            let colorMain, colorGlow;
            if (tier === 4) {
                colorMain = '#b026ff'; colorGlow = 'rgba(176, 38, 255, 0.4)';
            } else if (tier === 3) {
                colorMain = '#ff007f'; colorGlow = 'rgba(255, 0, 127, 0.4)';
            } else if (tier === 2) {
                colorMain = '#ff7700'; colorGlow = 'rgba(255, 119, 0, 0.4)';
            } else {
                colorMain = '#39ff14'; colorGlow = 'rgba(57, 255, 20, 0.4)';
            }

            return {
                x, y,
                vx: vx || (Math.random() - 0.5) * 160,
                vy: 0,
                gravity: 460,
                restitution: Math.sqrt(2 * 460 * bounceHeights[tier]),
                radius,
                tier,
                hp,
                maxHp: hp,
                colorMain,
                colorGlow,
                squash: 1
            };
        }

        splitAsteroid(ast) {
            this.audio.playShatter();
            this.particles.spawnShatter(ast.x, ast.y, ast.colorMain, 20);
            this.score += ast.maxHp * 10;

            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('neon_cannon_highscore', this.highScore);
            }

            // Chance to drop coin or powerup
            this.spawnDrops(ast.x, ast.y);

            // If tier > 1, split into two smaller ones
            if (ast.tier > 1) {
                const nextTier = ast.tier - 1;
                const nextHp = Math.max(2, Math.floor(ast.maxHp / 2));
                const leftChild = this.createAsteroid(ast.x - 15, ast.y, nextTier, nextHp, -130);
                const rightChild = this.createAsteroid(ast.x + 15, ast.y, nextTier, nextHp, 130);
                leftChild.vy = -180;
                rightChild.vy = -180;
                this.asteroids.push(leftChild, rightChild);
            }

            this.updateHUD();
        }

        spawnDrops(x, y) {
            // Coin drop (70% chance)
            if (Math.random() < 0.75) {
                this.drops.push({
                    type: 'coin',
                    x, y,
                    vy: 140,
                    radius: 12
                });
            }

            // Power-up capsule (20% chance)
            if (Math.random() < 0.22) {
                const types = ['spread', 'rapid', 'shield'];
                const pType = types[Math.floor(Math.random() * types.length)];
                this.drops.push({
                    type: pType,
                    x: x + (Math.random() - 0.5) * 20,
                    y,
                    vy: 110,
                    radius: 14
                });
            }
        }

        fireLasers() {
            const hasSpread = this.cannon.spreadTimer > 0;
            this.audio.playLaser();

            if (hasSpread) {
                // Triple laser spray (-10 deg, 0 deg, +10 deg)
                this.lasers.push({ x: this.cannon.x, y: this.cannon.y - 20, vx: 0, vy: -950 });
                this.lasers.push({ x: this.cannon.x - 10, y: this.cannon.y - 16, vx: -160, vy: -930 });
                this.lasers.push({ x: this.cannon.x + 10, y: this.cannon.y - 16, vx: 160, vy: -930 });
            } else {
                // Dual high-speed lasers
                this.lasers.push({ x: this.cannon.x - 8, y: this.cannon.y - 20, vx: 0, vy: -950 });
                this.lasers.push({ x: this.cannon.x + 8, y: this.cannon.y - 20, vx: 0, vy: -950 });
            }
        }

        updateHUD() {
            if (this.statScore) this.statScore.textContent = this.score;
            if (this.statWave) this.statWave.textContent = this.wave;
            if (this.statCoins) this.statCoins.textContent = this.coins;

            if (this.timerSpread) {
                this.timerSpread.classList.toggle('hidden', this.cannon.spreadTimer <= 0);
            }
            if (this.timerRapid) {
                this.timerRapid.classList.toggle('hidden', this.cannon.rapidTimer <= 0);
            }
            if (this.timerShield) {
                this.timerShield.classList.toggle('hidden', !this.cannon.hasShield);
            }
        }

        togglePause() {
            if (this.state === 'PLAYING') {
                this.state = 'PAUSED';
                if (this.btnPause) this.btnPause.textContent = '▶ RESUME';
            } else if (this.state === 'PAUSED') {
                this.state = 'PLAYING';
                if (this.btnPause) this.btnPause.textContent = '⏸ PAUSE';
            }
        }

        gameOver() {
            this.state = 'GAMEOVER';
            this.audio.playGameOver();
            this.particles.spawnShatter(this.cannon.x, this.cannon.y, '#00f0ff', 24);
        }

        // --- Main Update Loop ---
        update(dt) {
            this.particles.update(dt);

            if (this.state !== 'PLAYING') return;

            // Update Cannon Position
            if (this.keys.left) {
                this.cannon.targetX = Math.max(28, this.cannon.targetX - this.cannon.speed * dt);
            }
            if (this.keys.right) {
                this.cannon.targetX = Math.min(this.V_WIDTH - 28, this.cannon.targetX + this.cannon.speed * dt);
            }
            // Smooth glide towards targetX
            this.cannon.x += (this.cannon.targetX - this.cannon.x) * 16 * dt;

            // Power-up timers
            if (this.cannon.spreadTimer > 0) {
                this.cannon.spreadTimer -= dt;
                if (this.cannon.spreadTimer <= 0) this.updateHUD();
            }
            if (this.cannon.rapidTimer > 0) {
                this.cannon.rapidTimer -= dt;
                if (this.cannon.rapidTimer <= 0) this.updateHUD();
            }

            // Auto-fire lasers
            const fireInterval = this.cannon.rapidTimer > 0 ? 0.08 : 0.15;
            this.fireTimer += dt;
            if (this.fireTimer >= fireInterval) {
                this.fireTimer = 0;
                this.fireLasers();
            }

            // Update Lasers
            for (let i = this.lasers.length - 1; i >= 0; i--) {
                const l = this.lasers[i];
                l.x += l.vx * dt;
                l.y += l.vy * dt;

                // Remove off-screen
                if (l.y < -20 || l.x < 0 || l.x > this.V_WIDTH) {
                    this.lasers.splice(i, 1);
                    continue;
                }

                // Check collision with asteroids
                for (let j = this.asteroids.length - 1; j >= 0; j--) {
                    const ast = this.asteroids[j];
                    const dist = Math.hypot(l.x - ast.x, l.y - ast.y);

                    if (dist <= ast.radius) {
                        // Laser Hit!
                        this.lasers.splice(i, 1);
                        ast.hp--;
                        this.audio.playHit();
                        this.particles.spawnSparks(l.x, l.y, '#00f0ff', 4);

                        if (ast.hp <= 0) {
                            this.asteroids.splice(j, 1);
                            this.splitAsteroid(ast);
                        }
                        break;
                    }
                }
            }

            // Update Asteroids (Bouncing Physics)
            for (let i = this.asteroids.length - 1; i >= 0; i--) {
                const ast = this.asteroids[i];
                ast.vy += ast.gravity * dt;
                ast.x += ast.vx * dt;
                ast.y += ast.vy * dt;

                // Wall bounces (left & right)
                if (ast.x <= ast.radius) {
                    ast.x = ast.radius;
                    ast.vx = Math.abs(ast.vx);
                } else if (ast.x >= this.V_WIDTH - ast.radius) {
                    ast.x = this.V_WIDTH - ast.radius;
                    ast.vx = -Math.abs(ast.vx);
                }

                // Floor bounce
                const floorY = this.GROUND_Y - 4;
                if (ast.y + ast.radius >= floorY) {
                    ast.y = floorY - ast.radius;
                    ast.vy = -ast.restitution;
                    ast.squash = 0.75; // Squash on impact
                }

                // Restore squash
                if (ast.squash < 1) {
                    ast.squash += dt * 4;
                    if (ast.squash > 1) ast.squash = 1;
                }

                // Check Collision with Cannon
                const cannonCenterY = this.cannon.y - this.cannon.h / 2;
                const distToCannon = Math.hypot(ast.x - this.cannon.x, ast.y - cannonCenterY);

                if (distToCannon <= ast.radius + 18) {
                    // Impact!
                    if (this.cannon.hasShield) {
                        // Shield absorbs hit
                        this.cannon.hasShield = false;
                        this.audio.playShieldBreak();
                        this.particles.spawnShatter(this.cannon.x, cannonCenterY, '#39ff14', 16);
                        this.updateHUD();

                        // Knock asteroid away
                        ast.vy = -350;
                        ast.vx = (ast.x < this.cannon.x ? -1 : 1) * 200;
                    } else {
                        // Direct hit - Game Over!
                        this.gameOver();
                        return;
                    }
                }
            }

            // Update Drops (Coins & Power-ups)
            for (let i = this.drops.length - 1; i >= 0; i--) {
                const d = this.drops[i];
                d.y += d.vy * dt;

                // Remove when fallen off screen
                if (d.y > this.GROUND_Y + 40) {
                    this.drops.splice(i, 1);
                    continue;
                }

                // Collect check with cannon
                const dist = Math.hypot(d.x - this.cannon.x, d.y - (this.cannon.y - 16));
                if (dist <= d.radius + 24) {
                    this.drops.splice(i, 1);

                    if (d.type === 'coin') {
                        this.coins++;
                        this.score += 250;
                        this.audio.playCoin();
                        this.particles.spawnScorePopup(d.x, d.y - 10, '+250', '#ffea00');
                    } else if (d.type === 'spread') {
                        this.cannon.spreadTimer = 8;
                        this.audio.playPowerup();
                        this.particles.spawnScorePopup(d.x, d.y - 10, 'TRIPLE SHOT!', '#00f0ff');
                    } else if (d.type === 'rapid') {
                        this.cannon.rapidTimer = 8;
                        this.audio.playPowerup();
                        this.particles.spawnScorePopup(d.x, d.y - 10, 'RAPID FIRE!', '#ffea00');
                    } else if (d.type === 'shield') {
                        this.cannon.hasShield = true;
                        this.audio.playPowerup();
                        this.particles.spawnScorePopup(d.x, d.y - 10, 'SHIELD ON!', '#39ff14');
                    }
                    this.updateHUD();
                }
            }

            // Wave Spawning
            if (this.waveRemainingSpawns > 0) {
                this.spawnTimer -= dt;
                if (this.spawnTimer <= 0) {
                    this.spawnAsteroid();
                    this.waveRemainingSpawns--;
                    this.spawnTimer = Math.max(1.5, 3.2 - this.wave * 0.2);
                }
            } else if (this.asteroids.length === 0) {
                // Wave Complete! Next wave
                this.score += this.wave * 1000;
                this.particles.spawnScorePopup(this.V_WIDTH / 2, 260, `WAVE ${this.wave} CLEAR!`, '#39ff14');
                this.initWave(this.wave + 1);
            }
        }

        // --- Main Render Loop ---
        draw() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            // 1. Draw Synthwave Gradient & Horizon
            this.drawBackground(ctx);

            // 2. Draw Lasers
            this.drawLasers(ctx);

            // 3. Draw Asteroids
            this.drawAsteroids(ctx);

            // 4. Draw Drops (Coins & Powerups)
            this.drawDrops(ctx);

            // 5. Draw Cannon
            if (this.state !== 'GAMEOVER') {
                this.drawCannon(ctx);
            }

            // 6. Draw Particles & Popups
            this.particles.draw(ctx);

            // 7. State Overlays
            if (this.state === 'READY') {
                this.drawReadyScreen(ctx);
            } else if (this.state === 'GAMEOVER') {
                this.drawGameOverScreen(ctx);
            } else if (this.state === 'PAUSED') {
                this.drawPauseScreen(ctx);
            }
        }

        drawBackground(ctx) {
            // Sky gradient
            const grad = ctx.createLinearGradient(0, 0, 0, this.V_HEIGHT);
            grad.addColorStop(0, '#040510');
            grad.addColorStop(0.5, '#110b26');
            grad.addColorStop(1, '#250836');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            // Ground floor
            ctx.save();
            ctx.fillStyle = '#060714';
            ctx.fillRect(0, this.GROUND_Y, this.V_WIDTH, this.V_HEIGHT - this.GROUND_Y);

            // Neon floor rim
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.moveTo(0, this.GROUND_Y);
            ctx.lineTo(this.V_WIDTH, this.GROUND_Y);
            ctx.stroke();

            // Floor grid perspective lines
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
            ctx.lineWidth = 1;
            ctx.shadowBlur = 0;
            for (let x = 0; x <= this.V_WIDTH; x += 36) {
                ctx.beginPath();
                ctx.moveTo(x, this.GROUND_Y);
                ctx.lineTo(x, this.V_HEIGHT);
                ctx.stroke();
            }
            ctx.restore();
        }

        drawLasers(ctx) {
            ctx.save();
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 4;
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 10;
            ctx.lineCap = 'round';

            for (const l of this.lasers) {
                ctx.beginPath();
                ctx.moveTo(l.x, l.y);
                ctx.lineTo(l.x, l.y + 14);
                ctx.stroke();
            }
            ctx.restore();
        }

        drawAsteroids(ctx) {
            for (const ast of this.asteroids) {
                ctx.save();
                ctx.translate(ast.x, ast.y);
                ctx.scale(1, ast.squash);

                // Outer Glowing Halo
                ctx.beginPath();
                ctx.arc(0, 0, ast.radius, 0, Math.PI * 2);
                ctx.fillStyle = ast.colorGlow;
                ctx.fill();

                // Solid Neon Asteroid Body
                ctx.beginPath();
                ctx.arc(0, 0, ast.radius - 2, 0, Math.PI * 2);
                ctx.fillStyle = '#0a0d24';
                ctx.fill();

                ctx.strokeStyle = ast.colorMain;
                ctx.lineWidth = 3;
                ctx.shadowColor = ast.colorMain;
                ctx.shadowBlur = 12;
                ctx.stroke();

                // Inner geometric facet ring
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
                ctx.lineWidth = 1;
                ctx.shadowBlur = 0;
                ctx.beginPath();
                ctx.arc(0, 0, ast.radius * 0.65, 0, Math.PI * 2);
                ctx.stroke();

                // Centered HP Number
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 6;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const fontSize = ast.radius >= 34 ? 13 : ast.radius >= 24 ? 10 : 8;
                ctx.font = `${fontSize}px "Press Start 2P"`;
                ctx.fillText(ast.hp, 0, 0);

                ctx.restore();
            }
        }

        drawDrops(ctx) {
            for (const d of this.drops) {
                ctx.save();
                ctx.translate(d.x, d.y);

                if (d.type === 'coin') {
                    // Golden Star Coin
                    ctx.fillStyle = '#ffea00';
                    ctx.shadowColor = '#ffea00';
                    ctx.shadowBlur = 12;
                    ctx.beginPath();
                    ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = '#060714';
                    ctx.font = '9px "Press Start 2P"';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('★', 0, 0);
                } else {
                    // Power-up Capsule
                    let color = d.type === 'spread' ? '#00f0ff' : d.type === 'rapid' ? '#ffea00' : '#39ff14';
                    let label = d.type === 'spread' ? '3X' : d.type === 'rapid' ? '⚡' : '🛡️';

                    ctx.fillStyle = color;
                    ctx.shadowColor = color;
                    ctx.shadowBlur = 12;
                    ctx.fillRect(-d.radius, -d.radius, d.radius * 2, d.radius * 2);

                    ctx.fillStyle = '#060714';
                    ctx.font = '8px "Press Start 2P"';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(label, 0, 0);
                }
                ctx.restore();
            }
        }

        drawCannon(ctx) {
            const cx = this.cannon.x;
            const cy = this.cannon.y;

            ctx.save();

            // Active Shield Dome
            if (this.cannon.hasShield) {
                ctx.save();
                ctx.strokeStyle = '#39ff14';
                ctx.lineWidth = 3;
                ctx.shadowColor = '#39ff14';
                ctx.shadowBlur = 16;
                ctx.fillStyle = 'rgba(57, 255, 20, 0.15)';
                ctx.beginPath();
                ctx.arc(cx, cy - 14, 38, Math.PI, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }

            // Dual Turret Barrels
            ctx.fillStyle = '#00f0ff';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 10;
            ctx.fillRect(cx - 10, cy - 30, 6, 16);
            ctx.fillRect(cx + 4, cy - 30, 6, 16);

            // Cannon Tank Body
            ctx.fillStyle = '#0c1228';
            ctx.fillRect(cx - 24, cy - 18, 48, 18);

            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(cx - 24, cy - 18, 48, 18);

            // Glowing Tank Core
            ctx.fillStyle = this.cannon.rapidTimer > 0 ? '#ffea00' : '#ff007f';
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = 10;
            ctx.fillRect(cx - 6, cy - 12, 12, 8);

            // Wheel Treads
            ctx.fillStyle = '#060814';
            ctx.strokeStyle = '#8899aa';
            ctx.lineWidth = 1.5;
            ctx.shadowBlur = 0;
            ctx.strokeRect(cx - 26, cy - 4, 52, 6);

            ctx.restore();
        }

        drawReadyScreen(ctx) {
            ctx.save();
            ctx.textAlign = 'center';

            ctx.font = '22px "Press Start 2P"';
            ctx.fillStyle = '#00f0ff';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 18;
            ctx.fillText('NEON CANNON', this.V_WIDTH / 2, 280);

            ctx.font = '10px "Press Start 2P"';
            ctx.fillStyle = '#ffea00';
            ctx.shadowColor = '#ffea00';
            ctx.shadowBlur = 8;
            ctx.fillText(`BEST RECORD: ${this.highScore}`, this.V_WIDTH / 2, 320);

            const blink = Math.sin(performance.now() * 0.006) > 0;
            if (blink) {
                ctx.font = '10px "Press Start 2P"';
                ctx.fillStyle = '#ffffff';
                ctx.shadowBlur = 0;
                ctx.fillText('SLIDE OR CLICK TO START', this.V_WIDTH / 2, 380);
            }
            ctx.restore();
        }

        drawGameOverScreen(ctx) {
            ctx.save();
            ctx.fillStyle = 'rgba(6, 7, 20, 0.75)';
            ctx.fillRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            ctx.textAlign = 'center';
            ctx.font = '24px "Press Start 2P"';
            ctx.fillStyle = '#ff007f';
            ctx.shadowColor = '#ff007f';
            ctx.shadowBlur = 20;
            ctx.fillText('GAME OVER', this.V_WIDTH / 2, 250);

            ctx.font = '13px "Press Start 2P"';
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 0;
            ctx.fillText(`SCORE: ${this.score}`, this.V_WIDTH / 2, 300);

            ctx.font = '10px "Press Start 2P"';
            ctx.fillStyle = '#ffea00';
            ctx.shadowColor = '#ffea00';
            ctx.shadowBlur = 6;
            ctx.fillText(`WAVE REACHED: ${this.wave}`, this.V_WIDTH / 2, 335);

            ctx.font = '9px "Press Start 2P"';
            ctx.fillStyle = '#00f0ff';
            ctx.shadowBlur = 0;
            ctx.fillText(`★ COINS COLLECTED: ${this.coins}`, this.V_WIDTH / 2, 370);
            ctx.fillText(`BEST HIGH SCORE: ${this.highScore}`, this.V_WIDTH / 2, 395);

            const blink = Math.sin(performance.now() * 0.006) > 0;
            if (blink) {
                ctx.font = '10px "Press Start 2P"';
                ctx.fillStyle = '#39ff14';
                ctx.shadowColor = '#39ff14';
                ctx.shadowBlur = 8;
                ctx.fillText('TAP OR PRESS SPACE TO RETRY', this.V_WIDTH / 2, 460);
            }
            ctx.restore();
        }

        drawPauseScreen(ctx) {
            ctx.save();
            ctx.fillStyle = 'rgba(6, 7, 20, 0.75)';
            ctx.fillRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            ctx.textAlign = 'center';
            ctx.font = '22px "Press Start 2P"';
            ctx.fillStyle = '#00f0ff';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 15;
            ctx.fillText('PAUSED', this.V_WIDTH / 2, 350);

            ctx.font = '9px "Press Start 2P"';
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 0;
            ctx.fillText('PRESS P, ESC OR TAP RESUME', this.V_WIDTH / 2, 400);
            ctx.restore();
        }

        loop(time) {
            const dt = Math.min((time - this.lastTime) / 1000, 0.1);
            this.lastTime = time;

            this.update(dt);
            this.draw();

            requestAnimationFrame((t) => this.loop(t));
        }
    }

    // Initialize Game on DOM ready
    window.addEventListener('DOMContentLoaded', () => {
        window.game = new NeonCannonGame();
    });
})();

