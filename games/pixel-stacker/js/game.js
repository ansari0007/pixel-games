/* ==========================================================================
   PIXEL STACKER — Pure HTML5 Canvas & Web Audio API
   Retro Synthwave Precision Tower Stacker
   ========================================================================== */

(function () {
    'use strict';

    // --- Audio Engine (Procedural Pentatonic Chimes & FX) ---
    class StackerAudio {
        constructor() {
            this.ctx = null;
            this.enabled = true;
            this.masterVolume = 0.35;

            // Load saved preference
            const saved = localStorage.getItem('pixel_stacker_sound');
            if (saved !== null) {
                this.enabled = saved === 'true';
            }

            // Ascending musical scale (Pentatonic Major / Diatonic)
            this.notes = [
                261.63, // C4
                293.66, // D4
                329.63, // E4
                392.00, // G4
                440.00, // A4
                523.25, // C5
                587.33, // D5
                659.25, // E5
                783.99, // G5
                880.00, // A5
                1046.50, // C6
                1174.66, // D6
                1318.51  // E6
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
            localStorage.setItem('pixel_stacker_sound', this.enabled);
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

        playDropNote(noteIndex) {
            if (!this.enabled || !this.ctx) return;
            const freq = this.notes[noteIndex % this.notes.length];
            this.playTone(freq, 0.28, 'triangle', true, 0.7);
            // Subtle harmonic overtone
            this.playTone(freq * 2, 0.18, 'sine', true, 0.3);
        }

        playPerfectChime(combo) {
            if (!this.enabled || !this.ctx) return;
            try {
                const baseNote = this.notes[Math.min(combo + 4, this.notes.length - 1)];
                const chord = [baseNote, baseNote * 1.25, baseNote * 1.5]; // Major triad

                chord.forEach((f, i) => {
                    setTimeout(() => {
                        this.playTone(f, 0.38, 'sine', true, 0.6);
                        this.playTone(f * 2, 0.22, 'triangle', true, 0.3);
                    }, i * 35);
                });
            } catch (e) {}
        }

        playSlice() {
            if (!this.enabled || !this.ctx) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(380, now);
                osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);

                gain.gain.setValueAtTime(this.masterVolume * 0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.15);
            } catch (e) {}
        }

        playComboBonus() {
            if (!this.enabled || !this.ctx) return;
            const arpeggio = [523.25, 659.25, 783.99, 1046.50]; // C E G C
            arpeggio.forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.3, 'triangle', true, 0.6), i * 60);
            });
        }

        playGameOver() {
            if (!this.enabled || !this.ctx) return;
            const notes = [293.66, 277.18, 261.63, 246.94]; // Downward chromatic
            notes.forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.28, 'sawtooth', true, 0.6), i * 90);
            });
        }
    }

    // --- Particle System ---
    class ParticleSystem {
        constructor() {
            this.particles = [];
        }

        spawnSparks(x, y, width, color = '#ffffff', count = 16) {
            for (let i = 0; i < count; i++) {
                const px = x + Math.random() * width;
                const angle = Math.random() * Math.PI * 2;
                const speed = Math.random() * 180 + 60;
                this.particles.push({
                    x: px,
                    y: y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 60,
                    size: Math.random() * 4 + 2,
                    color: color,
                    alpha: 1.0,
                    life: Math.random() * 0.4 + 0.3,
                    gravity: 600
                });
            }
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
        }

        draw(ctx, cameraY) {
            ctx.save();
            for (const p of this.particles) {
                ctx.save();
                ctx.fillStyle = p.color;
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 8;
                ctx.fillRect(p.x, p.y + cameraY, p.size, p.size);
                ctx.restore();
            }
            ctx.restore();
        }

        clear() {
            this.particles.length = 0;
        }
    }

    // --- Main Game Class ---
    class PixelStackerGame {
        constructor() {
            this.canvas = document.getElementById('game-canvas');
            this.ctx = this.canvas.getContext('2d');
            this.audio = new StackerAudio();
            this.particles = new ParticleSystem();

            // Virtual standard vertical resolution
            this.V_WIDTH = 540;
            this.V_HEIGHT = 800;
            this.canvas.width = this.V_WIDTH;
            this.canvas.height = this.V_HEIGHT;

            this.BLOCK_HEIGHT = 34;
            this.BASE_WIDTH = 300;
            this.BASE_Y = 680;

            // State
            this.state = 'READY'; // READY, PLAYING, PAUSED, GAMEOVER
            this.score = 0;
            this.highScore = parseInt(localStorage.getItem('pixel_stacker_highscore') || '0', 10);
            this.perfectDrops = 0;
            this.combo = 0;
            this.maxCombo = 0;

            // Stack of landed blocks
            this.stack = [];

            // Moving current block
            this.currentBlock = null;

            // Falling sliced pieces
            this.fallingPieces = [];

            // Camera offset (smooth vertical scrolling as tower rises)
            this.cameraY = 0;
            this.targetCameraY = 0;

            this.lastTime = performance.now();

            this.initDOM();
            this.initEvents();
            this.resetGame();

            // Start loop
            requestAnimationFrame((t) => this.loop(t));
        }

        initDOM() {
            this.scoreEl = document.getElementById('current-score');
            this.comboBadge = document.getElementById('combo-badge');
            this.btnSound = document.getElementById('btn-sound');
            this.btnPause = document.getElementById('btn-pause');
            this.btnRestart = document.getElementById('btn-restart');
            this.tapPrompt = document.getElementById('tap-prompt');

            if (this.btnSound) {
                this.btnSound.textContent = this.audio.enabled ? '🔊 SOUND' : '🔇 MUTED';
            }
        }

        initEvents() {
            // Keyboard controls
            window.addEventListener('keydown', (e) => {
                if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
                    e.preventDefault();
                    this.onAction();
                } else if (e.code === 'KeyP' || e.code === 'Escape') {
                    e.preventDefault();
                    this.togglePause();
                } else if (e.code === 'KeyR') {
                    e.preventDefault();
                    this.resetGame();
                }
            });

            // Touch / Mouse controls
            const container = document.getElementById('game-container');
            const handleAction = (e) => {
                if (e.target.closest('.action-btn') || e.target.closest('.back-btn')) {
                    return;
                }
                e.preventDefault();
                this.audio.init();
                this.onAction();
            };

            container.addEventListener('pointerdown', handleAction);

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

        getColorForLevel(level) {
            // Dynamic synthwave color gradient: shifts through cyan, magenta, purple, gold, lime
            const hue = (185 + level * 7.5) % 360;
            return {
                main: `hsl(${hue}, 95%, 55%)`,
                highlight: `hsl(${hue}, 100%, 75%)`,
                shadow: `hsl(${hue}, 85%, 35%)`,
                hue: hue
            };
        }

        resetGame() {
            this.state = 'READY';
            this.score = 0;
            this.combo = 0;
            this.perfectDrops = 0;
            this.cameraY = 0;
            this.targetCameraY = 0;
            this.fallingPieces.length = 0;
            this.particles.clear();

            // Initialize base block at bottom
            this.stack = [{
                x: (this.V_WIDTH - this.BASE_WIDTH) / 2,
                y: this.BASE_Y,
                width: this.BASE_WIDTH,
                color: this.getColorForLevel(0)
            }];

            // Spawn first moving block
            this.spawnNextBlock();

            this.updateScoreDisplay();
            if (this.tapPrompt) this.tapPrompt.style.display = 'flex';
            if (this.btnPause) this.btnPause.textContent = '⏸ PAUSE';
        }

        spawnNextBlock() {
            const topBlock = this.stack[this.stack.length - 1];
            const level = this.stack.length;
            const color = this.getColorForLevel(level);

            // Moving direction: alternates or starts from left/right
            const fromLeft = level % 2 === 0;
            const startX = fromLeft ? -topBlock.width : this.V_WIDTH;
            const speed = (260 + Math.min(level * 4, 280)) * (fromLeft ? 1 : -1);

            this.currentBlock = {
                x: startX,
                y: topBlock.y - this.BLOCK_HEIGHT,
                width: topBlock.width,
                speed: speed,
                color: color
            };
        }

        onAction() {
            if (this.state === 'READY') {
                this.state = 'PLAYING';
                if (this.tapPrompt) this.tapPrompt.style.display = 'none';
                this.dropBlock();
            } else if (this.state === 'PLAYING') {
                this.dropBlock();
            } else if (this.state === 'GAMEOVER') {
                this.resetGame();
            } else if (this.state === 'PAUSED') {
                this.togglePause();
            }
        }

        dropBlock() {
            if (!this.currentBlock) return;

            const current = this.currentBlock;
            const top = this.stack[this.stack.length - 1];
            const diff = current.x - top.x;

            // Check if missed completely
            if (current.x + current.width <= top.x || current.x >= top.x + top.width) {
                // Total miss! Falling whole block
                this.fallingPieces.push({
                    x: current.x,
                    y: current.y,
                    width: current.width,
                    color: current.color,
                    vy: 80,
                    ay: 1500,
                    rot: 0,
                    vrot: (current.speed > 0 ? 1 : -1) * 3
                });
                this.currentBlock = null;
                this.gameOver();
                return;
            }

            // Check for Perfect Alignment (within 3 pixels threshold)
            const isPerfect = Math.abs(diff) <= 3;

            let finalX, finalWidth;

            if (isPerfect) {
                // Snap to exact alignment
                finalX = top.x;
                finalWidth = current.width;
                this.combo++;
                this.perfectDrops++;
                if (this.combo > this.maxCombo) this.maxCombo = this.combo;

                this.audio.playPerfectChime(this.combo);
                this.showComboBadge(`PERFECT! x${this.combo}`);

                // Spawn sparkling particles along block seams
                this.particles.spawnSparks(finalX, current.y + this.BLOCK_HEIGHT, finalWidth, '#ffffff', 20);

                // Combo Bonus: Expand slab width by 8px after 3+ consecutive perfect drops
                if (this.combo >= 3 && finalWidth < this.BASE_WIDTH) {
                    finalWidth = Math.min(this.BASE_WIDTH, finalWidth + 10);
                    finalX = Math.max(0, finalX - 5);
                    this.audio.playComboBonus();
                    this.showComboBadge(`COMBO x${this.combo} (+WIDTH!)`);
                }
            } else {
                // Overhang sliced off!
                this.combo = 0;
                this.hideComboBadge();
                this.audio.playSlice();

                let sliceX, sliceWidth;

                if (diff > 0) {
                    // Overhang on the right
                    finalX = current.x;
                    finalWidth = top.x + top.width - current.x;
                    sliceX = top.x + top.width;
                    sliceWidth = current.x + current.width - (top.x + top.width);
                } else {
                    // Overhang on the left
                    finalX = top.x;
                    finalWidth = current.x + current.width - top.x;
                    sliceX = current.x;
                    sliceWidth = top.x - current.x;
                }

                // Add sliced falling piece
                this.fallingPieces.push({
                    x: sliceX,
                    y: current.y,
                    width: sliceWidth,
                    color: current.color,
                    vy: 60,
                    ay: 1500,
                    rot: 0,
                    vrot: (diff > 0 ? 1 : -1) * (Math.random() * 2 + 2)
                });

                // Spawn small debris sparks
                this.particles.spawnSparks(sliceX, current.y, sliceWidth, current.color.main, 10);

                // Play musical pitch on scale
                this.audio.playDropNote(this.stack.length);
            }

            // Check if too small
            if (finalWidth <= 3) {
                this.gameOver();
                return;
            }

            // Add block to stack
            this.stack.push({
                x: finalX,
                y: current.y,
                width: finalWidth,
                color: current.color
            });

            this.score = this.stack.length - 1;
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('pixel_stacker_highscore', this.highScore);
            }
            this.updateScoreDisplay();

            // Adjust target camera to smoothly keep top block in view
            const towerTopY = current.y;
            const desiredScreenY = 460;
            if (towerTopY - this.targetCameraY < desiredScreenY) {
                this.targetCameraY = desiredScreenY - towerTopY;
            }

            // Spawn next moving block
            this.spawnNextBlock();
        }

        showComboBadge(text) {
            if (!this.comboBadge) return;
            this.comboBadge.textContent = text;
            this.comboBadge.classList.remove('hidden');
        }

        hideComboBadge() {
            if (!this.comboBadge) return;
            this.comboBadge.classList.add('hidden');
        }

        updateScoreDisplay() {
            if (this.scoreEl) {
                this.scoreEl.textContent = this.score;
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
            this.hideComboBadge();
        }

        // --- Main Update Loop ---
        update(dt) {
            // Update falling slices
            for (let i = this.fallingPieces.length - 1; i >= 0; i--) {
                const piece = this.fallingPieces[i];
                piece.vy += piece.ay * dt;
                piece.y += piece.vy * dt;
                piece.rot += piece.vrot * dt;

                // Remove when off-screen
                if (piece.y + this.cameraY > this.V_HEIGHT + 100) {
                    this.fallingPieces.splice(i, 1);
                }
            }

            this.particles.update(dt);

            // Smooth camera vertical tracking
            this.cameraY += (this.targetCameraY - this.cameraY) * 9 * dt;

            if (this.state !== 'PLAYING' && this.state !== 'READY') return;

            // Move current oscillating block
            if (this.currentBlock) {
                this.currentBlock.x += this.currentBlock.speed * dt;

                const minX = -this.currentBlock.width - 20;
                const maxX = this.V_WIDTH + 20;

                // Bounce off edges
                if (this.currentBlock.x >= maxX && this.currentBlock.speed > 0) {
                    this.currentBlock.speed = -Math.abs(this.currentBlock.speed);
                } else if (this.currentBlock.x <= minX && this.currentBlock.speed < 0) {
                    this.currentBlock.speed = Math.abs(this.currentBlock.speed);
                }
            }
        }

        // --- Main Render Loop ---
        draw() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            // 1. Draw Synthwave Starfield & Background
            this.drawBackground(ctx);

            // 2. Draw Stacked Blocks
            this.drawStack(ctx);

            // 3. Draw Moving Block
            if (this.currentBlock) {
                this.drawBlock(ctx, this.currentBlock.x, this.currentBlock.y + this.cameraY, this.currentBlock.width, this.currentBlock.color, true);
            }

            // 4. Draw Falling Pieces
            this.drawFallingPieces(ctx);

            // 5. Draw Particles
            this.particles.draw(ctx, this.cameraY);

            // 6. Draw Game Over or Ready Screen
            if (this.state === 'GAMEOVER') {
                this.drawGameOverScreen(ctx);
            } else if (this.state === 'READY') {
                this.drawReadyScreen(ctx);
            } else if (this.state === 'PAUSED') {
                this.drawPauseScreen(ctx);
            }
        }

        drawBackground(ctx) {
            // Dynamic vertical sky gradient shifts from dusk city to deep space nebula as tower rises
            const progress = Math.min(1, this.score / 70);

            const grad = ctx.createLinearGradient(0, 0, 0, this.V_HEIGHT);
            if (progress < 0.4) {
                // City dusk skyline
                grad.addColorStop(0, '#040510');
                grad.addColorStop(0.6, '#140c2a');
                grad.addColorStop(1, '#2c0d38');
            } else if (progress < 0.8) {
                // Stratosphere aurora
                grad.addColorStop(0, '#03030c');
                grad.addColorStop(0.5, '#0b162c');
                grad.addColorStop(1, '#1e0828');
            } else {
                // Cosmic orbit space
                grad.addColorStop(0, '#000005');
                grad.addColorStop(0.5, '#0a0518');
                grad.addColorStop(1, '#180620');
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, this.V_WIDTH, this.V_HEIGHT);

            // Stars
            ctx.save();
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 40; i++) {
                const sx = (i * 47) % this.V_WIDTH;
                const sy = (i * 31 + Math.floor(this.cameraY * 0.2)) % this.V_HEIGHT;
                const size = (i % 3 === 0) ? 2 : 1;
                ctx.globalAlpha = 0.3 + (i % 5) * 0.15;
                ctx.fillRect(sx, sy, size, size);
            }
            ctx.restore();

            // Ground grid at start (scrolls down with camera)
            const groundScreenY = this.BASE_Y + this.BLOCK_HEIGHT + this.cameraY;
            if (groundScreenY < this.V_HEIGHT + 100) {
                ctx.save();
                ctx.fillStyle = '#060714';
                ctx.fillRect(0, groundScreenY, this.V_WIDTH, this.V_HEIGHT - groundScreenY);

                // Neon horizon rim
                ctx.strokeStyle = '#00f0ff';
                ctx.lineWidth = 3;
                ctx.shadowColor = '#00f0ff';
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.moveTo(0, groundScreenY);
                ctx.lineTo(this.V_WIDTH, groundScreenY);
                ctx.stroke();

                // Floor grid vertical lines
                ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
                ctx.lineWidth = 1;
                ctx.shadowBlur = 0;
                for (let x = 0; x <= this.V_WIDTH; x += 36) {
                    ctx.beginPath();
                    ctx.moveTo(x, groundScreenY);
                    ctx.lineTo(x, this.V_HEIGHT);
                    ctx.stroke();
                }
                ctx.restore();
            }
        }

        drawBlock(ctx, x, y, width, color, isMoving = false) {
            ctx.save();
            // Main block body
            ctx.fillStyle = color.main;
            ctx.fillRect(x, y, width, this.BLOCK_HEIGHT);

            // Top highlight rim (bevel edge)
            ctx.fillStyle = color.highlight;
            ctx.fillRect(x, y, width, 4);

            // Bottom shadow rim
            ctx.fillStyle = color.shadow;
            ctx.fillRect(x, y + this.BLOCK_HEIGHT - 4, width, 4);

            // Neon glowing stroke
            ctx.strokeStyle = color.highlight;
            ctx.lineWidth = 1.5;
            ctx.shadowColor = color.main;
            ctx.shadowBlur = isMoving ? 14 : 8;
            ctx.strokeRect(x, y, width, this.BLOCK_HEIGHT);
            ctx.restore();
        }

        drawStack(ctx) {
            for (let i = 0; i < this.stack.length; i++) {
                const b = this.stack[i];
                const screenY = b.y + this.cameraY;
                // Cull off-screen slabs
                if (screenY < -60 || screenY > this.V_HEIGHT + 60) continue;
                this.drawBlock(ctx, b.x, screenY, b.width, b.color, false);
            }
        }

        drawFallingPieces(ctx) {
            for (const piece of this.fallingPieces) {
                const screenY = piece.y + this.cameraY;
                if (screenY < -60 || screenY > this.V_HEIGHT + 100) continue;

                ctx.save();
                ctx.translate(piece.x + piece.width / 2, screenY + this.BLOCK_HEIGHT / 2);
                ctx.rotate(piece.rot);

                ctx.fillStyle = piece.color.main;
                ctx.fillRect(-piece.width / 2, -this.BLOCK_HEIGHT / 2, piece.width, this.BLOCK_HEIGHT);

                ctx.strokeStyle = piece.color.highlight;
                ctx.lineWidth = 1;
                ctx.strokeRect(-piece.width / 2, -this.BLOCK_HEIGHT / 2, piece.width, this.BLOCK_HEIGHT);

                ctx.restore();
            }
        }

        drawReadyScreen(ctx) {
            ctx.save();
            ctx.textAlign = 'center';

            ctx.font = '22px "Press Start 2P"';
            ctx.fillStyle = '#00f0ff';
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 15;
            ctx.fillText('PIXEL STACKER', this.V_WIDTH / 2, 280);

            ctx.font = '9px "Press Start 2P"';
            ctx.fillStyle = '#ffea00';
            ctx.shadowColor = '#ffea00';
            ctx.shadowBlur = 8;
            ctx.fillText(`BEST TOWER: ${this.highScore} FLOORS`, this.V_WIDTH / 2, 320);

            const blink = Math.sin(performance.now() * 0.006) > 0;
            if (blink) {
                ctx.font = '10px "Press Start 2P"';
                ctx.fillStyle = '#ffffff';
                ctx.shadowBlur = 0;
                ctx.fillText('TAP SCREEN OR PRESS SPACE', this.V_WIDTH / 2, 380);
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
            ctx.fillText('GAME OVER', this.V_WIDTH / 2, 260);

            ctx.font = '13px "Press Start 2P"';
            ctx.fillStyle = '#ffffff';
            ctx.shadowBlur = 0;
            ctx.fillText(`FLOORS: ${this.score}`, this.V_WIDTH / 2, 310);

            ctx.font = '10px "Press Start 2P"';
            ctx.fillStyle = '#ffea00';
            ctx.shadowColor = '#ffea00';
            ctx.shadowBlur = 6;
            ctx.fillText(`BEST RECORD: ${this.highScore}`, this.V_WIDTH / 2, 345);

            ctx.font = '9px "Press Start 2P"';
            ctx.fillStyle = '#00f0ff';
            ctx.shadowBlur = 0;
            ctx.fillText(`PERFECT DROPS: ${this.perfectDrops}`, this.V_WIDTH / 2, 380);
            ctx.fillText(`MAX COMBO: x${this.maxCombo}`, this.V_WIDTH / 2, 405);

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
        window.game = new PixelStackerGame();
    });
})();

