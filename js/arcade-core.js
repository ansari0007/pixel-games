/**
 * ============================================================================
 * FREE PIXEL GAMES — Unified Arcade Core (Progression, Missions, Trophies, JUICE)
 * ============================================================================
 * Shared cleanly by BOTH the main portal AND all 34 individual games.
 * Stores persistent player meta-progression in `localStorage` under
 * `fpg_arcade_profile_v1` and syncs Personal Bests across every game!
 */
(function () {
    'use strict';

    const PROFILE_KEY = 'fpg_arcade_profile_v1';

    // Complete registry of all 34 playable games + their score keys
    const GAMES_CATALOG = [
        { id: 'super-runner', title: 'Super Runner', icon: '🏃', cat: 'action', path: 'games/super-runner/index.html', lsKey: 'superrunner_progress', type: 'worlds', unit: 'WORLDS' },
        { id: 'space-blaster', title: 'Space Blaster', icon: '🚀', cat: 'shooter', path: 'games/space-blaster/index.html', lsKey: 'spaceblaster_highscore', type: 'score', unit: 'PTS' },
        { id: 'bubble-master', title: 'Bubble Master', icon: '🫧', cat: 'puzzle', path: 'games/bubble-master/index.html', lsKey: 'bubblemaster_highscore', type: 'score', unit: 'PTS' },
        { id: 'candy-smash', title: 'Candy Smash', icon: '🍬', cat: 'puzzle', path: 'games/candy-smash/index.html', lsKey: 'candysmash_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-blocks', title: 'Pixel Blocks', icon: '🧱', cat: 'puzzle', path: 'games/pixel-blocks/index.html', lsKey: 'pixelblocks_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-bomber', title: 'Pixel Bomber', icon: '💣', cat: 'action', path: 'games/pixel-bomber/index.html', lsKey: 'pixelbomber_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-ludo', title: 'Pixel Ludo', icon: '🎲', cat: 'classic', path: 'games/pixel-ludo/index.html', lsKey: 'pixel_ludo_wins', type: 'score', unit: 'WINS' },
        { id: 'word-search', title: 'Word Search', icon: '🔤', cat: 'puzzle', path: 'games/word-search/index.html', lsKey: 'word_search_solved', type: 'score', unit: 'SOLVED' },
        { id: 'fruit-ninja', title: 'Pixel Fruit Ninja', icon: '🍉', cat: 'arcade', path: 'games/fruit-ninja/index.html', lsKey: 'pixel_fruit_ninja_high', type: 'score', unit: 'PTS' },
        { id: 'hyper-wave', title: 'Hyper Wave', icon: '⚡', cat: 'shooter', path: 'games/hyper-wave/index.html', lsKey: 'hyper_wave_high', type: 'score', unit: 'PTS' },
        { id: 'merge-cube', title: 'Merge Cube 2048', icon: '🧊', cat: 'puzzle', path: 'games/merge-cube/index.html', lsKey: 'merge_cube_2048_high', type: 'score', unit: 'PTS' },
        { id: 'pixel-drifter', title: 'Pixel Drifter', icon: '🏎️', cat: 'arcade', path: 'games/pixel-drifter/index.html', lsKey: 'pixel_drifter_high', type: 'score', unit: 'PTS' },
        { id: 'neon-breakout', title: 'Neon Breakout', icon: '💥', cat: 'arcade', path: 'games/neon-breakout/index.html', lsKey: 'neon_breakout_highscore', type: 'score', unit: 'PTS' },
        { id: 'dungeon-quest', title: 'Dungeon Quest', icon: '⚔️', cat: 'action', path: 'games/dungeon-quest/index.html', lsKey: 'dungeon_quest_highscore', type: 'score', unit: 'PTS' },
        { id: 'kingdom-guard', title: 'Kingdom Guard', icon: '🏰', cat: 'action', path: 'games/kingdom-guard/index.html', lsKey: 'kingdom_guard_highscore', type: 'score', unit: 'PTS' },
        { id: 'neon-pac-maze', title: 'Neon Pac-Maze', icon: '👾', cat: 'arcade', path: 'games/neon-pac-maze/index.html', lsKey: 'neon_pac_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-hopper', title: 'Pixel Hopper', icon: '🐸', cat: 'arcade', path: 'games/pixel-hopper/index.html', lsKey: 'pixel_hopper_highscore', type: 'score', unit: 'PTS' },
        { id: 'cyber-snake', title: 'Cyber Snake', icon: '🐍', cat: 'arcade', path: 'games/cyber-snake/index.html', lsKey: 'cybersnake_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-climber', title: 'Pixel Climber', icon: '🧗', cat: 'arcade', path: 'games/pixel-climber/index.html', lsKey: 'pixelclimber_highscore', type: 'score', unit: 'PTS' },
        { id: 'neon-dash', title: 'Neon Dash', icon: '📐', cat: 'action', path: 'games/neon-dash/index.html', lsKey: 'neon_dash_highscore', type: 'score', unit: '%' },
        { id: 'pixel-stacker', title: 'Pixel Stacker', icon: '🏗️', cat: 'arcade', path: 'games/pixel-stacker/index.html', lsKey: 'pixel_stacker_highscore', type: 'score', unit: 'PTS' },
        { id: 'neon-cannon', title: 'Neon Cannon', icon: '🔫', cat: 'shooter', path: 'games/neon-cannon/index.html', lsKey: 'neon_cannon_highscore', type: 'score', unit: 'PTS' },
        { id: 'cyber-drop', title: 'Cyber Drop', icon: '🔮', cat: 'puzzle', path: 'games/cyber-drop/index.html', lsKey: 'cyber_drop_highscore', type: 'score', unit: 'PTS' },
        { id: 'neon-hockey', title: 'Neon Hockey', icon: '🏒', cat: 'arcade', path: 'games/neon-hockey/index.html', lsKey: 'neon_hockey_wins', type: 'score', unit: 'WINS' },
        { id: 'tic-tac-toe', title: 'Tic-Tac-Toe', icon: '⭕', cat: 'classic', path: 'games/tic-tac-toe/index.html', lsKey: 'tic_tac_toe_wins', type: 'score', unit: 'WINS' },
        { id: 'pixel-mole', title: 'Pixel Mole', icon: '🔨', cat: 'arcade', path: 'games/pixel-mole/index.html', lsKey: 'pixel_mole_highscore', type: 'score', unit: 'PTS' },
        { id: 'memory-match', title: 'Pixel Flip', icon: '🃏', cat: 'puzzle', path: 'games/memory-match/index.html', lsKey: 'memory_match_highscore', type: 'score', unit: 'PTS' },
        { id: 'retro-pong', title: 'Retro Pong', icon: '🏓', cat: 'arcade', path: 'games/retro-pong/index.html', lsKey: 'retro_pong_wins', type: 'score', unit: 'WINS' },
        { id: 'pixel-flap', title: 'Pixel Flap', icon: '🐦', cat: 'arcade', path: 'games/pixel-flap/index.html', lsKey: 'pixel_flap_highscore', type: 'score', unit: 'PTS' },
        { id: 'classic-snake', title: 'Classic Snake', icon: '🐍', cat: 'classic', path: 'games/classic-snake/index.html', lsKey: 'classic_snake_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-rps', title: 'Pixel RPS', icon: '✂️', cat: 'classic', path: 'games/pixel-rps/index.html', lsKey: 'pixel_rps_beststreak', type: 'score', unit: 'STREAK' },
        { id: 'pixel-simon', title: 'Pixel Simon', icon: '🎵', cat: 'puzzle', path: 'games/pixel-simon/index.html', lsKey: 'pixel_simon_bestscore', type: 'score', unit: 'LVL' },
        { id: 'coin-catcher', title: 'Coin Catcher', icon: '🪙', cat: 'arcade', path: 'games/coin-catcher/index.html', lsKey: 'coin_catcher_highscore', type: 'score', unit: 'PTS' },
        { id: 'pixel-mine', title: 'Pixel Mine', icon: '🚩', cat: 'puzzle', path: 'games/pixel-mine/index.html', lsKey: 'pixel_mine_wins', type: 'score', unit: 'WINS' }
    ];

    const RANKS = [
        { lvl: 1, minXp: 0, title: 'PIXEL ROOKIE' },
        { lvl: 2, minXp: 100, title: 'TOKEN CHASER' },
        { lvl: 3, minXp: 250, title: 'ARCADE ACE' },
        { lvl: 4, minXp: 500, title: 'NEON CHALLENGER' },
        { lvl: 5, minXp: 850, title: 'LASER PRO' },
        { lvl: 6, minXp: 1300, title: 'CYBER MASTER' },
        { lvl: 7, minXp: 1900, title: 'SYNTHWAVE KING' },
        { lvl: 8, minXp: 2700, title: 'PIXEL GRANDMASTER' },
        { lvl: 9, minXp: 3800, title: 'ARCADE IMMORTAL' },
        { lvl: 10, minXp: 5200, title: 'SUPERNOVA LEGEND' }
    ];

    const ACHIEVEMENTS = [
        { id: 'first_play', icon: '🕹️', title: 'FIRST QUARTER', desc: 'Launch your first arcade game', rewardCoins: 50, rewardXp: 40 },
        { id: 'hopper_3', icon: '🎯', title: 'GENRE HOPPER', desc: 'Play 3 different arcade games', rewardCoins: 80, rewardXp: 60 },
        { id: 'tour_10', icon: '🚀', title: 'ARCADE TOURIST', desc: 'Try 10 different games', rewardCoins: 150, rewardXp: 120 },
        { id: 'collector_20', icon: '👑', title: 'GAME CONNOISSEUR', desc: 'Play 20 different games', rewardCoins: 300, rewardXp: 200 },
        { id: 'first_pb', icon: '🏆', title: 'RECORD BREAKER', desc: 'Beat a Personal Best score', rewardCoins: 100, rewardXp: 75 },
        { id: 'pb_5', icon: '💎', title: 'TROPHY HUNTER', desc: 'Set records in 5+ games', rewardCoins: 250, rewardXp: 180 },
        { id: 'streak_2', icon: '🔥', title: 'ON FIRE', desc: 'Play 2 consecutive days', rewardCoins: 100, rewardXp: 80 },
        { id: 'combo_master', icon: '⚡', title: 'COMBO FEVER', desc: 'Hit a combo or score streak', rewardCoins: 75, rewardXp: 60 },
        { id: 'coins_500', icon: '🪙', title: 'COIN STASH', desc: 'Hold 500 Arcade Coins', rewardCoins: 100, rewardXp: 80 },
        { id: 'coins_2000', icon: '💰', title: 'ARCADE TYCOON', desc: 'Accumulate 2,000 Coins', rewardCoins: 300, rewardXp: 250 },
        { id: 'fav_3', icon: '⭐', title: 'CURATED DECK', desc: 'Favorite 3 games', rewardCoins: 75, rewardXp: 50 },
        { id: 'mission_1', icon: '📜', title: 'DAILY GRINDER', desc: 'Complete a Daily Mission', rewardCoins: 60, rewardXp: 60 },
        { id: 'mission_all', icon: '🌟', title: 'HAT TRICK', desc: 'Finish all 3 Daily Missions', rewardCoins: 200, rewardXp: 160 },
        { id: 'level_3', icon: '👾', title: 'RISING STAR', desc: 'Reach Arcade Level 3', rewardCoins: 100, rewardXp: 50 },
        { id: 'level_5', icon: '🛸', title: 'VETERAN PILOT', desc: 'Reach Arcade Level 5', rewardCoins: 250, rewardXp: 100 },
        { id: 'level_10', icon: '🌌', title: 'SUPERNOVA LEGEND', desc: 'Reach Max Level 10', rewardCoins: 1000, rewardXp: 0 }
    ];

    const DAILY_MISSIONS_DEF = [
        { id: 'play_2_games', title: 'Play 2 different games today', target: 2, prop: 'gamesCount', rewardCoins: 100, rewardXp: 80 },
        { id: 'new_records_1', title: 'Set 1 Personal Best or Win', target: 1, prop: 'newBestsToday', rewardCoins: 150, rewardXp: 120 },
        { id: 'play_seconds_90', title: 'Play for 90 active seconds', target: 90, prop: 'secondsToday', rewardCoins: 80, rewardXp: 60 }
    ];

    // Helper: today's YYYY-MM-DD local date string
    function todayStr() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function yesterdayStr() {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function defaultProfile() {
        return {
            xp: 0,
            coins: 50, // Welcome bonus coins!
            streakDays: 1,
            lastActiveDate: todayStr(),
            recentGames: [],
            gamesPlayed: {},
            favorites: [],
            achievements: [],
            daily: {
                date: todayStr(),
                gamesPlayedToday: [],
                newBestsToday: 0,
                secondsToday: 0,
                claimedMissions: []
            },
            settings: {
                crtScanlines: false,
                juicePopups: true
            }
        };
    }

    function loadProfile() {
        let p;
        try {
            const raw = localStorage.getItem(PROFILE_KEY);
            p = raw ? JSON.parse(raw) : defaultProfile();
        } catch (e) {
            p = defaultProfile();
        }
        const def = defaultProfile();
        p = Object.assign(def, p);
        p.daily = Object.assign(def.daily, p.daily || {});
        p.settings = Object.assign(def.settings, p.settings || {});

        // Roll daily reset & streak check
        const today = todayStr();
        if (p.lastActiveDate !== today) {
            if (p.lastActiveDate === yesterdayStr()) {
                p.streakDays = (p.streakDays || 1) + 1;
            } else {
                p.streakDays = 1;
            }
            p.lastActiveDate = today;
        }
        if (p.daily.date !== today) {
            p.daily = {
                date: today,
                gamesPlayedToday: [],
                newBestsToday: 0,
                secondsToday: 0,
                claimedMissions: []
            };
        }
        return p;
    }

    let profile = loadProfile();
    let listeners = [];

    function saveProfile() {
        try {
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        } catch (e) {}
        listeners.forEach(fn => {
            try { fn(profile); } catch (e) {}
        });
    }

    function getLevelInfo(xp = profile.xp) {
        let current = RANKS[0];
        let next = RANKS[1] || null;
        for (let i = 0; i < RANKS.length; i++) {
            if (xp >= RANKS[i].minXp) {
                current = RANKS[i];
                next = RANKS[i + 1] || null;
            }
        }
        const prevXp = current.minXp;
        const nextXp = next ? next.minXp : current.minXp;
        const pct = next ? Math.min(100, Math.round(((xp - prevXp) / (nextXp - prevXp)) * 100)) : 100;
        return {
            level: current.lvl,
            title: current.title,
            xp,
            nextXp,
            pct,
            isMax: !next
        };
    }

    // Audio Synthesizer for Core Celebrations
    const CoreSound = {
        ctx: null,
        playTone(freqs, type = 'triangle', stepMs = 70) {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                if (!this.ctx) this.ctx = new AudioCtx();
                if (this.ctx.state === 'suspended') this.ctx.resume();

                freqs.forEach((f, idx) => {
                    const start = this.ctx.currentTime + (idx * stepMs) / 1000;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = type;
                    osc.frequency.setValueAtTime(f, start);
                    gain.gain.setValueAtTime(0.16, start);
                    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
                    osc.connect(gain);
                    gain.connect(this.ctx.destination);
                    osc.start(start);
                    osc.stop(start + 0.19);
                });
            } catch (e) {}
        },
        chimeRecord() { this.playTone([523.25, 659.25, 783.99, 1046.5], 'triangle', 55); },
        chimeAchievement() { this.playTone([587.33, 739.99, 880, 1174.66], 'square', 65); },
        chimeLevelUp() { this.playTone([440, 554.37, 659.25, 880, 1108.73, 1318.51], 'triangle', 60); },
        chimeCoin() { this.playTone([987.77, 1318.51], 'sine', 45); }
    };

    // Detect whether currently running inside a specific game
    function detectCurrentGame() {
        const scriptTag = document.querySelector('script[data-game-id]');
        if (scriptTag) {
            const id = scriptTag.getAttribute('data-game-id');
            const found = GAMES_CATALOG.find(g => g.id === id);
            if (found) return found;
        }
        const path = window.location.pathname.replace(/\\/g, '/');
        const match = path.match(/\/games\/([^/]+)\//);
        if (match) {
            return GAMES_CATALOG.find(g => g.id === match[1]) || null;
        }
        return null;
    }

    const currentGame = detectCurrentGame();
    const isPortalPage = !currentGame;
    const rootRel = isPortalPage ? '' : '../../';

    // Read best score for any catalog game from localStorage
    function getGameBest(game) {
        if (!game || !game.lsKey) return 0;
        try {
            const raw = localStorage.getItem(game.lsKey);
            if (!raw) return 0;
            if (game.type === 'worlds') {
                const parsed = JSON.parse(raw);
                return parsed && parsed.unlockedLevels ? parsed.unlockedLevels : 1;
            }
            const val = parseFloat(raw);
            return Number.isFinite(val) ? val : 0;
        } catch (e) {
            return 0;
        }
    }

    function formatBestScore(game, val) {
        if (!val || val <= 0) return null;
        if (game.unit === '%') return `${val}%`;
        return `${val.toLocaleString()} ${game.unit}`;
    }

    // Visual Toast & Confetti Juice
    function ensureToastLayer() {
        let stack = document.getElementById('fpg-toast-stack');
        if (!stack) {
            stack = document.createElement('div');
            stack.id = 'fpg-toast-stack';
            document.body.appendChild(stack);
        }
        return stack;
    }

    function showToast(icon, title, desc, soundKind = 'coin') {
        if (!document.body) return;
        const stack = ensureToastLayer();
        const el = document.createElement('div');
        el.className = 'fpg-toast';
        el.innerHTML = `
            <div class="fpg-toast-icon">${icon}</div>
            <div class="fpg-toast-body">
                <div class="fpg-toast-title">${title}</div>
                <div class="fpg-toast-desc">${desc}</div>
            </div>
        `;
        stack.appendChild(el);

        if (soundKind === 'record') CoreSound.chimeRecord();
        else if (soundKind === 'trophy') CoreSound.chimeAchievement();
        else if (soundKind === 'level') CoreSound.chimeLevelUp();

        // Keep at most 3 toasts visible at once
        while (stack.children.length > 3) {
            stack.removeChild(stack.firstChild);
        }

        setTimeout(() => {
            el.classList.add('toast-out');
            setTimeout(() => el.remove(), 300);
        }, 3400);
    }

    function launchConfetti(count = 28) {
        if (!document.body || !profile.settings.juicePopups) return;
        let layer = document.getElementById('fpg-confetti-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'fpg-confetti-layer';
            document.body.appendChild(layer);
        }
        const colors = ['#00f0ff', '#ff007f', '#ffe600', '#00ff88', '#b026ff', '#ffffff'];
        for (let i = 0; i < count; i++) {
            const p = document.createElement('div');
            p.className = 'fpg-confetti-piece';
            p.style.left = `${Math.random() * 100}vw`;
            p.style.background = colors[i % colors.length];
            p.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 160}px`);
            p.style.setProperty('--rot-end', `${320 + Math.random() * 480}deg`);
            p.style.setProperty('--fall-dur', `${1.1 + Math.random() * 0.8}s`);
            p.style.animationDelay = `${Math.random() * 0.2}s`;
            layer.appendChild(p);
            setTimeout(() => p.remove(), 2200);
        }
    }

    function floatRewardNearDock(text) {
        if (!document.body || !profile.settings.juicePopups) return;
        const dock = document.getElementById('fpg-dock');
        const el = document.createElement('div');
        el.className = 'fpg-float-reward';
        el.textContent = text;
        if (dock) {
            const rect = dock.getBoundingClientRect();
            el.style.left = `${Math.max(12, Math.min(window.innerWidth - 120, rect.left + 10))}px`;
            el.style.top = `${Math.max(20, rect.top - 12)}px`;
        } else {
            el.style.right = '24px';
            el.style.top = '72px';
        }
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1150);
    }

    // Core Reward & Achievement Evaluators
    function awardCoinsAndXp(coins, xp, floatLabel = null) {
        const prevLvl = getLevelInfo(profile.xp).level;
        profile.coins = (profile.coins || 0) + coins;
        profile.xp = (profile.xp || 0) + xp;
        const newInfo = getLevelInfo(profile.xp);

        if (floatLabel) {
            floatRewardNearDock(floatLabel);
        }

        if (newInfo.level > prevLvl) {
            showToast('🆙', `LEVEL UP! LVL ${newInfo.level}`, `NEW RANK: ${newInfo.title}`, 'level');
            launchConfetti(36);
        }

        evaluateAchievements();
        evaluateDailyMissions();
        saveProfile();
        updateDockDisplay();
    }

    function unlockAchievement(achId) {
        if (profile.achievements.includes(achId)) return false;
        const ach = ACHIEVEMENTS.find(a => a.id === achId);
        if (!ach) return false;
        profile.achievements.push(achId);
        showToast(ach.icon, `TROPHY: ${ach.title}`, `${ach.desc} (+${ach.rewardCoins}🪙)`, 'trophy');
        launchConfetti(24);
        profile.coins += ach.rewardCoins;
        profile.xp += ach.rewardXp;
        saveProfile();
        updateDockDisplay();
        return true;
    }

    function evaluateAchievements() {
        const distinctGames = Object.keys(profile.gamesPlayed || {}).length;
        let pbGames = 0;
        for (const g of GAMES_CATALOG) {
            if (getGameBest(g) > 0) pbGames++;
        }

        if (distinctGames >= 1) unlockAchievement('first_play');
        if (distinctGames >= 3) unlockAchievement('hopper_3');
        if (distinctGames >= 10) unlockAchievement('tour_10');
        if (distinctGames >= 20) unlockAchievement('collector_20');
        if (pbGames >= 1) unlockAchievement('first_pb');
        if (pbGames >= 5) unlockAchievement('pb_5');
        if ((profile.streakDays || 0) >= 2) unlockAchievement('streak_2');
        if ((profile.coins || 0) >= 500) unlockAchievement('coins_500');
        if ((profile.coins || 0) >= 2000) unlockAchievement('coins_2000');
        if ((profile.favorites || []).length >= 3) unlockAchievement('fav_3');

        const lvl = getLevelInfo(profile.xp).level;
        if (lvl >= 3) unlockAchievement('level_3');
        if (lvl >= 5) unlockAchievement('level_5');
        if (lvl >= 10) unlockAchievement('level_10');
    }

    function getMissionProgress(mission) {
        if (mission.prop === 'gamesCount') {
            return (profile.daily.gamesPlayedToday || []).length;
        }
        return profile.daily[mission.prop] || 0;
    }

    function evaluateDailyMissions() {
        let changed = false;
        for (const m of DAILY_MISSIONS_DEF) {
            if (profile.daily.claimedMissions.includes(m.id)) continue;
            if (getMissionProgress(m) >= m.target) {
                profile.daily.claimedMissions.push(m.id);
                profile.coins += m.rewardCoins;
                profile.xp += m.rewardXp;
                showToast('📜', 'DAILY MISSION COMPLETE!', `${m.title} (+${m.rewardCoins}🪙)`, 'trophy');
                launchConfetti(26);
                changed = true;
                unlockAchievement('mission_1');
            }
        }
        if (profile.daily.claimedMissions.length >= DAILY_MISSIONS_DEF.length) {
            unlockAchievement('mission_all');
        }
        if (changed) saveProfile();
    }

    // Toggle favorite
    function toggleFavorite(gameId) {
        const idx = profile.favorites.indexOf(gameId);
        if (idx === -1) {
            profile.favorites.push(gameId);
            CoreSound.chimeCoin();
        } else {
            profile.favorites.splice(idx, 1);
        }
        evaluateAchievements();
        saveProfile();
        updateDockDisplay();
        return idx === -1;
    }

    function isFavorite(gameId) {
        return profile.favorites.includes(gameId);
    }

    function toggleScanlines() {
        profile.settings.crtScanlines = !profile.settings.crtScanlines;
        document.body.classList.toggle('fpg-scanlines', profile.settings.crtScanlines);
        saveProfile();
        return profile.settings.crtScanlines;
    }

    function toggleFullscreen() {
        try {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        } catch (e) {}
    }

    function launchRandomGame(excludeId = null) {
        const pool = GAMES_CATALOG.filter(g => g.id !== excludeId);
        const pick = pool[Math.floor(Math.random() * pool.length)] || GAMES_CATALOG[0];
        window.location.href = rootRel + pick.path;
    }

    // Track current game play session & poll Personal Best changes
    let lastObservedBest = 0;

    function initGameSession() {
        if (!currentGame) return;

        // Track in recent & daily games played
        profile.recentGames = [currentGame.id, ...profile.recentGames.filter(id => id !== currentGame.id)].slice(0, 8);
        if (!profile.gamesPlayed[currentGame.id]) {
            profile.gamesPlayed[currentGame.id] = { plays: 0, totalSeconds: 0 };
        }
        profile.gamesPlayed[currentGame.id].plays += 1;

        if (!profile.daily.gamesPlayedToday.includes(currentGame.id)) {
            profile.daily.gamesPlayedToday.push(currentGame.id);
            awardCoinsAndXp(20, 20, '+20🪙 DAILY PLAY');
        } else {
            saveProfile();
        }
        evaluateAchievements();

        lastObservedBest = getGameBest(currentGame);

        // Active play ticker (every 10 seconds awards small XP & updates daily seconds)
        setInterval(() => {
            if (document.hidden) return;
            profile.daily.secondsToday = (profile.daily.secondsToday || 0) + 10;
            if (profile.gamesPlayed[currentGame.id]) {
                profile.gamesPlayed[currentGame.id].totalSeconds += 10;
            }
            if (profile.daily.secondsToday % 30 === 0) {
                awardCoinsAndXp(10, 15, '+10🪙 ACTIVE');
            } else {
                evaluateDailyMissions();
                saveProfile();
            }
        }, 10000);

        // Personal Best Watcher (catches ALL 34 games seamlessly!)
        setInterval(() => {
            const nowBest = getGameBest(currentGame);
            if (nowBest > lastObservedBest) {
                const isFirst = lastObservedBest === 0;
                lastObservedBest = nowBest;
                profile.daily.newBestsToday = (profile.daily.newBestsToday || 0) + 1;
                const formatted = formatBestScore(currentGame, nowBest);
                showToast('🏆', isFirst ? 'FIRST RECORD SET!' : 'NEW PERSONAL BEST!', `${currentGame.title}: ${formatted} (+40🪙)`, 'record');
                launchConfetti(30);
                awardCoinsAndXp(40, 35, '+40🪙 NEW BEST!');
            }
        }, 700);
    }

    // Build Sleek In-Game Floating Companion Dock + Command Drawer
    function buildInGameDock() {
        if (!currentGame || !document.body) return;

        const dock = document.createElement('div');
        dock.id = 'fpg-dock';
        dock.className = 'bottom-right';
        dock.innerHTML = `
            <button class="fpg-dock-pill" id="fpg-btn-open-hub" title="Open Arcade Hub & Missions">
                <span>🕹️</span>
                <span class="fpg-lvl-tag" id="fpg-dock-lvl">LVL 1</span>
                <span class="fpg-coin-tag" id="fpg-dock-coins">50🪙</span>
            </button>
            <button class="fpg-dock-icon-btn ${isFavorite(currentGame.id) ? 'fav-active' : ''}" id="fpg-btn-fav" title="Favorite Game">⭐</button>
            <button class="fpg-dock-icon-btn fpg-hide-mobile" id="fpg-btn-fs" title="Toggle Fullscreen">⛶</button>
            <button class="fpg-dock-icon-btn" id="fpg-btn-rand" title="Random Next Game">🎲</button>
        `;
        document.body.appendChild(dock);

        // Smart anchor placement to avoid overlapping existing HUD/controls
        function repositionDock() {
            const candidates = ['bottom-right', 'bottom-left', 'top-left-safe', 'top-right-safe'];
            const avoidEls = Array.from(document.querySelectorAll(
                '.back-btn, .hud-controls, #mobile-controls, .mobile-controls, .mobile-action-bar, #top-stats-bar, #scoreboard-bar, #progress-container, .touch-prompt, .tap-prompt, .instructions, .touch-controls, .hint-line, .board-card'
            )).filter(el => {
                const st = getComputedStyle(el);
                return st.display !== 'none' && st.visibility !== 'hidden' && el.offsetWidth > 0 && el.offsetHeight > 0;
            });

            const intersects = (r1, r2) => !(r2.left > r1.right + 4 || r2.right < r1.left - 4 || r2.top > r1.bottom + 4 || r2.bottom < r1.top - 4);

            for (const cls of candidates) {
                dock.className = cls;
                const dr = dock.getBoundingClientRect();
                let hits = false;
                for (const el of avoidEls) {
                    if (intersects(dr, el.getBoundingClientRect())) {
                        hits = true;
                        break;
                    }
                }
                if (!hits) return;
            }
            dock.className = 'bottom-right';
        }

        repositionDock();
        window.addEventListener('resize', repositionDock);
        setTimeout(repositionDock, 400);

        document.getElementById('fpg-btn-open-hub').addEventListener('click', openDrawer);
        document.getElementById('fpg-btn-fav').addEventListener('click', () => {
            const active = toggleFavorite(currentGame.id);
            if (active) showToast('⭐', 'ADDED TO FAVORITES', `${currentGame.title} starred!`, 'coin');
        });
        document.getElementById('fpg-btn-fs').addEventListener('click', toggleFullscreen);
        document.getElementById('fpg-btn-rand').addEventListener('click', () => launchRandomGame(currentGame.id));

        updateDockDisplay();
    }

    function updateDockDisplay() {
        const info = getLevelInfo(profile.xp);
        const lvlEl = document.getElementById('fpg-dock-lvl');
        const coinEl = document.getElementById('fpg-dock-coins');
        const favBtn = document.getElementById('fpg-btn-fav');
        if (lvlEl) lvlEl.textContent = `LVL ${info.level}`;
        if (coinEl) coinEl.textContent = `${profile.coins}🪙`;
        if (favBtn && currentGame) {
            favBtn.classList.toggle('fav-active', isFavorite(currentGame.id));
        }
    }

    // Drawer Modal (shared for Game Switcher, Quests & Trophies)
    function ensureDrawer() {
        let backdrop = document.getElementById('fpg-drawer-backdrop');
        if (backdrop) return backdrop;

        backdrop = document.createElement('div');
        backdrop.id = 'fpg-drawer-backdrop';
        backdrop.className = 'hidden';
        backdrop.innerHTML = `
            <div class="fpg-drawer-card" role="dialog" aria-modal="true">
                <div class="fpg-drawer-header">
                    <span class="fpg-drawer-title">🕹️ ARCADE COMMAND HUB</span>
                    <button class="fpg-close-btn" id="fpg-drawer-close">✕ CLOSE</button>
                </div>
                <div class="fpg-drawer-body" id="fpg-drawer-body"></div>
            </div>
        `;
        document.body.appendChild(backdrop);

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeDrawer();
        });
        document.getElementById('fpg-drawer-close').addEventListener('click', closeDrawer);
        return backdrop;
    }

    let activeTab = 'hopper';

    function renderDrawerContent() {
        const body = document.getElementById('fpg-drawer-body');
        if (!body) return;

        const info = getLevelInfo(profile.xp);
        const crtOn = profile.settings.crtScanlines;

        const missionsHtml = DAILY_MISSIONS_DEF.map(m => {
            const cur = Math.min(m.target, getMissionProgress(m));
            const done = profile.daily.claimedMissions.includes(m.id) || cur >= m.target;
            return `
                <div class="fpg-quest-item ${done ? 'done' : ''}">
                    <div>
                        <div style="color:${done ? '#00ff88' : '#fff'};margin-bottom:4px;">${done ? '✅' : '⚡'} ${m.title}</div>
                        <div style="color:#8899aa;font-size:6px;">PROGRESS: ${cur} / ${m.target}</div>
                    </div>
                    <div style="color:#ffe600;white-space:nowrap;">+${m.rewardCoins}🪙</div>
                </div>
            `;
        }).join('');

        const trophiesHtml = ACHIEVEMENTS.map(a => {
            const unlocked = profile.achievements.includes(a.id);
            return `
                <div class="fpg-trophy-item ${unlocked ? 'unlocked' : ''}">
                    <div class="fpg-trophy-icon">${unlocked ? a.icon : '🔒'}</div>
                    <div>
                        <div style="color:${unlocked ? '#ffe600' : '#bbb'};margin-bottom:4px;">${a.title}</div>
                        <div style="color:#8899aa;font-size:6px;line-height:1.4;">${a.desc}</div>
                    </div>
                </div>
            `;
        }).join('');

        const hopperHtml = GAMES_CATALOG.map(g => {
            const best = getGameBest(g);
            const bestText = formatBestScore(g, best) || 'PLAY';
            const favStar = isFavorite(g.id) ? '⭐ ' : '';
            const isCurrent = currentGame && currentGame.id === g.id;
            return `
                <a class="fpg-hopper-item" href="${rootRel + g.path}" style="${isCurrent ? 'border-color:#ffe600;' : ''}">
                    <span>${favStar}${g.icon} ${g.title}</span>
                    <span class="fpg-hopper-best">${bestText}</span>
                </a>
            `;
        }).join('');

        body.innerHTML = `
            <div class="fpg-profile-summary">
                <div>
                    <div class="fpg-rank-row">
                        <span class="fpg-rank-badge">LVL ${info.level}</span>
                        <span class="fpg-rank-name">${info.title}</span>
                    </div>
                    <div class="fpg-xp-bar-bg"><div class="fpg-xp-bar-fill" style="width:${info.pct}%"></div></div>
                    <div class="fpg-xp-label">${info.isMax ? 'MAX RANK ACHIEVED!' : `${info.xp} / ${info.nextXp} XP TO NEXT RANK`}</div>
                </div>
                <div class="fpg-stat-counters">
                    <div class="fpg-mini-stat"><span class="v">${profile.coins}🪙</span><span class="k">COINS</span></div>
                    <div class="fpg-mini-stat"><span class="v">${profile.streakDays}🔥</span><span class="k">STREAK</span></div>
                    <div class="fpg-mini-stat"><span class="v">${profile.achievements.length}/${ACHIEVEMENTS.length}</span><span class="k">TROPHIES</span></div>
                </div>
            </div>

            <div class="fpg-quick-actions">
                <button class="fpg-qa-btn random-btn" id="fpg-qa-random">🎲 RANDOM GAME</button>
                <button class="fpg-qa-btn" id="fpg-qa-crt">📺 CRT: ${crtOn ? 'ON' : 'OFF'}</button>
                <button class="fpg-qa-btn" id="fpg-qa-fs">⛶ FULLSCREEN</button>
                ${!isPortalPage ? `<a class="fpg-qa-btn" href="${rootRel}index.html">🏠 PORTAL HOME</a>` : ''}
            </div>

            <div class="fpg-tabs">
                ${!isPortalPage ? `<button class="fpg-tab-btn ${activeTab === 'hopper' ? 'active' : ''}" data-tab="hopper">🎮 SWITCH GAME</button>` : ''}
                <button class="fpg-tab-btn ${activeTab === 'missions' || (isPortalPage && activeTab === 'hopper') ? 'active' : ''}" data-tab="missions">⚡ DAILY QUESTS</button>
                <button class="fpg-tab-btn ${activeTab === 'trophies' ? 'active' : ''}" data-tab="trophies">🏆 TROPHIES (${profile.achievements.length})</button>
            </div>

            ${!isPortalPage ? `<div class="fpg-tab-panel ${activeTab === 'hopper' ? 'active' : ''}" id="fpg-panel-hopper"><div class="fpg-hopper-list">${hopperHtml}</div></div>` : ''}
            <div class="fpg-tab-panel ${activeTab === 'missions' || (isPortalPage && activeTab === 'hopper') ? 'active' : ''}" id="fpg-panel-missions">${missionsHtml}</div>
            <div class="fpg-tab-panel ${activeTab === 'trophies' ? 'active' : ''}" id="fpg-panel-trophies"><div class="fpg-trophy-grid">${trophiesHtml}</div></div>
        `;

        document.getElementById('fpg-qa-random').addEventListener('click', () => launchRandomGame(currentGame ? currentGame.id : null));
        document.getElementById('fpg-qa-crt').addEventListener('click', () => {
            toggleScanlines();
            renderDrawerContent();
        });
        document.getElementById('fpg-qa-fs').addEventListener('click', toggleFullscreen);

        body.querySelectorAll('.fpg-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                activeTab = btn.dataset.tab;
                renderDrawerContent();
            });
        });
    }

    function openDrawer(defaultTab = null) {
        if (defaultTab) activeTab = defaultTab;
        ensureDrawer();
        renderDrawerContent();
        document.getElementById('fpg-drawer-backdrop').classList.remove('hidden');
    }

    function closeDrawer() {
        const bd = document.getElementById('fpg-drawer-backdrop');
        if (bd) bd.classList.add('hidden');
    }

    // Apply CRT setting & wire global hooks on DOM Ready
    function init() {
        if (profile.settings.crtScanlines) {
            document.body.classList.add('fpg-scanlines');
        }
        evaluateAchievements();
        evaluateDailyMissions();
        if (!isPortalPage) {
            buildInGameDock();
            initGameSession();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Expose clean public API for individual games & portal
    window.ArcadeCore = {
        GAMES_CATALOG,
        ACHIEVEMENTS,
        DAILY_MISSIONS_DEF,
        getProfile: () => profile,
        getLevelInfo: () => getLevelInfo(profile.xp),
        getGameBest,
        formatBestScore,
        isFavorite,
        toggleFavorite,
        getMissionProgress,
        openDrawer,
        closeDrawer,
        launchRandomGame,
        toggleScanlines,
        toggleFullscreen,
        subscribe: (fn) => { listeners.push(fn); },

        /**
         * Games can call this whenever player scores combos, clears rounds, or hits milestones!
         */
        recordCombo(comboCount) {
            if (comboCount >= 3) {
                unlockAchievement('combo_master');
                const bonus = Math.min(25, comboCount * 2);
                awardCoinsAndXp(bonus, bonus, `🔥 x${comboCount} (+${bonus}🪙)`);
            }
        },

        /**
         * Games can call this on completing a match / level / round for instant XP & Coins.
         */
        recordRound(won = true, bonusCoins = 15) {
            const c = won ? bonusCoins : 5;
            const xp = won ? bonusCoins + 10 : 10;
            awardCoinsAndXp(c, xp, `+${c}🪙`);
        },

        showToast,
        launchConfetti
    };
})();

