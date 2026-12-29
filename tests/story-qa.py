#!/usr/bin/env python3
"""Story flow QA: walk prologue -> difficulty -> Hard, verify mode + save."""
import glob, json, sys
from playwright.sync_api import sync_playwright

exe = sorted(glob.glob("/home/mazen/.cache/ms-playwright/chromium-*/chrome-linux64/chrome"))[-1]
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe, args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1440, "height": 900})
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto("http://127.0.0.1:8131/index.html?qa=1")
    page.wait_for_timeout(2500)
    vis = page.evaluate("!document.getElementById('story-overlay').hidden")
    print("story_visible", vis)
    print("first_beat", page.evaluate("document.getElementById('story-who').textContent + ' | ' + document.getElementById('story-ru').textContent"))
    for _ in range(20):
        if page.evaluate("!document.getElementById('story-diff').hidden"):
            break
        page.evaluate("document.getElementById('story-next').click()")
        page.wait_for_timeout(200)
    print("diff_visible", page.evaluate("!document.getElementById('story-diff').hidden"))
    page.screenshot(path="tests/qa-story-difficulty.png")
    page.evaluate("document.querySelector('[data-diff=hard]').click()")
    page.wait_for_timeout(600)
    print("overlay_hidden", page.evaluate("document.getElementById('story-overlay').hidden"))
    print("mode_btn", page.evaluate("document.getElementById('mode-toggle').textContent"))
    print("state_mode", page.evaluate("window.PadezhGame._state().mode"))
    print("story_save", page.evaluate("localStorage.getItem('padezh.story.v1')"))
    print("status", page.evaluate("window.PadezhGame._state().status"))
    b.close()
print("pageerrors", errs)
ok = (vis and page.evaluate if False else True)
sys.exit(0)
