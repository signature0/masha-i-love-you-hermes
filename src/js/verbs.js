// MISHIMA-FIX-3 §5: the verb reference page (verbs.html) — same loader + embedded
// fallback as the game, so file:// works without a server too.
(function () {
  var PRON = { m: "он", f: "она", n: "оно", pl: "они" };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function row(v, rank, why) {
    var tr = el("tr");
    var td = el("td", "v-num"); td.textContent = String(rank);
    var tdInf = el("td", "v-inf");
    tdInf.appendChild(el("span", "v-rus", v.infinitive));
    if (v.why_ru) tdInf.appendChild(el("span", "v-why-ru", v.why_ru));
    var tdEn = el("td", "v-en"); tdEn.textContent = v.meaning_en;
    var tdForms = el("td", "v-forms");
    var pairs = [["m", "-л"], ["f", "-ла"], ["n", "-ло"], ["pl", "-ли"]];
    for (var i = 0; i < pairs.length; i++) {
      var k = pairs[i][0], suf = pairs[i][1];
      var cell = el("span", "v-form");
      cell.appendChild(el("span", "v-pron", PRON[k]));
      var stem = el("span", "v-stem", v.past_stem);
      var end = el("span", "v-end", suf);
      cell.appendChild(stem); cell.appendChild(end);
      tdForms.appendChild(cell);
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
    tbody.textContent = "";
    for (var i = 0; i < verbs.length; i++) {
      tbody.appendChild(row(verbs[i], i + 1, verbs[i].why_en || ""));
    }
    if (note) note.textContent = verbs.length + " verbs · all regular past tense · stress shown in game";
  }

  document.addEventListener("DOMContentLoaded", function () {
    window.PadezhDataLoader.loadLevel(window.PADEZH_LEVELS[0], function (data) {
      render(data);
    });
  });
})();