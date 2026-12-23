// MISHIMA-STEAL-8 (list #8): verb of the day.
// One verb per UTC day, deterministic (hash of date + verb count), shown as a card
// on both pages. The retention hook between sessions: you see it, you hear it,
// and the game's spaced repetition brings your weak verbs back anyway.
(function () {
  var STATS_KEY = "padezh.votd.v1";   // { "2026-12-23": {inf, seen, speaks, days} }
  var MAX_DAYS = 400;

  function todayKey() {
    return new Date().toISOString().slice(0, 10);   // UTC date
  }
  function dayNum(d) {
    // days since epoch for the UTC date
    return Math.floor(Date.parse(d + "T00:00:00Z") / 86400000);
  }
  function pickVerb(verbs, dateKey) {
    if (!verbs || !verbs.length) return null;
    var h = dayNum(dateKey) * 2654435761;
    h = (h ^ (h >>> 16)) >>> 0;
    return verbs[h % verbs.length];
  }

  function statsLoad() {
    try { return JSON.parse(localStorage.getItem(STATS_KEY)) || {}; } catch (e) { return {}; }
  }
  function statsSave(s) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ }
  }
  function bump(dateKey, inf, field) {
    var s = statsLoad();
    var row = s[dateKey] || (s[dateKey] = { inf: inf, seen: 0, speaks: 0, days: 0 });
    row.inf = inf;
    row[field] = (row[field] || 0) + 1;
    if (field === "days") row.days = 1;   // one flag per date, not a counter
    // bound the history
    var keys = Object.keys(s).sort();
    while (keys.length > MAX_DAYS) { delete s[keys.shift()]; }
    statsSave(s);
  }
  function history() {
    var s = statsLoad();
    var keys = Object.keys(s).sort().reverse();
    var days = 0, seen = 0, speaks = 0, last7 = [];
    var weekAgo = dayNum(todayKey()) - 6;
    for (var i = 0; i < keys.length; i++) {
      var r = s[keys[i]];
      days++;
      seen += r.seen || 0;
      speaks += r.speaks || 0;
      if (dayNum(keys[i]) >= weekAgo) last7.push(r.inf);
    }
    // PI-FIX-4: REAL consecutive streak — walk backwards from today, stop at the first gap.
    // (Previously `days` = total distinct days ever, mislabelled "подряд".)
    var streak = 0, d = dayNum(todayKey());
    while (s[new Date(d * 86400000).toISOString().slice(0, 10)]) { streak++; d--; }
    return { days: days, seen: seen, speaks: speaks, last7: last7, streak: streak };
  }
  function dayWord(n) {   // день / дня / дней
    var m10 = n % 10, m100 = n % 100;
    return (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) ? "дня" : "дней";
  }

  function speak(text) {
    if (window.PadezhTTS) window.PadezhTTS.speak(text);
  }

  // Render into a container. opts: { dateKey, verb, morph, lang }
  // lang "ru" (game page) or "en" (verbs page) picks which gloss line leads.
  function render(container, opts) {
    if (!container) return null;
    var v = opts.verb;
    if (!v) { container.hidden = true; return null; }
    var m = opts.morph;
    var pron = m && m.pronouns ? m.pronouns : { m: "он", f: "она", n: "оно", pl: "они" };
    var endOf = function (k) {
      return m && window.PadezhEngine ? window.PadezhEngine.morphEnding(m, v.past_stem, k)
        : { m: "л", f: "ла", n: "ло", pl: "ли" }[k];
    };

    container.innerHTML = "";
    container.hidden = false;

    var title = document.createElement("p");
    title.className = "votd-title";
    title.innerHTML = 'ГЛАГОЛ ДНЯ <span class="gloss">verb of the day</span>';
    container.appendChild(title);

    var head = document.createElement("div");
    head.className = "votd-head";
    var inf = document.createElement("span");
    inf.className = "votd-inf";
    inf.textContent = v.infinitive;
    head.appendChild(inf);
    var mean = document.createElement("span");
    mean.className = "votd-mean";
    mean.textContent = v.meaning_en || "";
    head.appendChild(mean);
    var snd = document.createElement("button");
    snd.type = "button";
    snd.className = "votd-speak";
    snd.textContent = "🔊";
    snd.title = "прослушать инфинитив";
    snd.addEventListener("click", function () {
      speak(v.infinitive);
      bump(opts.dateKey, v.infinitive, "speaks");
    });
    head.appendChild(snd);
    container.appendChild(head);

    // PI-FIX-4: show BOTH languages on both pages, Russian first (was page-dependent).
    if (v.why_ru) {
      var why = document.createElement("p");
      why.className = "votd-why"; why.textContent = v.why_ru; container.appendChild(why);
    }
    if (v.why_en && v.why_en !== v.why_ru) {
      var whyEn = document.createElement("p");
      whyEn.className = "votd-why votd-why-en"; whyEn.textContent = v.why_en; container.appendChild(whyEn);
    }

    var forms = document.createElement("div");
    forms.className = "votd-forms";
    ["m", "f", "n", "pl"].forEach(function (k) {
      var cell = document.createElement("button");
      cell.type = "button";
      cell.className = "votd-form";
      cell.title = "прослушать: " + pron[k] + " " + v.past_stem + endOf(k);
      cell.innerHTML = '<span class="votd-pron">' + pron[k] + '</span> ' +
        '<span class="votd-stem">' + v.past_stem + '</span><b>-' + endOf(k) + '</b>';
      cell.addEventListener("click", function () {
        speak(pron[k] + " " + v.past_stem + endOf(k));
        bump(opts.dateKey, v.infinitive, "speaks");
      });
      forms.appendChild(cell);
    });
    container.appendChild(forms);

    bump(opts.dateKey, v.infinitive, "days");   // mark today as rendered
    var hist = history();
    if (hist.streak > 1) {
      var foot = document.createElement("p");
      foot.className = "votd-hist";
      foot.textContent = "уже " + hist.streak + " " + dayWord(hist.streak) + " подряд · прослушиваний: " + hist.speaks;
      container.appendChild(foot);
    }
    return { verb: v, dateKey: opts.dateKey };
  }

  window.PadezhVotd = {
    todayKey: todayKey,
    pickVerb: pickVerb,
    render: render,
    history: history,
    bump: bump,
    STATS_KEY: STATS_KEY,
  };
})();
