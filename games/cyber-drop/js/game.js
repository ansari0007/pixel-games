/* ==========================================================================
   CYBER DROP — Pure HTML5 Canvas & Web Audio API
   Retro Synthwave Physics Suika / 2048 Drop & Merge
   ========================================================================== */

(function () {
    'use strict';

    // --- Audio Engine (Procedural Notes & Merges) ---
    class DropAudio {
        constructor() {
            this.ctx = null;
            this.enabled = true;
            this.masterVolume = 0.35;

            const saved = localStorage.getItem('cyber_drop_sound');
            if (saved !== null) {
                this.enabled = saved === 'true';
            }

            // Ascending pentatonic/major merge scale
            this.mergeNotes = [
                261.63, // 2 -> C4
                293.66, // 4 -> D4
                329.63, // 8 -> E4
                392.00, // 16 -> G4
                440.00, // 32 -> A4
                523.25, // 64 -> C5
                587.33, // 128 -> D5
                659.25, // 256 -> E5
                783.99, // 512 -> G5
                880.00, // 1024 -> A5
                1046.50 // 2048 -> C6
            ];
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
            localStorage.setItem('cyber_drop_sound', this.enabled);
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

        playDrop() {
            if (!this.enabled || !this.ctx) return;
            this.playTone(340, 0.08, 'triangle', true, 0.4);
        }

        playThud(radius) {
            if (!this.enabled || !this.ctx) return;
            // Larger balls produce deeper bass thuds
            const freq = Math.max(70, 260 - radius * 2);
            this.playTone(freq, 0.12, 'sine', true, 0.35);
        }

        playMerge(tier) {
            if (!this.enabled || !this.ctx) return;
            try {
                const baseFreq = this.mergeNotes[Math.min(tier, this.mergeNotes.length - 1)];
                this.playTone(baseFreq, 0.28, 'triangle', true, 0.7);
                this.playTone(baseFreq * 1.5, 0.2, 'sine', true, 0.4);
            } catch (e) {}
        }

        playVictory() {
            if (!this.enabled || !this.ctx) return;
            const arpeggio = [523.25, 659.25, 783.99, 1046.50, 1318.51];
            arpeggio.forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.35, 'triangle', true, 0.6), i * 70);
            });
        }

        playGameOver() {
            if (!this.enabled || !this.ctx) return;
            const freqs = [300, 260, 220, 180, 140];
            freqs.forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.28, 'sawtooth', true, 0.6), i * 80);
            });
        }
    }

    // --- Particle System ---
    class ParticleSystem {
        constructor() {
            this.particles = [];
            this.popups = [];
        }

        spawnMergeBurst(x, y, color = '#ff007f', count = 18) {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const spd = Math.random() * 240 + 60;
                this.particles.push({
                    x, y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd,
                    size: Math.random() * 5 + 3,
                    color: color,
                    alpha: 1.0,
                    life: Math.random() * 0.4 + 0.3,
                    gravity: 300
                });
            }
        }

        spawnScorePopup(x, y, text, color = '#ffea00') {
            this.popups.push({
                x, y,
                text,
                color,
                vy: -50,
                alpha: 1.0,
                life: 0.7
            });
        }

        update(dt) {
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += p.gravity * dt;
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
                ctx.shadowBlur = 8;
                ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
                ctx.restore();
            }

            for (const pop of this.popups) {
                ctx.save();
                ctx.font = '11px "Press Start 2P"';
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

    // --- Orb Progression Definitions (Suika 2048 Style) ---
    const ORB_TIERS = [
        { tier: 0, val: 2,    r: 18, color: '#ff007f', border: '#ffffff', glow: 'rgba(255, 0, 127, 0.4)' },
        { tier: 1, val: 4,    r: 24, color: '#b026ff', border: '#ffffff', glow: 'rgba(176, 38, 255, 0.4)' },
        { tier: 2, val: 8,    r: 30, color: '#00f0ff', border: '#ffffff', glow: 'rgba(0, 240, 255, 0.4)' },
        { tier: 3, val: 16,   r: 36, color: '#39ff14', border: '#ffffff', glow: 'rgba(57, 255, 20, 0.4)' },
        { tier: 4, val: 32,   r: 43, color: '#ffea00', border: '#ffffff', glow: 'rgba(255, 234, 0, 0.4)' },
        { tier: 5, val: 64,   r: 50, color: '#ff7700', border: '#ffffff', glow: 'rgba(255, 119, 0, 0.4)' },
        { tier: 6, val: 128,  r: 58, color: '#ff0055', border: '#ffffff', glow: 'rgba(255, 0, 85, 0.4)' },
        { tier: 7, val: 256,  r: 66, color: '#00e5ff', border: '#ffffff', glow: 'rgba(0, 229, 255, 0.4)' },
        { tier: 8, val: 512,  r: 75, color: '#7700ff', border: '#ffffff', glow: 'rgba(119, 0, 255, 0.4)' },
        { tier: 9, val: 1024, r: 85, color: '#ffd700', border: '#ffffff', glow: 'rgba(255, 215, 0, 0.5)' },
        { tier: 10, val: 2048, r: 96, color: '#ffffff', border: '#00f0ff', glow: 'rgba(255, 255, 255, 0.6)', isMega: true }
    ];

    // --- Main Game Class ---
    class CyberDropGame {
        constructor() {
            this.canvas = document.getElementById('game-canvas');
            this.ctx = this.canvas.getContext('2d');
            this.audio = new DropAudio();
            this.particles = new ParticleSystem();

            // Virtual standard vertical resolution
            this.V_WIDTH = 540;
            this.V_HEIGHT = 800;
            this.canvas.width = this.V_WIDTH;
            this.canvas.height = this.V_HEIGHT;

            // Container bounds
            this.CONTAINER_LEFT = 40;
            this.CONTAINER_RIGHT = 500;
            this.CONTAINER_BOTTOM = 740;
            this.DANGER_Y = 200;
            this.DROPPER_Y = 130;

            // State
            this.state = 'READY'; // READY, PLAYING, PAUSED, GAMEOVER
            this.score = 0;
            this.highScore = parseInt(localStorage.getItem('cyber_drop_highscore') || '0', 10);
            this.mergesCount = 0;

            // Dropper
            this.dropperX = this.V_WIDTH / 2;
            this.targetDropperX = this.V_WIDTH / 2;
            this.currentOrbTier = 0;
            this.nextOrbTier = 1;
            this.canDrop = true;
            this.dropCooldown = 0;

            // Active orbs inside the container
            this.orbs = [];

            // Danger timer
            this.dangerTimer = 0;
            this.maxDangerDuration = 3.0; // 3 seconds above danger line = Game Over

            this.lastTime = performance.now();

            this.initDOM();
            this.initEvents();
            this.resetGame();

            requestAnimationFrame((t) => this.loop(t));
        }

        initDOM() {
            this.scoreEl = document.getElementById('stat-score');
            this.bestEl = document.getElementById('stat-best');
            this.nextOrbPreview = document.getElementById('next-orb-preview');
            this.dangerWarning = document.getElementById('danger-warning');
            this.btnSound = document.getElementById('btn-sound');
            this.btnPause = document.getElementById('btn-pause');
            this.btnRestart = document.getElementById('btn-restart');
            this.touchPrompt = document.getElementById('touch-prompt');

            if (this.btnSound) {
                this.btnSound.textContent = this.audio.enabled ? '🔊 SOUND' : '🔇 MUTED';
            }
        }

        initEvents() {
            // Keyboard controls
            window.addEventListener('keydown', (e) => {
                if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                    this.targetDropperX = Math.max(this.getMinDropperX(), this.targetDropperX - 40);
                } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                    this.targetDropperX = Math.min(this.getMaxDropperX(), this.targetDropperX + 40);
                } else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') {
                    e.preventDefault();
                    this.onDropAction();
                } else if (e.code === 'KeyP' || e.code === 'Escape') {
                    this.togglePause();
                } else if (e.code === 'KeyR') {
                    this.resetGame();
                }
            });

            // Touch / Mouse Pointer Navigation
            const container = document.getElementById('game-container');

            const updateAimX = (clientX) => {
                const rect = this.canvas.getBoundingClientRect();
                const scaleX = this.V_WIDTH / rect.width;
                const canvasX = (clientX - rect.left) * scaleX;
                this.targetDropperX = Math.max(this.getMinDropperX(), Math.min(this.getMaxDropperX(), canvasX));
            };

            container.addEventListener('pointerdown', (e) => {
                if (e.target.closest('.action-btn') || e.target.closest('.back-btn')) return;
                e.preventDefault();
                this.audio.init();
                updateAimX(e.clientX);
            });

            container.addEventListener('pointermove', (e) => {
                if (this.state === 'PLAYING' || this.state === 'READY') {
                    updateAimX(e.clientX);
                }
            });

            container.addEventListener('pointerup', (e) => {
                if (e.target.closest('.action-btn') || e.target.closest('.back-btn')) return;
                e.preventDefault();
                this.onDropAction();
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

        getMinDropperX() {
            const r = ORB_TIERS[this.currentOrbTier].r;
            return this.CONTAINER_LEFT + r + 4;
        }

        getMaxDropperX() {
            const r = ORB_TIERS[this.currentOrbTier].r;
            return this.CONTAINER_RIGHT - r - 4;
        }

        resetGame() {
            this.state = 'READY';
            this.score = 0;
            this.mergesCount = 0;
            this.dangerTimer = 0;
            this.orbs.length = 0;
            this.particles.clear();

            this.currentOrbTier = this.getRandomSpawnTier();
            this.nextOrbTier = this.getRandomSpawnTier();
            this.canDrop = true;
            this.dropCooldown = 0;

            this.updateHUD();
            if (this.touchPrompt) this.touchPrompt.style.display = 'flex';
            if (this.btnPause) this.btnPause.textContent = '⏸ PAUSE';
        }

        getRandomSpawnTier() {
            // Drops start from tiers 0 to 3 (2, 4, 8, 16)
            const weights = [0.45, 0.32, 0.16, 0.07];
            const rand = Math.random();
            let sum = 0;
            for (let i = 0; i < weights.length; i++) {
                sum += weights[i];
                if (rand < sum) return i;
            }
            return 0;
        }

        onDropAction() {
            if (this.state === 'READY') {
                this.state = 'PLAYING';
                if (this.touchPrompt) this.touchPrompt.style.display = 'none';
                this.dropCurrentOrb();
            } else if (this.state === 'PLAYING') {
                this.dropCurrentOrb();
            } else if (this.state === 'GAMEOVER') {
                this.resetGame();
            } else if (this.state === 'PAUSED') {
                this.togglePause();
            }
        }

        dropCurrentOrb() {
            if (!this.canDrop || this.dropCooldown > 0) return;

            const t = ORB_TIERS[this.currentOrbTier];
            this.orbs.push({
                x: this.dropperX,
                y: this.DROPPER_Y,
                vx: 0,
                vy: 80,
                radius: t.r,
                tier: t.tier,
                val: t.val,
                color: t.color,
                border: t.border,
                glow: t.glow,
                isMega: t.isMega || false,
                settled: false,
                merging: false,
                scale: 1.0
            });

            this.audio.playDrop();

            // Load next orb
            this.canDrop = false;
            this.dropCooldown = 0.45;
            this.currentOrbTier = this.nextOrbTier;
            this.nextOrbTier = this.getRandomSpawnTier();

            this.updateHUD();
        }

        updateHUD() {
            if (this.scoreEl) this.scoreEl.textContent = this.score;
            if (this.bestEl) this.bestEl.textContent = this.highScore;

            if (this.nextOrbPreview) {
                const nextTier = ORB_TIERS[this.nextOrbTier];
                this.nextOrbPreview.style.background = nextTier.color;
                this.nextOrbPreview.style.boxShadow = `0 0 10px ${nextTier.color}`;
            }

            if (this.dangerWarning) {
                this.dangerWarning.classList.toggle('hidden', this.dangerTimer <= 0.6);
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
            if (this.dangerWarning) this.dangerWarning.classList.add('hidden');
        }

        // --- Main Update Loop ---
        update(dt) {
            this.particles.update(dt);

            if (this.state !== 'PLAYING' && this.state !== 'READY') return;

            // Dropper smooth movement
            this.dropperX += (this.targetDropperX - this.dropperX) * 18 * dt;

            // Drop cooldown tick
            if (this.dropCooldown > 0) {
                this.dropCooldown -= dt;
                if (this.dropCooldown <= 0) {
                    this.canDrop = true;
                }
            }

            // Physics Update (Iterative Circle & Boundary Solver)
            const gravity = 880;
            const restitution = 0.35;
            const friction = 0.985;

            // 1. Apply gravity & velocities
            for (const orb of this.orbs) {
                if (orb.merging) continue;
                orb.vy += gravity * dt;
                orb.x += orb.vx * dt;
                orb.y += orb.vy * dt;
                orb.vx *= friction;
                orb.vy *= friction;

                // Scale animation for newly spawned/merged orbs
                if (orb.scale < 1.0) {
                    orb.scale = Math.min(1.0, orb.scale + dt * 6);
                }
            }

            // 2. Resolve Collisions (multiple relaxation passes for rock-solid stability)
            const iterations = 5;
            for (let iter = 0; iter < iterations; iter++) {
                // Wall & Floor collisions
                for (const orb of this.orbs) {
                    if (orb.merging) continue;

                    // Left wall
                    if (orb.x - orb.radius < this.CONTAINER_LEFT) {
                        orb.x = this.CONTAINER_LEFT + orb.radius;
                        orb.vx = -orb.vx * restitution;
                    }
                    // Right wall
                    if (orb.x + orb.radius > this.CONTAINER_RIGHT) {
                        orb.x = this.CONTAINER_RIGHT - orb.radius;
                        orb.vx = -orb.vx * restitution;
                    }
                    // Bottom floor
                    if (orb.y + orb.radius > this.CONTAINER_BOTTOM) {
                        orb.y = this.CONTAINER_BOTTOM - orb.radius;
                        if (Math.abs(orb.vy) > 30) {
                            this.audio.playThud(orb.radius);
                        }
                        orb.vy = -orb.vy * restitution;
                        orb.vx *= 0.92;
                    }
                }

                // Circle vs Circle collisions
                for (let i = 0; i < this.orbs.length; i++) {
                    const c1 = this.orbs[i];
                    if (c1.merging) continue;

                    for (let j = i + 1; j < this.orbs.length; j++) {
                        const c2 = this.orbs[j];
                        if (c2.merging) continue;

                        const dx = c2.x - c1.x;
                        const dy = c2.y - c1.y;
                        const dist = Math.hypot(dx, dy);
                        const minDist = c1.radius + c2.radius;

                        if (dist < minDist && dist > 0.001) {
                            // Check for Merge!
                            if (c1.tier === c2.tier && c1.tier < ORB_TIERS.length - 1) {
                                // Merge triggered
                                c1.merging = true;
                                c2.merging = true;

                                const midX = (c1.x + c2.x) / 2;
                                const midY = (c1.y + c2.y) / 2;
                                const nextTierIndex = c1.tier + 1;
                                const nextTier = ORB_TIERS[nextTierIndex];

                                // Add score
                                const addScore = nextTier.val * 2;
                                this.score += addScore;
                                this.mergesCount++;
                                if (this.score > this.highScore) {
                                    this.highScore = this.score;
                                    localStorage.setItem('cyber_drop_highscore', this.highScore);
                                }

                                this.audio.playMerge(nextTierIndex);
                                this.particles.spawnMergeBurst(midX, midY, nextTier.color, 22);
                                this.particles.spawnScorePopup(midX, midY - 20, `+${addScore}`, nextTier.color);

                                if (nextTier.isMega) {
                                    this.audio.playVictory();
                                    this.particles.spawnScorePopup(midX, midY - 40, '2048 CYBER ORB!', '#ffffff');
                                }

                                // Spawn upgraded merged orb
                                setTimeout(() => {
                                    this.orbs.push({
                                        x: midX,
                                        y: midY,
                                        vx: (c1.vx + c2.vx) * 0.5,
                                        vy: (c1.vy + c2.vy) * 0.5 - 50,
                                        radius: nextTier.r,
                                        tier: nextTier.tier,
                                        val: nextTier.val,
                                        color: nextTier.color,
                                        border: nextTier.border,
                                        glow: nextTier.glow,
                                        isMega: nextTier.isMega || false,
                                        settled: true,
                                        merging: false,
                                        scale: 0.2 // Pop-in scale animation
                                    });
                                    this.updateHUD();
                                }, 20);

                                continue;
                            }

                            // Elastic collision separation
                            const overlap = (minDist - dist);
                            const nx = dx / dist;
                            const ny = dy / dist;

                            c1.x -= nx * overlap * 0.5;
                            c1.y -= ny * overlap * 0.5;
                            c2.x += nx * overlap * 0.5;
                            c2.y += ny * overlap * 0.5;

                            // Velocity impulse exchange
                            const kx = c1.vx - c2.vx;
                            const ky = c1.vy - c2.vy;
                            const p = 2 * (nx * kx + ny * ky) / 2;

                            c1.vx -= p * nx * restitution;
                            c1.vy -= p * ny * restitution;
                            c2.vx += p * nx * restitution;
                            c2.vy += p * ny * restitution;
                        }
                    }
                }
            }

            // Cleanup merged orbs
            this.orbs = this.orbs.filter(o => !o.merging);

            // Danger Line Check (Overflow detection)
            let isOverDanger = false;
            for (const orb of this.orbs) {
                // Must be settled and above danger line for overflow
                const isSlow = Math.abs(orb.vy) < 40 && Math.abs(orb.vx) < 40;
                if (isSlow && orb.y - orb.radius < this.DANGER_Y && orb.y > this.DROPPER_Y) {
                    isOverDanger = true;
                    break;
                }
            }

            if (isOverDanger) {
                this.dangerTimer += dt;
                if (this.dangerTimer >= this.maxDangerDuration) {
                    this.gameOver();
                    return;
                }
            } else {
                this.dangerTimer = Math.max(0, this.dangerTimer - dt * 1.5);
            }

            this.updateHUD();
        }

        // --- Main Render Loop ---
        draw() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            // 1. Draw Synthwave Gradient Background & Space Stars
            this.drawBackground(ctx);

            // 2. Draw Glass Container & Danger Line
            this.drawContainer(ctx);

            // 3. Draw Active Orbs
            this.drawOrbs(ctx);

            // 4. Draw Aiming Dropper & Trajectory
            if (this.state === 'PLAYING' || this.state === 'READY') {
                this.drawDropper(ctx);
            }

            // 5. Draw Particles & Popups
            this.particles.draw(ctx);

            // 6. State Overlays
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
            grad.addColorStop(0.5, '#100c28');
            grad.addColorStop(1, '#220836');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            // Background Stars
            ctx.save();
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 35; i++) {
                const sx = (i * 43) % this.V_WIDTH;
                const sy = (i * 29) % this.V_HEIGHT;
                const size = (i % 3 === 0) ? 2 : 1;
                ctx.globalAlpha = 0.25 + (i % 4) * 0.15;
                ctx.fillRect(sx, sy, size, size);
            }
            ctx.restore();
        }

        drawContainer(ctx) {
            ctx.save();

            // Glass container interior tint
            ctx.fillStyle = 'rgba(8, 12, 32, 0.65)';
            ctx.fillRect(this.CONTAINER_LEFT, this.DANGER_Y - 30, this.CONTAINER_RIGHT - this.CONTAINER_LEFT, this.CONTAINER_BOTTOM - (this.DANGER_Y - 30));

            // Neon Container Border Walls
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 3.5;
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 14;

            ctx.beginPath();
            ctx.moveTo(this.CONTAINER_LEFT, this.DANGER_Y - 30);
            ctx.lineTo(this.CONTAINER_LEFT, this.CONTAINER_BOTTOM);
            ctx.lineTo(this.CONTAINER_RIGHT, this.CONTAINER_BOTTOM);
            ctx.lineTo(this.CONTAINER_RIGHT, this.DANGER_Y - 30);
            ctx.stroke();

            // Danger Line
            const isDanger = this.dangerTimer > 0;
            ctx.strokeStyle = isDanger ? '#ff0055' : 'rgba(255, 0, 85, 0.4)';
            ctx.lineWidth = isDanger ? 2.5 : 1.5;
            ctx.shadowColor = '#ff0055';
            ctx.shadowBlur = isDanger ? 12 : 4;
            ctx.setLineDash([8, 6]);

            ctx.beginPath();
            ctx.moveTo(this.CONTAINER_LEFT, this.DANGER_Y);
            ctx.lineTo(this.CONTAINER_RIGHT, this.DANGER_Y);
            ctx.stroke();
            ctx.setLineDash([]);

            // Danger label
            ctx.fillStyle = isDanger ? '#ff0055' : 'rgba(255, 0, 85, 0.5)';
            ctx.font = '8px "Press Start 2P"';
            ctx.textAlign = 'right';
            ctx.fillText('LIMIT', this.CONTAINER_RIGHT - 8, this.DANGER_Y - 6);

            ctx.restore();
        }

        drawDropper(ctx) {
            const currentTier = ORB_TIERS[this.currentOrbTier];
            const dx = this.dropperX;
            const dy = this.DROPPER_Y;

            ctx.save();

            // Vertical Trajectory Line down into container
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(dx, dy + currentTier.r);
            ctx.lineTo(dx, this.CONTAINER_BOTTOM);
            ctx.stroke();
            ctx.setLineDash([]);

            // Dropper Nozzle
            ctx.fillStyle = '#00f0ff';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(dx - 12, dy - currentTier.r - 12);
            ctx.lineTo(dx + 12, dy - currentTier.r - 12);
            ctx.lineTo(dx, dy - currentTier.r - 2);
            ctx.closePath();
            ctx.fill();

            // Loaded Ready Orb
            if (this.canDrop) {
                this.drawOrbCircle(ctx, dx, dy, currentTier.r, currentTier, 1.0);
            }

            ctx.restore();
        }

        drawOrbs(ctx) {
            for (const orb of this.orbs) {
                if (orb.merging) continue;
                this.drawOrbCircle(ctx, orb.x, orb.y, orb.radius, orb, orb.scale);
            }
        }

        drawOrbCircle(ctx, x, y, radius, orbData, scale = 1.0) {
            ctx.save();
            ctx.translate(x, y);
            if (scale !== 1.0) ctx.scale(scale, scale);

            // Glowing Outer Ring
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.fillStyle = orbData.glow || 'rgba(0, 240, 255, 0.4)';
            ctx.fill();

            // Solid Orb Body
            ctx.beginPath();
            ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
            ctx.fillStyle = orbData.color;
            ctx.shadowColor = orbData.color;
            ctx.shadowBlur = 10;
            ctx.fill();

            // Bevel Highlight Rim
            ctx.strokeStyle = orbData.border || '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Glossy Reflection Arc
            ctx.beginPath();
            ctx.arc(-radius * 0.25, -radius * 0.25, radius * 0.5, Math.PI * 0.8, Math.PI * 1.6);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Centered Value Number
            ctx.fillStyle = (orbData.tier >= 9 || orbData.isMega) ? '#060714' : '#ffffff';
            ctx.shadowBlur = 0;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const fontSize = radius >= 50 ? 12 : radius >= 30 ? 10 : 8;
            ctx.font = `${fontSize}px "Press Start 2P"`;
            ctx.fillText(orbData.val, 0, 1);

            ctx.restore();
        }

        drawReadyScreen(ctx) {
            ctx.save();
            ctx.textAlign = 'center';

            ctx.font = '22px "Press Start 2P"';
            ctx.fillStyle = '#00f0ff';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 18;
            ctx.fillText('CYBER DROP', this.V_WIDTH / 2, 320);

            ctx.font = '9px "Press Start 2P"';
            ctx.fillStyle = '#ffea00';
            ctx.shadowColor = '#ffea00';
            ctx.shadowBlur = 8;
            ctx.fillText(`BEST RECORD: ${this.highScore}`, this.V_WIDTH / 2, 360);

            const blink = Math.sin(performance.now() * 0.006) > 0;
            if (blink) {
                ctx.font = '10px "Press Start 2P"';
                ctx.fillStyle = '#ffffff';
                ctx.shadowBlur = 0;
                ctx.fillText('DRAG OR CLICK TO START', this.V_WIDTH / 2, 420);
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
            ctx.fillText('GAME OVER', this.V_WIDTH / 2, 280);

            ctx.font = '13px "Press Start 2P"';
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 0;
            ctx.fillText(`SCORE: ${this.score}`, this.V_WIDTH / 2, 330);

            ctx.font = '10px "Press Start 2P"';
            ctx.fillStyle = '#ffea00';
            ctx.shadowColor = '#ffea00';
            ctx.shadowBlur = 6;
            ctx.fillText(`TOTAL MERGES: ${this.mergesCount}`, this.V_WIDTH / 2, 370);
            ctx.fillText(`HIGH SCORE: ${this.highScore}`, this.V_WIDTH / 2, 400);

            const blink = Math.sin(performance.now() * 0.006) > 0;
            if (blink) {
                ctx.font = '10px "Press Start 2P"';
                ctx.fillStyle = '#39ff14';
                ctx.shadowColor = '#39ff14';
                ctx.shadowBlur = 8;
                ctx.fillText('TAP OR PRESS SPACE TO RETRY', this.V_WIDTH / 2, 470);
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
            ctx.fillText('PAUSED', this.V_WIDTH / 2, 360);

            ctx.font = '9px "Press Start 2P"';
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 0;
            ctx.fillText('PRESS P, ESC OR TAP RESUME', this.V_WIDTH / 2, 410);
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
        window.game = new CyberDropGame();
    });
})();

