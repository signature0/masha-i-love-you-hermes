/* BASIC mode — banner hub + 4 one-touch games (canvas, no framework).
   Save: padezh.basic.v1. Stars by mistake caps: 1 complete, 2 <=1 mistake, 3 zero.
   DOM-free core (BasicCore) is headless-testable; browser layer mounts #basic-overlay. */
(function () {
  "use strict";
  var BasicCore = {
    KEY: "padezh.basic.v1",
    freshSave: function () { return { version: 1, stars: {}, best: {}, done: [] }; },
    loadSave: function (store) {
      try {
        var raw = store.getItem(BasicCore.KEY);
        if (!raw) return BasicCore.freshSave();
        var s = JSON.parse(raw);
        if (!s || s.version !== 1 || typeof s.stars !== "object" || typeof s.best !== "object" || !Array.isArray(s.done)) return BasicCore.freshSave();
        return s;
      } catch (e) { return BasicCore.freshSave(); }
    },
    saveSave: function (store, s) {
      try { store.setItem(BasicCore.KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
    },
    starsFor: function (mistakes, total) {
      if (total <= 0) return 0;
      return mistakes === 0 ? 3 : mistakes <= 1 ? 2 : 1;
    },
    record: function (save, id, mistakes, total, score) {
      var st = BasicCore.starsFor(mistakes, total);
      save.stars[id] = Math.max(save.stars[id] || 0, st);
      if (!(id in save.best) || score > save.best[id]) save.best[id] = score;
      if (save.done.indexOf(id) < 0) save.done.push(id);
      return st;
    },
    validateData: function (d) {
      return !!(d && d.id && d.title_ru && d.color && (Array.isArray(d.items) || Array.isArray(d.targets)));
    }
  };
  if (typeof window !== "undefined") window.BasicCore = BasicCore;
  if (typeof document === "undefined") return; // headless: core only

  /* ---------- browser layer ---------- */
  var store = (function () {
    try { window.localStorage.setItem("__t", "1"); window.localStorage.removeItem("__t"); return window.localStorage; }
    catch (e) { var m = {}; return { getItem: function (k) { return m[k] || null; }, setItem: function (k, v) { m[k] = v; } }; }
  })();
  var save = BasicCore.loadSave(store);
  var hubEl = document.getElementById("basic-hub"), gameEl = document.getElementById("basic-game"),
      cv = document.getElementById("basic-canvas"), ctx = cv.getContext("2d"),
      statusEl = document.getElementById("basic-status"), backEl = document.getElementById("basic-back");
  var BANNERS = [
    { id: "b01", title: "Почта букв", en: "Letter Post", color: "#FF4D8D", bg: "art/basic/sample-letters.png" },
    { id: "b02", title: "Считаем кур", en: "Counting the Hens", color: "#FFD93D", bg: "art/basic/sample-farm.png" },
    { id: "b03", title: "Огород папушки", en: "Papushka's Garden", color: "#FF8C42", bg: "art/basic/sample-garden.png" },
    { id: "b04", title: "Двор дедушки", en: "Grandpa's Yard", color: "#66BB6A", bg: "art/basic/sample-farm.png" }
  ];
  var dataCache = {};
  function loadData(id) {
    if (dataCache[id]) return Promise.resolve(dataCache[id]);
    return fetch("data/basic-" + id + ".json").then(function (r) { return r.json(); }).then(function (d) { dataCache[id] = d; return d; });
  }
  function pauseBoard(on) {
    try {
      var st = window.PadezhGame && window.PadezhGame._state && window.PadezhGame._state();
      if (st && window.PadezhEngine) window.PadezhEngine.update(st, on ? { pause: true } : { resume: true }, 0);
    } catch (e) {}
  }
  function renderHub() {
    hubEl.innerHTML = "<h2>BASIC<span class='gloss'>basic mode — stages</span></h2>";
    BANNERS.forEach(function (b) {
      var st = save.stars[b.id] || 0, el = document.createElement("button");
      el.className = "banner"; el.style.background = b.color;
      el.innerHTML = (b.bg ? "<img src='" + b.bg + "' alt='' onerror='this.remove()'>" : "") +
        "<span class='banner-t'><b>" + b.title + "</b><i>" + b.en + "</i></span>" +
        "<span class='banner-stars'>" + "★".repeat(st) + "☆".repeat(3 - st) + "</span>" +
        (st ? "<span class='banner-best'>best " + (save.best[b.id] || 0) + "</span>" : "");
      el.addEventListener("click", function () { startBanner(b.id); });
      hubEl.appendChild(el);
    });
  }
  function openHub() { document.getElementById("basic-overlay").hidden = false; hubEl.hidden = false; gameEl.hidden = true; pauseBoard(true); renderHub(); }
  function closeHub() { document.getElementById("basic-overlay").hidden = true; pauseBoard(false); }
  if (backEl) backEl.addEventListener("click", function () { stopLoop(); hubEl.hidden = false; gameEl.hidden = true; pauseBoard(true); renderHub(); });

  /* ---------- shared game shell ---------- */
  var raf = 0, game = null;
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function fitCanvas() {
    var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (w && (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr))) { cv.width = w * dpr; cv.height = h * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function loop(fn) { stopLoop(); var tick = function () { fitCanvas(); fn(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
  function finish(id, mistakes, total) {
    var st = BasicCore.record(save, id, mistakes, total, total - mistakes);
    BasicCore.saveSave(store, save);
    statusEl.textContent = "СДЕЛАНО ★".repeat(st) + " — " + (3 - st ? "again for more stars" : "perfect");
    game = null;
  }
  function slots(n, items) {
    return items.map(function (it, i) { return { x: (i + 0.5) * cv.clientWidth / n, y: cv.clientHeight - 90, w: cv.clientWidth / n - 16, h: 64, ru: it.ru, done: false }; });
  }
  function drawSlots(arr, accent) {
    arr.forEach(function (s) {
      ctx.fillStyle = s.done ? "#1c1c1c" : accent; ctx.fillRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h);
      ctx.fillStyle = "#fff"; ctx.font = "700 20px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(s.ru, s.x, s.y);
    });
  }
  function startBanner(id) {
    loadData(id).then(function (d) {
      hubEl.hidden = true; gameEl.hidden = false;
      if (id === "b01") startLetters(d); else if (id === "b02") startFlappy(d);
      else if (id === "b03") startRope(d); else startFallWords(d);
    });
  }
  /* B01 Letter Post: steer letter by pointer, drop into big/small box */
  function startLetters(d) {
    var idx = 0, mistakes = 0, px = 0, letter = null, fall = 0;
    statusEl.textContent = d.title_ru + " — big or small box?";
    cv.onpointermove = function (e) { var r = cv.getBoundingClientRect(); px = e.clientX - r.left; };
    cv.onpointerdown = function (e) {
      if (!letter) return;
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var box = x < cv.clientWidth / 2 ? "big" : "small";
      if (box === d.items[idx].case) idx++;
      else mistakes++;
      if (idx >= d.items.length) finish("b01", mistakes, d.items.length);
      letter = null;
    };
    loop(function () {
      if (idx >= d.items.length) return;
      var W = cv.clientWidth, H = cv.clientHeight;
      ctx.fillStyle = "#111"; ctx.fillRect(0, 0, W, H);
      if (!letter) { letter = d.items[idx]; fall = -40; }
      fall += 2.2;
      var y = fall, x = px || W / 2;
      ctx.fillStyle = "#FF4D8D"; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 26px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(letter.ru, x, y);
      ctx.fillStyle = "#fff"; ctx.fillRect(8, H - 80, W / 2 - 16, 56); ctx.fillRect(W / 2 + 8, H - 80, W / 2 - 16, 56);
      ctx.fillStyle = "#111"; ctx.font = "700 20px Inter, sans-serif"; ctx.fillText("Б", W / 4, H - 52); ctx.fillText("б", W * 3 / 4, H - 52);
      if (y > H - 80) { var autoBox = px < W / 2 ? "big" : "small"; if (autoBox === letter.case) idx++; else mistakes++; if (idx < d.items.length) letter = null; if (idx >= d.items.length) finish("b01", mistakes, d.items.length); }
    });
  }
  /* B02 Flappy numbers: tap to flap, fly through gate with the target number */
  function startFlappy(d) {
    var idx = 0, mistakes = 0, y = 200, vy = 0, gateX = null, gateY = 0;
    statusEl.textContent = d.title_ru + " — fly through the " + d.targets[0] + " gate";
    cv.onpointerdown = function () { vy = -8; };
    loop(function () {
      var W = cv.clientWidth, H = cv.clientHeight;
      ctx.fillStyle = "#141013"; ctx.fillRect(0, 0, W, H);
      vy += 0.45; y += vy;
      if (y > H - 40) { y = H - 40; vy = 0; }
      if (y < 20) y = 20;
      ctx.fillStyle = "#FFD93D"; ctx.beginPath(); ctx.arc(70, y, 18, 0, 7); ctx.fill();
      if (idx < d.targets.length && gateX === null) { gateX = W + 40; gateY = H * 0.35 + Math.random() * H * 0.3; }
      if (gateX !== null) {
        gateX -= 3;
        var gy = gateY, gh = 90, label = d.targets[idx];
        ctx.fillStyle = "#FFD93D"; ctx.fillRect(gateX, 0, 14, gy - gh / 2); ctx.fillRect(gateX, gy + gh / 2, 14, H - gy - gh / 2);
        ctx.fillStyle = "#fff"; ctx.font = "700 22px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText(String(label), gateX + 7, gy);
        if (gateX < 70 && gateX > 56 && Math.abs(y - gy) > gh / 2) { mistakes++; }
        if (gateX < 56) { if (Math.abs(y - gy) <= gh / 2) idx++; else if (idx < d.targets.length) mistakes++; gateX = null; if (idx >= d.targets.length) finish("b02", mistakes, d.targets.length); }
      }
    });
  }
  /* B03 Cut the Rope: verlet rope, tap rope to cut, fruit falls to word slot */
  function startRope(d) {
    var idx = 0, mistakes = 0, rope = [], fruit = null;
    statusEl.textContent = d.title_ru + " — cut the rope, land on the word";
    var cur = null;
    cv.onpointerdown = function (e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (rope.some(function (p) { return Math.hypot(p.x - x, p.y - y) < 16; })) { rope = rope.slice(0, 1); if (fruit) fruit.free = true; }
    };
    loop(function () {
      var W = cv.clientWidth, H = cv.clientHeight;
      ctx.fillStyle = "#1c130c"; ctx.fillRect(0, 0, W, H);
      if (!cur && idx < d.items.length) { cur = d.items[idx]; rope = []; for (var i = 0; i <= 8; i++) rope.push({ x: W / 2, y: 30 + i * 22, vx: 0, vy: 0 }); fruit = { x: W / 2, y: 30 + 8 * 22, free: false, vy: 0 }; }
      if (!cur) return;
      rope.forEach(function (p, i) { if (i) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.vx *= 0.98; p.vy *= 0.98; } });
      for (var s = 0; s < 3; s++) for (var j = 1; j < rope.length; j++) { var a = rope[j - 1], b = rope[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy) || 1; var cx = a.x + dx * 22 / dd, cy = a.y + dy * 22 / dd; b.x += (cx - b.x) * 0.5; b.y += (cy - b.y) * 0.5; }
      ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 3; ctx.beginPath(); rope.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
      var slotsArr = cur.foils ? [cur.ru].concat(cur.foils) : [cur.ru];
      slotsArr.sort(function () { return Math.random() - 0.5; });
      if (!cur._slots) cur._slots = slots(slotsArr.length, slotsArr.map(function (r) { return { ru: r }; }));
      drawSlots(cur._slots, "#FF8C42");
      if (fruit && fruit.free) {
        fruit.vy += 0.5; fruit.y += fruit.vy;
        var hit = cur._slots.find(function (s) { return Math.abs(fruit.y - s.y) < 34 && Math.abs(fruit.x - s.x) < s.w / 2; });
        if (hit) { if (hit.ru === cur.ru) idx++; else mistakes++; cur = null; fruit = null; if (idx >= d.items.length) finish("b03", mistakes, d.items.length); }
        if (fruit && fruit.y > H + 20) { mistakes++; cur = null; fruit = null; if (idx >= d.items.length) finish("b03", mistakes, d.items.length); }
      } else if (fruit) {
        ctx.font = "34px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(cur.icon || "🍎", fruit.x, fruit.y);
      }
    });
  }
  /* B04 Farm: animals fall, land on word slots */
  function startFallWords(d) {
    var idx = 0, mistakes = 0, item = null, y = 0;
    statusEl.textContent = d.title_ru + " — land on the word";
    var curSlots = null;
    loop(function () {
      var W = cv.clientWidth, H = cv.clientHeight;
      ctx.fillStyle = "#12240f"; ctx.fillRect(0, 0, W, H);
      if (!item && idx < d.items.length) {
        var it = d.items[idx];
        var optsArr = [it.ru].concat(it.foils || []); optsArr.sort(function () { return Math.random() - 0.5; });
        curSlots = slots(optsArr.length, optsArr.map(function (r) { return { ru: r }; }));
        item = it; y = -40;
      }
      if (!item) return;
      y += 2.4;
      var px = W / 2 + Math.sin(y / 40) * 60;
      ctx.font = "38px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(item.icon || "🐔", px, y);
      if (curSlots) drawSlots(curSlots, "#66BB6A");
      if (y > H - 90) {
        var hit = curSlots && curSlots.find(function (s) { return Math.abs(px - s.x) < s.w / 2; });
        if (hit && hit.ru === item.ru) idx++; else mistakes++;
        item = null;
        if (idx >= d.items.length) finish("b04", mistakes, d.items.length);
      }
    });
  }
  document.getElementById("basic-toggle").addEventListener("click", openHub);
  window.PadezhBasic = { openHub: openHub, core: BasicCore };
})();
