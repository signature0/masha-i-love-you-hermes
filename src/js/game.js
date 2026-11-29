(function () {
  var canvas = document.getElementById("stage");
  var ctx = canvas.getContext("2d");
  var scoreEl = document.getElementById("score");
  var explainEl = document.getElementById("explain");
  var lanesEl = document.getElementById("lanes");
  var gameoverEl = document.getElementById("gameover");
  var finalScoreEl = document.getElementById("final-score");

  var LANES = 5;
  var ROWS = 12;
  var CELL = Math.floor(canvas.width / LANES);
  var TOP_ROWS = 3;          // game over if pile reaches this row from top
  var BASE_SPEED = 1.6;      // rows per second
  var MAX_SPEED = 6;
  var ENDINGS = ["л", "ла", "ло", "ли"];
  var ENDINGS_KEYS = ["m", "f", "n", "pl"]; // index-aligned keys for target comparison
  var TARGETS = ["m", "f", "n", "pl"];
  var PRONOUNS = { m: "он", f: "она", n: "оно", pl: "они" };

  function pickTarget() {
    return TARGETS[Math.floor(Math.random() * TARGETS.length)];
  }

  var data, level;
  var lanes, score, block, mistakes, gameOver, flashText, lastTime;
  var dropTimer = 0;

  function pickVerb() {
    var pool = data.verbs;
    var weights = pool.map(function (v) { return 1 + (mistakes[v.infinitive] || 0) * 2; });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[0];
  }

  function buildLanes() {
    lanesEl.innerHTML = "";
    lanes = [];
    for (var i = 0; i < LANES; i++) {
      var verb = pickVerb();
      lanes.push({ verb: verb, pile: [], target: pickTarget() });
      var div = document.createElement("div");
      div.className = "lane";
      div.textContent = verb.past_stem + "- · " + PRONOUNS[lanes[i].target];
      lanesEl.appendChild(div);
    }
  }

  function speed() {
    return Math.min(MAX_SPEED, BASE_SPEED + score * 0.15);
  }

  function spawnBlock() {
    block = { lane: Math.floor(LANES / 2), row: 0, endingIdx: 0 };
  }

  function currentEnding() { return ENDINGS[block.endingIdx]; }

  function rotate() {
    if (gameOver) return;
    block.endingIdx = (block.endingIdx + 1) % ENDINGS.length; // -л → -ла → -ло → -ли → -л
    draw();
  }

  function move(dir) {
    if (gameOver) return;
    block.lane = Math.max(0, Math.min(LANES - 1, block.lane + dir));
    draw();
  }

  function showExplanation(text) {
    flashText = text;
    explainEl.textContent = text;
    clearTimeout(showExplanation._t);
    showExplanation._t = setTimeout(function () {
      if (flashText === text) { flashText = ""; explainEl.textContent = ""; }
    }, 2500);
  }

  function lockBlock() {
    var lane = lanes[block.lane];
    var ending = currentEnding();
    var key = ENDINGS_KEYS[block.endingIdx]; // "m"|"f"|"n"|"pl" — same domain as lane.target

    if (key === lane.target) {
      var word = lane.verb.past_stem + ending; // full word, e.g. читала
      score += 1;
      scoreEl.textContent = score;
      showExplanation(word + " ✓ — " + level.explanations[lane.target]);
      lane.pile = []; // success animation: lane clears, new verb
      var div = lanesEl.children[block.lane];
      div.classList.add("flash");
      setTimeout(function () { div.classList.remove("flash"); }, 400);
      lane.verb = pickVerb();
      lane.target = pickTarget();
      div.textContent = lane.verb.past_stem + "- · " + PRONOUNS[lane.target];
    } else {
      mistakes[lane.verb.infinitive] = (mistakes[lane.verb.infinitive] || 0) + 1;
      lane.pile.push({ row: block.row, ending: ending });
      showExplanation(lane.verb.explanation || level.explanations[lane.target]);
      if (lane.pile.length >= ROWS - TOP_ROWS) { endGame(); return; }
    }

    spawnBlock();
    draw();
  }

  function endGame() {
    gameOver = true;
    finalScoreEl.textContent = "СЧЁТ: " + score;
    gameoverEl.hidden = false;
  }

  function restart() {
    score = 0;
    scoreEl.textContent = "0";
    mistakes = {};
    gameOver = false;
    gameoverEl.hidden = true;
    buildLanes();
    spawnBlock();
    draw();
  }

  function tick(now) {
    if (gameOver) return;
    var dt = (now - lastTime) / 1000;
    lastTime = now;
    dropTimer += dt * speed();
    while (dropTimer >= 1) {
      dropTimer -= 1;
      block.row += 1;
      if (block.row >= ROWS) lockBlock();
    }
    draw();
    requestAnimationFrame(tick);
  }

  function draw() {
    ctx.fillStyle = "#f4ecdc"; // cream
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < LANES; i++) {
      var x = i * CELL;
      lanes[i].pile.forEach(function (b) {
        drawBlock(x, b.row, b.ending, "#1a1a1a");
      });
    }
    if (!gameOver) drawBlock(block.lane * CELL, block.row, currentEnding(), "#C1121F");

    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 2;
    for (var r = 0; r <= TOP_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL);
      ctx.lineTo(canvas.width, r * CELL);
      ctx.stroke();
    }
  }

  function drawBlock(x, row, ending, color) {
    var y = row * CELL;
    ctx.fillStyle = color;
    ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.fillStyle = "#f4ecdc";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ending, x + CELL / 2, y + CELL / 2);
  }

  // Controls: keyboard
  document.addEventListener("keydown", function (e) {
    if (gameOver) return;
    if (e.key === "ArrowLeft") move(-1);
    else if (e.key === "ArrowRight") move(1);
    else if (e.key === "ArrowUp") rotate();
    else if (e.key === "ArrowDown") { dropTimer += 1; draw(); } // soft drop
  });

  // Controls: pointer + touch fallback, on-screen buttons
  var tapStart = null;
  canvas.addEventListener("pointerdown", function (e) {
    tapStart = { x: e.clientX };
    rotate();
  });
  canvas.addEventListener("pointerup", function (e) {
    if (!tapStart) return;
    var dx = e.clientX - tapStart.x;
    if (Math.abs(dx) > 40) move(dx > 0 ? 1 : -1);
    tapStart = null;
  });
  document.addEventListener("touchstart", function (e) {
    if (!window.PointerEvent) { // fallback for browsers without pointer events
      tapStart = { x: e.touches[0].clientX };
      rotate();
    }
  }, { passive: true });

  document.querySelectorAll("#controls button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var act = btn.dataset.act;
      if (act === "left") move(-1);
      else if (act === "right") move(1);
      else if (act === "rotate") rotate();
      else if (act === "drop") { dropTimer += 1; draw(); }
    });
  });

  document.getElementById("restart").addEventListener("click", restart);

  window.PadezhGame = {
    start: function (levelData) {
      level = levelData;
      data = level;
      mistakes = {};
      score = 0;
      gameOver = false;
      buildLanes();
      spawnBlock();
      lastTime = performance.now();
      requestAnimationFrame(tick);
    },
    // exposed for test pass / programmatic verification
    _state: function () { return { score: score, speed: speed(), block: block, lanes: lanes, gameOver: gameOver }; }
  };

  window.PadezhDataLoader.loadLevel(window.PADEZH_LEVELS[0], function (levelData) {
    window.PadezhGame.start(levelData);
  });
})();
