/* Story layer (Hermes lane build) — pure core + DOM overlay.
 * Core (PadezhStoryCore) is DOM-free and headless-testable.
 * Browser layer mounts on #story-overlay, pauses the game via E.update,
 * and writes story progress to padezh.story.v1 (separate from padezh.sr.v1). */
(function (global) {
  "use strict";

  var SAVE_KEY = "padezh.story.v1";
  var SPEAKERS = { masha: "МАША", mazen: "МАЗЕН", father: "ОТЕЦ", narration: "" };
  var DIFFICULTY = {
    easy:   { mode: "chill",  hints: true,  label: "ЛЕГКО" },
    medium: { mode: "purist", hints: true,  label: "СРЕДНЕ" },
    hard:   { mode: "hard",   hints: false, label: "СЛОЖНО" }
  };

  function validateScenes(data) {
    if (!data || !Array.isArray(data.scenes) || !data.scenes.length) throw new Error("scenes missing");
    data.scenes.forEach(function (sc) {
      if (!sc.id || !Array.isArray(sc.beats) || !sc.beats.length) throw new Error("bad scene: " + sc.id);
      sc.beats.forEach(function (b) {
        if (!SPEAKERS[b.who] && b.who !== "narration") throw new Error("unknown speaker: " + b.who);
        if (!b.ru || !b.en) throw new Error("beat missing ru/en in " + sc.id);
      });
    });
    return true;
  }

  function difficultyFor(key) {
    var d = DIFFICULTY[key];
    if (!d) throw new Error("unknown difficulty: " + key);
    return d;
  }

  function freshSave() { return { version: 1, act: 1, seen_prologue: false, difficulty: "medium", endings: [] }; }

  function loadSave(store) {
    try {
      var raw = store.getItem(SAVE_KEY);
      if (!raw) return freshSave();
      var s = JSON.parse(raw);
      if (!s || s.version !== 1 || typeof s.seen_prologue !== "boolean" || !DIFFICULTY[s.difficulty]) return freshSave();
      return s;
    } catch (e) { return freshSave(); }
  }

  function saveSave(store, s) {
    s.version = 1;
    try { store.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }

  global.PadezhStoryCore = {
    SAVE_KEY: SAVE_KEY, SPEAKERS: SPEAKERS, DIFFICULTY: DIFFICULTY,
    validateScenes: validateScenes, difficultyFor: difficultyFor,
    freshSave: freshSave, loadSave: loadSave, saveSave: saveSave
  };

  if (typeof document === "undefined") return;

  var C = global.PadezhStoryCore;
  var overlay, beatsEl, whoEl, ruEl, enEl, nextBtn, diffEl, sceneIdx = 0, beatIdx = 0, data = null;

  function localStore() { return window.localStorage; }

  function showBeat() {
    var sc = data.scenes[sceneIdx], b = sc.beats[beatIdx];
    var bg = document.getElementById("story-bg"), bust = document.getElementById("story-bust");
    if (bg && sc.bg) { bg.hidden = false; bg.src = sc.bg; }
    if (bust) {
      var bustFile = { masha: "art/masha-bust.png", mazen: "art/mazen-bust.png", father: "art/father-bust.png" }[b.who];
      if (bustFile) { bust.hidden = false; bust.src = bustFile; } else bust.hidden = true;
    }
    whoEl.textContent = C.SPEAKERS[b.who] || "";
    ruEl.textContent = b.ru || "";
    enEl.textContent = b.en || "";
    nextBtn.textContent = beatIdx === sc.beats.length - 1
      ? (sceneIdx === data.scenes.length - 1 ? "ВЫБРАТЬ СЛОЖНОСТЬ ▸" : "ДАЛЕЕ ▸")
      : "ПРОДОЛЖИТЬ ▸";
  }

  function showDifficulty() {
    beatsEl.hidden = true; diffEl.hidden = false;
    var rows = "";
    Object.keys(C.DIFFICULTY).forEach(function (k) {
      var d = C.DIFFICULTY[k];
      rows += '<button type="button" class="diff-btn" data-diff="' + k + '">' + d.label + '</button>';
    });
    diffEl.innerHTML = rows;
    Array.prototype.forEach.call(diffEl.querySelectorAll(".diff-btn"), function (btn) {
      btn.addEventListener("click", function () { chooseDifficulty(btn.getAttribute("data-diff")); });
    });
  }

  function chooseDifficulty(key) {
    var d = C.difficultyFor(key);
    var s = C.loadSave(localStore());
    s.difficulty = key; s.seen_prologue = true;
    C.saveSave(localStore(), s);
    overlay.hidden = true;
    resumeGame();
    if (window.PadezhGame && window.PadezhGame.setDifficulty) window.PadezhGame.setDifficulty(key);
  }

  function resumeGame() {
    var st = window.PadezhGame && window.PadezhGame._state && window.PadezhGame._state();
    if (st && st.status === "paused") window.PadezhEngine.update(st, { resume: true }, 0);
  }

  function startStory(replay) {
    if (!data) return;
    var intro = document.getElementById("intro");
    if (intro) intro.hidden = true;
    sceneIdx = 0; beatIdx = 0;
    beatsEl.hidden = false; diffEl.hidden = true;
    overlay.hidden = false;
    var st = window.PadezhGame && window.PadezhGame._state && window.PadezhGame._state();
    if (st && st.status === "running") window.PadezhEngine.update(st, { pause: true }, 0);
    showBeat();
  }

  global.PadezhStory = {
    onGameStart: function () {
      fetch("scenes/story-act1.json").then(function (r) { return r.json(); })
        .then(function (d) {
          C.validateScenes(d); data = d;
          if (!C.loadSave(localStore()).seen_prologue) startStory(false);
        }).catch(function () { /* story optional: game works without it */ });
    },
    replay: function () { startStory(true); }
  };

  function mount() {
    overlay = document.getElementById("story-overlay");
    if (!overlay) return;
    beatsEl = document.getElementById("story-beats");
    diffEl = document.getElementById("story-diff");
    whoEl = document.getElementById("story-who");
    ruEl = document.getElementById("story-ru");
    enEl = document.getElementById("story-en");
    nextBtn = document.getElementById("story-next");
    nextBtn.addEventListener("click", function () {
      var sc = data.scenes[sceneIdx];
      if (beatIdx < sc.beats.length - 1) { beatIdx++; showBeat(); }
      else if (sceneIdx < data.scenes.length - 1) { sceneIdx++; beatIdx = 0; showBeat(); }
      else { showDifficulty(); }
    });
    var replayBtn = document.getElementById("story-replay");
    if (replayBtn) replayBtn.addEventListener("click", function () { global.PadezhStory.replay(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
