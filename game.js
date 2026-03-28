(function () {
  "use strict";

  const LADDERS = {
    1: 38,
    4: 14,
    9: 31,
    21: 42,
    28: 84,
    36: 44,
    51: 67,
    71: 91,
    80: 100,
  };

  const SNAKES = {
    16: 6,
    47: 26,
    49: 11,
    56: 53,
    62: 19,
    64: 60,
    87: 24,
    93: 73,
    95: 75,
    98: 78,
  };

  const PLAYER_COLORS = ["#3d9cf0", "#e85d8a", "#5dd39e", "#c9a227"];

  function positionToRowCol(square) {
    if (square < 1 || square > 100) return { row: -1, col: -1 };
    const rowFromBottom = Math.floor((square - 1) / 10);
    const offset = (square - 1) % 10;
    const col = rowFromBottom % 2 === 0 ? offset : 9 - offset;
    const row = 9 - rowFromBottom;
    return { row, col };
  }

  function buildBoardDOM() {
    const board = document.getElementById("board");
    board.innerHTML = "";

    for (let sq = 1; sq <= 100; sq++) {
      const { row, col } = positionToRowCol(sq);
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.square = String(sq);
      cell.style.gridRow = String(row + 1);
      cell.style.gridColumn = String(col + 1);

      if (LADDERS[sq]) cell.classList.add("cell--ladder");
      if (SNAKES[sq]) cell.classList.add("cell--snake");
      if (sq === 100) cell.classList.add("cell--finish");

      const num = document.createElement("span");
      num.className = "cell-num";
      num.textContent = sq;
      cell.appendChild(num);

      const tokens = document.createElement("div");
      tokens.className = "tokens";
      tokens.dataset.tokensFor = String(sq);
      cell.appendChild(tokens);

      board.appendChild(cell);
    }
  }

  const els = {
    setup: document.getElementById("setup"),
    play: document.getElementById("play"),
    playerCount: document.getElementById("playerCount"),
    startBtn: document.getElementById("startBtn"),
    rollBtn: document.getElementById("rollBtn"),
    dice: document.getElementById("dice"),
    turnLabel: document.getElementById("turnLabel"),
    playerList: document.getElementById("playerList"),
    message: document.getElementById("message"),
    newGameBtn: document.getElementById("newGameBtn"),
  };

  let state = {
    players: [],
    positions: [],
    current: 0,
    rolling: false,
    gameOver: false,
  };

  function renderTokens() {
    document.querySelectorAll(".tokens").forEach((t) => {
      t.innerHTML = "";
    });
    state.positions.forEach((sq, i) => {
      if (sq < 1) return;
      const cell = document.querySelector(`.cell[data-square="${sq}"]`);
      if (!cell) return;
      const wrap = cell.querySelector(".tokens");
      const dot = document.createElement("span");
      dot.className = "token";
      dot.style.background = PLAYER_COLORS[i % PLAYER_COLORS.length];
      dot.title = `Player ${i + 1}`;
      wrap.appendChild(dot);
    });
  }

  function setHighlight(square) {
    document.querySelectorAll(".cell--highlight").forEach((c) => {
      c.classList.remove("cell--highlight");
    });
    if (square >= 1 && square <= 100) {
      const cell = document.querySelector(`.cell[data-square="${square}"]`);
      if (cell) cell.classList.add("cell--highlight");
    }
  }

  function renderSidebar() {
    els.playerList.innerHTML = "";
    state.players.forEach((_, i) => {
      const li = document.createElement("li");
      if (i === state.current && !state.gameOver) li.classList.add("active");
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = PLAYER_COLORS[i % PLAYER_COLORS.length];
      li.appendChild(dot);
      const pos = state.positions[i];
      li.appendChild(
        document.createTextNode(
          `Player ${i + 1} — ${pos < 1 ? "Start" : `Square ${pos}`}`
        )
      );
      els.playerList.appendChild(li);
    });

    if (state.gameOver) {
      els.turnLabel.textContent = "Game over";
      els.rollBtn.disabled = true;
    } else {
      els.turnLabel.textContent = `Player ${state.current + 1}'s turn`;
      els.rollBtn.disabled = state.rolling;
    }
  }

  function showSetup() {
    els.setup.classList.remove("hidden");
    els.play.classList.add("hidden");
    state.gameOver = true;
    state.rolling = false;
  }

  function startGame() {
    const n = parseInt(els.playerCount.value, 10);
    state.players = Array.from({ length: n }, (_, i) => i);
    state.positions = Array(n).fill(0);
    state.current = 0;
    state.gameOver = false;
    state.rolling = false;
    els.dice.textContent = "?";
    els.message.textContent = "";
    els.setup.classList.add("hidden");
    els.play.classList.remove("hidden");
    buildBoardDOM();
    renderTokens();
    setHighlight(1);
    renderSidebar();
    els.rollBtn.disabled = false;
  }

  function applySnakesLadders(square) {
    if (LADDERS[square]) return { next: LADDERS[square], kind: "ladder" };
    if (SNAKES[square]) return { next: SNAKES[square], kind: "snake" };
    return { next: square, kind: null };
  }

  function movePlayer(playerIndex, steps) {
    const msg = els.message;
    let pos = state.positions[playerIndex];
    if (pos === 100) return;

    const target = pos + steps;
    if (target > 100) {
      msg.innerHTML = `Rolled ${steps} — need exact count to reach <strong>100</strong>. Stay on ${pos || "start"}.`;
      return;
    }

    pos = target;
    state.positions[playerIndex] = pos;
    renderTokens();
    setHighlight(pos);

    const jump = applySnakesLadders(pos);
    if (jump.kind === "ladder") {
      msg.innerHTML = `Ladder! Climb from <strong>${pos}</strong> to <strong>${jump.next}</strong>.`;
      state.positions[playerIndex] = jump.next;
      renderTokens();
      setHighlight(jump.next);
    } else if (jump.kind === "snake") {
      msg.innerHTML = `Snake! Slide from <strong>${pos}</strong> down to <strong>${jump.next}</strong>.`;
      state.positions[playerIndex] = jump.next;
      renderTokens();
      setHighlight(jump.next);
    } else {
      msg.textContent = `Moved to square ${pos}.`;
    }

    if (state.positions[playerIndex] === 100) {
      msg.innerHTML = `<strong>Player ${playerIndex + 1}</strong> wins!`;
      state.gameOver = true;
    }
  }

  function rollDie() {
    return 1 + Math.floor(Math.random() * 6);
  }

  function onRoll() {
    if (state.gameOver || state.rolling) return;
    state.rolling = true;
    els.rollBtn.disabled = true;
    els.dice.classList.add("rolling");

    const final = rollDie();
    let ticks = 0;
    const interval = setInterval(() => {
      els.dice.textContent = String(rollDie());
      ticks++;
      if (ticks >= 8) {
        clearInterval(interval);
        els.dice.textContent = String(final);
        els.dice.classList.remove("rolling");
        const p = state.current;
        movePlayer(p, final);

        if (!state.gameOver) {
          state.current = (state.current + 1) % state.players.length;
          const nextPos = state.positions[state.current];
          setHighlight(nextPos < 1 ? 1 : nextPos);
        }

        state.rolling = false;
        if (!state.gameOver) els.rollBtn.disabled = false;
        renderSidebar();
      }
    }, 60);
  }

  els.startBtn.addEventListener("click", startGame);
  els.rollBtn.addEventListener("click", onRoll);
  els.newGameBtn.addEventListener("click", showSetup);

  buildBoardDOM();
  setHighlight(1);
})();
