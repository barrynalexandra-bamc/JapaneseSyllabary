# -*- coding: utf-8 -*-
"""
Download KanjiVG stroke-order SVG data for all hiragana/katakana characters
needed by the app (seion, dakuon, handakuon, and the small kana used in youon).

Source: https://github.com/KanjiVG/kanjivg (CC BY-SA 3.0)
Files are saved by Unicode codepoint (hex, 5 digits) so the app can look them
up directly from a character's ord() value.
"""
import os
import time
import urllib.request
import urllib.error

BASE_URL = "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/{code}.svg"

HIRAGANA_SEION = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"
HIRAGANA_DAKUON = "がぎぐげござじずぜぞだぢづでどばびぶべぼ"
HIRAGANA_HANDAKUON = "ぱぴぷぺぽ"
HIRAGANA_SMALL = "ゃゅょ"

KATAKANA_SEION = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"
KATAKANA_DAKUON = "ガギグゲゴザジズゼゾダヂヅデドバビブベボ"
KATAKANA_HANDAKUON = "パピプペポ"
KATAKANA_SMALL = "ャュョ"

ALL_CHARS = set(
    HIRAGANA_SEION + HIRAGANA_DAKUON + HIRAGANA_HANDAKUON + HIRAGANA_SMALL
    + KATAKANA_SEION + KATAKANA_DAKUON + KATAKANA_HANDAKUON + KATAKANA_SMALL
)

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "assets", "strokes", "raw")
os.makedirs(OUT_DIR, exist_ok=True)

ok, failed, skipped = 0, [], 0

for ch in sorted(ALL_CHARS):
    code = format(ord(ch), "05x")
    out_path = os.path.join(OUT_DIR, f"{code}.svg")
    if os.path.exists(out_path):
        skipped += 1
        continue
    url = BASE_URL.format(code=code)
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "kana-app-fetch/1.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = resp.read()
        with open(out_path, "wb") as f:
            f.write(data)
        ok += 1
        print(f"OK   {ch} ({code})")
    except urllib.error.HTTPError as e:
        failed.append((ch, code, str(e)))
        print(f"FAIL {ch} ({code}): {e}")
    except Exception as e:
        failed.append((ch, code, str(e)))
        print(f"FAIL {ch} ({code}): {e}")
    time.sleep(0.05)

print(f"\nDone. ok={ok} skipped={skipped} failed={len(failed)} total={len(ALL_CHARS)}")
if failed:
    print("Failed chars:", failed)
