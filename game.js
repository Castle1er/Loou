// --- Initialisation du Canvas et du HUD ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const player1HealthBar = document.getElementById('player1-health');
const player2HealthBar = document.getElementById('player2-health');
const player1ComboDisplay = document.getElementById('player1-combo');
const player2ComboDisplay = document.getElementById('player2-combo');
const timerDisplay = document.getElementById('timer');
const endMessageContainer = document.getElementById('end-message');
const winnerText = document.getElementById('winner-text');
const restartButton = document.getElementById('restart-button');


canvas.width = 1024;
canvas.height = 576;

// --- Constantes et Variables du jeu ---
const gravity = 0.7;
const playerSpeed = 5;
const jumpHeight = -20;
const attackDamage = 10;
let gameTimer = 60;
let timerId;
let isGameOver = false;

// --- Helper Functions ---
function isMobile() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

function rectangularCollision({ rectangle1, rectangle2 }) {
    return (
        rectangle1.attackBox.position.x + rectangle1.attackBox.width >= rectangle2.position.x &&
        rectangle1.attackBox.position.x <= rectangle2.position.x + rectangle2.width &&
        rectangle1.attackBox.position.y + rectangle1.attackBox.height >= rectangle2.position.y &&
        rectangle1.attackBox.position.y <= rectangle2.position.y + rectangle2.height
    );
}

function determineWinner({ player1, player2, timerId }) {
    isGameOver = true;
    clearTimeout(timerId);
    endMessageContainer.style.display = 'flex';
    if (player1.health === player2.health) {
        winnerText.innerHTML = 'Égalité !';
    } else if (player1.health > player2.health) {
        winnerText.innerHTML = 'Le Ronin a gagné !';
    } else {
        winnerText.innerHTML = 'Le Chevalier a gagné !';
    }
}

function decreaseTimer() {
    if (gameTimer > 0) {
        timerId = setTimeout(decreaseTimer, 1000);
        gameTimer--;
        timerDisplay.innerHTML = gameTimer;
    }

    if (gameTimer === 0 && !isGameOver) {
        determineWinner({ player1, player2, timerId });
    }
}

function updateComboDisplay(player, displayElement) {
    clearTimeout(player.comboTimer);
    if (player.comboCount > 1) {
        displayElement.innerHTML = `${player.comboCount} HITS`;
        displayElement.classList.add('active');
        setTimeout(() => displayElement.classList.remove('active'), 150);
    }
    player.comboTimer = setTimeout(() => {
        player.comboCount = 0;
        displayElement.innerHTML = '';
    }, 1500);
}

// --- Classes ---

class Fighter {
    constructor({ position, velocity, color = 'red', attackOffset = { x: 0, y: 0 } }) {
        this.initialPosition = { x: position.x, y: position.y };
        this.position = { ...this.initialPosition };
        this.velocity = velocity;
        this.width = 50;
        this.height = 150;
        this.attackBox = {
            position: { x: this.position.x, y: this.position.y },
            offset: attackOffset,
            width: 100,
            height: 50
        };
        this.color = color;
        this.isAttacking = false;
        this.health = 100;
        this.comboCount = 0;
        this.comboTimer = null;
    }

    reset() {
        this.health = 100;
        this.position = { ...this.initialPosition };
        this.velocity = { x: 0, y: 0 };
        this.comboCount = 0;
        clearTimeout(this.comboTimer);
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
    }

    update() {
        this.draw();
        this.attackBox.position.x = this.position.x + this.attackBox.offset.x;
        this.attackBox.position.y = this.position.y;

        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        if (this.position.y + this.height + this.velocity.y < canvas.height) {
            this.velocity.y += gravity;
        } else {
            this.velocity.y = 0;
            this.position.y = canvas.height - this.height;
        }
    }

    attack() {
        if (!isGameOver) {
            this.isAttacking = true;
            setTimeout(() => this.isAttacking = false, 100);
        }
    }
}

// --- Création des Joueurs ---
const player1 = new Fighter({ position: { x: 200, y: 0 }, velocity: { x: 0, y: 0 }, color: '#d43a3a' });
const player2 = new Fighter({ position: { x: 774, y: 100 }, velocity: { x: 0, y: 0 }, color: '#3a7bd4', attackOffset: { x: -50, y: 0 } });

const keys = { q: { pressed: false }, d: { pressed: false }, ArrowLeft: { pressed: false }, ArrowRight: { pressed: false } };

// --- Gestion des rounds ---
function resetGame() {
    player1.reset();
    player2.reset();

    // Reset HUD
    player1HealthBar.style.width = '100%';
    player2HealthBar.style.width = '100%';
    player1ComboDisplay.innerHTML = '';
    player2ComboDisplay.innerHTML = '';

    // Reset Game State
    isGameOver = false;
    gameTimer = 60;
    timerDisplay.innerHTML = gameTimer;
    endMessageContainer.style.display = 'none';

    // Restart timer
    clearTimeout(timerId);
    decreaseTimer();
}

// --- Boucle de jeu principale ---
function animate() {
    window.requestAnimationFrame(animate);
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    player1.update();
    player2.update();

    player1.velocity.x = 0;
    player2.velocity.x = 0;

    // Mouvements
    if (keys.q.pressed) player1.velocity.x = -playerSpeed;
    else if (keys.d.pressed) player1.velocity.x = playerSpeed;
    if (keys.ArrowLeft.pressed) player2.velocity.x = -playerSpeed;
    else if (keys.ArrowRight.pressed) player2.velocity.x = playerSpeed;

    // Détection des collisions & combos
    if (rectangularCollision({ rectangle1: player1, rectangle2: player2 }) && player1.isAttacking) {
        player1.isAttacking = false;
        player2.health = Math.max(0, player2.health - attackDamage);
        player2HealthBar.style.width = player2.health + '%';
        player1.comboCount++;
        updateComboDisplay(player1, player1ComboDisplay);
        player2.comboCount = 0;
        clearTimeout(player2.comboTimer);
        player2ComboDisplay.innerHTML = '';
    }

    if (rectangularCollision({ rectangle1: player2, rectangle2: player1 }) && player2.isAttacking) {
        player2.isAttacking = false;
        player1.health = Math.max(0, player1.health - attackDamage);
        player1HealthBar.style.width = player1.health + '%';
        player2.comboCount++;
        updateComboDisplay(player2, player2ComboDisplay);
        player1.comboCount = 0;
        clearTimeout(player1.comboTimer);
        player1ComboDisplay.innerHTML = '';
    }

    if ((player1.health <= 0 || player2.health <= 0) && !isGameOver) {
        determineWinner({ player1, player2, timerId });
    }
}

// --- Initialisation et Lancement ---
window.addEventListener('keydown', (event) => {
    if (isGameOver) return;
    switch(event.key) {
        case 'd': keys.d.pressed = true; break;
        case 'q': keys.q.pressed = true; break;
        case 'z': if (player1.velocity.y === 0) player1.velocity.y = jumpHeight; break;
        case ' ': player1.attack(); break;

        case 'ArrowRight': keys.ArrowRight.pressed = true; break;
        case 'ArrowLeft': keys.ArrowLeft.pressed = true; break;
        case 'ArrowUp': if (player2.velocity.y === 0) player2.velocity.y = jumpHeight; break;
        case 'ArrowDown': player2.attack(); break;
    }
});

window.addEventListener('keyup', (event) => {
    switch(event.key) {
        case 'd': keys.d.pressed = false; break;
        case 'q': keys.q.pressed = false; break;
        case 'ArrowRight': keys.ArrowRight.pressed = false; break;
        case 'ArrowLeft': keys.ArrowLeft.pressed = false; break;
    }
});

restartButton.addEventListener('click', resetGame);

if (isMobile()) {
    const touchControls = document.querySelector('.touch-controls');
    touchControls.style.display = 'flex';

    const keyMap = {
        'p1-left': 'q', 'p1-right': 'd', 'p1-jump': 'z', 'p1-attack': ' ',
        'p2-left': 'ArrowLeft', 'p2-right': 'ArrowRight', 'p2-jump': 'ArrowUp', 'p2-attack': 'ArrowDown'
    };

    document.querySelectorAll('.touch-btn').forEach(button => {
        const key = keyMap[button.id];
        if (key) {
            button.addEventListener('touchstart', (e) => {
                e.preventDefault();
                window.dispatchEvent(new KeyboardEvent('keydown', { 'key': key }));
            }, { passive: false });
            button.addEventListener('touchend', (e) => {
                e.preventDefault();
                window.dispatchEvent(new KeyboardEvent('keyup', { 'key': key }));
            }, { passive: false });
        }
    });
}

decreaseTimer();
animate();
console.log("Gestion des rounds et redémarrage implémentés.");