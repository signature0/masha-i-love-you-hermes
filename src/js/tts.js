// MISHIMA-STEAL-7 (list #7): Piper TTS audio on every form.
// One speak(text) primitive: server synth (127.0.0.1:8128) when reachable,
// browser SpeechSynthesis otherwise. File-backed cache first, then fetch.
// Exposed as window.PadezhTTS for game.js / verbs.js.
(function () {
  // MISHIMA-PLAY: follow the page's host so the TTS server is reachable from any
  // device (LAN IP, Tailscale IP, localhost). Port stays 8128.
  var TTS_HOST = (window.location.protocol + "//" + window.location.hostname + ":8128");
  var CACHE_PREFIX = "padezh.tts.";       // localStorage holds base64 WAVs
  var CACHE_MAX = 400;                    // entries before eviction (oldest key first)
  var CACHE_BUDGET_BYTES = 12 * 1024 * 1024;
  var serverUp = null;                    // null unknown, true/false after probe
  var inflight = {};                      // text -> Promise<Blob|null>
  var audioEl = null;
  var current = null;                     // {text, src, el}
  var speech = window.speechSynthesis || null;
  var voiceRu = null;

  function b64encode(buf) {
    var bytes = new Uint8Array(buf), s = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }
  function b64decode(b64) {
    var s = atob(b64), bytes = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    return bytes.buffer;
  }

  function cacheKeys() {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf(CACHE_PREFIX) === 0) keys.push(k);
    }
    return keys;
  }
  function cacheSize() {
    var total = 0, keys = cacheKeys();
    for (var i = 0; i < keys.length; i++) total += (localStorage.getItem(keys[i]) || "").length;
    return total;
  }
  function cacheEvict() {
    // crude LRU-by-insertion: localStorage key order is insertion order
    var keys = cacheKeys();
    while (keys.length > CACHE_MAX || cacheSize() > CACHE_BUDGET_BYTES) {
      var victim = keys.shift();
      if (!victim) break;
      localStorage.removeItem(victim);
    }
  }
  function cacheGet(text) {
    try { return localStorage.getItem(CACHE_PREFIX + text); } catch (e) { return null; }
  }
  function cacheSet(text, b64) {
    try {
      localStorage.setItem(CACHE_PREFIX + text, b64);
      cacheEvict();
    } catch (e) { /* quota — drop everything and move on */ 
      try { cacheKeys().forEach(function (k) { localStorage.removeItem(k); }); } catch (e2) {}
    }
  }

  var lastProbeAt = 0;
  function probeServer() {
    if (serverUp === true) return Promise.resolve(true);
    // PI-FIX-2: never cache a negative probe forever — re-probe after a cooldown
    // so a TTS server started after first load can still take over.
    if (serverUp === false && Date.now() - lastProbeAt < 5000) return Promise.resolve(false);
    lastProbeAt = Date.now();
    return fetch(TTS_HOST + "/health", { method: "GET" })
      .then(function (r) { serverUp = r.ok; })
      .catch(function () { serverUp = false; })
      .then(function () { return serverUp; });
  }

  function synthServer(text) {
    return fetch(TTS_HOST + "/audio?text=" + encodeURIComponent(text))
      .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
      .catch(function () { return null; });
  }

  function pickRuVoice() {
    if (!speech) return null;
    var vs = speech.getVoices() || [];
    for (var i = 0; i < vs.length; i++) {
      if (/^ru/i.test(vs[i].lang)) return vs[i];
    }
    return null;
  }
  function speakSpeech(text) {
    if (!speech) return;
    try {
      speech.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ru-RU";
      if (!voiceRu) voiceRu = pickRuVoice();
      if (voiceRu) u.voice = voiceRu;
      u.rate = 0.95;
      speech.speak(u);
    } catch (e) { /* no speech — silent */ }
  }

  function getAudioEl() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = "auto";
    }
    return audioEl;
  }

  // Resolve text -> Blob (server synth or cache), or null.
  function resolve(text) {
    if (inflight[text]) return inflight[text];
    var cached = cacheGet(text);
    var p;
    if (cached) {
      p = Promise.resolve(new Blob([b64decode(cached)], { type: "audio/wav" }));
    } else {
      p = probeServer().then(function (up) {
        if (!up) return null;
        return synthServer(text).then(function (buf) {
          if (!buf) return null;
          cacheSet(text, b64encode(buf));
          return new Blob([buf], { type: "audio/wav" });
        });
      });
    }
    inflight[text] = p;
    // PI-FIX-2: evict completed promises so the map cannot grow unbounded.
    p.then(function () { if (inflight[text] === p) delete inflight[text]; }, function () { if (inflight[text] === p) delete inflight[text]; });
    return p;
  }

  // MISHIMA-STEAL-7: speak(text) — WAV when we have one, SpeechSynthesis fallback.
  function speak(text) {
    if (!text) return;
    var el = getAudioEl();
    el.pause();
    current = { text: text, el: el };
    resolve(text).then(function (blob) {
      if (current && current.text !== text) return;   // superseded
      if (blob) {
        el.src = URL.createObjectURL(blob);
        el.play().catch(function () { /* autoplay blocked — user gesture usually precedes */ });
      } else {
        serverUp = false;
        speakSpeech(text);
      }
    });
  }

  function stop() {
    if (current) { try { current.el.pause(); } catch (e) {} }
    if (speech) try { speech.cancel(); } catch (e) {}
    current = null;
  }

  function clearCache() {
    cacheKeys().forEach(function (k) { localStorage.removeItem(k); });
  }

  window.PadezhTTS = {
    speak: speak,
    stop: stop,
    clearCache: clearCache,
    // tests / diagnostics
    resolve: resolve,
    cacheSize: cacheSize,
    cacheKeys: cacheKeys,
    TTS_HOST: TTS_HOST,
  };
})();
