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
        if (errors.length) console.warn("Data validation warnings:", errors);
        cb(data);
      });
  }

  window.PadezhDataLoader = { loadLevel: loadLevel, validate: validate };
})();
