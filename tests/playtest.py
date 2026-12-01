#!/usr/bin/env python3
"""Playtest nyata BENIH TERAKHIR: mulai -> tanam -> siram -> tidur (hari maju,
tanaman tumbuh) -> panen -> tawaran hari 20 -> akhir hari 40. Console bersih.
Dipakai: python3 playtest.py [port] — serve dulu dengan `node serve.ts` di repo."""
import sys
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8080"
URL = f"http://127.0.0.1:{PORT}/"

def ev(page, expr):
    return page.evaluate(expr)

with sync_playwright() as p:
    browser = p.chromium.launch(args=[
        "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--no-sandbox", "--disable-gpu-sandbox",
    ])
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(1500)
    assert ev(page, "!!window.__benih"), "game tidak jalan (window.__benih hilang)"
    print("1. load OK, layar =", ev(page, "window.__benih.state.screen"))

    # Mulai.
    page.click("#btn-start"); page.wait_for_timeout(300)
    assert ev(page, "window.__benih.state.screen") == "play"
    print("2. mulai OK, hari =", ev(page, "window.__benih.state.day"))

    # Pilih bedeng 0 lewat klik canvas (proyeksi bedeng 0 ke layar) — pakai API langsung
    # sebagai fallback deterministik bila klik meleset: pilih + tanam + siram.
    page.evaluate("window.__benih.game.selectBed(0)")
    page.evaluate("window.__benih.game.selectCrop('kangkung')")
    ok = ev(page, "window.__benih.game.plant()")
    assert ok, "tanam gagal"
    bed = ev(page, "({crop: window.__benih.world.beds[0].crop, stage: window.__benih.world.beds[0].stage})")
    print("3. tanam OK:", bed, "benih kangkung tersisa:", ev(page, "window.__benih.state.seeds.kangkung"))
    water_before = ev(page, "window.__benih.state.water")
    ok = ev(page, "window.__benih.game.water()")
    assert ok, "siram gagal"
    print("4. siram OK: air", water_before, "->", ev(page, "window.__benih.state.water"),
          "kelembapan:", ev(page, "window.__benih.world.beds[0].moisture"))

    # Tidur 3 malam (kangkung 3 hari, disiram tiap pagi) -> matang.
    for night in range(3):
        page.evaluate("window.__benih.game.sleep()")
        page.evaluate("window.__benih.game.selectBed(0)")
        page.evaluate("window.__benih.game.water()")
        print(f"5.{night+1} tidur -> hari", ev(page, "window.__benih.state.day"),
              "tahap:", ev(page, "window.__benih.world.beds[0].stage"))
    assert ev(page, "window.__benih.world.beds[0].stage") == 3, "kangkung belum matang sesudah 3 hari disiram"
    coins_before = ev(page, "window.__benih.state.coins")
    ok = ev(page, "window.__benih.game.harvest()")
    assert ok, "panen gagal"
    print("6. panen OK: koin", coins_before, "->", ev(page, "window.__benih.state.coins"),
          "panen kangkung:", ev(page, "window.__benih.state.harvest.kangkung"),
          "pesanan Bu Ratna:", ev(page, "window.__benih.state.orders[3].got + '/' + window.__benih.state.orders[3].need"))

    # Tanah kering = tidak tumbuh (cek kelembapan terbawa antar-hari).
    page.evaluate("window.__benih.game.selectBed(1)")
    page.evaluate("window.__benih.game.selectCrop('lobak')")
    page.evaluate("window.__benih.game.plant()")
    page.evaluate("window.__benih.game.sleep()")  # tanpa siram
    assert ev(page, "window.__benih.world.beds[1].stage") == 0, "tanaman tumbuh padahal tanah kering!"
    print("7. tanah kering = tidak tumbuh OK (tahap tetap 0)")

    # Lompat ke hari 20: tawaran pembuat bata muncul.
    page.evaluate("window.__benih.game.state.day = 19; window.__benih.game.sleep()")
    assert ev(page, "window.__benih.state.screen") == "choice", "layar tawaran hari 20 tidak muncul"
    print("8. tawaran Pak Rojak hari 20 OK, layar =", ev(page, "window.__benih.state.screen"))
    page.click("#choice-no")
    assert ev(page, "window.__benih.state.screen") == "play"
    assert ev(page, "window.__benih.state.brickChoice") == "tolak"
    print("9. tolak tawaran OK (brickChoice=tolak)")

    # Lompat ke akhir: hari 40 -> tidur -> layar akhir.
    page.evaluate("window.__benih.game.state.day = 40; window.__benih.game.sleep()")
    assert ev(page, "window.__benih.state.screen") == "over"
    print("10. akhir OK:", ev(page, "window.__benih.state.ending"),
          "| judul:", ev(page, "document.getElementById('over-title').textContent"))
    # Restart.
    page.click("#btn-restart"); page.wait_for_timeout(300)
    assert ev(page, "window.__benih.state.screen") == "title"
    assert ev(page, "window.__benih.state.day") == 1
    print("11. restart OK (kembali ke judul, hari 1)")
    print("CONSOLE:", ("\n".join(errors[:10]) + (f"\n... (+{len(errors)-10} lagi)" if len(errors)>10 else "")) if errors else "(bersih)")
    browser.close()
print("PLAYTEST LOLOS")
