/* ENGINE-001 §1: Padezh engine — pure state, NO DOM access.
 * update(state, input, dt) advances a fixed-timestep simulation.
 * BOARD_ROWS is the single board-height constant used by physics AND rendering. */
(function (global) {
  "use strict";

  var BOARD_ROWS = 12;        // single source of truth: physics + renderer both use this
  var PILE_LIMIT = 9;         // pile cells in one lane that ends the game (BOARD_ROWS - spawn zone)
  var BASE_SPEED = 1.6;       // rows per second at level 1
  var MAX_SPEED = 6;
  var FIXED_DT = 1 / 60;      // fixed timestep (s)
  var ENDINGS = ["л", "ла", "ло", "ли"];
  var ENDING_KEYS = ["m", "f", "n", "pl"]; // index-aligned with ENDINGS
  var PRONOUNS = { m: "он", f: "она", n: "оно", pl: "они" };
  var PRONOUNS_EN = { m: "he", f: "she", n: "it", pl: "they" };
  var E_ENDINGS_BY_KEY = {}; ENDING_KEYS.forEach(function (k, i) { E_ENDINGS_BY_KEY[k] = ENDINGS[i]; });
  var SCORE_PER_LEVEL = 5;    // level up every N correct answers

  function speedFor(levelNum, score) {
    return Math.min(MAX_SPEED, BASE_SPEED + (levelNum - 1) * 0.4);
  }

  // deterministic RNG hook so tests can seed; engine itself never calls Math.random directly
  function makeRng(seed) {
    var s = (seed || Date.now()) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pickTarget(rng) { return ENDING_KEYS[Math.floor(rng() * ENDING_KEYS.length)]; }

  function weightedVerb(data, mistakes, exclude, rng) {
    var pool = data.verbs.filter(function (v) { return !exclude[v.infinitive]; });
    if (!pool.length) pool = data.verbs;
    var weights = pool.map(function (v) { return 1 + (mistakes[v.infinitive] || 0) * 2; });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = rng() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function pickVerbOnLanes(state) {
    var exclude = {};
    for (var i = 0; i < state.lanes.length; i++) exclude[state.lanes[i].verb.infinitive] = true;
    return weightedVerb(state.data, state.mistakes, exclude, state.rng);
  }

  function createState(opts) {
    opts = opts || {};
    var laneCount = opts.laneCount || 3;
    var s = {
      data: opts.data,                 // level JSON (verbs + explanations) — never mutated
      rng: makeRng(opts.seed),
      lanes: [],                       // each: {verb, target, pile:[ending,...]}
      block: null,                     // {lane, y, endingIdx}
      nextEndingIdx: 0,
      score: 0, streak: 0, level: 1, clears: 0,
      mistakes: {},                    // infinitive -> wrong count (spaced repetition weight)
      status: "running",               // running | paused | over
      acc: 0,                          // fixed-timestep accumulator
      time: 0,                         // simulated seconds
      events: [],                      // engine emits; renderer/sound consume and clear
      feedback: { text: "", correct: null, at: 0 },
      review: []                       // wrong answers: {infinitive, wrongEnding, correct}
    };
    for (var i = 0; i < laneCount; i++) {
      s.lanes.push({ verb: weightedVerb(s.data, {}, {}, s.rng), target: pickTarget(s.rng), pile: [] });
    }
    spawnBlock(s);
    return s;
  }

  function spawnBlock(s) {
    s.block = { lane: Math.floor(s.lanes.length / 2), y: 0, endingIdx: s.nextEndingIdx };
    s.nextEndingIdx = Math.floor(s.rng() * ENDINGS.length);
  }

  function emit(s, ev, payload) { s.events.push(Object.assign({ ev: ev, t: s.time }, payload || {})); }

  // ---- pure update -------------------------------------------------------
  var INPUTS = { left: -1, right: 1 };

  function applyInput(s, input) {
    if (!input) return;
    // lifecycle inputs work in any status where they make sense
    if (input.pause === true && s.status === "running") { s.status = "paused"; emit(s, "pause"); return; }
    if (input.resume === true && s.status === "paused") { s.status = "running"; emit(s, "resume"); return; }
    if (input.restart === true) { restartInto(s); return; }
    if (s.status !== "running") return;
    // NOTE: one discrete action per field per update() call. The UI dispatches input on
    // keydown only (no held-key repeat objects), so a held Left cannot outrun gravity.
    var moved = 0;
    if (input.left) moved = -1;
    if (input.right) moved = 1;
    if (moved) s.block.lane = Math.max(0, Math.min(s.lanes.length - 1, s.block.lane + moved));
    if (input.rotate) {
      s.block.endingIdx = (s.block.endingIdx + 1) % ENDINGS.length;
      emit(s, "rotate", { ending: ENDINGS[s.block.endingIdx] });
    }
    if (input.softDrop) s.acc += FIXED_DT; // nudge gravity one step sooner
  }

  function landingRow(lane) { return BOARD_ROWS - 1 - lane.pile.length; }

  function lockBlock(s) {
    var lane = s.lanes[s.block.lane];
    var ending = ENDINGS[s.block.endingIdx];
    var key = ENDING_KEYS[s.block.endingIdx]; // same domain as lane.target — ENGINE-001 correctness
    var pron = PRONOUNS[lane.target];
    var expl = s.data.explanations[lane.target];

    if (key === lane.target) {
      var word = lane.verb.past_stem + ending;
      s.score += 1; s.streak += 1; s.clears += 1;
      // CLEANUP-001 §4: single clean line, no duplicate words
      s.feedback = { text: "✓ " + pron + " (" + PRONOUNS_EN[lane.target] + ") → -" + ending, correct: true, at: s.time };
      emit(s, "correct", { lane: s.block.lane, verb: lane.verb.infinitive, word: word });
      // CLEANUP-001 §1: a correct answer removes ONE block from that lane's pile (was: clear all)
      if (lane.pile.length > 0) lane.pile.pop();
      lane.verb = pickVerbOnLanes(s);
      lane.target = pickTarget(s.rng);
      var newLevel = 1 + Math.floor(s.clears / SCORE_PER_LEVEL);
      if (newLevel > s.level) { s.level = newLevel; emit(s, "levelup", { level: newLevel }); }
    } else {
      s.streak = 0;
      s.mistakes[lane.verb.infinitive] = (s.mistakes[lane.verb.infinitive] || 0) + 1;
      var tk = ENDING_KEYS.indexOf(lane.target);
      if (tk < 0) tk = 0;
      var correctEnding = E_ENDINGS_BY_KEY[ENDING_KEYS[tk]];
      var correctForm = lane.verb.forms[ENDING_KEYS[tk]];
      s.review.push({ infinitive: lane.verb.infinitive, wrongEnding: ending, correct: correctForm });
      lane.pile.push(ending);
      s.feedback = { text: pron + " (" + PRONOUNS_EN[lane.target] + ") → -" + correctEnding + ". You chose -" + ending + " ✗", correct: false, at: s.time };
      emit(s, "wrong", { lane: s.block.lane, verb: lane.verb.infinitive, ending: ending });
      if (lane.pile.length >= PILE_LIMIT) {
        s.status = "over";
        s.feedback = { text: "Игра окончена — счёт " + s.score, correct: false, at: s.time };
        emit(s, "gameover", { score: s.score });
        return;
      }
    }
    spawnBlock(s);
  }

  // Pure gravity step: returns true if the block landed this step.
  function update(state, input, dt) {
    var s = state;
    // lifecycle first: a frame that pauses must not also advance physics
    if (input && (input.pause || input.resume || input.restart)) applyInput(s, input);
    else applyInput(s, input);
    if (s.status !== "running") return s;
    s.acc += Math.max(0, dt || 0);
    while (s.acc >= FIXED_DT) {
      s.acc -= FIXED_DT;
      s.time += FIXED_DT;
      s.block.y += speedFor(s.level, s.score) * FIXED_DT;
      var floor = landingRow(s.lanes[s.block.lane]);
      if (s.block.y >= floor) {
        s.block.y = floor;   // lands ON its lane's card at the bottom — never falls forever
        lockBlock(s);
        break;              // resolve once per step; new block spawns fresh
      }
    }
    return s;
  }

  function restartInto(s) {
    var fresh = createState({ data: s.data, laneCount: s.lanes.length, rng: s.rng });
    Object.keys(fresh).forEach(function (k) { s[k] = fresh[k]; });
    // keep the SAME object identity so renderer/tests hold valid references; rng shared intentionally
    emit(s, "restart", {});
    return s;
  }

  global.PadezhEngine = {
    BOARD_ROWS: BOARD_ROWS, PILE_LIMIT: PILE_LIMIT, FIXED_DT: FIXED_DT,
    ENDINGS: ENDINGS, ENDING_KEYS: ENDING_KEYS, PRONOUNS: PRONOUNS,
    speedFor: speedFor, createState: createState, update: update,
    landingRow: landingRow
  };
})(typeof window !== "undefined" ? window : globalThis);
