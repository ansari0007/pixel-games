/**
 * NEON HOCKEY — Cyber Synthwave Air Hockey
 * Free Pixel Games Portal (Vanilla JS & Canvas, Web Audio API)
 */

(function () {
    'use strict';

    // Canvas & Setup
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');

    // Virtual Dimensions
    const WIDTH = 540;
    const HEIGHT = 860;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    // Table Arena Boundaries
    const TABLE = {
        left: 40,
        right: 500,
        top: 45,
        bottom: 815,
        cornerRadius: 32,
        goalWidth: 176,
        goalLeft: (WIDTH - 176) / 2, // 182
        goalRight: (WIDTH + 176) / 2, // 358
        goalDepth: 35
    };

    // Goal Posts (Circle Colliders)
    const goalPosts = [
        { x: TABLE.goalLeft, y: TABLE.top, r: 10 },
        { x: TABLE.goalRight, y: TABLE.top, r: 10 },
        { x: TABLE.goalLeft, y: TABLE.bottom, r: 10 },
        { x: TABLE.goalRight, y: TABLE.bottom, r: 10 }
    ];

    // Audio Synthesizer
    class SoundEngine {
        constructor() {
            this.ctx = null;
            this.enabled = true;
        }

        init() {
            if (!this.ctx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    this.ctx = new AudioContext();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        }

        playHit(force = 1) {
            if (!this.enabled) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            const freq = Math.min(220 + force * 25, 600);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

            const vol = Math.min(0.2 + force * 0.05, 0.6);
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.09);
        }

        playWall(speed = 5) {
            if (!this.enabled) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            const freq = 450 + Math.min(speed * 15, 350);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + 0.06);

            gain.gain.setValueAtTime(0.25, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.06);
        }

        playGoal() {
            if (!this.enabled) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;

            // Siren / horn sweep
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.linearRampToValueAtTime(580, now + 0.25);
            osc.frequency.linearRampToValueAtTime(320, now + 0.5);
            osc.frequency.linearRampToValueAtTime(640, now + 0.75);

            gain.gain.setValueAtTime(0.35, now);
            gain.gain.linearRampToValueAtTime(0.35, now + 0.7);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 1.1);
        }

        playPowerup() {
            if (!this.enabled) return;
            this.init();
            if (!this.ctx) return;

            const notes = [440, 554.37, 659.25, 880];
            const now = this.ctx.currentTime;

            notes.forEach((freq, i) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + i * 0.05);

                gain.gain.setValueAtTime(0, now + i * 0.05);
                gain.gain.linearRampToValueAtTime(0.25, now + i * 0.05 + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.12);

                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.start(now + i * 0.05);
                osc.stop(now + i * 0.05 + 0.13);
            });
        }

        playVictory() {
            if (!this.enabled) return;
            this.init();
            if (!this.ctx) return;

            const melody = [523.25, 659.25, 783.99, 1046.5];
            const now = this.ctx.currentTime;

            melody.forEach((note, i) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(note, now + i * 0.12);

                gain.gain.setValueAtTime(0.3, now + i * 0.12);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.28);

                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.start(now + i * 0.12);
                osc.stop(now + i * 0.12 + 0.3);
            });
        }
    }

    const sound = new SoundEngine();

    // Game State Variables
    let isPaused = false;
    let isGameOver = false;
    let isTwoPlayer = false;
    let aiDifficulty = 'PRO'; // 'EASY', 'MED', 'PRO', 'HARD'
    const TARGET_SCORE = 7;

    let p1Score = 0;
    let p2Score = 0;

    let matchStartTime = Date.now();
    let totalHits = 0;
    let maxPuckSpeed = 0;

    let resetTimer = 0;
    let goalCelebrationTimer = 0;
    let lastScorer = null;

    // Power-up States
    let p1ShieldTime = 0;
    let p2ShieldTime = 0;
    let p1MegaTime = 0;
    let p2MegaTime = 0;
    let hyperPuckTime = 0;

    // Power-Up Drops on Table
    let activePowerup = null; // { x, y, type: 'HYPER'|'SHIELD'|'MEGA'|'MULTI', radius: 18, pulse: 0 }
    let nextPowerupSpawn = 450; // frames until next item

    // Mallet / Paddle Entity
    class Mallet {
        constructor(x, y, color, isP1) {
            this.homeX = x;
            this.homeY = y;
            this.x = x;
            this.y = y;
            this.prevX = x;
            this.prevY = y;
            this.vx = 0;
            this.vy = 0;
            this.baseRadius = 34;
            this.radius = 34;
            this.color = color;
            this.isP1 = isP1;
            this.touchId = null;

            // Target position from user input or AI
            this.targetX = x;
            this.targetY = y;
        }

        reset() {
            this.x = this.homeX;
            this.y = this.homeY;
            this.targetX = this.homeX;
            this.targetY = this.homeY;
            this.prevX = this.homeX;
            this.prevY = this.homeY;
            this.vx = 0;
            this.vy = 0;
            this.radius = this.baseRadius;
        }

        update() {
            // Apply Mega Mallet buff
            const isMega = this.isP1 ? p1MegaTime > 0 : p2MegaTime > 0;
            const targetRadius = isMega ? 46 : this.baseRadius;
            this.radius += (targetRadius - this.radius) * 0.15;

            // Save previous position
            this.prevX = this.x;
            this.prevY = this.y;

            // Move smoothly towards target
            const dx = this.targetX - this.x;
            const dy = this.targetY - this.y;

            // Max paddle speed clamp to keep collision physics stable
            const maxSpeed = 30;
            const dist = Math.hypot(dx, dy);

            if (dist > maxSpeed) {
                this.x += (dx / dist) * maxSpeed;
                this.y += (dy / dist) * maxSpeed;
            } else {
                this.x = this.targetX;
                this.y = this.targetY;
            }

            // Boundary Constraints
            const r = this.radius;
            const minX = TABLE.left + r + 2;
            const maxX = TABLE.right - r - 2;

            if (this.x < minX) this.x = minX;
            if (this.x > maxX) this.x = maxX;

            if (this.isP1) {
                // Bottom player court
                const minY = (HEIGHT / 2) + r + 8;
                const maxY = TABLE.bottom - r - 4;
                if (this.y < minY) this.y = minY;
                if (this.y > maxY) this.y = maxY;
            } else {
                // Top player court
                const minY = TABLE.top + r + 4;
                const maxY = (HEIGHT / 2) - r - 8;
                if (this.y < minY) this.y = minY;
                if (this.y > maxY) this.y = maxY;
            }

            // Calculate actual velocity
            this.vx = this.x - this.prevX;
            this.vy = this.y - this.prevY;
        }

        draw() {
            ctx.save();

            // Glow Aura
            ctx.shadowBlur = 18;
            ctx.shadowColor = this.color;

            // Outer bumper ring
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();

            // Inner dark rim
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.76, 0, Math.PI * 2);
            ctx.fillStyle = '#0a0319';
            ctx.fill();

            // Center neon handle knob
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.42, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();

            // Highlight glint
            ctx.beginPath();
            ctx.arc(this.x - this.radius * 0.18, this.y - this.radius * 0.18, this.radius * 0.14, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            ctx.restore();
        }
    }

    // Puck Entity
    class Puck {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.vx = 0;
            this.vy = 0;
            this.radius = 17;
            this.trail = [];
            this.lastHitBy = 1; // 1 = P1, 2 = P2
        }

        reset(serveTowardsP1 = true) {
            this.x = WIDTH / 2;
            this.y = HEIGHT / 2 + (serveTowardsP1 ? 70 : -70);
            this.vx = (Math.random() - 0.5) * 4;
            this.vy = serveTowardsP1 ? 3 : -3;
            this.trail = [];
        }

        update() {
            // Track trail
            this.trail.unshift({ x: this.x, y: this.y });
            if (this.trail.length > 8) this.trail.pop();

            // Sub-stepping for collision physics (5 substeps per frame)
            const subSteps = 5;
            const dt = 1 / subSteps;

            const isHyper = hyperPuckTime > 0;
            const maxSpeed = isHyper ? 32 : 25;
            const friction = isHyper ? 0.999 : 0.996;

            for (let step = 0; step < subSteps; step++) {
                this.x += this.vx * dt;
                this.y += this.vy * dt;

                // Friction
                this.vx *= friction;
                this.vy *= friction;

                // Speed Clamp
                const curSpeed = Math.hypot(this.vx, this.vy);
                if (curSpeed > maxSpeed) {
                    this.vx = (this.vx / curSpeed) * maxSpeed;
                    this.vy = (this.vy / curSpeed) * maxSpeed;
                }

                if (curSpeed * 4 > maxPuckSpeed) {
                    maxPuckSpeed = Math.round(curSpeed * 4);
                }

                // Check Table Wall Collisions
                this.handleWallCollisions(curSpeed);

                // Check Paddle Collisions
                this.handlePaddleCollision(p1, 1);
                this.handlePaddleCollision(p2, 2);

                // Check Goal Posts
                this.handleGoalPostCollisions();
            }
        }

        handlePaddleCollision(mallet, playerIndex) {
            const dx = this.x - mallet.x;
            const dy = this.y - mallet.y;
            const dist = Math.hypot(dx, dy);
            const minDist = this.radius + mallet.radius;

            if (dist < minDist && dist > 0) {
                // Normal unit vector
                const nx = dx / dist;
                const ny = dy / dist;

                // Push puck outside mallet to resolve intersection
                this.x = mallet.x + nx * (minDist + 1);
                this.y = mallet.y + ny * (minDist + 1);

                // Calculate relative velocity
                const relativeVx = this.vx - mallet.vx;
                const relativeVy = this.vy - mallet.vy;
                const velAlongNormal = relativeVx * nx + relativeVy * ny;

                // Only bounce if objects are moving towards each other
                if (velAlongNormal < 0) {
                    const restitution = 1.08;
                    const impulse = -restitution * velAlongNormal;

                    this.vx += impulse * nx;
                    this.vy += impulse * ny;

                    // Mallet smash impulse bonus
                    const malletSpeed = Math.hypot(mallet.vx, mallet.vy);
                    if (malletSpeed > 2) {
                        this.vx += mallet.vx * 0.75;
                        this.vy += mallet.vy * 0.75;
                    }

                    // Enforce energetic minimum return speed
                    const newSpeed = Math.hypot(this.vx, this.vy);
                    if (newSpeed < 9) {
                        const factor = 9 / (newSpeed || 1);
                        this.vx *= factor;
                        this.vy *= factor;
                    }

                    this.lastHitBy = playerIndex;
                    totalHits++;
                    sound.playHit(Math.min(malletSpeed + 1, 6));
                    spawnHitSparks(this.x, this.y, mallet.color, 12);
                }
            }
        }

        handleWallCollisions(curSpeed) {
            const r = this.radius;

            // Left Wall
            if (this.x - r < TABLE.left) {
                this.x = TABLE.left + r;
                this.vx = -this.vx * 0.98;
                sound.playWall(curSpeed);
                spawnHitSparks(this.x, this.y, '#00f0ff', 6);
            }
            // Right Wall
            else if (this.x + r > TABLE.right) {
                this.x = TABLE.right - r;
                this.vx = -this.vx * 0.98;
                sound.playWall(curSpeed);
                spawnHitSparks(this.x, this.y, '#ff007f', 6);
            }

            // Top Boundary (P2 Goal or Bumper)
            if (this.y - r < TABLE.top) {
                const inGoalMouth = this.x > TABLE.goalLeft && this.x < TABLE.goalRight;

                if (inGoalMouth) {
                    // Check if P2 has active laser barrier shield
                    if (p2ShieldTime > 0) {
                        this.y = TABLE.top + r;
                        this.vy = Math.abs(this.vy) * 1.1 + 4;
                        sound.playWall(10);
                        spawnHitSparks(this.x, this.y, '#ffe600', 16);
                    } else if (this.y < TABLE.top - 15) {
                        triggerGoal(1); // P1 scores on P2!
                    }
                } else {
                    this.y = TABLE.top + r;
                    this.vy = -this.vy * 0.98;
                    sound.playWall(curSpeed);
                    spawnHitSparks(this.x, this.y, '#ff007f', 6);
                }
            }

            // Bottom Boundary (P1 Goal or Bumper)
            if (this.y + r > TABLE.bottom) {
                const inGoalMouth = this.x > TABLE.goalLeft && this.x < TABLE.goalRight;

                if (inGoalMouth) {
                    // Check if P1 has active laser barrier shield
                    if (p1ShieldTime > 0) {
                        this.y = TABLE.bottom - r;
                        this.vy = -Math.abs(this.vy) * 1.1 - 4;
                        sound.playWall(10);
                        spawnHitSparks(this.x, this.y, '#ffe600', 16);
                    } else if (this.y > TABLE.bottom + 15) {
                        triggerGoal(2); // P2 scores on P1!
                    }
                } else {
                    this.y = TABLE.bottom - r;
                    this.vy = -this.vy * 0.98;
                    sound.playWall(curSpeed);
                    spawnHitSparks(this.x, this.y, '#00f0ff', 6);
                }
            }
        }

        handleGoalPostCollisions() {
            for (const post of goalPosts) {
                const dx = this.x - post.x;
                const dy = this.y - post.y;
                const dist = Math.hypot(dx, dy);
                const minDist = this.radius + post.r;

                if (dist < minDist && dist > 0) {
                    const nx = dx / dist;
                    const ny = dy / dist;

                    this.x = post.x + nx * (minDist + 1);
                    this.y = post.y + ny * (minDist + 1);

                    const vn = this.vx * nx + this.vy * ny;
                    if (vn < 0) {
                        this.vx -= 1.8 * vn * nx;
                        this.vy -= 1.8 * vn * ny;
                        sound.playWall(8);
                        spawnHitSparks(this.x, this.y, '#ffe600', 10);
                    }
                }
            }
        }

        draw() {
            ctx.save();

            const isHyper = hyperPuckTime > 0;
            const puckColor = isHyper ? '#ffffff' : (this.lastHitBy === 1 ? '#00f0ff' : '#ff007f');

            // Glowing Trail
            for (let i = 0; i < this.trail.length; i++) {
                const pt = this.trail[i];
                const alpha = (1 - i / this.trail.length) * 0.35;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, this.radius * (1 - i * 0.08), 0, Math.PI * 2);
                ctx.fillStyle = isHyper ? `rgba(255, 230, 0, ${alpha})` : (this.lastHitBy === 1 ? `rgba(0, 240, 255, ${alpha})` : `rgba(255, 0, 127, ${alpha})`);
                ctx.fill();
            }

            // Puck Core Glow
            ctx.shadowBlur = isHyper ? 24 : 14;
            ctx.shadowColor = isHyper ? '#ffe600' : puckColor;

            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = puckColor;
            ctx.fill();

            // Inner styling ring
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.65, 0, Math.PI * 2);
            ctx.fillStyle = '#080215';
            ctx.fill();

            // Center neon dot
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.28, 0, Math.PI * 2);
            ctx.fillStyle = isHyper ? '#ffe600' : '#ffffff';
            ctx.fill();

            ctx.restore();
        }
    }

    // Particles System (Sparks & Explosions)
    let particles = [];

    function spawnHitSparks(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 7;
            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                decay: 0.035 + Math.random() * 0.03,
                size: 2 + Math.random() * 3.5,
                color
            });
        }
    }

    function spawnGoalExplosion(yPos, color) {
        for (let i = 0; i < 70; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 11;
            particles.push({
                x: WIDTH / 2 + (Math.random() - 0.5) * 160,
                y: yPos,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                decay: 0.02 + Math.random() * 0.02,
                size: 3 + Math.random() * 4,
                color: Math.random() > 0.4 ? color : '#ffe600'
            });
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.life -= p.decay;

            if (p.life <= 0) {
                particles.splice(i, 1);
            }
        }
    }

    function drawParticles() {
        for (const p of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.shadowBlur = 8;
            ctx.shadowColor = p.color;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            ctx.restore();
        }
    }

    // Power-Up Manager
    const POWERUP_TYPES = [
        { type: 'HYPER', label: '⚡ HYPER PUCK', color: '#ffe600' },
        { type: 'SHIELD', label: '🛡️ BARRIER', color: '#00f0ff' },
        { type: 'MEGA', label: '🌀 MEGA MALLET', color: '#ff007f' },
        { type: 'MULTI', label: '🌟 MULTI PUCK', color: '#a200ff' }
    ];

    function spawnRandomPowerup() {
        const item = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
        activePowerup = {
            type: item.type,
            label: item.label,
            color: item.color,
            x: TABLE.left + 50 + Math.random() * (TABLE.right - TABLE.left - 100),
            y: HEIGHT / 2 + (Math.random() - 0.5) * 160,
            radius: 19,
            pulse: 0
        };
    }

    function updatePowerup() {
        // Buff timers
        if (p1ShieldTime > 0) p1ShieldTime--;
        if (p2ShieldTime > 0) p2ShieldTime--;
        if (p1MegaTime > 0) p1MegaTime--;
        if (p2MegaTime > 0) p2MegaTime--;
        if (hyperPuckTime > 0) hyperPuckTime--;

        // Spawn timer
        if (!activePowerup && resetTimer <= 0) {
            nextPowerupSpawn--;
            if (nextPowerupSpawn <= 0) {
                spawnRandomPowerup();
                nextPowerupSpawn = 500 + Math.floor(Math.random() * 300);
            }
        }

        if (activePowerup) {
            activePowerup.pulse += 0.08;

            // Check collision with puck
            for (const p of pucks) {
                const dist = Math.hypot(p.x - activePowerup.x, p.y - activePowerup.y);
                if (dist < p.radius + activePowerup.radius) {
                    applyPowerup(activePowerup.type, p.lastHitBy);
                    spawnHitSparks(activePowerup.x, activePowerup.y, activePowerup.color, 24);
                    sound.playPowerup();
                    activePowerup = null;
                    break;
                }
            }
        }
    }

    function applyPowerup(type, playerNum) {
        if (type === 'HYPER') {
            hyperPuckTime = 500; // ~8.5 seconds
        } else if (type === 'SHIELD') {
            if (playerNum === 1) p1ShieldTime = 480;
            else p2ShieldTime = 480;
        } else if (type === 'MEGA') {
            if (playerNum === 1) p1MegaTime = 540;
            else p2MegaTime = 540;
        } else if (type === 'MULTI') {
            if (pucks.length === 1) {
                const extraPuck = new Puck(WIDTH / 2, HEIGHT / 2);
                extraPuck.vx = (Math.random() - 0.5) * 8;
                extraPuck.vy = playerNum === 1 ? -7 : 7;
                extraPuck.lastHitBy = playerNum;
                pucks.push(extraPuck);
            }
        }
    }

    function drawPowerup() {
        if (!activePowerup) return;

        ctx.save();
        const p = activePowerup;
        const pulseScale = 1 + Math.sin(p.pulse) * 0.12;
        const r = p.radius * pulseScale;

        ctx.shadowBlur = 18;
        ctx.shadowColor = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(10, 4, 25, 0.9)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = p.color;
        ctx.stroke();

        ctx.font = '12px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let icon = '⚡';
        if (p.type === 'SHIELD') icon = '🛡️';
        if (p.type === 'MEGA') icon = '🌀';
        if (p.type === 'MULTI') icon = '🌟';

        ctx.fillText(icon, p.x, p.y);
        ctx.restore();
    }

    // Instantiation
    const p1 = new Mallet(WIDTH / 2, 700, '#00f0ff', true);
    const p2 = new Mallet(WIDTH / 2, 160, '#ff007f', false);
    let pucks = [new Puck(WIDTH / 2, HEIGHT / 2)];

    // AI Logic for P2
    function updateAI() {
        if (isTwoPlayer) return;

        const mainPuck = pucks[0];
        let reactionSpeed = 0.08;
        let smashBonus = 1.0;
        let predictSteps = 15;

        if (aiDifficulty === 'EASY') {
            reactionSpeed = 0.055;
            smashBonus = 0.7;
            predictSteps = 8;
        } else if (aiDifficulty === 'MED') {
            reactionSpeed = 0.085;
            smashBonus = 1.0;
            predictSteps = 14;
        } else if (aiDifficulty === 'PRO') {
            reactionSpeed = 0.13;
            smashBonus = 1.35;
            predictSteps = 22;
        } else if (aiDifficulty === 'HARD') { // IMPOSSIBLE
            reactionSpeed = 0.22;
            smashBonus = 1.6;
            predictSteps = 28;
        }

        // Predict future puck location
        let targetX = mainPuck.x + mainPuck.vx * predictSteps;
        let targetY = mainPuck.y + mainPuck.vy * predictSteps;

        // Wall reflection heuristic for prediction
        if (targetX < TABLE.left + 20) targetX = TABLE.left + 20 + Math.abs(targetX - TABLE.left);
        if (targetX > TABLE.right - 20) targetX = TABLE.right - 20 - Math.abs(targetX - TABLE.right);

        // State Machine: Defend vs Attack
        if (mainPuck.y > HEIGHT / 2) {
            // Puck is in player's court -> AI retreats to guard goal center
            const guardX = WIDTH / 2 + (mainPuck.x - WIDTH / 2) * 0.35;
            const guardY = 160;

            p2.targetX += (guardX - p2.targetX) * reactionSpeed;
            p2.targetY += (guardY - p2.targetY) * reactionSpeed;
        } else {
            // Puck is on AI's half!
            if (mainPuck.vy < 0 || mainPuck.y < 340) {
                // Puck approaching AI goal -> Aggressive smash intercept
                const attackAngleX = (mainPuck.x > WIDTH / 2) ? -15 : 15; // Aim toward player's opposite corner
                const interceptX = targetX + attackAngleX;
                const interceptY = targetY;

                p2.targetX += (interceptX - p2.targetX) * (reactionSpeed * smashBonus);
                p2.targetY += (interceptY - p2.targetY) * (reactionSpeed * smashBonus);
            } else {
                // Floating near center line -> Careful hover
                p2.targetX += (targetX - p2.targetX) * reactionSpeed;
                p2.targetY += (240 - p2.targetY) * reactionSpeed;
            }
        }
    }

    // Goal & Scoring Handling
    const goalBanner = document.getElementById('goal-banner');
    const goalText = document.getElementById('goal-text');
    const goalSubtext = document.getElementById('goal-subtext');

    function triggerGoal(scorer) {
        if (resetTimer > 0) return; // Prevent multiple triggers in same round

        lastScorer = scorer;
        if (scorer === 1) {
            p1Score++;
            spawnGoalExplosion(TABLE.top, '#00f0ff');
            goalText.textContent = isTwoPlayer ? 'PLAYER 1 SCORES!' : 'YOU SCORED!';
            goalText.style.color = '#00f0ff';
            goalSubtext.textContent = 'ELECTRIC STRIKE!';
        } else {
            p2Score++;
            spawnGoalExplosion(TABLE.bottom, '#ff007f');
            goalText.textContent = isTwoPlayer ? 'PLAYER 2 SCORES!' : 'AI BOT SCORES!';
            goalText.style.color = '#ff007f';
            goalSubtext.textContent = 'LIGHTNING REBOUND!';
        }

        updateScoreDisplay();
        sound.playGoal();

        goalBanner.classList.remove('hidden');
        resetTimer = 110; // ~1.8 seconds delay before puck drop

        if (p1Score >= TARGET_SCORE || p2Score >= TARGET_SCORE) {
            setTimeout(endMatch, 800);
        }
    }

    function resetPucksAfterGoal() {
        pucks = [new Puck(WIDTH / 2, HEIGHT / 2)];
        pucks[0].reset(lastScorer === 2); // Serve to player who was scored on
        p1.reset();
        p2.reset();
        goalBanner.classList.add('hidden');
    }

    function updateScoreDisplay() {
        document.getElementById('p1-score').textContent = p1Score;
        document.getElementById('p2-score').textContent = p2Score;
    }

    // End Match Modal
    const gameOverModal = document.getElementById('game-over-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalSubtitle = document.getElementById('modal-subtitle');
    const finalP1Score = document.getElementById('final-p1-score');
    const finalP2Score = document.getElementById('final-p2-score');
    const statMaxSpeed = document.getElementById('stat-max-speed');
    const statTotalHits = document.getElementById('stat-total-hits');
    const statMatchTime = document.getElementById('stat-match-time');

    function endMatch() {
        isGameOver = true;
        sound.playVictory();

        const p1Won = p1Score >= TARGET_SCORE;

        if (isTwoPlayer) {
            modalTitle.textContent = p1Won ? 'PLAYER 1 WINS!' : 'PLAYER 2 WINS!';
            modalTitle.className = p1Won ? 'victory-title' : 'defeat-title';
            modalSubtitle.textContent = 'CHAMPION OF THE CYBER ARENA';
        } else {
            modalTitle.textContent = p1Won ? 'VICTORY!' : 'DEFEATED!';
            modalTitle.className = p1Won ? 'victory-title' : 'defeat-title';
            modalSubtitle.textContent = p1Won ? 'YOU DOMINATED THE CYBER CIRCUIT!' : 'THE AI OUTMANEUVERED YOU. TRY AGAIN!';
        }

        finalP1Score.textContent = p1Score;
        finalP2Score.textContent = p2Score;

        statMaxSpeed.textContent = `${maxPuckSpeed} MPH`;
        statTotalHits.textContent = totalHits;

        const totalSeconds = Math.floor((Date.now() - matchStartTime) / 1000);
        const mins = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
        const secs = (totalSeconds % 60).toString().padStart(2, '0');
        statMatchTime.textContent = `${mins}:${secs}`;

        // Save persistent Career Wins & award ArcadeCore Coins/XP
        if (p1Won) {
            const prevWins = parseInt(localStorage.getItem('neon_hockey_wins'), 10) || 0;
            localStorage.setItem('neon_hockey_wins', String(prevWins + 1));
        }
        if (window.ArcadeCore) window.ArcadeCore.recordRound(p1Won, p1Won ? 30 : 10);

        gameOverModal.classList.remove('hidden');
    }

    function restartMatch() {
        p1Score = 0;
        p2Score = 0;
        totalHits = 0;
        maxPuckSpeed = 0;
        matchStartTime = Date.now();
        isGameOver = false;
        resetTimer = 0;
        p1ShieldTime = 0;
        p2ShieldTime = 0;
        p1MegaTime = 0;
        p2MegaTime = 0;
        hyperPuckTime = 0;
        activePowerup = null;

        updateScoreDisplay();
        pucks = [new Puck(WIDTH / 2, HEIGHT / 2)];
        pucks[0].reset(true);
        p1.reset();
        p2.reset();

        goalBanner.classList.add('hidden');
        gameOverModal.classList.add('hidden');
    }

    // Input Handling (Pointer, Mouse, Touch, Keyboard)
    function getCanvasCoordinates(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = WIDTH / rect.width;
        const scaleY = HEIGHT / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    // Touch Event Listeners (Multi-Touch Support for 2 Players!)
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        sound.init();

        const rect = canvas.getBoundingClientRect();
        const scaleX = WIDTH / rect.width;
        const scaleY = HEIGHT / rect.height;

        for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            const tx = (touch.clientX - rect.left) * scaleX;
            const ty = (touch.clientY - rect.top) * scaleY;

            if (isTwoPlayer) {
                if (ty < HEIGHT / 2) {
                    // P2 Touch
                    p2.touchId = touch.identifier;
                    p2.targetX = tx;
                    p2.targetY = ty;
                } else {
                    // P1 Touch
                    p1.touchId = touch.identifier;
                    p1.targetX = tx;
                    p1.targetY = ty;
                }
            } else {
                // 1P Mode: any touch controls P1
                p1.touchId = touch.identifier;
                p1.targetX = tx;
                p1.targetY = ty;
            }
        }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const scaleX = WIDTH / rect.width;
        const scaleY = HEIGHT / rect.height;

        for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            const tx = (touch.clientX - rect.left) * scaleX;
            const ty = (touch.clientY - rect.top) * scaleY;

            if (p1.touchId === touch.identifier) {
                p1.targetX = tx;
                p1.targetY = ty;
            } else if (p2.touchId === touch.identifier) {
                p2.targetX = tx;
                p2.targetY = ty;
            }
        }
    }, { passive: false });

    function handleTouchEnd(e) {
        for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (p1.touchId === touch.identifier) p1.touchId = null;
            if (p2.touchId === touch.identifier) p2.touchId = null;
        }
    }
    canvas.addEventListener('touchend', handleTouchEnd);
    canvas.addEventListener('touchcancel', handleTouchEnd);

    // Mouse Controls
    let isMouseDown = false;
    canvas.addEventListener('mousedown', (e) => {
        sound.init();
        isMouseDown = true;
        const coords = getCanvasCoordinates(e);
        p1.targetX = coords.x;
        p1.targetY = coords.y;
    });

    window.addEventListener('mousemove', (e) => {
        if (!isMouseDown) return;
        const coords = getCanvasCoordinates(e);
        p1.targetX = coords.x;
        p1.targetY = coords.y;
    });

    window.addEventListener('mouseup', () => {
        isMouseDown = false;
    });

    // Keyboard Controls (Smooth Velocity Accel)
    const keys = {};
    window.addEventListener('keydown', (e) => {
        sound.init();
        keys[e.key] = true;
    });
    window.addEventListener('keyup', (e) => {
        keys[e.key] = false;
    });

    function handleKeyboard() {
        const speed = 12;

        // P1 Keyboard (Arrow keys)
        if (keys['ArrowLeft']) p1.targetX -= speed;
        if (keys['ArrowRight']) p1.targetX += speed;
        if (keys['ArrowUp']) p1.targetY -= speed;
        if (keys['ArrowDown']) p1.targetY += speed;

        // In 1P Mode, WASD also controls P1
        if (!isTwoPlayer) {
            if (keys['a'] || keys['A']) p1.targetX -= speed;
            if (keys['d'] || keys['D']) p1.targetX += speed;
            if (keys['w'] || keys['W']) p1.targetY -= speed;
            if (keys['s'] || keys['S']) p1.targetY += speed;
        } else {
            // In 2P Mode, WASD controls P2!
            if (keys['a'] || keys['A']) p2.targetX -= speed;
            if (keys['d'] || keys['D']) p2.targetX += speed;
            if (keys['w'] || keys['W']) p2.targetY -= speed;
            if (keys['s'] || keys['S']) p2.targetY += speed;
        }
    }

    // Arena Table Rendering
    function drawArena() {
        // Table Background
        ctx.fillStyle = '#060212';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Grid lines effect
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
        ctx.lineWidth = 1;
        for (let x = 0; x < WIDTH; x += 36) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, HEIGHT);
            ctx.stroke();
        }
        for (let y = 0; y < HEIGHT; y += 36) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(WIDTH, y);
            ctx.stroke();
        }
        ctx.restore();

        // Neon Outer Table Borders
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
        ctx.lineWidth = 4;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#00f0ff';

        // Left Table Wall
        ctx.beginPath();
        ctx.moveTo(TABLE.left, TABLE.top);
        ctx.lineTo(TABLE.left, TABLE.bottom);
        ctx.stroke();

        // Right Table Wall
        ctx.beginPath();
        ctx.moveTo(TABLE.right, TABLE.top);
        ctx.lineTo(TABLE.right, TABLE.bottom);
        ctx.stroke();

        // Top Wall segments (with goal mouth opening)
        ctx.strokeStyle = 'rgba(255, 0, 127, 0.7)';
        ctx.shadowColor = '#ff007f';
        ctx.beginPath();
        ctx.moveTo(TABLE.left, TABLE.top);
        ctx.lineTo(TABLE.goalLeft, TABLE.top);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(TABLE.goalRight, TABLE.top);
        ctx.lineTo(TABLE.right, TABLE.top);
        ctx.stroke();

        // Bottom Wall segments (with goal mouth opening)
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
        ctx.shadowColor = '#00f0ff';
        ctx.beginPath();
        ctx.moveTo(TABLE.left, TABLE.bottom);
        ctx.lineTo(TABLE.goalLeft, TABLE.bottom);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(TABLE.goalRight, TABLE.bottom);
        ctx.lineTo(TABLE.right, TABLE.bottom);
        ctx.stroke();

        // Goal Posts (Neon Bumper Dots)
        for (const post of goalPosts) {
            ctx.beginPath();
            ctx.arc(post.x, post.y, post.r, 0, Math.PI * 2);
            ctx.fillStyle = '#ffe600';
            ctx.shadowBlur = 12;
            ctx.shadowColor = '#ffe600';
            ctx.fill();
        }

        // Center Arena Line
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ffe600';
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(TABLE.left, HEIGHT / 2);
        ctx.lineTo(TABLE.right, HEIGHT / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Center Arena Faceoff Circle
        ctx.beginPath();
        ctx.arc(WIDTH / 2, HEIGHT / 2, 75, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(WIDTH / 2, HEIGHT / 2, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe600';
        ctx.fill();

        // Goal Nets (Back Arch Illumination)
        // Top Goal Net
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#ff007f';
        ctx.strokeStyle = 'rgba(255, 0, 127, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(TABLE.goalLeft, TABLE.top - 30, TABLE.goalWidth, 30);
        ctx.stroke();

        // Bottom Goal Net
        ctx.shadowColor = '#00f0ff';
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.6)';
        ctx.beginPath();
        ctx.rect(TABLE.goalLeft, TABLE.bottom, TABLE.goalWidth, 30);
        ctx.stroke();

        // Laser Barrier Active Indicators
        if (p2ShieldTime > 0) {
            ctx.strokeStyle = '#ffe600';
            ctx.shadowColor = '#ffe600';
            ctx.shadowBlur = 20;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(TABLE.goalLeft, TABLE.top);
            ctx.lineTo(TABLE.goalRight, TABLE.top);
            ctx.stroke();
        }

        if (p1ShieldTime > 0) {
            ctx.strokeStyle = '#ffe600';
            ctx.shadowColor = '#ffe600';
            ctx.shadowBlur = 20;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(TABLE.goalLeft, TABLE.bottom);
            ctx.lineTo(TABLE.goalRight, TABLE.bottom);
            ctx.stroke();
        }

        ctx.restore();
    }

    // Main Game Loop
    function loop() {
        if (!isPaused && !isGameOver) {
            handleKeyboard();

            // Goal celebration pause
            if (resetTimer > 0) {
                resetTimer--;
                if (resetTimer === 0) {
                    resetPucksAfterGoal();
                }
            } else {
                updateAI();
                p1.update();
                p2.update();

                for (const puck of pucks) {
                    puck.update();
                }

                updatePowerup();
            }

            updateParticles();
        }

        // Draw Arena
        drawArena();

        // Draw Power-Up
        drawPowerup();

        // Draw Puck(s)
        for (const puck of pucks) {
            puck.draw();
        }

        // Draw Mallets
        p1.draw();
        p2.draw();

        // Draw Particles
        drawParticles();

        requestAnimationFrame(loop);
    }

    // UI Buttons & Listeners
    const btnSound = document.getElementById('btn-sound');
    const btnPause = document.getElementById('btn-pause');
    const btnRestart = document.getElementById('btn-restart');
    const btnMode = document.getElementById('btn-mode');
    const btnDiff = document.getElementById('btn-diff');
    const p1Name = document.getElementById('p1-name');
    const p2Name = document.getElementById('p2-name');
    const promptText = document.getElementById('prompt-text');
    const btnPlayAgain = document.getElementById('btn-play-again');

    btnSound.addEventListener('click', () => {
        sound.init();
        sound.enabled = !sound.enabled;
        btnSound.textContent = sound.enabled ? '🔊 SOUND' : '🔇 MUTED';
    });

    btnPause.addEventListener('click', () => {
        isPaused = !isPaused;
        btnPause.textContent = isPaused ? '▶ RESUME' : '⏸ PAUSE';
    });

    btnRestart.addEventListener('click', () => {
        sound.init();
        restartMatch();
    });

    btnPlayAgain.addEventListener('click', () => {
        sound.init();
        restartMatch();
    });

    btnMode.addEventListener('click', () => {
        sound.init();
        isTwoPlayer = !isTwoPlayer;
        if (isTwoPlayer) {
            btnMode.textContent = '👥 2P LOCAL';
            p2Name.textContent = 'P2 (RED)';
            p1Name.textContent = 'P1 (CYAN)';
            promptText.textContent = 'P1: BOTTOM HALF / ARROWS • P2: TOP HALF / WASD';
            btnDiff.style.display = 'none';
        } else {
            btnMode.textContent = '👥 1P VS AI';
            p2Name.textContent = `AI (${aiDifficulty})`;
            p1Name.textContent = 'YOU (CYAN)';
            promptText.textContent = 'DRAG TO HIT THE PUCK • DEFEND YOUR GOAL!';
            btnDiff.style.display = 'inline-block';
        }
        restartMatch();
    });

    const difficulties = ['EASY', 'MED', 'PRO', 'HARD'];
    btnDiff.addEventListener('click', () => {
        sound.init();
        const curIdx = difficulties.indexOf(aiDifficulty);
        aiDifficulty = difficulties[(curIdx + 1) % difficulties.length];
        btnDiff.textContent = `⚡ AI: ${aiDifficulty}`;
        p2Name.textContent = `AI (${aiDifficulty})`;
    });

    // Initial Match Start
    restartMatch();
    requestAnimationFrame(loop);

})();

