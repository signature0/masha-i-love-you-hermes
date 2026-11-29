(function () {
  var canvas = document.getElementById("stage");
  var ctx = canvas.getContext("2d");
  var scoreEl = document.getElementById("score");
  var streakEl = document.getElementById("streak");
  var explainEl = document.getElementById("explain");
  var feedbackEl = document.getElementById("feedback-bar");
  var lanesEl = document.getElementById("lanes");
  var gameoverEl = document.getElementById("gameover");
  var finalScoreEl = document.getElementById("final-score");
  var reviewListEl = document.getElementById("review-list");

  var isDesktop = window.matchMedia("(min-width: 900px)");
  var LANES = isDesktop.matches ? 5 : 3;   // UIUX-002 §2: board columns == card count
  var ROWS = 12;
  var CELL = Math.floor(canvas.width / LANES);
  var TOP_ROWS = 3;          // game over if pile reaches this row from top
  var BASE_SPEED = 1.6;      // rows per second
  var MAX_SPEED = 6;
  var ENDINGS = ["л", "ла", "ло", "ли"];
  var ENDINGS_KEYS = ["m", "f", "n", "pl"]; // index-aligned keys for target comparison
  var TARGETS = ["m", "f", "n", "pl"];
  var PRONOUNS = { m: "он", f: "она", n: "оно", pl: "они" };
  var PRONOUNS_EN = { m: "he", f: "she", n: "it", pl: "they" };

  function pickTarget() {
    return TARGETS[Math.floor(Math.random() * TARGETS.length)];
  }

  var data, level;
  var lanes, score, streak, block, mistakes, gameOver, flashText, lastTime;
  var dropTimer = 0;
  var showEnglish = true;
  var soundOn = false;
  var audioCtx = null;
  var laneEls = [];
  var answeredOnce = false;
  var cheatsheetEl = document.getElementById("cheatsheet");
  function collapseCheat() {
    if (!cheatsheetEl) return;
    cheatsheetEl.hidden = true;
    var t = document.getElementById("cheat-toggle");
    if (t) t.setAttribute("aria-pressed", "false");
  }

  function pickVerb(exclude) {
    exclude = exclude || {};
    var pool = data.verbs.filter(function (v) { return !exclude[v.infinitive]; });
    if (!pool.length) pool = data.verbs;
    var weights = pool.map(function (v) { return 1 + (mistakes[v.infinitive] || 0) * 2; });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[0];
  }

  // UIUX-002 §3: never pick a verb already shown on another lane
  function pickVerbOnLanes() {
    var exclude = {};
    for (var i = 0; i < lanes.length; i++) exclude[lanes[i].verb.infinitive] = true;
    return pickVerb(exclude);
  }

  function addReview(lane, wrongEnding) {
    if (!reviewListEl) return;
    var verb = lane.verb;
    var tk = ["m","f","n","pl"].indexOf(lane.target); var correct = tk >= 0 ? verb.forms[lane.target] : verb.forms.m;
    var key = "review-" + verb.infinitive;
    var li = document.getElementById(key);
    if (!li) { li = document.createElement("span"); li.id = key; li.style.display = "block"; reviewListEl.appendChild(li); }
    li.textContent = wrongEnding + " ✗ → " + correct;
    var rp = document.getElementById("review");
    if (rp) rp.hidden = false;
  }

  function laneCard(lane) {
    var div = document.createElement("div");
    div.className = "lane";
    var p = document.createElement("span");
    p.className = "pronoun";
    p.textContent = PRONOUNS[lane.target];
    var g = document.createElement("span");
    g.className = "gloss pronoun-gloss";
    g.textContent = PRONOUNS_EN[lane.target];
    var s = document.createElement("span");
    s.className = "stem";
    s.textContent = lane.verb.past_stem + "-___";
    div.appendChild(p);
    div.appendChild(g);
    div.appendChild(s);
    if (lane.verb.meaning_en) {
      var m = document.createElement("span");
      m.className = "gloss meaning-gloss";
      m.textContent = lane.verb.meaning_en;
      div.appendChild(m);
    }
    return div;
  }

  function buildLanes() {
    lanesEl.innerHTML = "";
    lanes = [];
    laneEls = [];
    for (var i = 0; i < LANES; i++) {
      var verb = pickVerbOnLanes();
      lanes.push({ verb: verb, pile: [], target: pickTarget() });
      var div = laneCard(lanes[i]);
      laneEls.push(div);
      lanesEl.appendChild(div);
    }
    renderMeter();
  }

  function speed() {
    return Math.min(MAX_SPEED, BASE_SPEED + score * 0.15);
  }

  function spawnBlock() {
    block = { lane: Math.floor(LANES / 2), row: 0, endingIdx: 0 };
    renderNextPreview();
  }

  function currentEnding() { return ENDINGS[block.endingIdx]; }

  function rotate() {
    if (gameOver) return;
    block.endingIdx = (block.endingIdx + 1) % ENDINGS.length; // -л → -ла → -ло → -ли → -л
    renderNextPreview();
    draw();
  }

  function move(dir) {
    if (gameOver) return;
    block.lane = Math.max(0, Math.min(LANES - 1, block.lane + dir));
    draw();
  }

  function showExplanation(text) {
    flashText = text;
    if (!explainEl) return; // UIUX-002: single feedback bar owns visible text now
    explainEl.textContent = text;
    clearTimeout(showExplanation._t);
    showExplanation._t = setTimeout(function () {
      if (flashText === text) { flashText = ""; explainEl.textContent = ""; }
    }, 2500);
  }

  function showFeedback(text, correct) {
    feedbackEl.textContent = text;
    feedbackEl.classList.toggle("correct", correct);
    // UIUX-002 §4: cheat sheet auto-collapses after the first answered round
    if (!answeredOnce) {
      answeredOnce = true;
      if (showEnglish && !cheatsheetEl.hidden) collapseCheat();
    }
    clearTimeout(showFeedback._t);
    showFeedback._t = setTimeout(function () {
      if (feedbackEl.textContent === text) feedbackEl.textContent = "";
    }, 2000);
  }

  function beep(freq, dur, type) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.15;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (e) { /* no audio support */ }
  }

  function lockBlock() {
    var lane = lanes[block.lane];
    var ending = currentEnding();
    var key = ENDINGS_KEYS[block.endingIdx]; // "m"|"f"|"n"|"pl" — same domain as lane.target

    if (key === lane.target) {
      var word = lane.verb.past_stem + ending; // full word, e.g. читала
      score += 1;
      streak += 1;
      scoreEl.textContent = score;
      streakEl.textContent = streak;
      showFeedback(PRONOUNS[lane.target] + " → " + level.explanations[lane.target], true);
      showExplanation(word + " ✓ — " + level.explanations[lane.target]);
      beep(660, 0.12, "triangle");
      lane.pile = []; // success animation: lane clears, new verb
      var div = laneEls[block.lane];
      div.classList.add("flash");
      setTimeout(function () { div.classList.remove("flash"); }, 400);
      lane.verb = pickVerbOnLanes();
      lane.target = pickTarget();
      var fresh = laneCard(lane);
      lanesEl.replaceChild(fresh, div);
      laneEls[block.lane] = fresh;
    } else {
      streak = 0;
      streakEl.textContent = streak;
      mistakes[lane.verb.infinitive] = (mistakes[lane.verb.infinitive] || 0) + 1;
      addReview(lane, currentEnding());
      lane.pile.push({ row: block.row, ending: ending });
      showFeedback(PRONOUNS[lane.target] + " → " + level.explanations[lane.target], false);
      showExplanation(lane.verb.explanation || level.explanations[lane.target]);
      beep(120, 0.25, "square");
      var d = laneEls[block.lane];
      if (d && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        d.classList.add("shake");
        setTimeout(function () { d.classList.remove("shake"); }, 350);
      }
      renderMeter();
      if (lane.pile.length >= ROWS - TOP_ROWS) { endGame(); return; }
    }

    spawnBlock();
    draw();
  }

  function endGame() {
    gameOver = true;
    finalScoreEl.textContent = "СЧЁТ: " + score;
    gameoverEl.hidden = false;
    beep(440, 0.3, "sine");
    setTimeout(function () { beep(220, 0.4, "sine"); }, 250);
  }

  function restart() {
    score = 0;
    streak = 0;
    scoreEl.textContent = "0";
    "0";
    streakEl.textContent = "0";
    "0";
    mistakes = {};
    gameOver = false;
    gameoverEl.hidden = true;
    buildLanes();
    spawnBlock();
    draw();
  }

  function renderNextPreview() {
    var el = document.getElementById("next-preview");
    if (el && block) el.textContent = "-" + currentEnding();
  }

  function renderMeter() {
    var bars = document.getElementById("meter-bars");
    if (!bars) return;
    bars.innerHTML = "";
    var max = 0;
    for (var i = 0; i < LANES; i++) {
      var bar = document.createElement("span");
      bar.className = "meter-bar";
      var fill = document.createElement("i");
      fill.style.width = Math.min(100, (lanes[i].pile.length / (ROWS - TOP_ROWS)) * 100) + "%";
      bar.appendChild(fill);
      bars.appendChild(bar);
      max = Math.max(max, lanes[i].pile.length);
    }
    var meterEl = document.getElementById("meter-max"); if (meterEl) meterEl.textContent = max + "/" + (ROWS - TOP_ROWS);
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

    ctx.strokeStyle = "rgba(26,26,26,0.35)";
    ctx.lineWidth = 2;
    for (var i = 1; i < LANES; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, canvas.height);
      ctx.stroke();
    }

    for (var j = 0; j < LANES; j++) {
      var x = j * CELL;
      lanes[j].pile.forEach(function (b) {
        drawBlock(x, b.row, b.ending, "#1a1a1a");
      });
    }
    if (!gameOver) drawBlock(block.lane * CELL, block.row, "-" + currentEnding(), "#C1121F");

    // UIUX-002 §5: even rows matching the 9-row pile limit (ROWS - TOP_ROWS), measured from the bottom
    ctx.strokeStyle = "rgba(26,26,26,0.35)";
    ctx.lineWidth = 2;
    for (var r = 1; r <= ROWS - TOP_ROWS; r++) {
      var y = canvas.height - r * CELL;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    if (!gameOver) drawDots(block.lane * CELL, block.row, block.endingIdx);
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

  function drawDots(x, row, idx) {
    var y = row * CELL;
    ctx.fillStyle = "#f4ecdc";
    for (var i = 0; i < ENDINGS.length; i++) {
      ctx.beginPath();
      ctx.arc(x + 6 + i * 8, y + CELL - 8, i === idx ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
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

  if (showEnglish && isDesktop.matches && cheatsheetEl) { // UIUX-002 §4: visible while hints ON until first round
    cheatsheetEl.hidden = false;
    var ct0 = document.getElementById("cheat-toggle"); if (ct0) ct0.setAttribute("aria-expanded", "true");
  }

  var beginnerBtn = document.getElementById("beginner-toggle");
  beginnerBtn.addEventListener("click", function () {
    showEnglish = !showEnglish;
    beginnerBtn.setAttribute("aria-pressed", String(showEnglish));
    beginnerBtn.textContent = showEnglish ? "Hints: ON" : "Hints: OFF"; // UIUX-002 §7
    document.body.classList.toggle("no-english", !showEnglish);
  });

  var soundBtn = document.getElementById("sound-toggle");
  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "🔊" : "🔇";
  });

  var cheatBtn = document.getElementById("cheat-toggle");
  cheatBtn.addEventListener("click", function () {
    var sheet = document.getElementById("cheatsheet");
    var open = cheatBtn.getAttribute("aria-expanded") === "true";
    cheatBtn.setAttribute("aria-expanded", String(!open));
    sheet.hidden = open;
    cheatBtn.textContent = open ? "ШПАРГАЛКА ▸" : "ШПАРГАЛКА ▾";
  });

  window.PadezhGame = {
    start: function (levelData) {
      level = levelData;
      data = level;
      mistakes = {};
      score = 0;
      streak = 0;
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
