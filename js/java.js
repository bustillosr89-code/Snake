const playBoard = document.querySelector(".play-board");
const scoreEl = document.querySelector(".score");
const highScoreEl = document.querySelector(".high-score");
const controls = document.querySelectorAll(".controls i");
const levelBtns = document.querySelectorAll(".level-selector button");
const resetBtn = document.getElementById("resetBtn");
const pauseBtn = document.getElementById("pauseBtn");
const themeBtn = document.getElementById("themeBtn");
const menuBtn = document.getElementById("menuBtn");
const menuItems = document.getElementById("menuItems");

let gameOver = false, paused = false, started = false;
let foodX = 10, foodY = 10, poisonX = -1, poisonY = -1, poisonTimer = null;
let snakeX = 5, snakeY = 5, velocityX = 0, velocityY = 0, snakeBody = [];
let intervalId = null, score = 0, speed = 150;
let highScore = Number(localStorage.getItem("high-score")) || 0;
let touchStartX = 0, touchStartY = 0;

if (highScoreEl) highScoreEl.textContent = "Récord: " + highScore;

if (menuBtn && menuItems) {
  menuBtn.addEventListener("click", function () {
    const isOpen = menuItems.classList.toggle("show");
    menuBtn.innerHTML = isOpen ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
  });
}

function applyTheme(light) {
  document.body.classList.toggle("light", light);
  if (themeBtn) themeBtn.innerHTML = light ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
}
applyTheme(localStorage.getItem("theme") === "light");
if (themeBtn) themeBtn.addEventListener("click", function () {
  const light = !document.body.classList.contains("light");
  localStorage.setItem("theme", light ? "light" : "dark");
  applyTheme(light);
});

function onSnake(x, y) {
  if (snakeX === x && snakeY === y) return true;
  return snakeBody.some(function (s) { return s[0] === x && s[1] === y; });
}

function freeCell(x, y) {
  if (onSnake(x, y) || (x === foodX && y === foodY)) return false;
  return !(poisonX !== -1 && x === poisonX && y === poisonY);
}

function randPos() {
  let x, y;
  do {
    x = Math.floor(Math.random() * 30) + 1;
    y = Math.floor(Math.random() * 30) + 1;
  } while (!freeCell(x, y));
  return [x, y];
}

function placeFood() {
  const p = randPos();
  foodX = p[0]; foodY = p[1];
}

function spawnPoison() {
  if (poisonX !== -1) return;
  const p = randPos();
  poisonX = p[0]; poisonY = p[1];
  poisonTimer = setTimeout(function () {
    poisonX = -1; poisonY = -1; poisonTimer = null;
    draw();
  }, 10000);
}

function clearPoison() {
  if (poisonTimer) clearTimeout(poisonTimer);
  poisonX = -1; poisonY = -1; poisonTimer = null;
}

function clearTimer() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function draw() {
  let html = '<div class="food-green" style="grid-area:' + foodY + '/' + foodX + '"></div>';
  if (poisonX !== -1) html += '<div class="food-poison" style="grid-area:' + poisonY + '/' + poisonX + '"></div>';
  html += '<div class="head" style="grid-area:' + snakeY + '/' + snakeX + '"></div>';
  for (let i = 0; i < snakeBody.length; i++) {
    html += '<div class="body" style="grid-area:' + snakeBody[i][1] + '/' + snakeBody[i][0] + '"></div>';
  }
  playBoard.innerHTML = html;
}

function resetGame() {
  gameOver = paused = started = false;
  velocityX = velocityY = 0; snakeX = snakeY = 5;
  snakeBody = []; score = 0;
  if (scoreEl) scoreEl.textContent = "Puntaje: 0";
  clearPoison(); placeFood(); clearTimer(); draw();
  if (pauseBtn) pauseBtn.textContent = "Pausar";
}

function gameOverAction() {
  gameOver = true;
  clearTimer(); clearPoison();
  Swal.fire({
    title: "¡Fin del juego!",
    text: "Puntaje: " + score,
    icon: "error",
    confirmButtonText: "Jugar de nuevo",
    width: 300,
    buttonsStyling: false,
    customClass: { popup: "swal-popup-custom", title: "swal-title-custom", confirmButton: "swal-confirm-custom" }
  }).then(function () { location.reload(); });
}

function changeDir(e) {
  if (paused || gameOver) return;
  const k = e.key;
  if (k === "ArrowUp" && velocityY !== 1) { velocityX = 0; velocityY = -1; }
  else if (k === "ArrowDown" && velocityY !== -1) { velocityX = 0; velocityY = 1; }
  else if (k === "ArrowLeft" && velocityX !== 1) { velocityX = -1; velocityY = 0; }
  else if (k === "ArrowRight" && velocityX !== -1) { velocityX = 1; velocityY = 0; }
  if (!started && (velocityX || velocityY)) {
    started = true; clearTimer(); intervalId = setInterval(step, speed);
  }
}

function step() {
  if (gameOver || paused) return;
  const px = snakeX, py = snakeY;
  let nx = px + velocityX, ny = py + velocityY;
  if (nx < 1) nx = 30;
  else if (nx > 30) nx = 1;
  if (ny < 1) ny = 30;
  else if (ny > 30) ny = 1;
  if (poisonX !== -1 && nx === poisonX && ny === poisonY) return gameOverAction();
  let ate = false;
  if (nx === foodX && ny === foodY) {
    ate = true; score++;
    if (scoreEl) scoreEl.textContent = "Puntaje: " + score;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("high-score", highScore);
      if (highScoreEl) highScoreEl.textContent = "Récord: " + highScore;
    }
    placeFood();
    if (poisonX === -1 && Math.random() < 0.35) spawnPoison();
  }
  snakeX = nx; snakeY = ny;
  let tail = snakeBody.length ? [snakeBody[snakeBody.length - 1][0], snakeBody[snakeBody.length - 1][1]] : [px, py];
  for (let i = snakeBody.length - 1; i > 0; i--) snakeBody[i] = snakeBody[i - 1];
  if (snakeBody.length) snakeBody[0] = [px, py];
  if (ate) snakeBody.push(tail);
  if (snakeBody.some(function (s) { return s[0] === snakeX && s[1] === snakeY; })) return gameOverAction();
  draw();
}

controls.forEach(function (btn) {
  btn.addEventListener("click", function () { changeDir({ key: btn.dataset.key }); });
});

playBoard.addEventListener("touchstart", function (e) {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
});

playBoard.addEventListener("touchend", function (e) {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    changeDir({ key: dx > 0 ? "ArrowRight" : "ArrowLeft" });
  } else {
    changeDir({ key: dy > 0 ? "ArrowDown" : "ArrowUp" });
  }
});

levelBtns.forEach(function (btn) {
  btn.addEventListener("click", function () {
    speed = Number(btn.dataset.speed);
    levelBtns.forEach(function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    if (!paused && !gameOver && started) { clearTimer(); intervalId = setInterval(step, speed); }
  });
});

if (resetBtn) resetBtn.addEventListener("click", resetGame);
if (pauseBtn) pauseBtn.addEventListener("click", function () {
  if (gameOver) return;
  if (!started) {
    if (!velocityX && !velocityY) return;
    started = true; clearTimer(); intervalId = setInterval(step, speed);
  } else if (paused) {
    paused = false; pauseBtn.textContent = "Pausar"; clearTimer(); intervalId = setInterval(step, speed);
  } else {
    paused = true; pauseBtn.textContent = "Reanudar"; clearTimer();
  }
});

document.addEventListener("keydown", function (e) {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].indexOf(e.key) !== -1) e.preventDefault();
  changeDir(e);
});

placeFood(); draw();
levelBtns[1].classList.add("active");