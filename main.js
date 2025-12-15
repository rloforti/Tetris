// Basic Tetris in vanilla JS (10x20 board, canvas rendering)

const COLS = 10;
const ROWS = 20;
const BLOCK = 20; // px per cell
const boardCanvas = document.getElementById('board');
const nextCanvas = document.getElementById('next');
const holdCanvas = document.getElementById('hold');
const g = boardCanvas.getContext('2d');
const gn = nextCanvas.getContext('2d');
const gh = holdCanvas.getContext('2d');

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const linesEl = document.getElementById('lines');
const restartBtn = document.getElementById('restart');

const COLORS = {
  I: '#4dd7ff',
  O: '#ffd34d',
  T: '#b84dff',
  S: '#4dff8a',
  Z: '#ff4d6a',
  J: '#4d80ff',
  L: '#ffa64d'
};

// Tetromino definitions (rotation states)
const SHAPES = {
  I: [
    [[0,1],[1,1],[2,1],[3,1]],
    [[2,0],[2,1],[2,2],[2,3]],
    [[0,2],[1,2],[2,2],[3,2]],
    [[1,0],[1,1],[1,2],[1,3]],
  ],
  O: [
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[2,1]],
  ],
  T: [
    [[1,0],[0,1],[1,1],[2,1]],
    [[1,0],[1,1],[2,1],[1,2]],
    [[0,1],[1,1],[2,1],[1,2]],
    [[1,0],[0,1],[1,1],[1,2]],
  ],
  S: [
    [[1,0],[2,0],[0,1],[1,1]],
    [[1,0],[1,1],[2,1],[2,2]],
    [[1,1],[2,1],[0,2],[1,2]],
    [[0,0],[0,1],[1,1],[1,2]],
  ],
  Z: [
    [[0,0],[1,0],[1,1],[2,1]],
    [[2,0],[1,1],[2,1],[1,2]],
    [[0,1],[1,1],[1,2],[2,2]],
    [[1,0],[0,1],[1,1],[0,2]],
  ],
  J: [
    [[0,0],[0,1],[1,1],[2,1]],
    [[1,0],[2,0],[1,1],[1,2]],
    [[0,1],[1,1],[2,1],[2,2]],
    [[1,0],[1,1],[0,2],[1,2]],
  ],
  L: [
    [[2,0],[0,1],[1,1],[2,1]],
    [[1,0],[1,1],[1,2],[2,2]],
    [[0,1],[1,1],[2,1],[0,2]],
    [[0,0],[1,0],[1,1],[1,2]],
  ],
};

function createMatrix(cols, rows) {
  const m = [];
  for (let r = 0; r < rows; r++) {
    m.push(new Array(cols).fill(null));
  }
  return m;
}

let board = createMatrix(COLS, ROWS);

function drawCell(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = '#1b2150';
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function drawBoard() {
  g.clearRect(0, 0, boardCanvas.width, boardCanvas.height);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = board[y][x];
      if (cell) drawCell(g, x, y, cell);
    }
  }
}

function randomBag() {
  const bag = Object.keys(SHAPES);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

let queue = [];
function refillQueue() {
  queue = queue.concat(randomBag());
}
refillQueue();

let hold = null;
let canHold = true;

function nextPiece() {
  if (queue.length < 7) refillQueue();
  const type = queue.shift();
  const piece = {
    type,
    rot: 0,
    x: 3,
    y: -2,
    color: COLORS[type],
    shape() { return SHAPES[type][this.rot]; }
  };
  canHold = true;
  drawPreview(gn, SHAPES[queue[0]][0], COLORS[queue[0]]);
  return piece;
}

function drawPreview(ctx, shape, color) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const offsetX = 1, offsetY = 1;
  for (const [sx, sy] of shape) {
    ctx.fillStyle = color;
    ctx.fillRect((sx + offsetX) * 20, (sy + offsetY) * 20, 20, 20);
    ctx.strokeStyle = '#1b2150';
    ctx.strokeRect((sx + offsetX) * 20, (sy + offsetY) * 20, 20, 20);
  }
}

function collide(p, nx = 0, ny = 0, rot = p.rot) {
  const shape = SHAPES[p.type][rot];
  for (const [sx, sy] of shape) {
    const x = p.x + sx + nx;
    const y = p.y + sy + ny;
    if (y >= ROWS || x < 0 || x >= COLS) return true;
    if (y >= 0 && board[y][x]) return true;
  }
  return false;
}

function lock(piece) {
  for (const [sx, sy] of piece.shape()) {
    const x = piece.x + sx;
    const y = piece.y + sy;
    if (y >= 0) board[y][x] = piece.color;
  }
  const cleared = clearLines();
  updateScore(cleared);
}

function clearLines() {
  let lines = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(c => c)) {
      board.splice(y, 1);
      board.unshift(new Array(COLS).fill(null));
      lines++;
      y++; // recheck same row after shift
    }
  }
  return lines;
}

let score = 0;
let level = 1;
let totalLines = 0;
function updateHUD() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  linesEl.textContent = totalLines;
}

function updateScore(lines) {
  // basic scoring: 40/100/300/1200 per 1/2/3/4 lines * level
  const base = [0, 40, 100, 300, 1200][lines] || 0;
  score += base * level;
  totalLines += lines;
  if (totalLines >= level * 10) level++;
  updateHUD();
}

function hardDrop(p) {
  let dropped = 0;
  while (!collide(p, 0, 1)) {
    p.y++;
    dropped++;
  }
  lock(p);
  score += dropped * 2; // small bonus
  updateHUD();
  current = nextPiece();
  if (collide(current, 0, 0)) gameOver();
}

function tryRotate(p, dir) {
  const newRot = (p.rot + dir + 4) % 4;
  if (!collide(p, 0, 0, newRot)) { p.rot = newRot; return; }
  // simple wall kicks
  const kicks = [[1,0],[-1,0],[0,-1],[2,0],[-2,0]];
  for (const [kx, ky] of kicks) {
    if (!collide(p, kx, ky, newRot)) { p.x += kx; p.y += ky; p.rot = newRot; return; }
  }
}

function holdPiece() {
  if (!canHold) return;
  if (!hold) {
    hold = current.type;
    drawPreview(gh, SHAPES[hold][0], COLORS[hold]);
    current = nextPiece();
  } else {
    const tmp = hold;
    hold = current.type;
    drawPreview(gh, SHAPES[hold][0], COLORS[hold]);
    current = {
      type: tmp, rot: 0, x: 3, y: -2, color: COLORS[tmp],
      shape() { return SHAPES[this.type][this.rot]; }
    };
  }
  canHold = false;
}

let dropInterval = 1000; // ms
let last = 0;
let running = true;

let current = nextPiece();

function gameOver() {
  running = false;
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.fillRect(0, 0, boardCanvas.width, boardCanvas.height);
  g.fillStyle = '#fff';
  g.font = '20px system-ui';
  g.textAlign = 'center';
  g.fillText('Game Over', boardCanvas.width / 2, boardCanvas.height / 2 - 10);
  g.fillText('Press Restart', boardCanvas.width / 2, boardCanvas.height / 2 + 20);
}

function update(time = 0) {
  if (!running) return;
  const delta = time - last;
  last = time;

  dropInterval = Math.max(120, 1000 - (level - 1) * 80);

  step += delta;
  if (step >= dropInterval) {
    step = 0;
    if (!collide(current, 0, 1)) {
      current.y++;
    } else {
      lock(current);
      current = nextPiece();
      if (collide(current, 0, 0)) gameOver();
    }
  }

  drawBoard();
  // draw current piece
  for (const [sx, sy] of current.shape()) {
    const x = current.x + sx;
    const y = current.y + sy;
    if (y >= 0) drawCell(g, x, y, current.color);
  }

  // ghost piece
  const ghost = { ...current };
  while (!collide(ghost, 0, 1)) ghost.y++;
  for (const [sx, sy] of ghost.shape()) {
    const gx = ghost.x + sx;
    const gy = ghost.y + sy;
    if (gy >= 0) {
      g.strokeStyle = 'rgba(255,255,255,0.3)';
      g.strokeRect(gx * BLOCK, gy * BLOCK, BLOCK, BLOCK);
    }
  }

  requestAnimationFrame(update);
}
let step = 0;
update();

document.addEventListener('keydown', (e) => {
  if (!running) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current, -1, 0)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current, 1, 0)) current.x++;
      break;
    case 'ArrowUp':
      tryRotate(current, 1);
      break;
    case 'ArrowDown':
      if (!collide(current, 0, 1)) current.y++;
      break;
    case 'Space':
      hardDrop(current);
      break;
    case 'KeyC':
      holdPiece();
      break;
  }
});

restartBtn.addEventListener('click', () => {
  board = createMatrix(COLS, ROWS);
  score = 0; level = 1; totalLines = 0;
  updateHUD();
  queue = []; refillQueue();
  hold = null; gh.clearRect(0,0,holdCanvas.width,holdCanvas.height);
  current = nextPiece();
  running = true;
  last = 0; step = 0;
  update();
});
