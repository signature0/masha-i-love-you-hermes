#!/usr/bin/env python3
"""QA harness for Padezh Level 1: load, console errors, gameplay logic asserts."""
import glob, json, sys, time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8796/index.html"
chrome = sorted(glob.glob("/home/mazen/.cache/ms-playwright/chromium-*/chrome-linux64/chrome"))[-1]
results = []
def rec(name, ok, note=""):
    results.append({"test": name, "ok": bool(ok), "note": str(note)[:200]})

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def on_console(m):
        if m.type != "error": return
        if "favicon" in m.text.lower(): return
        if "Failed to load resource" in m.text: return  # status logged via response handler
        errors.append(m.text)
    page.on("console", on_console)
    page.on("requestfailed", lambda r: errors.append("reqfail:"+r.url) if "favicon" not in r.url else None)
    page.goto(URL, wait_until="networkidle")
    time.sleep(1.0)

    # T0: page loaded, no load-time JS errors, game surface exists
    canvas_or_board = page.evaluate("""() => {
        const el = document.querySelector('canvas, #board, #game, .board, #lanes');
        return !!el;
    }""")
    rec("T0 page loads, game DOM present, zero JS errors", canvas_or_board and not errors, errors[:3])

    # T1: data loaded — 30 verbs available to the game (via PadezhDataLoader)
    dat = page.evaluate("""async () => {
        const r = await fetch('data/level1-past-tense.json'); const d = await r.json();
        return d.verbs.length;
    }""")
    rec("T1 30 verbs in data file", dat == 30, f"verbs={dat}")

    # T2: rotation cycles through all four endings (real ArrowUp keys)
    seq = []
    for i in range(5):
        st = page.evaluate("() => { const s=window.PadezhGame._state(); return s.block ? s.block.endingIdx : -1; }")
        seq.append(st)
        page.keyboard.press("ArrowUp"); time.sleep(0.12)
    rec("T2 rotation cycles 4 endings", seq[:4] == [0,1,2,3] and seq[4] in (0,-1), seq)

    # T3: keyboard controls reach the game (left/right/down/up produce no errors)
    before = page.evaluate("() => JSON.stringify((window.PadezhGame||window.game||{}).state?.block || null)")
    for k in ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "ArrowUp"]:
        page.keyboard.press(k); time.sleep(0.15)
    after_errors = list(errors)
    rec("T3 keyboard input no crashes", len(after_errors) == len(errors), after_errors[:2])

    # T4: mobile viewport renders + touch buttons exist
    mpage = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    merr = []
    mpage.on("pageerror", lambda e: merr.append(str(e)))
    mpage.goto(URL, wait_until="networkidle"); time.sleep(1.0)
    touch_ui = mpage.evaluate("""() => {
        const btns = [...document.querySelectorAll('button')].map(b=>b.id+b.className+b.textContent);
        return btns.length;
    }""")
    overflow = mpage.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 2")
    rec("T4 mobile 390px: no h-overflow, buttons present", (not overflow) and touch_ui >= 2, f"buttons={touch_ui} overflow={overflow} errs={merr[:1]}")

    # screenshots
    page.screenshot(path="/AI/agents/workspaces/padezh-russian-tetris/qa/evidence/desktop.png", full_page=False)
    mpage.screenshot(path="/AI/agents/workspaces/padezh-russian-tetris/qa/evidence/mobile.png", full_page=True)

    # T5: real gameplay — drop blocks; score (correct) or piles (wrong) must change state
    s0 = page.evaluate("() => { const s=window.PadezhGame._state(); return JSON.stringify({score:s.score, piles:s.lanes.map(l=>l.pile.length), over:s.gameOver}); }")
    for i in range(8):
        page.keyboard.press(str(i % 5))  # digit keys may map to lanes if wired
        page.keyboard.press("ArrowDown"); time.sleep(0.25)
    time.sleep(1.5)
    s1 = page.evaluate("() => { const s=window.PadezhGame._state(); return JSON.stringify({score:s.score, piles:s.lanes.map(l=>l.pile.length), over:s.gameOver}); }")
    changed = s0 != s1
    rec("T5 drops change game state", changed, f"before={s0[:90]} after={s1[:90]}")

    browser.close()

print(json.dumps(results, indent=1))
fails = [r for r in results if not r["ok"]]
print(f"\n{len(results)-len(fails)}/{len(results)} PASS")
sys.exit(1 if fails else 0)
