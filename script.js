const boardEl = document.getElementById('board');
const levelEl = document.getElementById('level');
const scoreEl = document.getElementById('score');
const flowersEl = document.getElementById('flowers');
const messageEl = document.getElementById('message');
const restartBtn = document.getElementById('restartBtn');

const SIZE = 10;
const FLOWER_POINTS = 25;
let score = 0;
let flowersCollected = 0;
let currentLevelIndex = 0;
let gameState;

const levels = [
  {
    sheep: { x: 4, y: 0 },
    grid: [
      '..........',
      '..bb..f...',
      '..bb......',
      '.....b....',
      '..t..b....',
      '.bbb.b....',
      '.f...b....',
      '.bbb.b..g.',
      '....bb....',
      'rrrrrrrrrr'
    ]
  },
  {
    sheep: { x: 2, y: 0 },
    grid: [
      '...f......',
      '..bbb.....',
      '...t..b...',
      '.bbb..b...',
      '.f..t.b...',
      '.bbb..bb..',
      '.....f.b.g',
      '.bbbb..b..',
      '......bb..',
      'rrrrrrrrrr'
    ]
  },
  {
    sheep: { x: 8, y: 0 },
    grid: [
      '..f.......',
      '..bbb..t..',
      '......bb..',
      '.bbb......',
      '.t...bbb..',
      '.bbb...b..',
      '....f..b..',
      '.bbbb..b.g',
      '.f....bb..',
      'rrrrrrrrrr'
    ]
  }
];

function initLevel() {
  const source = levels[currentLevelIndex];
  gameState = {
    sheep: { ...source.sheep },
    grid: source.grid.map((row) => row.split('')),
    collectedInLevel: new Set()
  };
  applyGravity();
  setMessage('Click on a box or TNT to help Noah reach the lettuce bowl.');
  draw();
}

function setMessage(text) {
  messageEl.textContent = text;
}

function playSound(type) {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.connect(g);
  g.connect(ac.destination);

  if (type === 'click') {
    o.frequency.value = 360;
    g.gain.setValueAtTime(0.1, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
    o.start();
    o.stop(ac.currentTime + 0.12);
  } else if (type === 'flower') {
    o.frequency.setValueAtTime(500, ac.currentTime);
    o.frequency.linearRampToValueAtTime(740, ac.currentTime + 0.18);
    g.gain.setValueAtTime(0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);
    o.start();
    o.stop(ac.currentTime + 0.22);
  } else if (type === 'boom') {
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(150, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 0.35);
    g.gain.setValueAtTime(0.2, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
    o.start();
    o.stop(ac.currentTime + 0.35);
  } else if (type === 'win') {
    o.frequency.setValueAtTime(440, ac.currentTime);
    o.frequency.setValueAtTime(660, ac.currentTime + 0.08);
    o.frequency.setValueAtTime(880, ac.currentTime + 0.16);
    g.gain.setValueAtTime(0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
    o.start();
    o.stop(ac.currentTime + 0.3);
  }
}

function inBounds(x, y) {
  return x >= 0 && x < SIZE && y >= 0 && y < SIZE;
}

function isSolid(ch) {
  return ch === 'b' || ch === 'r' || ch === 't';
}

function maybeCollectFlower() {
  const { x, y } = gameState.sheep;
  if (gameState.grid[y][x] === 'f') {
    gameState.grid[y][x] = '.';
    flowersCollected += 1;
    score += FLOWER_POINTS;
    playSound('flower');
    setMessage(`Noah collected a flower! +${FLOWER_POINTS} points.`);
  }
}

function applyGravity() {
  let falling = true;
  let fallDistance = 0;
  while (falling) {
    const { x, y } = gameState.sheep;
    const belowY = y + 1;
    if (!inBounds(x, belowY)) break;
    const below = gameState.grid[belowY][x];
    if (isSolid(below)) {
      falling = false;
    } else {
      gameState.sheep.y += 1;
      fallDistance += 1;
      maybeCollectFlower();
      if (gameState.grid[gameState.sheep.y][gameState.sheep.x] === 'g') {
        return checkGoal();
      }
    }
  }
  if (fallDistance > 4) {
    playSound('boom');
    setMessage('Ouch! Noah did not land safely on his feet. Restarting level.');
    setTimeout(initLevel, 700);
  }
}

function clearCell(x, y) {
  if (!inBounds(x, y)) return;
  if (gameState.grid[y][x] === 'b' || gameState.grid[y][x] === 't') {
    gameState.grid[y][x] = '.';
  }
}

function explodeTnt(x, y) {
  playSound('boom');
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      clearCell(x + dx, y + dy);
    }
  }

  const sheepDx = gameState.sheep.x - x;
  const sheepDy = gameState.sheep.y - y;
  const distance = Math.max(Math.abs(sheepDx), Math.abs(sheepDy));
  if (distance <= 2) {
    const pushX = sheepDx === 0 ? (Math.random() > 0.5 ? 1 : -1) : Math.sign(sheepDx);
    const pushY = sheepDy <= 0 ? -1 : 1;
    const target = {
      x: Math.min(SIZE - 1, Math.max(0, gameState.sheep.x + pushX * 2)),
      y: Math.min(SIZE - 1, Math.max(0, gameState.sheep.y + pushY))
    };

    if (!isSolid(gameState.grid[target.y][target.x])) {
      gameState.sheep = target;
      maybeCollectFlower();
      setMessage('TNT blast! Noah got launched.');
    } else {
      setMessage('TNT exploded but Noah hit a block.');
    }
  } else {
    setMessage('Boom! TNT cleared nearby boxes.');
  }
}

function checkGoal() {
  const { x, y } = gameState.sheep;
  if (gameState.grid[y][x] === 'g') {
    score += 100 + currentLevelIndex * 50;
    playSound('win');
    if (currentLevelIndex < levels.length - 1) {
      setMessage('Noah ate the blue lettuce bowl! Next level gets harder...');
      currentLevelIndex += 1;
      setTimeout(initLevel, 850);
    } else {
      setMessage(`You won! Noah finished all levels. Final score: ${score}`);
    }
    return true;
  }
  return false;
}

function interactCell(x, y) {
  const tile = gameState.grid[y][x];
  if (tile === 'b') {
    gameState.grid[y][x] = '.';
    playSound('click');
  } else if (tile === 't') {
    explodeTnt(x, y);
  } else {
    return;
  }

  applyGravity();
  maybeCollectFlower();
  checkGoal();
  draw();
}

function draw() {
  boardEl.innerHTML = '';
  levelEl.textContent = String(currentLevelIndex + 1);
  scoreEl.textContent = String(score);
  flowersEl.textContent = String(flowersCollected);

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const tile = gameState.grid[y][x];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.dataset.x = String(x);
      cell.dataset.y = String(y);

      if (tile === 'b') {
        cell.classList.add('box', 'clickable');
      } else if (tile === 't') {
        cell.classList.add('tnt', 'clickable');
        cell.textContent = '🧨';
      } else if (tile === 'g') {
        cell.classList.add('goal');
        cell.textContent = '🥬';
      } else if (tile === 'f') {
        cell.classList.add('flower');
        cell.textContent = '🌸';
      } else if (tile === 'r') {
        cell.classList.add('rock');
      }

      if (gameState.sheep.x === x && gameState.sheep.y === y) {
        cell.textContent = '🐑';
        cell.classList.add('noah');
      }

      boardEl.appendChild(cell);
    }
  }
}

boardEl.addEventListener('click', (event) => {
  const target = event.target.closest('.cell');
  if (!target) return;
  const x = Number(target.dataset.x);
  const y = Number(target.dataset.y);
  interactCell(x, y);
});

restartBtn.addEventListener('click', () => {
  initLevel();
  draw();
});

initLevel();
