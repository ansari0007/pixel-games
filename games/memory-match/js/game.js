/**
 * ============================================================================
 * GAME 27: PIXEL FLIP (Memory Card Match — Beginner-Friendly Edition)
 * ============================================================================
 * 
 * In this tutorial game, you will learn:
 * 1. How to duplicate array items to create pairs: ['A', 'B'] -> ['A', 'A', 'B', 'B'].
 * 2. How the classic "Fisher-Yates Shuffle" algorithm works to randomize an array.
 * 3. How to dynamically create HTML elements in JavaScript with `document.createElement`.
 * 4. How to manage state with flags (`lockBoard`, `hasFlippedCard`).
 * 5. How to implement the 3D card flipping mechanic with CSS and JavaScript.
 * ============================================================================
 */

(function () {
    'use strict';

    /* ========================================================================
       1. GAME ASSETS & CONSTANTS
       ========================================================================
       We have 8 distinct retro pixel emojis.
       Since we need pairs, each will appear exactly twice on the 16-card board!
    */
    const CARD_ICONS = ['🍒', '💎', '🚀', '👾', '🍄', '⚡', '🔔', '⭐'];

    /* ========================================================================
       2. DOM REFERENCES
       ======================================================================== */
    const cardsGrid = document.getElementById('cards-grid');
    const movesDisplay = document.getElementById('moves');
    const pairsDisplay = document.getElementById('pairs');
    const btnRestart = document.getElementById('btn-restart');
    const winBanner = document.getElementById('win-banner');
    const winSubtext = document.getElementById('win-subtext');
    const btnPlayAgain = document.getElementById('btn-play-again');

    /* ========================================================================
       3. GAME STATE
       ======================================================================== */
    let moves = 0;              // Total number of moves made
    let matchedPairs = 0;       // Number of matching pairs found (max 8)
    let hasFlippedCard = false; // Is there a 1st card currently face-up waiting for a 2nd card?
    let lockBoard = false;      // If true, user clicks are locked (e.g. while 2 cards are flipping back)
    let firstCard = null;       // Reference to the 1st card clicked
    let secondCard = null;      // Reference to the 2nd card clicked

    /* ========================================================================
       4. RETRO AUDIO SYNTHESIS
       ======================================================================== */
    function playSound(freq, duration = 0.08) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {
            // Ignore if audio not unlocked
        }
    }

    /* ========================================================================
       5. FISHER-YATES SHUFFLE ALGORITHM
       ========================================================================
       This is the standard, mathematically unbiased way to shuffle an array!
       It works by walking backwards through the array and swapping each item
       with a randomly chosen item before it.
    */
    function shuffle(array) {
        let currentIndex = array.length;
        let randomIndex;

        // While there remain elements to shuffle...
        while (currentIndex !== 0) {
            // Pick a remaining element...
            randomIndex = Math.floor(Math.random() * currentIndex);
            currentIndex--;

            // And swap it with the current element.
            [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
        }

        return array;
    }

    /* ========================================================================
       6. BUILDING THE BOARD
       ======================================================================== */
    function createBoard() {
        // Clear out any old cards from previous games
        cardsGrid.innerHTML = '';

        // Reset state variables
        moves = 0;
        matchedPairs = 0;
        hasFlippedCard = false;
        lockBoard = false;
        firstCard = null;
        secondCard = null;

        movesDisplay.textContent = moves;
        pairsDisplay.textContent = '0 / 8';
        winBanner.classList.add('hidden');

        // Create a deck with 2 copies of each icon (8 icons * 2 = 16 cards)
        const deck = [...CARD_ICONS, ...CARD_ICONS];
        shuffle(deck);

        // Generate the 16 HTML card elements
        deck.forEach(icon => {
            const card = document.createElement('div');
            card.classList.add('card');
            card.dataset.icon = icon;

            // Front face (hidden until flipped)
            const frontFace = document.createElement('div');
            frontFace.classList.add('card-face', 'front');
            frontFace.textContent = icon;

            // Back face (visible initially with '?' symbol)
            const backFace = document.createElement('div');
            backFace.classList.add('card-face', 'back');
            backFace.textContent = '?';

            // Assemble and append card
            card.appendChild(frontFace);
            card.appendChild(backFace);
            card.addEventListener('click', flipCard);
            cardsGrid.appendChild(card);
        });
    }

    /* ========================================================================
       7. CARD FLIPPING LOGIC
       ======================================================================== */
    function flipCard() {
        // Condition 1: If board is locked waiting for cards to unflip, ignore click!
        if (lockBoard) return;

        // Condition 2: Don't allow clicking the exact same card twice!
        if (this === firstCard) return;

        // Flip this card face up by adding the '.flip' CSS class
        this.classList.add('flip');
        playSound(440, 0.05);

        // Is this the first card of a pair being turned over?
        if (!hasFlippedCard) {
            hasFlippedCard = true;
            firstCard = this;
            return;
        }

        // Otherwise, this is the second card!
        secondCard = this;
        moves++;
        movesDisplay.textContent = moves;

        // Check if the two flipped cards match
        checkForMatch();
    }

    function checkForMatch() {
        // Compare the data-icon attributes on both cards
        const isMatch = firstCard.dataset.icon === secondCard.dataset.icon;

        if (isMatch) {
            // Match found!
            disableMatchedCards();
        } else {
            // Not a match! Turn them back over.
            unflipCards();
        }
    }

    function disableMatchedCards() {
        // Remove click listeners and mark as matched
        firstCard.removeEventListener('click', flipCard);
        secondCard.removeEventListener('click', flipCard);
        firstCard.classList.add('matched');
        secondCard.classList.add('matched');

        matchedPairs++;
        pairsDisplay.textContent = `${matchedPairs} / 8`;
        playSound(880, 0.15); // High pitch match chime!

        resetTurn();

        // Check for Game Victory (All 8 pairs matched)
        if (matchedPairs === 8) {
            setTimeout(showVictory, 500);
        }
    }

    function unflipCards() {
        // Lock the board so user can't click a 3rd card during the delay
        lockBoard = true;
        playSound(220, 0.1); // Low tone for miss

        // Wait 800 milliseconds so the user can memorize the symbols, then flip back
        setTimeout(() => {
            firstCard.classList.remove('flip');
            secondCard.classList.remove('flip');
            resetTurn();
        }, 800);
    }

    function resetTurn() {
        // Clear temporary turn references
        hasFlippedCard = false;
        lockBoard = false;
        firstCard = null;
        secondCard = null;
    }

    function showVictory() {
        winSubtext.textContent = `Completed in ${moves} moves!`;
        winBanner.classList.remove('hidden');
        playSound(1046.5, 0.3); // High C victory tone
    }

    /* ========================================================================
       8. BUTTON LISTENERS & START
       ======================================================================== */
    btnRestart.addEventListener('click', createBoard);
    btnPlayAgain.addEventListener('click', createBoard);

    // Initial game launch
    createBoard();

})();

