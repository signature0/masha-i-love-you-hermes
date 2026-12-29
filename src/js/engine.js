/* Padezh engine — pure state, NO DOM access.
 * RULES-001: mistake blocks, recovery rules, streak row-clear, learn pause,
 * review weighting (2 corrects to clear), named event queue with subscribers. */
(function (global) {
  "use strict";

  var PILE_LIMIT = 6;         // FIX-002 §1: one lane reaching this pile height ends the game (purist)
  var BOARD_ROWS = PILE_LIMIT + 2;  // purist default. The live board height is boardRows(s):
                                    // modeCfg(s).pile + 2 — tile h = board / boardRows(s).
                                    // Derived from the mode's pile so chill (pile 8) keeps the
                                    // same two rows of headroom above a full-minus-one pile.
  var BASE_SPEED = 1.6;       // rows per second at level 1
  var MAX_SPEED = 6;
  var FIXED_DT = 1 / 60;      // fixed timestep (s)
  var LEARN_PAUSE_ON = 3.0;   // TUNE §2: Hints ON  -> 3.0s (glosses need reading time)
  var LEARN_PAUSE_OFF = 1.5;  //               OFF -> 1.5s
  var STREAK_ROW_CLEAR = 5;   // RULES-001 §3: every N in a row clears bottom mistake row + bonus
  var FREEZE_MAX = 1;       // MISHIMA-GAMIFY-1: one freeze charge per session; recharges at every milestone
  var ROW_CLEAR_BONUS = 3;
  var NEAR_MISS_P = 0.5;     // MISHIMA-STEAL-3: chance a spawn's ending is redrawn as a near-miss (0 = old uniform)

  // MISHIMA-STEAL-5 (list #5): rules/modes matrix. Mode is a small table read at the three
  // rule points (speed, near-miss bias, pile limit). "chill" = forgiving speed + half the
  // near-miss pressure; "purist" = the shipped baseline. Live-switchable via setMode().
  var MODES = {
    chill:  { speed: 0.8,  nearMiss: NEAR_MISS_P * 0.5, pile: 8 },
    purist: { speed: 1.0,  nearMiss: NEAR_MISS_P,       pile: 6 },
    hard:   { speed: 1.35, nearMiss: NEAR_MISS_P * 1.5, pile: 6 }
  };
  var MODE_DEFAULT = "purist";
  function modeCfg(s) { return MODES[s.mode] || MODES[MODE_DEFAULT]; }
  var ENDINGS = ["л", "ла", "ло", "ли"];
  var ENDING_KEYS = ["m", "f", "n", "pl"]; // index-aligned with ENDINGS
  var PRONOUNS = { m: "он", f: "она", n: "оно", pl: "они" };
  var PRONOUNS_EN = { m: "he", f: "she", n: "it", pl: "they" };
  var E_ENDINGS_BY_KEY = {}; ENDING_KEYS.forEach(function (k, i) { E_ENDINGS_BY_KEY[k] = ENDINGS[i]; });

  // ---------- MISHIMA-MORPH-1: rule-based morphology layer (list #6) ----------
  // The past-tense ending a stem takes is a function of the stem's LAST VOWEL:
  //   а/я → л/ла/ло/ли   и/е → л/ла/ло/ли  (same endings, different stem vowel)
  // Level 1 hardcodes the а-family; a `morph` block in the level JSON declares the
  // families for any level. Every rule point resolves through morph(s); when the level
  // has no morph block, the hardcoded table is the fallback — Level 1 is bit-identical.
  var MORPH_FALLBACK = {
    keys: ENDING_KEYS,
    pronouns: PRONOUNS,
    pronounsEn: PRONOUNS_EN,
    endingsByFamily: {},            // filled per family below
    families: {}                    // stem-vowel -> family id
  };
  ENDING_KEYS.forEach(function (k, i) { MORPH_FALLBACK.endingsByFamily["а"] = MORPH_FALLBACK.endingsByFamily["а"] || {}; MORPH_FALLBACK.endingsByFamily["а"][k] = ENDINGS[i]; });
  // Default: every stem vowel maps to the а-family (the Level 1 reality: all four
  // stem vowels — а я и е — take the SAME -л/-ла/-ло/-ли endings).
  ["а", "я", "и", "е"].forEach(function (v) { MORPH_FALLBACK.families[v] = "а"; });

  function familyOfStem(stem) {
    if (!stem) return "а";
    var last = stem.charAt(stem.length - 1);
    return MORPH_FALLBACK.families[last] != null ? MORPH_FALLBACK.families[last] : "а";
  }
  // Resolve the morphology layer for a state: level JSON `morph` block wins, fallback otherwise.
  // Shape: { keys:[...], pronouns:{k:..}, pronounsEn:{k:..}, endingsByFamily:{fam:{k:ending}},
  //          families:{stemVowel:famId}, nearMiss:{fam:{k:{k2:weight}}} }
  function morph(s) {
    var m = s.data && s.data.morph;
    if (!m || !m.endingsByFamily || !m.families) return MORPH_FALLBACK;
    return {
      keys: m.keys || ENDING_KEYS,
      pronouns: m.pronouns || PRONOUNS,
      pronounsEn: m.pronounsEn || PRONOUNS_EN,
      endingsByFamily: m.endingsByFamily,
      families: m.families,
      nearMiss: m.nearMiss || null
    };
  }
  function morphFamily(m, stem) {
    var last = stem ? stem.charAt(stem.length - 1) : "а";
    return m.families[last] != null ? m.families[last] : Object.keys(m.families)[0];
  }
  function morphEnding(m, stem, key) {
    var fam = morphFamily(m, stem);
    var e = m.endingsByFamily[fam] && m.endingsByFamily[fam][key];
    return e != null ? e : E_ENDINGS_BY_KEY[key];
  }
  function morphPronoun(m, key) {   // MISHIMA-STEAL-7: pronoun for a target key, block-aware
    return (m.pronouns && m.pronouns[key]) || PRONOUNS[key] || key;
  }
  function morphEndings(m, stem) {   // index-aligned array like ENDINGS
    var fam = morphFamily(m, stem);
    var row = m.endingsByFamily[fam] || {};
    return m.keys.map(function (k) { return row[k] != null ? row[k] : E_ENDINGS_BY_KEY[m.keys.indexOf(k)]; });
  }
  function morphNearMiss(m, stem, targetKey) {
    if (m.nearMiss) {
      var fam = morphFamily(m, stem);
      var row = m.nearMiss[fam] && m.nearMiss[fam][targetKey];
      if (row) return row;
    }
    return NEAR_MISS[targetKey] || NEAR_MISS.m;
  }
  var SCORE_PER_LEVEL = 5;    // level up every N correct answers

  function speedFor(levelNum) {
    return Math.min(MAX_SPEED, BASE_SPEED + (levelNum - 1) * 0.4);
  }
  function speedForMode(s) {   // MISHIMA-STEAL-5: mode multiplier lives here, not in speedFor (tests pin it)
    return speedFor(s.level) * (modeCfg(s).speed || 1);
  }

  // deterministic RNG hook so tests can seed; engine itself never calls Math.random directly
  function makeRng(seed) {
    var s = (seed || Date.now()) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // MISHIMA-FIX-3 §1: real speech weights past-tense targets unevenly — neuter subjects
  // (оно) are the rarest case, plural and feminine are the workhorses. Uniform 25% each
  // over-drilled -ло. Weights are data-driven (target_weights in the level JSON) with a
  // sane default so embedded/old data keeps working.
  var TARGET_WEIGHT_DEFAULT = { m: 35, f: 35, n: 10, pl: 20 };
  function pickTarget(rng, weights) {
    var w = weights || TARGET_WEIGHT_DEFAULT;
    var total = 0, i;
    for (i = 0; i < ENDING_KEYS.length; i++) total += (w[ENDING_KEYS[i]] || 0);
    if (total <= 0) return ENDING_KEYS[Math.floor(rng() * ENDING_KEYS.length)];
    var r = rng() * total;
    for (i = 0; i < ENDING_KEYS.length; i++) {
      r -= (w[ENDING_KEYS[i]] || 0);
      if (r <= 0) return ENDING_KEYS[i];
    }
    return ENDING_KEYS[ENDING_KEYS.length - 1];
  }
  function targetWeights(s) {
    return (s.data && s.data.target_weights) || TARGET_WEIGHT_DEFAULT;
  }

  // MISHIMA-STEAL-3 §A (near-miss wrong answers): documented error model of the four endings.
  // A wrong drop is NOT a random ending — it is the form real learners produce:
  //   -ла over-application (feminine-as-default) is the #1 error on every lane;
  //   -ли bleeds in from plural subjects (они/мы/вы); -ло is the rare-case guess;
  //   -л leaks from the citation-form default (читал) on feminine/neuter/plural lanes.
  // Each row EXCLUDES the target's own ending — a near-miss of -л that lands -л would be
  // a "wrong" answer wearing the correct form ("✗ он → -л. Выбрано: -л."). Rows sum to 1.
  // The biased pick keeps the uniform base draw, so the RNG stays the single source.
  var NEAR_MISS = { m: { m: 0.00, f: 0.55, n: 0.15, pl: 0.30 },
                    f: { m: 0.45, f: 0.00, n: 0.20, pl: 0.35 },
                    n: { m: 0.35, f: 0.45, n: 0.00, pl: 0.20 },
                    pl: { m: 0.35, f: 0.45, n: 0.20, pl: 0.00 } };
  function pickNearMiss(rng, targetKey, morphL, stem) {   // MISHIMA-MORPH-1: morph override
    var w = NEAR_MISS[targetKey] || NEAR_MISS.m;
    var keys = ENDING_KEYS;
    if (morphL) {   // level morphology: family-specific near-miss table + key domain
      w = morphNearMiss(morphL, stem, targetKey);
      keys = morphL.keys;
    }
    var total = 0, i;
    for (i = 0; i < keys.length; i++) total += (w[keys[i]] || 0);
    if (total <= 0) return keys[Math.floor(rng() * keys.length)];
    var r = rng() * total;
    for (i = 0; i < keys.length; i++) {
      r -= (w[keys[i]] || 0);
      if (r <= 0) return keys[i];
    }
    return keys[keys.length - 1];
  }
  // Bias one spawn draw: with probability p, redraw the next ending as a near-miss of
  // the most likely lane target (the block's landing lane is player-chosen, so the lane
  // mix is the honest reference). p=0 is the old uniform behavior; tests drive p=1.
  function biasNextEnding(s, p) {
    if (!(p > 0) || s.rng() >= p) return;
    var counts = {}, best = "m", bestC = -1, i, k;
    for (i = 0; i < s.lanes.length; i++) {
      k = s.lanes[i].target;
      counts[k] = (counts[k] || 0) + 1;
      if (counts[k] > bestC) { bestC = counts[k]; best = k; }
    }
    // MISHIMA-MORPH-1: the near-miss table comes from the level's morphology layer;
    // the family is taken from the dominant lane's stem (the block lands where the player
    // steers it, so the lane mix is the honest reference — same reasoning as the counts).
    var stem0 = s.lanes.length ? s.lanes[0].verb.past_stem : "";
    s.nextEndingIdx = s.morph.keys.indexOf(pickNearMiss(s.rng, best, s.morph, stem0));
  }

  // MISHIMA-STEAL-2 §A (spaced repetition): `base` is the LIFETIME memory map (persisted
  // across sessions by the browser layer); `session` is this run's delta. Weight = the higher
  // of lifetime gap*2 and session gap*2+1, clamped — a weak verb surfaces from session #1,
  // a fresh wrong answer still out-weighs history so the mistake actually comes back.
  function srGap(base, session, inf) {
    var b = base && base[inf];
    var gap = (b ? (b.wrong - b.correct) * 2 : 0);
    var r = session[inf];
    if (r) gap = Math.max(gap, (r.wrong - r.correct) * 2 + 1);
    return Math.min(6, Math.max(0, gap));
  }

  // RULES-001 §5: a mistaken word returns more often until answered correctly TWICE.
  function weightedVerb(data, reviewState, exclude, rng, base) {
    var pool = data.verbs.filter(function (v) { return !exclude[v.infinitive]; });
    if (!pool.length) pool = data.verbs;
    var weights = pool.map(function (v) {
      return 1 + srGap(base, reviewState, v.infinitive); // decays with each correct answer
    });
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
    // TUNE §1: no immediate repeats — the just-cleared verb is excluded too, even if weighted.
    if (state.lastVerb) exclude[state.lastVerb] = true;
    // MISHIMA-FIX-2 §2b: the verb that was JUST answered is excluded as well — otherwise a
    // 3-verb vocab with 3 lanes oscillates A-B-A-B through the answer sequence.
    if (state.justAnswered) exclude[state.justAnswered] = true;
    // MISHIMA-FIX-2 §2c: when the exclusion set covers the ENTIRE vocab (tiny-vocab case:
    // lanes >= verbs), no unique refill exists — weightedVerb's full-pool fallback is the
    // honest choice there, review-weighted as usual. The no-repeat guarantee applies when
    // vocab > lanes (the real game: 30 verbs, 3-5 lanes), where the excludes above bind.
    var v = weightedVerb(state.data, state.reviewState, exclude, state.rng, state.memory);
    state.lastVerb = v.infinitive;
    return v;
  }

  // Live board height for a state: the mode's pile ceiling + 2 rows of headroom.
  function boardRows(s) { return modeCfg(s).pile + 2; }

  function createState(opts) {
    opts = opts || {};
    var laneCount = opts.laneCount || 3;
    // PI-FIX-1: resolve the seed ONCE and store it on the state. restartInto reuses
    // s.seed (not the rng function — makeRng(function) coerced to 0, replaying every run).
    var seed = opts.seed != null ? (opts.seed >>> 0) : (Date.now() >>> 0);
    var s = {
      data: opts.data,                 // level JSON (verbs + explanations) — never mutated
      seed: seed,
      rng: makeRng(seed),
      lanes: [],                       // each: {verb, target, pile:[{wrong, correct},...]} bottom-up
      block: null,                     // {lane, y, endingIdx}
      nextEndingIdx: 0,
      score: 0, streak: 0, level: 1, clears: 0,
      freezes: FREEZE_MAX, bestStreak: 0,   // MISHIMA-GAMIFY-1: freeze charge + session best streak
      reviewState: {},                 // RULES-001 §5: infinitive -> {wrong, correct}
      memory: opts.memory || null,     // MISHIMA-STEAL-2: lifetime map (browser layer persists it)
      mode: MODES[opts.mode] ? opts.mode : MODE_DEFAULT,   // MISHIMA-STEAL-5: rules/modes matrix
      morph: null,   // MISHIMA-MORPH-1: resolved after s.data is set
      learnUntil: 0,                   // sim-time gravity freeze until (RULES-001 §4)
      learnPauseS: opts.learnPauseS != null ? opts.learnPauseS : LEARN_PAUSE_OFF, // UI default (hints ON) is applied by PadezhGame.start via setHints; engine baseline stays OFF
      justAnswered: null,              // MISHIMA-FIX-2 §2b: just-answered verb excluded from refills
      firstWrongShown: false,          // PI-FIX-1: first-wrong explainer, once per run
      lastVerb: null,                  // TUNE §1: no immediate verb repeats
      inputBuffer: [],                 // inputs accepted during learn pause, applied after
      status: "running",               // running | paused | over
      acc: 0,                          // fixed-timestep accumulator
      time: 0,                         // simulated seconds
      events: [],                      // named-event queue (RULES-001 §7)
      _subs: [],                       // onEvent subscribers
      feedback: { text: "", correct: null, at: 0 },
      review: []                       // wrong answers log: {infinitive, wrongEnding, correct}
    };
    s.morph = morph(s);   // MISHIMA-MORPH-1: resolve the level's morphology layer once
    // MISHIMA-FIX-2 §2: unique verbs in the initial fill too (replenishment already excluded
    // lane verbs via pickVerbOnLanes; the initial draw did not — танцевать×2 was observable).
    // Falls back to the full pool only when the vocab is smaller than the lane count.
    var fillSeen = {};
    for (var i = 0; i < laneCount; i++) {
      var fv;
      var pool = s.data.verbs.filter(function (v) { return !fillSeen[v.infinitive]; });
      fv = pool.length ? weightedVerb(s.data, {}, fillSeen, s.rng, s.memory)
                       : weightedVerb(s.data, {}, {}, s.rng, s.memory);  // tiny vocab: duplicates unavoidable
      fillSeen[fv.infinitive] = true;
      s.lanes.push({ verb: fv, target: pickTarget(s.rng, targetWeights(s)), pile: [] });
    }
    spawnBlock(s);
    return s;
  }

  // MISHIMA-STEAL-5: live mode switch. Pile check is live; speed is read per frame; near-miss
  // applies from the next spawn. Nothing retroactive — a mid-game switch never rewrites history.
  function setMode(s, m) {
    if (!MODES[m] || s.mode === m) return s.mode;
    s.mode = m;
    return m;
  }

  function spawnBlock(s) {
    s.block = { lane: Math.floor(s.lanes.length / 2), y: 0, endingIdx: s.nextEndingIdx };
    s.nextEndingIdx = Math.floor(s.rng() * s.morph.keys.length);
    biasNextEnding(s, modeCfg(s).nearMiss);   // MISHIMA-STEAL-5: mode scales the near-miss pressure
  }

  // RULES-001 §7: named events on a queue AND pushed to subscribers synchronously.
  function emit(s, ev, payload) {
    var e = Object.assign({ ev: ev, t: s.time }, payload || {});
    s.events.push(e);
    s._subs.forEach(function (fn) { fn(e); });
    return e;
  }

  // ---- pure update -------------------------------------------------------

  function applyMove(s, input) {
    var moved = 0;
    if (input.left) moved = -1;
    if (input.right) moved = 1;
    if (moved) s.block.lane = Math.max(0, Math.min(s.lanes.length - 1, s.block.lane + moved));
    if (input.rotate) {
      var endings = morphEndings(s.morph, s.lanes[s.block.lane] ? s.lanes[s.block.lane].verb.past_stem : "");
      s.block.endingIdx = (s.block.endingIdx + 1) % endings.length;
      emit(s, "rotate", { ending: endings[s.block.endingIdx] });
    }
    // softDrop is NOT buffered/applied during learn pause: nothing may make the block fall.
  }

  function applyInput(s, input) {
    if (!input) return;
    if (input.pause === true && s.status === "running") { s.status = "paused"; emit(s, "pause"); return; }
    if (input.resume === true && s.status === "paused") { s.status = "running"; emit(s, "resume"); return; }
    if (input.restart === true) { restartInto(s); return; }
    if (s.status !== "running") return;
    if (input.hardDrop && !learning(s)) { s._hardDrop = true; return; }
    // RULES-001 §4: during the learn pause, movement/rotate are buffered — never applied.
    if (learning(s)) {
      var b = {};
      ["left", "right", "rotate"].forEach(function (k) { if (input[k]) b[k] = true; });
      if (Object.keys(b).length) s.inputBuffer.push(b);
      return;
    }
    // one discrete action per field per update() call (keydown edge semantics).
    applyMove(s, input);
    if (input.softDrop) s.acc += FIXED_DT; // nudge gravity one step sooner
  }

  function learning(s) { return s.time < s.learnUntil - 1e-9; }

  // Second arg optional: without a state, fall back to the purist BOARD_ROWS
  // (existing single-arg callers/tests keep working).
  function landingRow(lane, s) { return (s ? boardRows(s) : BOARD_ROWS) - 1 - lane.pile.length; }

  function lockBlock(s) {
    var lane = s.lanes[s.block.lane];
    // MISHIMA-MORPH-1: endings/keys/pronouns resolve through the level's morphology layer.
    var m = s.morph;
    var endings = morphEndings(m, lane.verb.past_stem);
    var ending = endings[s.block.endingIdx];
    var key = m.keys[s.block.endingIdx]; // same domain as lane.target — ENGINE-001 correctness
    var pron = m.pronouns[lane.target];
    var tk = m.keys.indexOf(lane.target); if (tk < 0) tk = 0;
    var correctEnding = morphEnding(m, lane.verb.past_stem, m.keys[tk]);
    // MISHIMA-STEAL-3 §B: the wrong ending the block would land with — near-miss biased by
    // the lane target when the spawn carried the bias, else the block's own ending.
    var nearMiss = pickNearMiss(s.rng, lane.target, m, lane.verb.past_stem);

    if (key === lane.target) {
      var word = lane.verb.past_stem + ending;
      s.score += 1; s.streak += 1; s.clears += 1;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;   // MISHIMA-GAMIFY-1 §B
      // FIX-002 §2: exactly one mark — "✓ она (she) → -ла"
      // MISHIMA-FIX-2 §1 (SPEC-001:31/:51): the formed word leads the line — "✓ читала — она (she) → -ла"
      s.feedback = { text: "✓ " + word + " — " + pron + " (" + m.pronounsEn[lane.target] + ") → -" + ending, correct: true, at: s.time };

      // RULES-001 §2: remove the TOP mistake block of this lane if one exists.
      var top = null, topIdx = -1;
      for (var i = lane.pile.length - 1; i >= 0; i--) {
        if (lane.pile[i].wrong) { top = lane.pile[i]; topIdx = i; break; }
      }
      if (top) {
        lane.pile.splice(topIdx, 1);
        emit(s, "mistakeCleared", { lane: s.block.lane, wrong: top.wrong, correct: top.correct });
      }

      // RULES-001 §5: review weighting — count the correct; word de-weights, fully clear at 2.
      var rs = s.reviewState[lane.verb.infinitive];
      if (rs) {
        rs.correct += 1;
        // PI-FIX-1 (docs claim): clear at exactly 2 corrects, regardless of wrong count.
        if (rs.correct >= 2) delete s.reviewState[lane.verb.infinitive];
      }
      // MISHIMA-STEAL-2 §B: lifetime map — every answer is written through.
      if (s.memory) {
        var mb = s.memory[lane.verb.infinitive] || (s.memory[lane.verb.infinitive] = { wrong: 0, correct: 0 });
        mb.correct += 1;
      }

      emit(s, "answerCorrect", { lane: s.block.lane, verb: lane.verb.infinitive, word: word });

      // RULES-001 §3: every 5-in-a-row clears the BOTTOM mistake row across all lanes + bonus.
      if (s.streak > 0 && s.streak % STREAK_ROW_CLEAR === 0) {
        var cleared = [];
        for (var j = 0; j < s.lanes.length; j++) {
          var p = s.lanes[j].pile;
          if (p.length > 0 && p[0].wrong) { cleared.push({ lane: j, wrong: p[0].wrong }); p.shift(); }
        }
        s.score += ROW_CLEAR_BONUS;
        emit(s, "rowCleared", { lanes: cleared, bonus: ROW_CLEAR_BONUS });
        // MISHIMA-GAMIFY-1 §A: the milestone also recharges the freeze charge.
        if (s.freezes < FREEZE_MAX) { s.freezes = FREEZE_MAX; emit(s, "freezeRecharged", {}); }
      }

      s.justAnswered = lane.verb.infinitive;   // MISHIMA-FIX-2 §2b
      lane.verb = pickVerbOnLanes(s);
      lane.target = pickTarget(s.rng, targetWeights(s));
      var newLevel = 1 + Math.floor(s.clears / SCORE_PER_LEVEL);
      if (newLevel > s.level) { s.level = newLevel; emit(s, "levelUp", { level: newLevel }); }
    } else {
      // MISHIMA-STEAL-3 §B: near-miss bias — what the learner actually produced, not a
      // random ending. The pile, review log, and feedback all use the biased ending.
      // (key is now in the ENDING_KEYS string domain — ENDINGS is the index-aligned ARRAY,
      //  so the string lookup goes through E_ENDINGS_BY_KEY.)
      // PI-FIX-1: record the player's ACTUAL choice before any redraw. The pile/review
      // still carry the near-miss-biased form (the error model), but feedback must
      // never blame the player for a form they never selected.
      var playerEnding = ending;
      if (nearMiss !== key) { s.block.endingIdx = m.keys.indexOf(nearMiss); key = nearMiss; }
      var ending2 = morphEnding(m, lane.verb.past_stem, key);   // MISHIMA-MORPH-1
      // MISHIMA-GAMIFY-1 §A: the first wrong answer spends the freeze charge — the streak
      // SURVIVES (the mistake block still lands; only the number is protected). A second
      // wrong answer with the charge spent resets it. Duolingo freeze pattern: forgiveness
      // lowers the anxiety that causes streak-cliff abandonment.
      var froze = false;
      if (s.freezes > 0 && s.streak > 0) { s.freezes -= 1; froze = true; emit(s, "streakFrozen", { streak: s.streak, froze: true }); }
      else { s.streak = 0; emit(s, "streakFrozen", { streak: s.streak, froze: false }); }
      // RULES-001 §1: mistake block stores BOTH the wrong ending and the correct ending.
      var correctForm = lane.verb.forms[m.keys[tk]];
      lane.pile.push({ wrong: ending2, correct: correctEnding });
      var rstate = s.reviewState[lane.verb.infinitive] || (s.reviewState[lane.verb.infinitive] = { wrong: 0, correct: 0 });
      rstate.wrong += 1;
      // MISHIMA-STEAL-2 §B: lifetime map.
      if (s.memory) {
        var mbw = s.memory[lane.verb.infinitive] || (s.memory[lane.verb.infinitive] = { wrong: 0, correct: 0 });
        mbw.wrong += 1;
      }
      s.review.push({ infinitive: lane.verb.infinitive, wrongEnding: ending2, correct: correctForm });
      // FIX-002 §2: single leading mark (never both). "Выбрано" reports the player's
      // own ending (playerEnding), not the near-miss-biased pile form.
      var explainer = "";
      if (!s.firstWrongShown) { s.firstWrongShown = true; explainer = " Блок остался — исправь его правильным окончанием."; }
      s.feedback = { text: "✗ " + pron + " (" + m.pronounsEn[lane.target] + ") → -" + correctEnding + ". Выбрано: -" + playerEnding + explainer + (froze ? "  ❄ серия заморожена" : ""), correct: false, at: s.time };
      emit(s, "answerWrong", { lane: s.block.lane, verb: lane.verb.infinitive, ending: ending2, correctEnding: correctEnding });

      if (lane.pile.length >= modeCfg(s).pile) {   // MISHIMA-STEAL-5: mode sets the pile ceiling
        s.status = "over";
        s.feedback = { text: "Игра окончена — счёт " + s.score, correct: false, at: s.time };
        emit(s, "gameOver", { score: s.score });
        return;
      }
      // RULES-001 §4 / TUNE §2: gravity freezes for learnPauseS of SIM time (3s hints ON).
      s.learnUntil = s.time + (s.learnPauseS || LEARN_PAUSE_OFF);
    }
    spawnBlock(s);
  }

  // Pure gravity step.
  function update(state, input, dt) {
    var s = state;
    applyInput(s, input);
    if (s.status !== "running") return s;
    // learn pause: time advances (feedback stays readable), gravity does NOT.
    if (learning(s)) {
      var pdt = Math.max(0, dt || 0);
      s.time += pdt;
      s.acc = 0;
      if (!learning(s)) drainBuffer(s); // pause just expired this frame — release buffered input
      return s;
    }
    if (s._hardDrop) {   // PI-FIX-1: Space — instant lock at the landing row
      s._hardDrop = false;
      s.block.y = landingRow(s.lanes[s.block.lane], s);
      lockBlock(s);
      return s;
    }
    s.acc += Math.max(0, dt || 0);
    while (s.acc >= FIXED_DT) {
      s.acc -= FIXED_DT;
      s.time += FIXED_DT;
      if (learning(s)) { s.acc = 0; drainBuffer(s); break; } // wrong answer froze gravity mid-step
      s.block.y += speedForMode(s) * FIXED_DT;   // MISHIMA-STEAL-5
      var floor = landingRow(s.lanes[s.block.lane], s);
      if (s.block.y >= floor) {
        s.block.y = floor;   // lands ON its lane's card at the bottom — never falls forever
        lockBlock(s);
        break;              // resolve once per step; new block spawns fresh
      }
    }
    return s;
  }

  function drainBuffer(s) {
    var buf = s.inputBuffer; s.inputBuffer = [];
    buf.forEach(function (b) { applyMove(s, b); });
  }

  function restartInto(s) {
    // RULES-001: _subs holds closures that captured the OLD state — carrying them into the
    // restarted state leaks memory and double-fires subscribers. Restart means a clean slate.
    // MISHIMA-STEAL-2: lifetime memory survives restart (spaced repetition is cross-run)
    // MISHIMA-STEAL-5: so does the chosen mode.
    // PI-FIX-1: advance the stored seed (reusing the same seed would replay the
    // identical deal) and carry learnPauseS across the restart; lifetime memory
    // and mode survive as before.
    var fresh = createState({ data: s.data, laneCount: s.lanes.length, seed: (s.seed + 1) >>> 0, memory: s.memory, mode: s.mode, learnPauseS: s.learnPauseS });
    fresh._subs = [];
    Object.keys(fresh).forEach(function (k) { s[k] = fresh[k]; });
    // keep the SAME object identity so renderer/tests hold valid references
    emit(s, "restart", {});
    return s;
  }

  global.PadezhEngine = {
    BOARD_ROWS: BOARD_ROWS, PILE_LIMIT: PILE_LIMIT, FIXED_DT: FIXED_DT,
    LEARN_PAUSE_ON: LEARN_PAUSE_ON, LEARN_PAUSE_OFF: LEARN_PAUSE_OFF,
    STREAK_ROW_CLEAR: STREAK_ROW_CLEAR, FREEZE_MAX: FREEZE_MAX,
    ENDINGS: ENDINGS, ENDING_KEYS: ENDING_KEYS, PRONOUNS: PRONOUNS,
    TARGET_WEIGHT_DEFAULT: TARGET_WEIGHT_DEFAULT, pickTarget: pickTarget,
    speedFor: speedFor, speedForMode: speedForMode, setMode: setMode,
    MODES: MODES, MODE_DEFAULT: MODE_DEFAULT, modeCfg: modeCfg,
    createState: createState, update: update,
    landingRow: landingRow, boardRows: boardRows, learning: learning,
    // MISHIMA-STEAL-2: spaced-repetition gap used for verb weighting (tests read it directly)
    srGap: srGap,
    // MISHIMA-STEAL-3: near-miss error model (tests read the table + picker directly)
    NEAR_MISS: NEAR_MISS, NEAR_MISS_P: NEAR_MISS_P, pickNearMiss: pickNearMiss,
    // MISHIMA-MORPH-1: morphology layer (tests + UI read it; levels may override via data.morph)
    morph: morph, morphFamily: morphFamily, morphEnding: morphEnding, morphEndings: morphEndings,
    morphNearMiss: morphNearMiss, morphPronoun: morphPronoun, MORPH_FALLBACK: MORPH_FALLBACK,
    // RULES-001 §7: subscribe to the named event queue; returns an unsubscribe fn.
    onEvent: function (s, fn) { s._subs.push(fn); return function () { s._subs = s._subs.filter(function (f) { return f !== fn; }); }; }
  };
})(typeof window !== "undefined" ? window : globalThis);
