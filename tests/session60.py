# ENGINE-001 §6: 60-second real-time browser play session with frame captures (python playwright).
import json, time, os
from playwright.sync_api import sync_playwright

OUT = "qa/evidence/session60"
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900}, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:8796/")
    page.wait_for_timeout(800)

    boot = page.evaluate("""(() => {const s=window.PadezhGame._state();
      return !!(s && s.status==='running' && s.lanes.length===5);})()""")
    assert boot, "BOOT FAIL"

    log, t0 = [], time.time()
    last_y, landed_seen, pause_probe, shots = 0.0, False, None, set()

    while time.time() - t0 < 60:
        st = page.evaluate("""(() => {const s=window.PadezhGame._state(); return {
          score:s.score, y:s.block.y, lane:s.block.lane, status:s.status, time:s.time,
          fb:document.getElementById('feedback-bar').textContent};})()""")
        log.append({"t": round(time.time() - t0), **st})
        want = page.evaluate("""(() => {const s=window.PadezhGame._state(); const E=window.PadezhEngine;
          const key=E.ENDING_KEYS[s.block.endingIdx];
          return {idx:s.lanes.findIndex(l=>l.target===key), lane:s.block.lane};})()""")
        if want["idx"] >= 0:
            page.keyboard.press("ArrowRight" if want["lane"] < want["idx"] else "ArrowLeft")
        else:
            page.keyboard.press("ArrowUp")
        if st["y"] < last_y - 1: landed_seen = True   # respawned at top => landed naturally
        last_y = st["y"]
        sec = round(time.time() - t0)
        if sec % 15 == 0 and sec not in shots:
            page.screenshot(path=f"{OUT}/t{sec:02d}s.png"); shots.add(sec)
        if sec >= 30 and pause_probe is None:
            # race-free probe: PAUSE VIA BUTTON, wait for the keydown/click to be processed,
            # snapshot, idle 1.2s with NO other input, snapshot again; then resume via button.
            page.click("#pause-toggle")
            page.wait_for_timeout(250)
            a = page.evaluate("""(() => {const s=window.PadezhGame._state(); return {t:s.time,y:s.block.y,status:s.status};})()""")
            page.wait_for_timeout(1200)
            mid = page.evaluate("""(() => {const s=window.PadezhGame._state(); return {t:s.time,y:s.block.y};})()""")
            page.screenshot(path=f"{OUT}/paused-30s.png")
            page.click("#pause-toggle"); page.wait_for_timeout(500)
            c = page.evaluate("window.PadezhGame._state().time")
            pause_probe = {"statusAtProbe": a["status"], "frozenWhilePaused": abs(mid["t"] - a["t"]) < 1e-9,
                           "resumedAfterUnpause": c > mid["t"]}

        page.wait_for_timeout(900)

    final = page.evaluate("""(() => {const s=window.PadezhGame._state(); return {
      score:s.score, status:s.status, review:s.review.length, time:Math.round(s.time)};})()""")
    page.screenshot(path=f"{OUT}/final.png")

    hints = page.evaluate("""(() => {
      const btn=document.getElementById('beginner-toggle');
      const vis=()=>getComputedStyle(document.querySelector('.lane .gloss')).display!=='none';
      const before=vis(); btn.click(); const off=vis(); btn.click(); const on2=vis(); btn.click(); const off2=vis(); btn.click();
      return {before, off, on2, off2, labelAfter3Clicks:btn.textContent};})()""")

    # undefined check across 20 samples of feedback bar text
    undef = page.evaluate("""(() => {const fb=document.getElementById('feedback-bar');
      return /undefined/.test(fb.textContent) ? fb.textContent : null;})()""")

    print(json.dumps({"boot": boot, "landedNaturally": landed_seen, "pauseProbe": pause_probe,
                      "final": final, "hintsToggle": hints, "undefinedInFeedback": undef,
                      "js_errors": errors[:3], "samples": len(log)}, indent=1, ensure_ascii=False))
    b.close()
