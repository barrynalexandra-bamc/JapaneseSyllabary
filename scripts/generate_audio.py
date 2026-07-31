# -*- coding: utf-8 -*-
"""
Pre-generate real neural TTS audio (mp3) for every kana character and every
example word in js/data/hiragana.js / katakana.js, using Microsoft Edge's
free ja-JP neural voice (via the edge-tts package). This replaces reliance
on each device's built-in Web Speech API (which sounds inconsistent, and on
iOS Safari clips short utterances), per the app's audioUrl-first / TTS-fallback
architecture already built into js/tts.js.

Idempotent: re-running skips any mp3 that already exists on disk, and safe to
re-run on the .js files (it only fills in audioUrl fields that are still null
and only inserts a kana-level audioUrl if one isn't already present).
"""
import asyncio
import hashlib
import os
import re

import edge_tts

ROOT = os.path.join(os.path.dirname(__file__), "..")
DATA_DIR = os.path.join(ROOT, "js", "data")
AUDIO_DIR = os.path.join(ROOT, "assets", "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

VOICE = "ja-JP-NanamiNeural"
RATE = "-10%"
DATA_FILES = ["hiragana.js", "katakana.js"]


def audio_hash(text):
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


def audio_rel_path(text):
    return f"assets/audio/{audio_hash(text)}.mp3"


def audio_abs_path(text):
    return os.path.join(AUDIO_DIR, f"{audio_hash(text)}.mp3")


def extract_texts(content):
    chars = re.findall(r'character: "([^"]+)"', content)
    words = re.findall(r'word: "([^"]+)"', content)
    return chars, words


def load_all_texts():
    contents = {}
    all_texts = set()
    for fn in DATA_FILES:
        path = os.path.join(DATA_DIR, fn)
        with open(path, encoding="utf-8") as f:
            content = f.read()
        contents[fn] = content
        chars, words = extract_texts(content)
        all_texts.update(chars)
        all_texts.update(words)
    return contents, all_texts


async def gen_one(text, sem, counter, total):
    path = audio_abs_path(text)
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return
    async with sem:
        for attempt in range(3):
            try:
                communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
                await communicate.save(path)
                break
            except Exception as e:
                if attempt == 2:
                    print(f"FAILED after 3 tries: {text!r}: {e}")
                else:
                    await asyncio.sleep(1.5)
    counter[0] += 1
    if counter[0] % 25 == 0:
        print(f"{counter[0]}/{total} audio clips done")


async def generate_all(all_texts):
    sem = asyncio.Semaphore(8)
    counter = [0]
    total = len(all_texts)
    print(f"Generating {total} unique audio clips...")
    await asyncio.gather(*(gen_one(t, sem, counter, total) for t in all_texts))
    print("Audio generation complete.")


def inject_audio_urls(content):
    def kana_repl(m):
        char = m.group(1)
        middle = m.group(2)
        if "audioUrl:" in middle:
            return m.group(0)  # already has one, leave untouched
        path = audio_rel_path(char)
        return f'character: "{char}"{middle}audioUrl: "{path}", exampleWords: ['

    content = re.sub(
        r'character: "([^"]+)"(.*?)exampleWords: \[',
        kana_repl,
        content,
        flags=re.S,
    )

    def word_repl(m):
        word, romaji, meaning = m.group(1), m.group(2), m.group(3)
        path = audio_rel_path(word)
        return f'word: "{word}", romaji: "{romaji}", meaning: "{meaning}", audioUrl: "{path}"'

    content = re.sub(
        r'word: "([^"]+)", romaji: "([^"]+)", meaning: "([^"]+)", audioUrl: null',
        word_repl,
        content,
    )
    return content


def write_manifest(all_texts):
    files = sorted({audio_rel_path(t) for t in all_texts})
    import json

    with open(os.path.join(ROOT, "assets", "audio", "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(files, f, ensure_ascii=False)
    print(f"Wrote audio manifest with {len(files)} files")


def main():
    contents, all_texts = load_all_texts()
    asyncio.run(generate_all(all_texts))

    for fn in DATA_FILES:
        new_content = inject_audio_urls(contents[fn])
        path = os.path.join(DATA_DIR, fn)
        with open(path, "w", encoding="utf-8") as f:
            f.write(new_content)
        print(f"Updated {fn} with audioUrl references")

    write_manifest(all_texts)


if __name__ == "__main__":
    main()
