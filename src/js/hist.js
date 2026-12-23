// MISHIMA-STEAL-9 (list #9): personal history per verb.
// Append-only answer log in localStorage + read helpers for the UI.
// The log is the timeline source; the memory map (STEAL-2) stays the engine's
// weighting input. Log is bounded: 300 answers, trimmed oldest-first.
(function () {
  var LOG_KEY = "padezh.log.v1";
  var LOG_MAX = 300;

  function load() {
    try {
      var raw = localStorage.getItem(LOG_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function save(arr) {
    try { localStorage.setItem(LOG_KEY, JSON.stringify(arr)); } catch (e) { /* quota/private */ }
  }
  function record(inf, ok, ts) {
    var arr = load();
    arr.push({ i: inf, o: ok ? 1 : 0, t: ts || Date.now() });
    if (arr.length > LOG_MAX) arr = arr.slice(arr.length - LOG_MAX);
    save(arr);
  }
  function clear() {
    try { localStorage.removeItem(LOG_KEY); } catch (e) {}
  }

  // Per-verb summary: { wrong, correct, first, last, lastWrong, lastCorrect, streakOk }
  function summary(inf, arr) {
    arr = arr || load();
    var s = { wrong: 0, correct: 0, first: 0, last: 0, lastWrong: 0, lastCorrect: 0, streakOk: 0 };
    var run = 0;
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (e.i !== inf) continue;
      if (!s.first) s.first = e.t;
      s.last = e.t;
      if (e.o) { s.correct++; s.lastCorrect = e.t; run = run ? run + 1 : 1; }
      else { s.wrong++; s.lastWrong = e.t; run = 0; }
    }
    s.streakOk = run;
    return s;
  }

  function all(arr) {
    arr = arr || load();
    var out = {};
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (!out[e.i]) out[e.i] = { wrong: 0, correct: 0 };
      if (e.o) out[e.i].correct++; else out[e.i].wrong++;
    }
    return out;
  }

  function fmtDate(ts) {
    if (!ts) return "—";
    var d = new Date(ts);
    var now = new Date();
    var sameDay = d.toDateString() === now.toDateString();
    if (sameDay) {
      return "сегодня " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    }
    var days = Math.floor((now - d) / 86400000);
    if (days === 1) return "вчера";
    if (days < 7) return days + " дн. назад";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  }

  // Recent events for one verb ( newest first ), max n
  function recent(inf, n) {
    var arr = load();
    var out = [];
    for (var i = arr.length - 1; i >= 0 && out.length < (n || 6); i--) {
      if (arr[i].i === inf) out.push(arr[i]);
    }
    return out;
  }

  window.PadezhHist = {
    record: record,
    load: load,
    summary: summary,
    all: all,
    recent: recent,
    fmtDate: fmtDate,
    clear: clear,
    LOG_KEY: LOG_KEY,
    LOG_MAX: LOG_MAX,
  };
})();
