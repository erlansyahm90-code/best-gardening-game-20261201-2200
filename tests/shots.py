#!/usr/bin/env python3
"""Tangkap 4 screenshot asli game BENIH TERAKHIR (headless Chromium via playwright).
Dipakai: python3 shots.py [port] — serve dulu dengan `node serve.ts` di repo.
Menangkap console error + memastikan window.__benih ada (game jalan)."""
import json, sys
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8080"
SHOTS = json.load(open("shots.json"))
OUT = "screenshots"

with sync_playwright() as p:
    browser = p.chromium.launch(args=[
        "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--no-sandbox", "--disable-gpu-sandbox",
    ])
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    for shot in SHOTS:
        url = f"http://127.0.0.1:{PORT}/?{shot['query'][1:]}"
        page.goto(url, wait_until="load")
        page.wait_for_timeout(3000)
        ok = page.evaluate("!!window.__benih && !!window.__benih.state")
        state = page.evaluate("({screen: window.__benih.state.screen, day: window.__benih.state.day, coins: window.__benih.state.coins})") if ok else None
        page.screenshot(path=f"{OUT}/{shot['name']}", type="jpeg", quality=82)
        import os
        size = os.path.getsize(f"{OUT}/{shot['name']}")
        print(f"{shot['name']}: game_ok={ok} state={state} size={size} {'OK' if size <= 262144 else 'TERLALU BESAR'}")
    print("CONSOLE:", ("\n".join(errors[:10]) + (f"\n... (+{len(errors)-10} lagi)" if len(errors)>10 else "")) if errors else "(bersih)")
    browser.close()
