/* ENGINE-001 §2/§3/§4/§5: browser layer. Renderer reads ONLY engine state;
 * sounds are pure Web Audio; hints toggle flips one class on #frame. */
(function () {
  "use strict";
  var E = window.PadezhEngine;
  var canvas = document.getElementById("stage");
  var ctx = canvas.getContext("2d");
  var frameEl = document.getElementById("frame");
  var feedbackEl = document.getElementById("feedback-bar");
  var lanesEl = document.getElementById("lanes");
  var gameoverEl = document.getElementById("gameover");
  var finalScoreEl = document.getElementById("final-score");
  var reviewListEl = document.getElementById("review-list");
  var goStatsEl = document.getElementById("go-stats");
  var goReviewEl = document.getElementById("go-review");
  var goReviewListEl = document.getElementById("go-review-list");
  // MISHIMA-STEAL-4 (list #3): lane fairness popover
  var lanePopEl = document.getElementById("lane-pop");
  var lanePopCardEl = document.getElementById("lane-pop-card");
  var lanePopHeadEl = document.getElementById("lane-pop-head");
  var lanePopWhyEl = document.getElementById("lane-pop-why");
  var lanePopStatsEl = document.getElementById("lane-pop-stats");
  var lanePopCloseEl = document.getElementById("lane-pop-close");

  var PRONOUNS_EN = { m: "he", f: "she", n: "it", pl: "they" };
  var state = null;
  var laneEls = [];
  var lastTs = 0;
  var soundOn = false;
  var audioCtx = null;
  // MISHIMA-STEAL-7 (list #7): Piper TTS on every form. Voice toggle is separate from SFX
  // (SFX = synthesized blips, voice = spoken words) but both live under the same 🔊 gate:
  // 🔊 off -> silent; 🔊 on + voice key -> words spoken too.
  var VOICE_KEY = "padezh.voice.v1";
  var voiceOn = function () { try { return localStorage.getItem(VOICE_KEY) === "1"; } catch (e) { return false; } };
  function ttsSpeak(text) {
    if (window.PadezhTTS && voiceOn() && soundOn) window.PadezhTTS.speak(text);
  }
  function voiceBtnSync() {
    if (!hud.voice) return;
    var on = voiceOn();
    hud.voice.setAttribute("aria-pressed", String(on));
    hud.voice.textContent = on ? "🗣" : "🤐";
    hud.voice.title = on ? "Голос: формы произносятся" : "Голос: выключен";
  }
  var feedbackShownAt = 0, lastFeedbackText = "", HOLD_MS = 2500;

  // ---------- MISHIMA-STEAL-2: spaced repetition across sessions ----------
  // Lifetime per-verb accuracy in localStorage. The engine reads `memory` when weighting
  // verb picks, writes through on every answer; we save the map after each answer.
  // Guards: file://, private mode, quota — any failure degrades to no persistence.
  var SR_KEY = "padezh.sr.v1";
  // MISHIMA-STEAL-5 (list #5): chosen mode persists across sessions (localStorage).
  var MODE_KEY = "padezh.mode.v1";
  function modeLoad() {
    try { var v = window.localStorage.getItem(MODE_KEY); return (v === "chill" || v === "purist" || v === "hard") ? v : null; }
    catch (err) { return null; }
  }
  function modeSave(m) { try { window.localStorage.setItem(MODE_KEY, m); } catch (err) { /* private mode */ } }
  function srLoad() {
    try {
      var raw = window.localStorage.getItem(SR_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== "object") return null;
      // PI-FIX-2: validate shape — corrupt/negative counts produced NaN weights.
      var clean = {};
      Object.keys(obj).forEach(function (k) {
        var r = obj[k];
        if (r && Number.isInteger(r.wrong) && Number.isInteger(r.correct) && r.wrong >= 0 && r.correct >= 0) clean[k] = { wrong: r.wrong, correct: r.correct };
      });
      return clean;
    } catch (err) { return null; }
  }
  function srSave() {
    if (!state || !state.memory) return;
    try { window.localStorage.setItem(SR_KEY, JSON.stringify(state.memory)); }
    catch (err) { /* quota/private mode — session memory still works */ }
  }
  function srClear() {
    try { window.localStorage.removeItem(SR_KEY); } catch (err) { /* ignore */ }
  }

  // ---------- MISHIMA-PLAY: session state across the ГЛАГОЛЫ detour ----------
  // The ГЛАГОЛЫ button is a full page navigation, so tapping it and coming back used to
  // reset the whole game (score, streak, piles, the block in flight). We snapshot the
  // serializable engine fields to sessionStorage on pagehide and restore them in start().
  // Lives in sessionStorage (not localStorage) so it is per-tab and dies with the tab.
  var SESSION_KEY = "padezh.session.v1";
  function sessionSave() {
    if (!state) return;
    try {
      var snap = {
        score: state.score, streak: state.streak, bestStreak: state.bestStreak,
        freezes: state.freezes, level: state.level, clears: state.clears,
        mode: state.mode, status: state.status, time: state.time,
        learnUntil: state.learnUntil, learnPauseS: state.learnPauseS, justAnswered: state.justAnswered, lastVerb: state.lastVerb,
        nextEndingIdx: state.nextEndingIdx,
        reviewState: state.reviewState, review: state.review,
        feedback: state.feedback,
        block: state.block ? { lane: state.block.lane, y: state.block.y, endingIdx: state.block.endingIdx } : null,
        lanes: state.lanes.map(function (l) {
          return { inf: l.verb.infinitive, target: l.target, pile: l.pile.map(function (p) { return { wrong: p.wrong, correct: p.correct }; }) };
        })
      };
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(snap));
    } catch (err) { /* private mode / quota — game just resets, same as before */ }
  }
  function sessionLoad() {
    try {
      var raw = window.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var snap = JSON.parse(raw);
      return snap && snap.lanes && snap.lanes.length ? snap : null;
    } catch (err) { return null; }
  }
  function sessionClear() {
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch (err) { /* ignore */ }
  }
  // Rebuild a live state from the snapshot: verb objects come back by infinitive lookup
  // (the level data is the source of truth), everything else is assigned field-by-field.
  function sessionRestore(snap, levelData, laneCount, memory, mode) {
    var s = E.createState({ data: levelData, laneCount: laneCount, memory: memory, mode: mode });
    var byInf = {};
    levelData.verbs.forEach(function (v) { byInf[v.infinitive] = v; });
    s.lanes = snap.lanes.map(function (l) {
      var v = byInf[l.inf] || levelData.verbs[0];
      return { verb: v, target: l.target, pile: (l.pile || []).slice() };
    });
    s.score = snap.score || 0; s.streak = snap.streak || 0; s.bestStreak = snap.bestStreak || 0;
    s.freezes = typeof snap.freezes === "number" ? snap.freezes : E.FREEZE_MAX;
    s.level = snap.level || 1; s.clears = snap.clears || 0;
    s.nextEndingIdx = snap.nextEndingIdx || 0;
    s.reviewState = snap.reviewState || {};
    s.review = snap.review || [];
    s.feedback = snap.feedback || { text: "", correct: null, at: 0 };
    s.lastVerb = snap.lastVerb || null;
    s.justAnswered = snap.justAnswered || null;
    s.time = snap.time || 0;
    s.learnUntil = snap.learnUntil || 0;
    // PI-FIX-2: restore paused/running and the learn-pause length, not just scores.
    if (snap.status === "paused" || snap.status === "running" || snap.status === "over") s.status = snap.status;
    if (typeof snap.learnPauseS === "number") s.learnPauseS = snap.learnPauseS;
    // mode: the snapshot wins unless it is missing (mode also lives in localStorage)
    if (snap.mode && E.MODES && E.MODES[snap.mode]) s.mode = snap.mode;
    // block in flight: rebuild at the same lane/ending/height. When the snapshot has no
    // block (e.g. saved mid-pause-before-spawn), createState already spawned one — keep it.
    if (snap.block) {
      s.block = { lane: snap.block.lane, y: snap.block.y, endingIdx: snap.block.endingIdx };
    }
    return s;
  }
  // Save on the way out — only when a game is actually live and not already over.
  window.addEventListener("pagehide", function () {
    if (state && state.status !== "over") sessionSave();
  });

  // ---------- sounds (Web Audio, no files, original 8-bit voices) ----------
  function tone(freq, start, dur, type, vol) {
    if (!audioCtx) return;
    var t0 = audioCtx.currentTime + start;
    var osc = audioCtx.createOscillator();
    var g = audioCtx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol == null ? 0.12 : vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  var SFX = {
    rotate:         function () { tone(880, 0, 0.05, "square", 0.06); },
    answerCorrect:  function () { [523, 659, 784].forEach(function (f, i) { tone(f, i * 0.07, 0.09, "square"); }); },
    answerWrong:    function () { tone(220, 0, 0.18, "sawtooth", 0.1); tone(160, 0.09, 0.18, "sawtooth", 0.1); },
    mistakeCleared: function () { tone(1046, 0, 0.06, "square", 0.07); },
    rowCleared:     function () { [784, 988].forEach(function (f, i) { tone(f, i * 0.08, 0.1, "square"); }); },
    streakFrozen:    function () { tone(1318, 0, 0.07, "triangle", 0.09); tone(988, 0.06, 0.12, "triangle", 0.07); },
    freezeRecharged: function () { [659, 880, 1318].forEach(function (f, i) { tone(f, i * 0.07, 0.09, "triangle", 0.07); }); },
    gameOver:       function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, i * 0.22, 0.28, "square", 0.1); }); },
    levelUp:        function () { [523, 784, 1046].forEach(function (f, i) { tone(f, i * 0.09, 0.12, "square"); }); tone(1046, 0.3, 0.25, "square"); }
  };
  function playSfx(name) { if (soundOn && SFX[name]) { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); SFX[name](); } }

  // ---------- lane cards (rebuilt only when a lane's verb changes) ----------
  // PI-FIX-3: hints ON -> the pronoun line states the lane's target ending (→ -л).
  function pronounText(lane) {
    var p = E.morphPronoun(state.morph, lane.target);
    if (!frameEl.classList.contains("hints-off")) p += " → -" + E.morphEnding(state.morph, lane.verb.past_stem, lane.target);
    return p;
  }
  function laneCard(lane) {
    var div = document.createElement("div");
    div.className = "lane";
    div.tabIndex = 0;   // PI-FIX-6: keyboard-focusable; Enter opens the popover
    function add(cls, txt) { var s = document.createElement("span"); s.className = cls; s.textContent = txt; div.appendChild(s); }
    add("pronoun", pronounText(lane));
    add("gloss pronoun-gloss", PRONOUNS_EN[lane.target]);
    add("stem", lane.verb.past_stem + "-___");
    if (lane.verb.meaning_en) add("gloss meaning-gloss", lane.verb.meaning_en);
    // MISHIMA-STEAL-7: tap the card to hear the target form (only when voice is on,
    // otherwise the tap is the popover's). The popover button is the always-available path.
    div.addEventListener("click", function () {
      if (voiceOn() && window.PadezhTTS) {
        window.PadezhTTS.speak(E.morphPronoun(state.morph, lane.target) + " " + lane.verb.past_stem + E.morphEnding(state.morph, lane.verb.past_stem, lane.target));
      }
    });
    return div;
  }
  // ---------- MISHIMA-STEAL-4 (list #3): lane fairness popover ----------
  // Tap a lane card → why THIS verb is on your lane. Pure UI over existing state:
  // stats come from reviewState (session) and memory (lifetime); the "why" line
  // reads srGap — the exact weight the engine used to re-drill the mistake.
  var lanePopIdx = -1;
  function lanePopFor(i) {
    if (!state || !state.lanes || !state.lanes[i]) return;
    var lane = state.lanes[i];
    var v = lane.verb;
    var inf = v.infinitive;
    // head: infinitive — meaning, gloss: pronoun + target ending forms
    lanePopHeadEl.innerHTML = "";
    var t = document.createElement("span");
    t.textContent = inf + (v.meaning_en ? " — " + v.meaning_en : "");
    lanePopHeadEl.appendChild(t);
    var gl = document.createElement("span");
    gl.className = "gloss";
    // MISHIMA-MORPH-1: paradigm line comes from the level's morphology layer
    var mPh = state.morph;
    var paradigm = mPh.keys.map(function (k) {
      return mPh.pronouns[k] + " -" + E.morphEnding(mPh, v.past_stem, k);
    }).join(" / ");
    gl.textContent = mPh.pronouns[lane.target] + " → " + v.past_stem + "-" + E.morphEnding(mPh, v.past_stem, lane.target) + "  ·  " +
      (PRONOUNS_EN[lane.target] || lane.target) + " · " + paradigm;
    lanePopHeadEl.appendChild(gl);
    // MISHIMA-STEAL-7: hear the target form (popover rebuilds head on every refresh,
    // so the listener rides along with it)
    var speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.className = "lps-speak";
    speakBtn.textContent = "🔊 прослушать";
    speakBtn.addEventListener("click", function () {
      if (window.PadezhTTS) window.PadezhTTS.speak(mPh.pronouns[lane.target] + " " + v.past_stem + E.morphEnding(mPh, v.past_stem, lane.target));
    });
    lanePopHeadEl.appendChild(speakBtn);
    // why line: srGap > 0 means the engine is weighting this verb back in
    var rs = (state.reviewState && state.reviewState[inf]) || null;
    var mem = (state.memory && state.memory[inf]) || null;
    var gap = E.srGap(state.memory, state.reviewState, inf);
    lanePopWhyEl.innerHTML = "";
    if (gap > 0) {
      var tag = document.createElement("span");
      tag.className = "why-tag";
      tag.textContent = "возвращается";
      var why = document.createElement("span");
      why.textContent = "Этот глагол попал в ошибки — он выпадает чаще, пока не ответишь верно дважды.";
      lanePopWhyEl.appendChild(tag);
      lanePopWhyEl.appendChild(why);
    } else {
      var why2 = document.createElement("span");
      why2.textContent = "Обычный выбор — без перекоса.";
      lanePopWhyEl.appendChild(why2);
    }
    // stats chips
    lanePopStatsEl.innerHTML = "";
    function chip(cls, label, val) {
      var c = document.createElement("span");
      c.className = "lps-chip" + (cls ? " " + cls : "");
      c.innerHTML = label + " <b>" + val + "</b>";
      lanePopStatsEl.appendChild(c);
    }
    if (rs) chip("bad", "ошибок ✗", rs.wrong);
    if (rs && rs.correct) chip("good", "верно ✓", rs.correct);
    if (mem) chip(null, "всего ✗", mem.wrong + (mem.correct ? " / ✓" + mem.correct : ""));
    if (!rs && !mem) chip(null, "история", "чисто");
    if (lane.pile && lane.pile.length) chip("bad", "стопка", lane.pile.length);
    // MISHIMA-STEAL-9: personal history — timeline of this verb from the answer log
    if (window.PadezhHist) {
      var hs = PadezhHist.summary(inf);
      if (hs.wrong + hs.correct > 0) {
        var hsec = document.createElement("div");
        hsec.className = "lps-hist";
        var htitle = document.createElement("p");
        htitle.className = "lps-hist-title";
        htitle.textContent = "ИСТОРИЯ ГЛАГОЛА";
        hsec.appendChild(htitle);
        var hline = document.createElement("p");
        hline.className = "lps-hist-line";
        var parts = [];
        parts.push("✗ " + hs.wrong + " · ✓ " + hs.correct);
        if (hs.streakOk > 1) parts.push("серия ✓ " + hs.streakOk);
        if (hs.lastWrong) parts.push("последняя ошибка: " + PadezhHist.fmtDate(hs.lastWrong));
        if (hs.lastCorrect) parts.push("последний верный: " + PadezhHist.fmtDate(hs.lastCorrect));
        hline.textContent = parts.join(" · ");
        hsec.appendChild(hline);
        var evs = PadezhHist.recent(inf, 5);
        if (evs.length) {
          var ul = document.createElement("ul");
          ul.className = "lps-hist-list";
          evs.forEach(function (ev) {
            var li = document.createElement("li");
            li.className = ev.o ? "ok" : "bad";
            li.textContent = (ev.o ? "✓ " : "✗ ") + PadezhHist.fmtDate(ev.t);
            ul.appendChild(li);
          });
          hsec.appendChild(ul);
        }
        lanePopStatsEl.appendChild(hsec);
      }
    }
  }
  function lanePopOpen(i) {
    lanePopIdx = i;
    lanePopFor(i);
    // MISHIMA-STEAL-7: the speak button inside the head must track the CURRENT lane verb
    var sb = lanePopHeadEl.querySelector(".lps-speak");
    if (sb && state.lanes[i]) {
      var lv = state.lanes[i].verb;
      sb.onclick = function () {
        if (window.PadezhTTS) window.PadezhTTS.speak(state.morph.pronouns[state.lanes[lanePopIdx].target] + " " + lv.past_stem + E.morphEnding(state.morph, lv.past_stem, state.lanes[lanePopIdx].target));
      };
    }
    lanePopEl.hidden = false;
  }
  function lanePopClose() {
    if (lanePopEl.hidden) return;
    var idx = lanePopIdx;
    lanePopEl.hidden = true;
    lanePopIdx = -1;
    if (idx >= 0 && laneEls[idx]) laneEls[idx].focus();   // PI-FIX-6: return focus to the card
  }
  lanePopEl.addEventListener("click", function (e) {
    if (e.target === lanePopEl || e.target === lanePopCloseEl) lanePopClose();
  });
  lanePopCloseEl.addEventListener("click", lanePopClose);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !lanePopEl.hidden) lanePopClose();
  });
  // PI-FIX-6: Enter/Space on a focused lane card opens the popover
  lanesEl.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var d = e.target.closest ? e.target.closest(".lane") : null;
    if (!d) return;
    var i = laneEls.indexOf(d);
    if (i < 0) return;
    e.preventDefault();
    e.stopPropagation();   // PI-FIX-11: Space must not also hard-drop via the document handler
    if (lanePopIdx === i && !lanePopEl.hidden) lanePopClose(); else lanePopOpen(i);
  });
  // tap on a lane card opens the popover (delegated — cards are rebuilt on verb change)
  lanesEl.addEventListener("click", function (e) {
    var d = e.target.closest ? e.target.closest(".lane") : null;
    if (!d) return;
    var i = laneEls.indexOf(d);
    if (i < 0) return;
    if (lanePopIdx === i && !lanePopEl.hidden) lanePopClose();
    else lanePopOpen(i);
  });

  // MISHIMA-FIX-2 §3: while a correct answer is on the feedback bar, the lane card it belongs
  // to shows the FULL formed word (SPEC-001:51 "forms the full word visibly") instead of the
  // stem+gap; it reverts to stem+___ when the next block spawns.
  var formedLane = -1, formedWord = "", formedBlock = null;
  // MISHIMA-APPLE: landing squash — engine locks at row landingRow(); game watches pile growth.
  var squashLanes = {};   // laneIdx -> {t0, row}
  var prevPiles = [];
  function setFormedWord(laneIdx, word) {
    formedLane = laneIdx; formedWord = word; formedBlock = state.block;
    var d = laneEls[laneIdx];
    if (!d) return;
    var stemEl = d.querySelector(".stem");
    if (stemEl) { stemEl.textContent = word; stemEl.classList.add("formed"); }
  }
  function clearFormedWord() {
    if (formedLane < 0) return;
    var d = laneEls[formedLane];
    if (d) {
      var stemEl = d.querySelector(".stem");
      if (stemEl) { stemEl.textContent = state.lanes[formedLane].verb.past_stem + "-___"; stemEl.classList.remove("formed"); }
    }
    formedLane = -1; formedWord = ""; formedBlock = null;
  }
  function syncLaneCards() {
    while (laneEls.length < state.lanes.length) {
      var d = laneCard(state.lanes[laneEls.length]);
      laneEls.push(d); lanesEl.appendChild(d);
    }
    for (var i = 0; i < state.lanes.length; i++) {
      if (laneEls[i].dataset.verb !== state.lanes[i].verb.infinitive + "|" + state.lanes[i].target) {
        var fresh = laneCard(state.lanes[i]);
        // PI-FIX-8 (found in verification): stamp the FRESH card — stamping the discarded
        // one rebuilt every card 60fps, which made lane clicks/popovers flaky.
        fresh.dataset.verb = state.lanes[i].verb.infinitive + "|" + state.lanes[i].target;
        lanesEl.replaceChild(fresh, laneEls[i]);
        laneEls[i] = fresh;
        // MISHIMA-FIX-2 §3: a correct answer replenishes the lane verb AND forms the word in
        // the same frame — the rebuild above would wipe the formed word, so re-apply it.
        if (formedLane === i && formedWord) {
          var stemEl = fresh.querySelector(".stem");
          if (stemEl) { stemEl.textContent = formedWord; stemEl.classList.add("formed"); }
        }
      }
      // PI-FIX-3: keep the pronoun line in sync with the hints toggle (no rebuild).
      var hintKey = (frameEl.classList.contains("hints-off") ? "off" : "on") + "|" + state.lanes[i].target + "|" + state.lanes[i].verb.infinitive;
      if (laneEls[i].dataset.hintKey !== hintKey) {
        laneEls[i].dataset.hintKey = hintKey;
        var pronEl = laneEls[i].querySelector(".pronoun");
        if (pronEl) pronEl.textContent = pronounText(state.lanes[i]);
      }
    }
  }

  // ---------- renderer: reads state only ----------
  var sqOffMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  function sqAnimOff() { return sqOffMq.matches; }
  // CLEANUP-001 §2: back the canvas at devicePixelRatio for crisp blocks/text.
  function fitCanvas() {
    var dpr = window.devicePixelRatio || 1;
    var cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    var w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  // CLEANUP-001 §2: cells are squares of lane width; BOARD_ROWS still bounds physics.
  function draw() {
    fitCanvas();
    // FIX-002 §1: tile height = board height / (PILE_LIMIT + 2), width = lane width.
    var s = state, W = canvas.width, H = canvas.height, cw = W / s.lanes.length,
        ch = H / E.boardRows(s);   // PI-FIX-1: tile h follows the mode's pile ceiling
    ctx.fillStyle = "#1e1e22"; ctx.fillRect(0, 0, W, H);
    // MISHIMA-DESIGN: alternating lane tint — the board reads as lanes, not a page.
    for (var li = 0; li < s.lanes.length; li += 2) {
      ctx.fillStyle = "rgba(244,236,220,0.028)";
      ctx.fillRect(li * cw, 0, cw, H);
    }
    // CLEANUP-001 §3: faint lane dividers only — no horizontal grid lines.
    ctx.strokeStyle = "rgba(244,236,220,0.10)"; ctx.lineWidth = Math.max(1, Math.round(2 * (window.devicePixelRatio || 1)));
    for (var i = 1; i < s.lanes.length; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, H); ctx.stroke(); }
    // MISHIMA-DESIGN: recessed-well edge shading (top + sides)
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.fillRect(0, 0, W, Math.max(2, Math.round(3 * (window.devicePixelRatio || 1))));
    ctx.fillRect(0, 0, Math.max(2, Math.round(3 * (window.devicePixelRatio || 1))), H);
    ctx.fillRect(W - Math.max(2, Math.round(3 * (window.devicePixelRatio || 1))), 0, Math.max(2, Math.round(3 * (window.devicePixelRatio || 1))), H);
    // CLEANUP-001 §2: blocks are squares sized to the lane width — never stretched bars.
    // MISHIMA-DESIGN: beveled pieces — light top/left, dark bottom/right, soft drop shadow.
    function block(x, y, text, color, squash) {
      var fs = Math.min(cw * 0.26, ch * 0.42);
      var bx = x + 3, by = y + 3, bw = cw - 6, bh = ch - 6;
      if (squash) {
        // damped spring: 0.88 squash -> overshoot 1.03 -> 1
        var q = squash < 0.55 ? 0.88 + 0.29 * squash : 1.17 - 0.20 * Math.min(1, (squash - 0.55) / 0.45);
        var cy2 = y + ch / 2, cx2 = x + cw / 2;
        var bh2 = bh * q, bw2 = bw * (2 - q);
        bx = cx2 - bw2 / 2; by = (y + ch - 3) - bh2; bw = bw2; bh = bh2;
        ctx.save();
      }
      // drop shadow
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.fillRect(bx + 3, by + 3, bw, bh);
      // body
      ctx.fillStyle = color; ctx.fillRect(bx, by, bw, bh);
      // bevel: light top+left, dark bottom+right
      var bev = Math.max(2, Math.round(3 * (window.devicePixelRatio || 1)));
      ctx.fillStyle = "rgba(253,246,234,0.22)";
      ctx.fillRect(bx, by, bw, bev);
      ctx.fillRect(bx, by, bev, bh);
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(bx, by + bh - bev, bw, bev);
      ctx.fillRect(bx + bw - bev, by, bev, bh);
      ctx.fillStyle = "#fdf6ea"; ctx.font = "700 " + Math.round(fs) + "px Inter, system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, x + cw / 2, y + ch / 2);
      if (squash) ctx.restore();
    }
    // MISHIMA-APPLE: pile grew this frame -> the new top block squashes (damped spring, 260ms)
    var now = performance.now();
    for (var li2 = 0; li2 < s.lanes.length; li2++) {
      var pl = s.lanes[li2].pile.length;
      if (prevPiles[li2] != null && pl > prevPiles[li2]) {
        if (!sqAnimOff()) squashLanes[li2] = { t0: now, row: pl - 1 };
      }
      prevPiles[li2] = pl;
    }
    for (var j = 0; j < s.lanes.length; j++) {
      var hintsOn = !frameEl.classList.contains("hints-off");
      var sq = squashLanes[j];
      var sqAge = sq ? (now - sq.t0) / 260 : 1;
      if (sq && sqAge >= 1) { delete squashLanes[j]; sq = null; sqAge = 1; }
      s.lanes[j].pile.forEach(function (cell, k) {
        // FIX-002 §4: hints ON -> "wrong -> correct"; OFF -> just the wrong ending
        var label = hintsOn ? "-" + cell.wrong + " \u2192 -" + cell.correct : "-" + cell.wrong;
        block(j * cw, H - (k + 1) * ch, label, "#6e2731", sq && k === sq.row ? sqAge : 0);
      });
    }
    if (s.status !== "over") {
      var bx = s.block.lane * cw, by = s.block.y * ch;              // y in tile rows
      // PI-FIX-2: ghost/landing preview at the engine's landingRow for this lane.
      var lr = E.landingRow(s.lanes[s.block.lane], s);
      if (!sqAnimOff()) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = "#C1121F"; ctx.lineWidth = Math.max(1, Math.round(2 * (window.devicePixelRatio || 1)));
        ctx.setLineDash([6 * (window.devicePixelRatio || 1), 4 * (window.devicePixelRatio || 1)]);
        ctx.strokeRect(bx + 3, lr * ch + 3, cw - 6, ch - 6);
        ctx.restore();
      }
      block(bx, by, "-" + E.morphEndings(s.morph, s.lanes[s.block.lane] ? s.lanes[s.block.lane].verb.past_stem : "")[s.block.endingIdx], "#C1121F");   // MISHIMA-MORPH-1
      ctx.fillStyle = "#f4ecdc";
      for (var d = 0; d < s.morph.keys.length; d++) {   // MISHIMA-MORPH-1: one pip per morph key
        ctx.beginPath();
        ctx.arc(bx + (cw * (0.25 + 0.17 * d)), by + ch * 0.82, (d === s.block.endingIdx ? 3 : 2) * (window.devicePixelRatio || 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawBurst();   // MISHIMA-GAMIFY-1 §C: milestone particles (last, on top)
  }

  // ---------- HUD / feedback: also state-driven, never undefined ----------
  var hud = {
    level: document.getElementById("level-indicator"),
    score: document.getElementById("score"),
    streak: document.getElementById("streak"),
    pileMax: document.getElementById("pile-max"),
    next: document.getElementById("next-preview"),
    freeze: document.getElementById("freeze-pill"),
    best: document.getElementById("best-board"),
    bestVal: document.getElementById("best-streak"),
    voice: document.getElementById("voice-toggle")   // MISHIMA-STEAL-7
  };
  var lastVals = { score: null, streak: null, pileMax: null };
  function popVal(el, v, key) {
    if (lastVals[key] != null && v !== lastVals[key] && el && !sqOffMq.matches) {
      el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
    }
    lastVals[key] = v;
  }
  var hapticMq = window.matchMedia("(pointer: coarse)");
  function haptic(pat) { if (hapticMq.matches && navigator.vibrate) { try { navigator.vibrate(pat); } catch (e) {} } }

  // MISHIMA-GAMIFY-1: canvas particle burst on streak milestones (row clear == every 5).
  // Informational feedback — overjustification-safe (droxey gamification: praise/progress
  // signals don't erode intrinsic motivation the way point payments do).
  var burstParts = [];
  function spawnBurst(x, y) {
    if (sqAnimOff()) return;
    for (var i = 0; i < 16; i++) {
      var a = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      burstParts.push({ x: x, y: y, vx: Math.cos(a) * (1.2 + Math.random() * 2.2), vy: Math.sin(a) * (1.2 + Math.random() * 2.2) - 1.4, t0: performance.now(), c: i % 3 === 0 ? "#ffd166" : "#C1121F" });
    }
  }
  function drawBurst() {
    if (!burstParts.length) return;
    var nowB = performance.now();
    burstParts = burstParts.filter(function (pt) {
      var age = (nowB - pt.t0) / 550;
      if (age >= 1) return false;
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.14;
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = pt.c;
      var sz = Math.max(2, Math.round(4 * (1 - age * 0.6) * (window.devicePixelRatio || 1)));
      ctx.fillRect(pt.x, pt.y, sz, sz);
      ctx.globalAlpha = 1;
      return true;
    });
  }

  function syncHud() {
    var s = state;
    // PI-FIX-2: level indicator — update the label's text node, keep the gloss span.
    if (hud.level) {
      var lbl = hud.level.querySelector(".label");
      if (lbl && lbl.firstChild && lbl.firstChild.nodeType === 3) lbl.firstChild.nodeValue = "УРОВЕНЬ " + s.level;
      var gl = hud.level.querySelector(".gloss");
      if (gl) gl.textContent = "level " + s.level;
    }
    hud.score.textContent = String(s.score);
    hud.streak.textContent = String(s.streak);
    // MISHIMA-GAMIFY-1 §A/§B: freeze charge pill + personal best streak.
    if (hud.freeze) {
      hud.freeze.hidden = false;
      hud.freeze.classList.toggle("spent", s.freezes === 0);
      hud.freeze.title = s.freezes > 0 ? "Заморозка серии: готова" : "Заморозка: израсходована";
    }
    if (hud.best && s.bestStreak > 0) { hud.best.hidden = false; hud.bestVal.textContent = String(s.bestStreak); }
    // CLEANUP-001 §1: game over = ANY LANE reaches the limit -> meter shows the tallest lane
    var maxLane = 0;
    for (var i = 0; i < s.lanes.length; i++) maxLane = Math.max(maxLane, s.lanes[i].pile.length);
    if (hud.pileMax) hud.pileMax.textContent = maxLane + "/" + E.modeCfg(s).pile;   // MISHIMA-STEAL-5
    popVal(hud.score, s.score, "score");
    popVal(hud.streak, s.streak, "streak");
    popVal(hud.pileMax, maxLane, "pileMax");
    // MISHIMA-DESIGN: per-lane danger tint + pile counter chip — the player SEES which lane dies.
    for (var li = 0; li < s.lanes.length; li++) {
      var el = laneEls[li];
      if (!el) continue;
      var pileN = s.lanes[li].pile.length;
      var chip = el.querySelector(".lane-pile");
      if (!chip) { chip = document.createElement("span"); chip.className = "lane-pile"; el.appendChild(chip); }
      chip.textContent = pileN > 0 ? String(pileN) : "";
      el.classList.toggle("danger", pileN >= 4);
    }
    // MISHIMA-MORPH-1: the next block's lane is not known at spawn time (blocks spawn
    // centre); the family is resolved at lock. Level 1's families share endings, so the
    // fallback family is exact here; a multi-family level shows the a-family preview.
    if (hud.next) hud.next.textContent = "-" + E.morphEndings(s.morph, "")[s.block ? s.nextEndingIdx : 0];
    var fb = s.feedback || {};
    // RULES-001: the wrong-answer feedback shares the engine's learn-pause timer — one clock,
    // sim time, frozen while paused. The correct answer stays visible exactly as long as
    // gravity is frozen; it can never vanish while a block could not have fallen anyway.
    // only a WRONG answer is tied to the learn pause (learnUntil); other messages use wall clock.
    var remaining = (fb.correct === false && s.learnUntil > s.time) ? (s.learnUntil - s.time) * 1000 : -1;
    var visible = "";
    if (fb.text != null && String(fb.text).length > 0) {
      var holdMs = remaining >= 0 ? remaining
        : Math.max(0, HOLD_MS - (performance.now() - feedbackShownAt));
      if (fb.text !== lastFeedbackText) { feedbackShownAt = performance.now(); if (remaining < 0) holdMs = HOLD_MS; lastFeedbackText = fb.text; }
      if (holdMs > 0) visible = String(fb.text);
    }
    feedbackEl.textContent = visible;   // ENGINE-001: never "undefined"
    feedbackEl.classList.toggle("correct", fb.correct === true);
    // MISHIMA-UX: the bar states both outcomes — green tint for ✓, red tint for ✗
    feedbackEl.classList.toggle("wrong", fb.correct === false && visible.length > 0);
  }
  // MISHIMA-STEAL-1: game-over review — the mistakes the engine already logged,
  // shown as full forms with the wrong ending struck through (Verbo mío pattern).
  function verbByInfinitive(inf) {
    var verbs = (state && state.data && state.data.verbs) || [];
    for (var i = 0; i < verbs.length; i++) if (verbs[i].infinitive === inf) return verbs[i];
    return null;
  }
  function syncGoReview() {
    if (!goReviewEl || !goReviewListEl) return;
    goReviewListEl.innerHTML = "";
    if (!state || !state.review || state.review.length === 0) { goReviewEl.hidden = true; return; }
    // aggregate per verb, most recent wrong ending last; cap at 5
    var agg = {}, order = [];
    state.review.forEach(function (r) {
      if (!agg[r.infinitive]) { agg[r.infinitive] = { wrong: r.wrongEnding, correct: r.correct, n: 0 }; order.push(r.infinitive); }
      agg[r.infinitive].wrong = r.wrongEnding; agg[r.infinitive].correct = r.correct; agg[r.infinitive].n += 1;
    });
    order.slice(-5).forEach(function (inf) {
      var a = agg[inf];
      var v = verbByInfinitive(inf);
      var li = document.createElement("li");
      var head = document.createElement("span");
      head.className = "gor-head";
      head.textContent = inf + (v && v.meaning_en ? " — " + v.meaning_en : "") + (a.n > 1 ? " ×" + a.n : "");
      li.appendChild(head);
      var forms = document.createElement("span");
      forms.className = "gor-forms";
      var stem = v ? v.past_stem : "";
      var w = document.createElement("span"); w.className = "gor-wrong"; w.textContent = stem + a.wrong;
      var arrow = document.createElement("span"); arrow.className = "gor-arrow"; arrow.textContent = "→";
      var c = document.createElement("span"); c.className = "gor-correct"; c.textContent = a.correct;
      forms.appendChild(w); forms.appendChild(arrow); forms.appendChild(c);
      li.appendChild(forms);
      goReviewListEl.appendChild(li);
    });
    goReviewEl.hidden = false;
  }
  function syncGoStats() {
    if (!goStatsEl || !state) return;
    goStatsEl.innerHTML = "";
    var wrong = state.review.length;
    var correct = state.clears || 0;   // PI-FIX-4: clears = correct drops
    var total = correct + wrong;
    var chips = [];
    if (correct > 0) chips.push({ t: "ВЕРНО: " + correct, cls: "good" });
    if (total > 0) chips.push({ t: "ТОЧНОСТЬ: " + Math.round((correct / total) * 100) + "%", cls: "" });
    if (wrong > 0) chips.push({ t: "ОШИБОК: " + wrong, cls: "bad" });
    if (state.bestStreak > 0) chips.push({ t: "ЛУЧШАЯ СЕРИЯ: " + state.bestStreak, cls: "" });
    chips.forEach(function (ch) {
      var sp = document.createElement("span");
      sp.className = "go-chip" + (ch.cls ? " " + ch.cls : "");
      sp.textContent = ch.t;
      goStatsEl.appendChild(sp);
    });
  }

  function syncReview() {
    if (!reviewListEl) return;
    reviewListEl.innerHTML = "";
    var seen = {};
    state.review.slice(-6).forEach(function (r) {
      if (seen[r.infinitive]) return; seen[r.infinitive] = true;
      var li = document.createElement("span");
      li.style.display = "block";
      li.textContent = "✗ -" + r.wrongEnding + " → " + r.correct;   // PI-FIX-4: match feedback format
      reviewListEl.appendChild(li);
    });
    var rp = document.getElementById("review");
    if (rp) rp.hidden = state.review.length === 0;
  }

  // ---------- event consumption ----------
  var lanePopDirty = false;
  function consumeEvents() {
    var evs = state.events; state.events = [];
    evs.forEach(function (e) {
      if (e.ev === "answerCorrect" || e.ev === "answerWrong" || e.ev === "mistakeCleared" || e.ev === "rowCleared") lanePopDirty = true;
      if (SFX[e.ev]) playSfx(e.ev);
      // MISHIMA-STEAL-2 §C: persist the lifetime memory map after every answer (cheap — 30 verbs)
      if (e.ev === "answerCorrect" || e.ev === "answerWrong") srSave();
      // MISHIMA-STEAL-9: append to the personal answer log (timeline source for the UI)
      if (e.ev === "answerCorrect" && window.PadezhHist) PadezhHist.record(e.verb, true);
      if (e.ev === "answerWrong" && window.PadezhHist) PadezhHist.record(e.verb, false);
      if (e.ev === "answerCorrect" || e.ev === "answerWrong") {
        var d = laneEls[e.lane];
        if (d && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          var cls = e.ev === "answerCorrect" ? "flash" : "shake";
          d.classList.add(cls);
          setTimeout(function () { d.classList.remove(cls); }, 400);
        }
        // MISHIMA-DESIGN: the feedback bar reacts too — green pop / red shake
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          var fbCls = e.ev === "answerCorrect" ? "fbpop" : "fbshake";
          feedbackEl.classList.remove("fbpop", "fbshake");
          void feedbackEl.offsetWidth;   // restart the animation
          feedbackEl.classList.add(fbCls);
        }
      }
      if (e.ev === "answerCorrect" && e.word != null) {
        setFormedWord(e.lane, e.word);
        ttsSpeak(e.word);   // MISHIMA-STEAL-7: the formed word, spoken
      }
      // MISHIMA-APPLE: haptics on mobile — light tick for ✓, double nub for ✗
      if (e.ev === "answerCorrect") haptic(12);
      if (e.ev === "answerWrong") {
        haptic([10, 40, 10]);
        // MISHIMA-STEAL-7: wrong answer speaks the near-miss form that landed
        if (e.ending && state.lanes[e.lane]) {
          var wl = state.lanes[e.lane];
          ttsSpeak(wl.verb.past_stem + e.ending + (wl.target && state.morph.pronouns[wl.target] ? " — " + state.morph.pronouns[wl.target] : ""));
        }
      }
      // MISHIMA-GAMIFY-1 §A: freeze spent — soft single-nub variant, pill pops then dims.
      if (e.ev === "streakFrozen") {
        if (e.froze) {
          haptic([8, 30, 8]);
          if (hud.freeze && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            hud.freeze.classList.remove("frzpop"); void hud.freeze.offsetWidth; hud.freeze.classList.add("frzpop");
          }
        }
      }
      if (e.ev === "freezeRecharged") haptic(12);
      if (e.ev === "gameOver") {
        lanePopClose();   // MISHIMA-STEAL-4: the lane it described may be gone
        finalScoreEl.textContent = "СЧЁТ: " + state.score;
        syncGoStats();
        syncGoReview();
        gameoverEl.hidden = false;
      }
      if (e.ev === "mistakeCleared" && laneEls[e.lane]) {
        laneEls[e.lane].classList.add("flash");
        setTimeout(function () { laneEls[e.lane] && laneEls[e.lane].classList.remove("flash"); }, 400);
      }
      if (e.ev === "rowCleared") {
        (e.lanes || []).forEach(function (li) {
          if (!laneEls[li]) return;
          laneEls[li].classList.add("flash");
          setTimeout(function () { laneEls[li] && laneEls[li].classList.remove("flash"); }, 400);
        });
        // MISHIMA-GAMIFY-1 §C: milestone burst from the top center of the stage.
        spawnBurst(canvas.width / 2, canvas.height * 0.12);
      }
      if (e.ev === "restart" || e.ev === "resume") gameoverEl.hidden = true;
    });
    // MISHIMA-FIX-2 §3: the formed word lives exactly as long as the block that answered —
    // when spawnBlock replaces state.block, the window is over and the card reverts.
    if (formedLane >= 0 && formedBlock && state.block !== formedBlock) clearFormedWord();
    // PI-FIX-2: refresh the popover only when an answer/mistake event landed (not 60fps).
    if (lanePopDirty && !lanePopEl.hidden && lanePopIdx >= 0) { lanePopFor(lanePopIdx); lanePopDirty = false; }
  }

  // ---------- main loop: rAF -> engine.update, fixed timestep inside ----------
  function frame(ts) {
    var dt = lastTs ? Math.min(0.25, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (state.status === "running") E.update(state, null, dt);
    consumeEvents();
    syncLaneCards();
    syncHud();
    syncDiff();   // MISHIMA-STEAL-10
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- controls ----------
  var pauseBtn = document.getElementById("pause-toggle");
  var pauseOverlayEl = document.getElementById("pause-overlay");
  function setPauseLabel(paused) {
    if (!pauseBtn) return;
    // CLEANUP-001 §5: two-bar pause icon while running, play triangle while paused
    pauseBtn.classList.toggle("playing", paused);
    pauseBtn.setAttribute("aria-pressed", String(paused));
    // PI-FIX-5: visible dim overlay so pause cannot be mistaken for a freeze bug.
    if (pauseOverlayEl) pauseOverlayEl.hidden = !paused;
  }
  function doPause() { if (state.status === "running") { E.update(state, { pause: true }, 0); setPauseLabel(true); } }
  function doResume() { if (state.status === "paused") { E.update(state, { resume: true }, 0); setPauseLabel(false); } }
  function doRestart() {
    var bestBefore = state ? state.bestStreak : 0;
    E.update(state, { restart: true }, 0);
    if (state.bestStreak < bestBefore) state.bestStreak = bestBefore;   // MISHIMA-GAMIFY-1 §B: best survives restart
    gameoverEl.hidden = true; setPauseLabel(false); syncReview(); lastFeedbackText = ""; feedbackShownAt = 0;
    if (!lanePopEl.hidden) lanePopClose();   // MISHIMA-STEAL-4
  }

  // keydown = discrete edge input (engine treats one object as one action)
  document.addEventListener("keydown", function (e) {
    if (e.key === " " && state) { E.update(state, { hardDrop: true }, 0); e.preventDefault(); return; } // PI-FIX-5: Space = hard drop
    if ((e.key === "r" || e.key === "R" || e.key === "к" || e.key === "К") && state && introElHidden()) { doRestart(); return; } // PI-FIX-5: R = restart
    var map = { ArrowLeft: { left: true }, ArrowRight: { right: true }, ArrowUp: { rotate: true }, ArrowDown: { softDrop: true } }; // ArrowDown key-repeat = hold fast-drop
    if (map[e.key]) { E.update(state, map[e.key], 0); e.preventDefault(); }
    else if (e.key === "p" || e.key === "P" || e.key === "з") { state.status === "paused" ? doResume() : doPause(); setPauseLabel(state.status === "paused"); }
  });
  function introElHidden() { var el = document.getElementById("intro"); return !el || el.hidden; }

  document.querySelectorAll("#controls button").forEach(function (btn) {
    var act = btn.dataset.act;
    if (act === "drop") {
      // PI-FIX-5: hold ▼ = fast drop (repeat softDrop every 60ms while held).
      var dropTimer = null;
      var stopDrop = function () { if (dropTimer) { clearInterval(dropTimer); dropTimer = null; } };
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        if (!state) return;
        E.update(state, { softDrop: true }, 0);
        stopDrop();
        dropTimer = setInterval(function () { if (state && state.status === "running") E.update(state, { softDrop: true }, 0); }, 60);
      });
      btn.addEventListener("pointerup", stopDrop);
      btn.addEventListener("pointercancel", stopDrop);
      btn.addEventListener("pointerleave", stopDrop);
      return;
    }
    btn.addEventListener("click", function () {
      if (act === "pause") { state.status === "paused" ? doResume() : doPause(); setPauseLabel(state.status === "paused"); return; }
      var inp = { left: { left: true }, right: { right: true }, rotate: { rotate: true } }[act];
      if (inp) E.update(state, inp, 0);
    });
  });
  var pauseResumeBtn = document.getElementById("pause-resume");
  if (pauseResumeBtn) pauseResumeBtn.addEventListener("click", function () { doResume(); setPauseLabel(false); });
  document.getElementById("restart").addEventListener("click", doRestart);

  // auto-pause when tab hidden (ENGINE-001 §3)
  document.addEventListener("visibilitychange", function () { if (document.hidden) { doPause(); setPauseLabel(true); } });

  // canvas touch: tap = rotate, swipe = move lane
  var tapStart = null;
  canvas.addEventListener("pointerdown", function (e) { tapStart = { x: e.clientX }; E.update(state, { rotate: true }, 0); });
  canvas.addEventListener("pointerup", function (e) {
    if (!tapStart) return;
    var dx = e.clientX - tapStart.x;
    // PI-FIX-6: swipe distance moves proportionally, not one lane per gesture
    if (Math.abs(dx) > 40) {
      var steps = Math.max(1, Math.round(Math.abs(dx) / 60)), dir = dx > 0 ? { right: true } : { left: true };
      for (var si = 0; si < steps; si++) E.update(state, dir, 0);
    }
    tapStart = null;
  });

  // ---------- hints: ONE class on the container, no layout logic ----------
  var beginnerBtn = document.getElementById("beginner-toggle");
  var HINTS_KEY = "padezh.hints.v1";
  function hintsLoad() { try { return localStorage.getItem(HINTS_KEY) !== "0"; } catch (e) { return true; } } // default ON, matches UI
  function hintsSave(on) { try { localStorage.setItem(HINTS_KEY, on ? "1" : "0"); } catch (e) {} }
  function setHints(on) {
    hintsSave(on);
    // TUNE §2: learn pause length follows the hints mode; extend a live pause, never shorten mid-read.
    var want = on ? E.LEARN_PAUSE_ON : E.LEARN_PAUSE_OFF;
    if (state) {
      state.learnPauseS = want;
      if (E.learning(state)) {
        var remaining = state.learnUntil - state.time;
        state.learnUntil = state.time + Math.max(remaining, on ? want : 0);
      }
    }
    frameEl.classList.toggle("hints-off", !on);
    beginnerBtn.setAttribute("aria-pressed", String(on));
    beginnerBtn.textContent = on ? "Подсказки: ВКЛ" : "Подсказки: ВЫКЛ";   // PI-FIX-4: Russian + English gloss
  }
  beginnerBtn.addEventListener("click", function () { setHints(frameEl.classList.contains("hints-off")); });
  beginnerBtn.title = "Подсказки: переводы, пауза на чтение, правильные окончания в стопке";

  // MISHIMA-STEAL-5: mode toggle — PURIST (baseline) / CHILL (slower, half near-miss, pile 8).
  // Live switch: E.setMode keeps the same state object; nothing retroactive.
  var modeBtn = document.getElementById("mode-toggle");
  // MISHIMA-STEAL-10 (list #10): difficulty transparency — the panel reads the SAME
  // engine numbers the rules use (speedForMode, modeCfg.nearMiss, modeCfg.pile, level).
  var diffEls = null;
  function syncDiff() {
    if (!diffEls) {
      diffEls = {
        speed: document.getElementById("diff-speed"),
        speedWhy: document.getElementById("diff-speed-why"),
        nm: document.getElementById("diff-nm"),
        nmWhy: document.getElementById("diff-nm-why"),
        pile: document.getElementById("diff-pile"),
        pileWhy: document.getElementById("diff-pile-why"),
        level: document.getElementById("diff-level"),
        levelWhy: document.getElementById("diff-level-why"),
      };
    }
    if (!state || !diffEls.speed) return;
    var mc = E.modeCfg(state);
    var spd = E.speedForMode(state);
    // speed: rows/sec, and how far into the ramp we are
    diffEls.speed.textContent = spd.toFixed(2) + " строк/с";
    var baseSpd = E.speedFor(1);
    var rampPct = Math.min(100, Math.round((spd / baseSpd - 1) * 100));
    diffEls.speedWhy.textContent = "база " + baseSpd.toFixed(1) + (rampPct > 0 ? " + " + rampPct + "% за уровни" : " — старт") + (mc.speed !== 1 ? " × " + mc.speed + " режим" : "");
    // near-miss: chance a spawn is redrawn as a learner-typical wrong form
    diffEls.nm.textContent = Math.round(mc.nearMiss * 100) + "%";
    diffEls.nmWhy.textContent = mc.nearMiss > 0
      ? "шанс, что блок приземлится типичной ошибкой (-ла вместо -ло и т.п.)"
      : "ошибки только случайные";
    // pile ceiling — PI-FIX-2: show the tallest live pile, not a hardcoded 0.
    var maxPile = 0;
    for (var pi = 0; pi < state.lanes.length; pi++) maxPile = Math.max(maxPile, state.lanes[pi].pile.length);
    diffEls.pile.textContent = maxPile + "/" + mc.pile;
    diffEls.pileWhy.textContent = "столько ошибок на одной дорожке = конец игры";
    // level ramp
    diffEls.level.textContent = String(state.level);
    diffEls.levelWhy.textContent = "+0.4 строки/с за каждый уровень (каждые 5 верных)";
  }
  var diffToggleEl = document.getElementById("diff-toggle");
  if (diffToggleEl) {
    diffToggleEl.addEventListener("click", function () {
      var panel = document.getElementById("diff-panel");
      var open = panel.hidden;
      panel.hidden = !open;
      diffToggleEl.setAttribute("aria-expanded", String(open));
      diffToggleEl.textContent = open ? "СЛОЖНОСТЬ ▾" : "СЛОЖНОСТЬ ▸";
    });
  }

  // MISHIMA-MORPH-1: the static cheatsheet pairs follow the level's morphology layer.
  function syncCheatsheet(m) {
    if (!m || !m.keys) return;
    var map = { m: "cs-m", f: "cs-f", n: "cs-n", pl: "cs-pl" };
    m.keys.forEach(function (k) {
      var el = document.getElementById(map[k]);
      if (el && m.pronouns[k]) el.textContent = m.pronouns[k] + " -" + E.morphEnding(m, "", k);
    });
  }
  var MODE_LABELS = { chill: "ЛЕГКО", purist: "СРЕДНЕ", hard: "СЛОЖНО" };
  function applyModeLabel(m) {
    if (!modeBtn) return;
    modeBtn.textContent = "РЕЖИМ: " + (MODE_LABELS[m] || "СРЕДНЕ");
    modeBtn.setAttribute("aria-pressed", String(m === "chill"));
  }
  if (modeBtn) modeBtn.addEventListener("click", function () {
    if (!state) return;
    var order = ["chill", "purist", "hard"];
    var next = order[(order.indexOf(state.mode) + 1) % order.length];
    E.setMode(state, next);
    modeSave(next);
    applyModeLabel(next);
  });

  var soundBtn = document.getElementById("sound-toggle");
  var SOUND_KEY = "padezh.sound.v1";
  function soundLoad() { try { return localStorage.getItem(SOUND_KEY) === "1"; } catch (e) { return false; } }
  function setSound(on) {
    soundOn = on;
    try { localStorage.setItem(SOUND_KEY, on ? "1" : "0"); } catch (e) {}
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.textContent = on ? "🔊" : "🔇";
    if (on) { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); playSfx("rotate"); }
  }
  soundBtn.addEventListener("click", function () { setSound(!soundOn); });

  // MISHIMA-STEAL-7: voice toggle — separate key, gated by 🔊 at speak time.
  var voiceBtn = document.getElementById("voice-toggle");
  if (voiceBtn) {
    voiceBtn.addEventListener("click", function () {
      var on = !voiceOn();
      try { localStorage.setItem(VOICE_KEY, on ? "1" : "0"); } catch (e) {}
      voiceBtnSync();
      if (on) {   // confirm the voice is alive with the current lane target
        ttsSpeak("говорим");
      } else if (window.PadezhTTS) {
        window.PadezhTTS.stop();
      }
    });
    voiceBtnSync();
  }

  var cheatBtn = document.getElementById("cheat-toggle");
  if (cheatBtn) cheatBtn.addEventListener("click", function () {
    var sheet = document.getElementById("cheatsheet");
    var open = cheatBtn.getAttribute("aria-expanded") === "true";
    cheatBtn.setAttribute("aria-expanded", String(!open));
    sheet.hidden = open;
    cheatBtn.textContent = open ? "ШПАРГАЛКА ▸" : "ШПАРГАЛКА ▾";
  });

  // MISHIMA-DESIGN: mobile tips drawer — panel-b is a hidden side column on phones,
  // so tips collapse into a strip; the button expands the full list.
  // MISHIMA-PLAYTEST-FIX: mobile info drawer — panel-a (next ending, review, verb of the
  // day, difficulty panel) is a hidden side column on phones, same treatment as panel-b.
  var infoBtn = document.getElementById("info-toggle");
  // PI-FIX-2: opening a drawer auto-pauses; closing the last drawer resumes.
  var drawerPauseCount = 0, drawerWasRunning = false;
  function drawerOpened() {
    if (drawerPauseCount++ === 0 && state && state.status === "running") { drawerWasRunning = true; doPause(); setPauseLabel(true); }
  }
  function drawerClosed() {
    if (--drawerPauseCount <= 0) { drawerPauseCount = 0; if (drawerWasRunning && state && state.status === "paused") { drawerWasRunning = false; doResume(); setPauseLabel(false); } }
  }
  if (infoBtn) infoBtn.addEventListener("click", function () {
    var panelA = document.getElementById("panel-a");
    var open = panelA.classList.toggle("info-open");
    infoBtn.setAttribute("aria-expanded", String(open));
    infoBtn.textContent = open ? "ИНФО ▾" : "ИНФО ▸";
    if (open) drawerOpened(); else drawerClosed();
  });

  var tipsBtn = document.getElementById("tips-toggle");
  if (tipsBtn) tipsBtn.addEventListener("click", function () {
    var panelB = document.getElementById("panel-b");
    var open = panelB.classList.toggle("tips-open");
    tipsBtn.setAttribute("aria-expanded", String(open));
    tipsBtn.textContent = open ? "СОВЕТЫ ▾" : "СОВЕТЫ ▸";
    if (open) drawerOpened(); else drawerClosed();
    // MISHIMA-DESIGN: mobile has no cheat-toggle (it is hidden), so opening tips
    // also reveals the inline cheat sheet.
    var sheet = document.getElementById("cheatsheet");
    if (sheet) sheet.hidden = !open;
  });

  // PI-FIX-2: one-shot toast (session restore acknowledgement).
  function showToast(text) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = text; el.hidden = false;
    setTimeout(function () { el.hidden = true; }, 2200);
  }
  // PI-FIX-2: right-edge fade only when the HUD scroll row actually overflows.
  function hudFadeSync() {
    var sc = document.getElementById("hud-scroll");
    if (sc) sc.classList.toggle("can-scroll", sc.scrollWidth > sc.clientWidth + 4);
  }
  window.addEventListener("resize", hudFadeSync);
  document.addEventListener("DOMContentLoaded", hudFadeSync);

  // ---------- boot ----------
  // PI-FIX-3: first-run intro — shown once, gated by localStorage padezh.seen.v1.
  var SEEN_KEY = "padezh.seen.v1";
  var introEl = document.getElementById("intro");
  function introSeen() { try { return localStorage.getItem(SEEN_KEY) === "1"; } catch (e) { return false; } }
  function maybeShowIntro() {
    if (!introEl || introSeen() || !state) return;
    introEl.hidden = false;
    if (state.status === "running") { E.update(state, { pause: true }, 0); setPauseLabel(true); }
    var btn = document.getElementById("intro-play");
    if (btn) btn.focus();
  }
  // PI-FIX-5: pause overlay resume (also wired via setPauseLabel above)
  var introPlay = document.getElementById("intro-play");
  if (introPlay) introPlay.addEventListener("click", function () {
    try { localStorage.setItem(SEEN_KEY, "1"); } catch (e) {}
    introEl.hidden = true;
    if (state && state.status === "paused") { E.update(state, { resume: true }, 0); setPauseLabel(false); }
  });

  window.PadezhGame = {
    // PI-FIX-9: read-only state handle for automated verification (tests/probes).
    getState: function () { return state; },
    start: function (levelData) {
      var laneCount = window.matchMedia("(min-width: 900px)").matches ? 5 : 3;
      // MISHIMA-PLAY: a snapshot from the ГЛАГОЛЫ detour wins over a fresh game —
      // the player returns to the same board, not score 0.
      var snap = sessionLoad();
      if (snap) {
        state = sessionRestore(snap, levelData, laneCount, srLoad() || {}, modeLoad() || undefined);
        sessionClear();   // consume: a later reload starts fresh again
      } else {
        state = E.createState({ data: levelData, laneCount: laneCount, memory: srLoad() || {}, mode: modeLoad() || undefined });
      }
      applyModeLabel(state.mode);   // MISHIMA-STEAL-5
      setHints(hintsLoad());         // PI-FIX-2: persisted hints (default ON) — learnPauseS matches the toggle
      setSound(soundLoad());         // PI-FIX-2: persisted sound
      hudFadeSync();
      syncCheatsheet(state.morph);   // MISHIMA-MORPH-1
      // MISHIMA-STEAL-8: verb of the day card in panel-a
      if (window.PadezhVotd) {
        var dk = window.PadezhVotd.todayKey();
        var vv = window.PadezhVotd.pickVerb(levelData.verbs, dk);
        window.PadezhVotd.render(document.getElementById("votd"), { dateKey: dk, verb: vv, morph: state.morph, lang: "ru" });
      }
      gameoverEl.hidden = true;
      // PI-FIX-10 (verification find): restored paused state must show the overlay/icon.
      setPauseLabel(state.status === "paused");
      if (snap) showToast("Вернулись к игре");
      maybeShowIntro();
      if (window.PadezhStory) window.PadezhStory.onGameStart();
      lastTs = 0;
      requestAnimationFrame(frame);   // `frame` is the rAF loop function
    },
    _state: function () { return state; },
    _srClear: srClear,  // debug/undo hatch for manual testing
    _voiceOn: voiceOn,  // MISHIMA-STEAL-7: tests read the toggle
    setDifficulty: function (key) {
      if (!state) return;
      var map = { easy: "chill", medium: "purist", hard: "hard" };
      var m = map[key] || "purist";
      E.setMode(state, m); modeSave(m); applyModeLabel(m);
      if (key === "easy") setHints(true);
      if (key === "hard") setHints(false);
    }
  };
  window.PadezhDataLoader.loadLevel(window.PADEZH_LEVELS[0], function (levelData) {
    window.PadezhGame.start(levelData);
  });
})();
