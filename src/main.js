/**
 * Flappy Ultimate Main Logic
 */

import { Bird } from './Bird.js';
import { Pipe } from './Pipe.js';
import { Storage } from './Storage.js';
import { Particle, FloatingText } from './Effects.js';
import { ShieldOrb } from './Powerups.js';

// Setup Canvas
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// Game Constants
let gameSpeed = 3;
const START_SPEED = 3;
const GROUND_HEIGHT = 50;

// Palettes
const PALETTES = [
    { name: "Day", bgTop: "#87CEEB", bgBot: "#B0E0E6", pipe: "#228B22", highlight: "#32CD32" },
    { name: "Night", bgTop: "#191970", bgBot: "#483D8B", pipe: "#556B2F", highlight: "#6B8E23" },
    { name: "Pink", bgTop: "#FFB6C1", bgBot: "#FFC0CB", pipe: "#C71585", highlight: "#DB7093" },
    { name: "Sunset", bgTop: "#FF4500", bgBot: "#FF8C00", pipe: "#8B4513", highlight: "#A0522D" }
];
let currentPaletteIndex = 0;

// Game State
let gameState = 'SELECT'; // SELECT, PLAYING, GAMEOVER, WARP
let frames = 0;
let score = 0;
let highScore = 0; // Loaded per character
let groundScroll = 0;
let scrollOffset = 0; // For parallax

// Objects
const bird = new Bird(canvas);
let pipes = [];
let particles = [];
let texts = [];
let powerups = [];

// Warp State
let warpTimer = 0;

// UI Elements
const selectionScreen = document.getElementById('selection-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const hud = document.getElementById('hud');
const scoreDisplay = document.getElementById('score-display');
const finalScoreEl = document.getElementById('final-score');
const bestScoreEl = document.getElementById('best-score');
const birdNameEl = document.getElementById('bird-name');
const birdPreviewEl = document.getElementById('bird-preview'); // We might need to render canvas into this or just use color
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const prevBirdBtn = document.getElementById('prev-bird');
const nextBirdBtn = document.getElementById('next-bird');

// Resize handling
function resize() {
    canvas.width = document.getElementById('game-container').clientWidth;
    canvas.height = document.getElementById('game-container').clientHeight;
}
window.addEventListener('resize', resize);
resize();

// --- Input ---
function handleInput() {
    if (gameState === 'SELECT') return;

    if (gameState === 'PLAYING') {
        bird.jump();
        // Jump particles
        for (let i = 0; i < 5; i++) {
            particles.push(new Particle(bird.x + 15, bird.y + 15, '#FFF'));
        }
    } else if (gameState === 'GAMEOVER') {
        // maybe allow restart on space?
    }
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        if (gameState === 'SELECT') {
            startGame();
        } else if (gameState === 'GAMEOVER') {
            resetGame(); // Simple restart
        } else {
            handleInput();
        }
    }
});

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handleInput();
});

canvas.addEventListener('mousedown', (e) => {
    handleInput();
});

// --- UI Logic ---
function updateBirdPreview() {
    birdNameEl.textContent = bird.color; // Actually bird.name from Bird class
    // Fix: bird.color is hex code, bird.name is string name
    birdNameEl.textContent = bird.name;
    birdPreviewEl.style.backgroundColor = bird.color;
}

prevBirdBtn.addEventListener('click', () => {
    bird.cycleColor('prev');
    updateBirdPreview();
});

nextBirdBtn.addEventListener('click', () => {
    bird.cycleColor('next');
    updateBirdPreview();
});

startBtn.addEventListener('click', startGame);

function startGame() {
    gameState = 'PLAYING';
    selectionScreen.classList.add('hidden');
    selectionScreen.classList.remove('active');
    hud.classList.remove('hidden');

    bird.reset();
    pipes = [];
    powerups = [];
    particles = [];
    texts = [];
    score = 0;
    frames = 0;
    gameSpeed = START_SPEED;

    // Load high score for THIS character
    highScore = Storage.get(`highScore_${bird.name}`) || 0;
    scoreDisplay.textContent = 0;

    bird.jump(); // Initial jump
}

restartBtn.addEventListener('click', () => {
    resetGame();
});

menuBtn.addEventListener('click', () => {
    gameState = 'SELECT';
    gameOverScreen.classList.add('hidden');
    gameOverScreen.classList.remove('active');
    selectionScreen.classList.remove('hidden');
    selectionScreen.classList.add('active');
    hud.classList.add('hidden');
});

function resetGame() {
    startGame();
    gameOverScreen.classList.add('hidden');
    gameOverScreen.classList.remove('active');
}

// --- Helpers ---
function spawnPipe() {
    let prevHeight = null;
    if (pipes.length > 0) {
        const lastPipe = pipes[pipes.length - 1];
        // If last pipe was RED, we might want to be careful, but efficientTop handles it.
        prevHeight = lastPipe.effectiveTop || 100;
    }

    pipes.push(new Pipe(canvas, canvas.width, PALETTES[currentPaletteIndex], prevHeight));
}

function spawnPowerup() {
    powerups.push(new ShieldOrb(canvas));
}

function createExplosion(x, y, color, count = 20) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function saveScore() {
    if (score > highScore) {
        highScore = score;
        Storage.save(`highScore_${bird.name}`, highScore);
    }
}

// --- Render Helpers ---

function drawBackground(ctx) {
    if (gameState === 'WARP') {
        ctx.fillStyle = '#FFD700'; // Gold
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return;
    }

    const pal = PALETTES[currentPaletteIndex];

    // Gradient Sky
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, pal.bgTop);
    grad.addColorStop(1, pal.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parallax Mountains
    const mountainColor = shadeColor(pal.bgTop, -20);
    ctx.fillStyle = mountainColor;

    const offset = (scrollOffset * 0.2) % canvas.width;

    ctx.beginPath();
    // Simple jagged mountain shape repeated
    ctx.moveTo(0 - offset, canvas.height);
    ctx.lineTo(0 - offset, canvas.height - 100);
    ctx.lineTo(100 - offset, canvas.height - 200);
    ctx.lineTo(200 - offset, canvas.height - 80);
    ctx.lineTo(300 - offset, canvas.height - 150);
    ctx.lineTo(400 - offset, canvas.height - 50);
    ctx.lineTo(400 - offset + 1, canvas.height);

    // Draw second copy for loop
    ctx.moveTo(canvas.width - offset, canvas.height);
    ctx.lineTo(canvas.width - offset, canvas.height - 100);
    ctx.lineTo(canvas.width + 100 - offset, canvas.height - 200);
    ctx.lineTo(canvas.width + 200 - offset, canvas.height - 80);
    ctx.lineTo(canvas.width + 300 - offset, canvas.height - 150);
    ctx.lineTo(canvas.width + 400 - offset, canvas.height - 50);
    ctx.lineTo(canvas.width + 400 - offset + 1, canvas.height);

    ctx.fill();
}

function shadeColor(color, percent) {
    // Basic hex darkening helper would go here, but for now we rely on CSS vars or just hardcode?
    // Actually, let's just return a semi-transparent black overlay for simplicity if we don't implement full hex math
    // But since we want specific mountain colors, let's just use a hardcoded alpha overlay strategy in draw
    return 'rgba(0,0,0,0.2)';
}

// --- Main Loop ---

function update() {
    if (gameState === 'SELECT' || gameState === 'GAMEOVER') return;

    if (gameState === 'WARP') {
        warpTimer--;
        bird.y = canvas.height / 2; // Center bird
        // Maybe flashy effects?
        if (frames % 5 === 0) {
            particles.push(new Particle(Math.random() * canvas.width, Math.random() * canvas.height, '#FFF'));
        }
        if (warpTimer <= 0) {
            gameState = 'PLAYING';
            bird.y = 200;
            bird.velocity = 0;
            pipes = []; // clear pipes before returning
        }

        // Update particles
        particles.forEach(p => p.update());
        particles = particles.filter(p => p.life > 0);
        return;
    }

    // Scroll
    groundScroll = (groundScroll + gameSpeed) % 20;
    scrollOffset += gameSpeed;

    // Bird
    bird.update();

    // Spawn Logic
    if (frames % 120 === 0) { // Approx 2 seconds (120frames / 60fps)
        spawnPipe();

        // Chance for powerup
        if (Math.random() > 0.8) {
            spawnPowerup();
        }
    }

    // Dynamic Speed
    const targetSpeed = START_SPEED + Math.floor(score / 10);
    if (gameSpeed < Math.min(targetSpeed, 6)) {
        gameSpeed += 0.005;
    }

    // Pipes
    for (let i = 0; i < pipes.length; i++) {
        const p = pipes[i];
        p.update(gameSpeed);

        const collision = p.checkCollision(bird.getBounds());

        if (collision === 'WARP') {
            gameState = 'WARP';
            warpTimer = 180; // 3 seconds
            score += 5;
            scoreDisplay.textContent = score;
            texts.push(new FloatingText(bird.x, bird.y, "WARP ZONE!", '#FFD700'));
            createExplosion(bird.x, bird.y, '#FFD700', 50);
        } else if (collision === 'CRASH') {
            if (bird.hasShield && !p.hit) {
                // Shield Save
                bird.hasShield = false;
                p.hit = true;
                createExplosion(bird.x, bird.y, '#00BFFF', 30);
                texts.push(new FloatingText(bird.x, bird.y, "SAVED!", '#00BFFF'));
            } else if (!p.hit) {
                gameOver();
            }
        }

        // Palette Switch
        if (p.type === "MAGIC" && !p.passed && p.x < bird.x) {
            currentPaletteIndex = Math.floor(Math.random() * PALETTES.length);
        }

        // Score
        if (p.x + p.width < bird.x && !p.passed) {
            score++;
            scoreDisplay.textContent = score;
            p.passed = true;
            texts.push(new FloatingText(bird.x, bird.y - 20, "+1"));
        }

        if (p.isOffScreen()) {
            pipes.shift();
            i--;
        }
    }

    // Powerups
    for (let i = 0; i < powerups.length; i++) {
        const pu = powerups[i];
        pu.move(gameSpeed);

        // Collision
        const pb = pu.getBounds();
        const bb = bird.getBounds();

        // Simple AABB
        if (
            bb.x < pb.x + pb.width &&
            bb.x + bb.width > pb.x &&
            bb.y < pb.y + pb.height &&
            bb.y + bb.height > pb.y
        ) {
            bird.hasShield = true;
            createExplosion(pu.x, pu.y, '#00BFFF', 15);
            texts.push(new FloatingText(bird.x, bird.y, "SHIELD!", '#00BFFF'));
            powerups.splice(i, 1);
            i--;
        } else if (pu.x < -50) {
            powerups.splice(i, 1);
            i--;
        }
    }

    // Floor/Ceiling
    if (bird.y >= canvas.height - 50 - bird.size || bird.y < 0) {
        gameOver();
    }

    // Particles/Text
    particles.forEach(p => p.update());
    particles = particles.filter(p => p.life > 0);

    texts.forEach(t => t.update());
    texts = texts.filter(t => t.life > 0);

    frames++;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState === 'SELECT') {
        // Maybe draw a static background?
        drawBackground(ctx);
        return;
    }

    drawBackground(ctx);

    if (gameState === 'WARP') {
        ctx.fillStyle = '#000';
        ctx.font = 'bold 40px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText("WARP ZONE", canvas.width / 2, canvas.height / 2);

        // Draw bird in center
        bird.draw(ctx);

        particles.forEach(p => p.draw(ctx));
        texts.forEach(t => t.draw(ctx));
        return;
    }

    pipes.forEach(p => p.draw(ctx));
    powerups.forEach(pu => pu.draw(ctx));

    // Ground
    ctx.fillStyle = '#ded895';
    ctx.fillRect(0, canvas.height - GROUND_HEIGHT, canvas.width, GROUND_HEIGHT);

    // Ground Texture
    ctx.strokeStyle = '#cbb968';
    ctx.lineWidth = 2;
    for (let i = -20; i < canvas.width; i += 20) {
        const offset = i - groundScroll;
        ctx.beginPath();
        ctx.moveTo(offset, canvas.height - GROUND_HEIGHT);
        ctx.lineTo(offset - 10, canvas.height);
        ctx.stroke();
    }

    bird.draw(ctx);

    particles.forEach(p => p.draw(ctx));
    texts.forEach(t => t.draw(ctx));
}

function gameOver() {
    gameState = 'GAMEOVER';
    saveScore();

    finalScoreEl.textContent = score;
    bestScoreEl.textContent = highScore;

    hud.classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
    gameOverScreen.classList.add('active');
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

// Init
updateBirdPreview();
loop();
