// MISHIMA-FIX-3 §5: the verb reference page (verbs.html) — same loader + embedded
// fallback as the game, so file:// works without a server too.
(function () {
  var PRON = { m: "он", f: "она", n: "оно", pl: "они" };
  // MISHIMA-MORPH-1: paradigm endings come from the level's morphology layer when present,
  // falling back to the hardcoded past-tense table. The engine exports the resolver.
  function morphOf(data) {
    var E = window.PadezhEngine;
    if (E && data && data.morph) return E.morph({ data: data });
    return { keys: ["m", "f", "n", "pl"], endingsByFamily: null };
  }
  function endingFor(m, v, key) {
    if (m.endingsByFamily) {
      var E2 = window.PadezhEngine;
      if (E2) return E2.morphEnding(m, v.past_stem, key);
    }
    var FALL = { m: "л", f: "ла", n: "ло", pl: "ли" };   // dashless: callers add the dash
    return FALL[key];
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function row(v, rank, why, morph) {
    var tr = el("tr");
    var td = el("td", "v-num"); td.textContent = String(rank);
    var tdInf = el("td", "v-inf");
    tdInf.appendChild(el("span", "v-rus", v.infinitive));
    if (v.why_ru) tdInf.appendChild(el("span", "v-why-ru", v.why_ru));
    var tdEn = el("td", "v-en"); tdEn.textContent = v.meaning_en;
    var tdForms = el("td", "v-forms");
    var pairs = morph.keys.map(function (k) { return [k, endingFor(morph, v, k)]; });   // MISHIMA-MORPH-1
    for (var i = 0; i < pairs.length; i++) {
      var k = pairs[i][0], suf = pairs[i][1];
      var cell = el("span", "v-form");
      cell.appendChild(el("span", "v-pron", PRON[k]));
      var stem = el("span", "v-stem", v.past_stem);
      var end = el("span", "v-end", suf);
      cell.appendChild(stem); cell.appendChild(end);
      // MISHIMA-STEAL-7: click a form cell to hear it
      cell.title = "прослушать: " + v.past_stem + "-" + suf;
      cell.addEventListener("click", function (ev) {
        ev.stopPropagation();
        // MISHIMA-STEAL-7: full sentence — "она читала" teaches the whole form, not a fragment
        if (window.PadezhTTS) window.PadezhTTS.speak(PRON[k] + " " + v.past_stem + suf);
      });
      tdForms.appendChild(cell);
    }
    // MISHIMA-STEAL-7: infinitive button — hear the verb itself
    var snd = el("button", "v-speak", "🔊");
    snd.type = "button";
    snd.title = "прослушать инфинитив";
    snd.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (window.PadezhTTS) window.PadezhTTS.speak(v.infinitive);
    });
    tdInf.appendChild(snd);
    // MISHIMA-STEAL-9: personal accuracy badge from the answer log
    if (window.PadezhHist) {
      var hs = PadezhHist.summary(v.infinitive);
      if (hs.wrong + hs.correct > 0) {
        var acc = Math.round((hs.correct / (hs.wrong + hs.correct)) * 100);
        var badge = el("span", "v-acc" + (acc >= 75 ? " good" : acc >= 50 ? " mid" : " bad"));
        badge.textContent = acc + "%";
        badge.title = "✓ " + hs.correct + " / ✗ " + hs.wrong + " · последняя ошибка: " + PadezhHist.fmtDate(hs.lastWrong);
        tdInf.appendChild(badge);
      }
    }
    var tdWhy = el("td", "v-why"); tdWhy.textContent = why;
    tr.appendChild(td); tr.appendChild(tdInf); tr.appendChild(tdEn);
    tr.appendChild(tdForms); tr.appendChild(tdWhy);
    return tr;
  }

  window.PadezhVerbs = { render: render };

  function render(data) {
    var tbody = document.getElementById("verb-tbody");
    var note = document.getElementById("verb-count-note");
    if (!tbody) return;
    var verbs = data.verbs || [];
    var morph = morphOf(data);   // MISHIMA-MORPH-1
    tbody.textContent = "";
    for (var i = 0; i < verbs.length; i++) {
      tbody.appendChild(row(verbs[i], i + 1, verbs[i].why_en || "", morph));
    }
    if (note) note.textContent = verbs.length + " verbs · all regular past tense · stress shown in game";
    // MISHIMA-STEAL-8: verb of the day card above the table
    if (window.PadezhVotd) {
      var dk = window.PadezhVotd.todayKey();
      var vv = window.PadezhVotd.pickVerb(verbs, dk);
      window.PadezhVotd.render(document.getElementById("votd"), { dateKey: dk, verb: vv, morph: morph, lang: "en" });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    window.PadezhDataLoader.loadLevel(window.PADEZH_LEVELS[0], function (data) {
      render(data);
    });
  });
})();