(function () {
  var ENDINGS = { m: "л", f: "ла", n: "ло", pl: "ли" };

  function validate(data) {
    var seen = {}, errors = [];
    (data.verbs || []).forEach(function (v) {
      if (v.tag !== "regular") { errors.push(v.infinitive + ": missing regular tag"); return; }
      if (!v.past_stem) { errors.push(v.infinitive + ": empty past_stem"); return; }
      if (seen[v.past_stem]) { errors.push(v.infinitive + ": duplicate stem"); return; }
      seen[v.past_stem] = true;
      Object.keys(ENDINGS).forEach(function (k) {
        if (v.forms[k] !== v.past_stem + ENDINGS[k]) {
          errors.push(v.infinitive + ": form[" + k + "] mismatch");
        }
      });
    });
    return errors;
  }

  function loadLevel(level, cb) {
    fetch(level.data_file)
      .then(function (r) {
        if (!r.ok) throw new Error("fetch failed");
        return r.json();
      })
      .catch(function () {
        return window.PADEZH_FALLBACK; // file:// fallback
      })
      .then(function (data) {
        var errors = validate(data);
        if (errors.length) {
          // PI-FIX-7: refuse to boot on bad data instead of playing silently.
          console.error("Data validation failed — refusing to boot:", errors);
          var banner = document.createElement("div");
          banner.id = "data-error";
          banner.setAttribute("role", "alert");
          banner.textContent = "Ошибка данных уровня — игра не запущена.";
          banner.style.cssText = "position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99;background:#C1121F;color:#fdf6ea;padding:12px 20px;border-radius:10px;font-weight:700;";
          document.body.appendChild(banner);
          return;
        }
        cb(data);
      });
  }

  window.PadezhDataLoader = { loadLevel: loadLevel, validate: validate };
})();
