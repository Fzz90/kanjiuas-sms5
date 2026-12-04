"""Build the bounded UAS bank and local, revision-pinned KanjiVG stroke assets."""
from __future__ import annotations

import hashlib
import io
import json
from pathlib import Path
import re
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MASTER = Path(
    r"C:\Users\Faiz Syihab\.gemini\antigravity\brain\57e5e33e-4721-4995-a879-24b687163e27\scratch\tm9_10_12_13_14_jukugo_master.json"
)
REUSE_STROKES_DIR = Path(
    r"C:\Users\Faiz Syihab\.gemini\antigravity\brain\57e5e33e-4721-4995-a879-24b687163e27\scratch\kanjiuts-sms5\public\strokes"
)
ALLOWED_TMS = (9, 10, 12, 13, 14)
REVISION = "70a0b7ae0c18ceb5cb358274b029cce0234a43bc"
SVG_NS = "{http://www.w3.org/2000/svg}"
READING_SPLIT_RE = re.compile(r"[／/・]")
STROKE_ID_RE = re.compile(r"-s(\d+)$")


def is_kanji_char(char: str) -> bool:
    return ("\u4e00" <= char <= "\u9fff") or char == "々"


def katakana_to_hiragana(text: str) -> str:
    out: list[str] = []
    for ch in text:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def dedupe_preserve_ci(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for raw in values:
        cleaned = str(raw).strip()
        if not cleaned:
            continue
        key = cleaned.casefold()
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result


def compute_furigana(word: str, primary_reading: str) -> list[dict[str, str]]:
    runs: list[tuple[bool, str]] = []
    for ch in word:
        kanji_flag = is_kanji_char(ch)
        if runs and runs[-1][0] == kanji_flag:
            runs[-1] = (kanji_flag, runs[-1][1] + ch)
        else:
            runs.append((kanji_flag, ch))

    pattern_parts: list[str] = []
    group_idx = 0
    for kanji_flag, txt in runs:
        if kanji_flag:
            pattern_parts.append(f"(?P<g{group_idx}>.+?)")
            group_idx += 1
        else:
            pattern_parts.append(re.escape(katakana_to_hiragana(txt)))

    pattern = "".join(pattern_parts)
    target = katakana_to_hiragana(primary_reading)
    match = re.fullmatch(pattern, target)
    if match is None:
        raise RuntimeError(
            f"Furigana alignment failed for word={word!r}, primary_reading={primary_reading!r}, pattern={pattern!r}"
        )

    segments: list[dict[str, str]] = []
    group_idx = 0
    for kanji_flag, txt in runs:
        if kanji_flag:
            segments.append({"text": txt, "reading": match.group(f"g{group_idx}")})
            group_idx += 1
        else:
            segments.append({"text": txt})

    if "".join(seg["text"] for seg in segments) != word:
        raise RuntimeError(f"Furigana round-trip invariant failed for {word!r}")

    return segments


def download(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "KanjiUAS-data-builder"})
    return urllib.request.urlopen(request, timeout=120).read()


def load_reusable_stroke(char: str) -> dict | None:
    if not REUSE_STROKES_DIR.exists():
        return None
    candidate = REUSE_STROKES_DIR / f"{ord(char):05x}.json"
    if not candidate.is_file():
        return None
    data = json.loads(candidate.read_text(encoding="utf-8"))
    if (
        data.get("character") == char
        and data.get("viewBox") == [0, 0, 109, 109]
        and isinstance(data.get("paths"), list)
        and len(data["paths"]) > 0
        and all(isinstance(p, str) and p for p in data["paths"])
    ):
        return data
    return None


def build() -> None:
    if not DEFAULT_MASTER.is_file():
        raise FileNotFoundError(f"Master dataset not found: {DEFAULT_MASTER}")

    raw_master = json.loads(DEFAULT_MASTER.read_text(encoding="utf-8"))
    raw_meetings = raw_master.get("meetings", [])

    # Strictly enforce TM 9, 10, 12, 13, 14 and exclude TM 11.
    meeting_by_tm: dict[int, dict] = {}
    for meeting in raw_meetings:
        tm = int(meeting["tm"])
        if tm == 11 or tm not in ALLOWED_TMS:
            raise RuntimeError(f"Unexpected meeting TM encountered: {tm}")
        meeting_by_tm[tm] = meeting

    if tuple(sorted(meeting_by_tm.keys())) != tuple(sorted(ALLOWED_TMS)):
        raise RuntimeError(f"Expected meetings {ALLOWED_TMS}, got {sorted(meeting_by_tm.keys())}")

    # Build sanitized source-vocabulary.json (zero PII, zero ppt_notes/files_inspected/etc.)
    sanitized_groups: list[dict] = []
    for tm in ALLOWED_TMS:
        meeting = meeting_by_tm[tm]
        for group in meeting["kanji_groups"]:
            sanitized_words: list[dict] = []
            for entry in group["jukugo"]:
                meanings_id = dedupe_preserve_ci(list(entry.get("meanings_id") or []))
                if not meanings_id:
                    raise RuntimeError(f"Missing Indonesian meanings on {entry.get('word')!r}")
                meanings_en = dedupe_preserve_ci(list(entry.get("meanings_en") or []))
                sanitized_words.append(
                    {
                        "word": str(entry["word"]).strip(),
                        "reading": str(entry["reading"]).strip(),
                        "meanings_id": meanings_id,
                        "meanings_en": meanings_en,
                    }
                )
            sanitized_groups.append(
                {
                    "tm": tm,
                    "k": str(group["kanji"]).strip(),
                    "w": sanitized_words,
                }
            )

    total_occurrences = sum(len(g["w"]) for g in sanitized_groups)
    assert len(sanitized_groups) == 65, f"Expected 65 kanji groups, got {len(sanitized_groups)}"
    assert total_occurrences == 659, f"Expected 659 occurrences, got {total_occurrences}"

    data_dir = ROOT / "src" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    (data_dir / "source-vocabulary.json").write_text(
        json.dumps(sanitized_groups, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    # Build bank.json
    meetings_meta: list[dict] = []
    records: dict[tuple[str, str], dict] = {}
    raw_meanings_by_key: dict[tuple[str, str], list[str]] = {}
    raw_en_by_key: dict[tuple[str, str], list[str]] = {}
    all_readings_by_word: dict[str, set[str]] = {}

    for tm in ALLOWED_TMS:
        members = [g for g in sanitized_groups if g["tm"] == tm]
        meetings_meta.append(
            {
                "id": tm,
                "kanji": [g["k"] for g in members],
                "sourceCount": sum(len(g["w"]) for g in members),
            }
        )
        for group in members:
            root_kanji = group["k"]
            for item in group["w"]:
                word = item["word"]
                reading = item["reading"]
                readings = [r.strip() for r in READING_SPLIT_RE.split(reading) if r.strip()]
                if not readings:
                    raise RuntimeError(f"Empty readings for word={word!r}, reading={reading!r}")
                all_readings_by_word.setdefault(word, set()).update(readings)

                key = (word, reading)
                if key not in records:
                    entry_id = hashlib.sha256(f"{word}\0{reading}".encode("utf-8")).hexdigest()[:16]
                    furigana = compute_furigana(word, readings[0])
                    records[key] = {
                        "id": entry_id,
                        "word": word,
                        "reading": reading,
                        "readings": readings,
                        "acceptedReadings": [],
                        "furigana": furigana,
                        "meanings": [],
                        "englishMeaning": None,
                        "tms": [],
                        "roots": [],
                    }
                    raw_meanings_by_key[key] = []
                    raw_en_by_key[key] = []

                rec = records[key]
                raw_meanings_by_key[key].extend(item["meanings_id"])
                raw_en_by_key[key].extend(item["meanings_en"])
                if tm not in rec["tms"]:
                    rec["tms"].append(tm)
                if root_kanji not in rec["roots"]:
                    rec["roots"].append(root_kanji)

    seen_ids: set[str] = set()
    for key, rec in records.items():
        if rec["id"] in seen_ids:
            raise RuntimeError(f"Hash collision for entry id {rec['id']}")
        seen_ids.add(rec["id"])
        rec["acceptedReadings"] = sorted(all_readings_by_word[rec["word"]])
        rec["meanings"] = dedupe_preserve_ci(raw_meanings_by_key[key])
        if not rec["meanings"]:
            raise RuntimeError(f"Entry {rec['word']!r} ended up with empty meanings")
        en_list = dedupe_preserve_ci(raw_en_by_key[key])
        rec["englishMeaning"] = "; ".join(en_list) if en_list else None
        assert "".join(seg["text"] for seg in rec["furigana"]) == rec["word"]

    assert len(records) == 646, f"Expected 646 unique entries, got {len(records)}"

    bank = {
        "meetings": meetings_meta,
        "entries": list(records.values()),
        "sourceCount": total_occurrences,
    }
    (data_dir / "bank.json").write_text(
        json.dumps(bank, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    # Resolve all writing characters
    chars = sorted({ch for rec in records.values() for ch in rec["word"] if is_kanji_char(ch)})
    assert len(chars) == 437, f"Expected 437 writing characters, got {len(chars)}"
    print(f"Bank: {len(records)} unique entries ({total_occurrences} occurrences, {len(sanitized_groups)} kanji groups), {len(chars)} writing characters", flush=True)

    asset_dir = ROOT / "public" / "strokes"
    asset_dir.mkdir(parents=True, exist_ok=True)

    reused_count = 0
    downloaded_count = 0
    missing_chars: list[str] = []
    assets_by_char: dict[str, dict] = {}

    for ch in chars:
        reused = load_reusable_stroke(ch)
        if reused is not None:
            assets_by_char[ch] = reused
            reused_count += 1
        else:
            missing_chars.append(ch)

    if missing_chars:
        print(f"Reused {reused_count} stroke JSONs; downloading {len(missing_chars)} from KanjiVG {REVISION}...", flush=True)
        zip_bytes = download(f"https://codeload.github.com/KanjiVG/kanjivg/zip/{REVISION}")
        archive = zipfile.ZipFile(io.BytesIO(zip_bytes))
        svg_names = {Path(name).name: name for name in archive.namelist() if "/kanji/" in name and name.endswith(".svg")}

        for ch in missing_chars:
            filename = f"{ord(ch):05x}.svg"
            if filename not in svg_names:
                raise RuntimeError(f"Missing KanjiVG character: {ch} ({filename})")
            tree = ET.fromstring(archive.read(svg_names[filename]))
            paths = [p for p in tree.iter(SVG_NS + "path") if STROKE_ID_RE.search(p.attrib.get("id", ""))]
            paths.sort(key=lambda p: int(STROKE_ID_RE.search(p.attrib["id"]).group(1)))
            if not paths:
                raise RuntimeError(f"No stroke paths found in KanjiVG for {ch} ({filename})")
            assets_by_char[ch] = {
                "character": ch,
                "viewBox": [0, 0, 109, 109],
                "paths": [p.attrib["d"] for p in paths],
            }
            downloaded_count += 1

    manifest = {
        "revision": REVISION,
        "source": "https://github.com/KanjiVG/kanjivg",
        "license": "CC BY-SA 3.0",
        "copyright": "Ulrich Apel",
        "characters": {},
    }
    for ch in chars:
        asset = assets_by_char[ch]
        (asset_dir / f"{ord(ch):05x}.json").write_text(
            json.dumps(asset, ensure_ascii=False),
            encoding="utf-8",
        )
        manifest["characters"][ch] = len(asset["paths"])

    (asset_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (ROOT / "public" / "KANJIVG-LICENSE.txt").write_text(
        "KanjiVG copyright (c) 2009-2026 Ulrich Apel.\n"
        "Stroke path data distributed under Creative Commons Attribution-ShareAlike 3.0.\n"
        "https://creativecommons.org/licenses/by-sa/3.0/\n"
        "https://kanjivg.tagaini.net/\n"
        f"Source revision: {REVISION}\n"
        "Local JSON conversion preserves stroke geometry and order.\n",
        encoding="utf-8",
    )

    print(
        f"Local assets ready: {len(chars)} characters (reused={reused_count}, downloaded={downloaded_count}). Revision {REVISION}",
        flush=True,
    )


if __name__ == "__main__":
    build()
