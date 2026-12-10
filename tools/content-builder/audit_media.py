"""Audit Worti media manifest & assets for relevance, duplicates, and category purity."""

from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

from search_media import BAD_AUDIO_NAME_RE, BAD_IMAGE_NAME_RE, _extract_core_tokens, _matches_any_token


def run_audit(root: Path) -> int:
    manifest_path = root / "tools" / "content-builder" / ".cache" / "media_manifest.json"
    words_path = root / "content" / "words.json"
    cats_path = root / "content" / "categories.json"

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    words = json.loads(words_path.read_text(encoding="utf-8"))
    cats = json.loads(cats_path.read_text(encoding="utf-8"))

    words_by_id = {w["id"]: w for w in words}

    # 1. Category cover check
    custom_covers_path = root / "assets" / "categories" / "_custom_covers.json"
    custom_covers = set(json.loads(custom_covers_path.read_text(encoding="utf-8"))) if custom_covers_path.exists() else set()
    missing_covers = [c["id"] for c in cats if not (root / "assets" / "categories" / c["coverImage"]).exists()]
    print(f"Category covers: {len(cats) - len(missing_covers)}/{len(cats)} present ({len(custom_covers)} custom).")

    # 2. Primary image uniqueness & blacklist check
    sha_counter: Counter[str] = Counter()
    blacklisted_imgs: list[tuple[str, str]] = []
    unmatched_imgs: list[tuple[str, str, str, str]] = []

    for wid, w in words_by_id.items():
        prim = (manifest["words"].get(wid) or {}).get("primary") or {}
        title = prim.get("title", "")
        sha = prim.get("sha1", "")
        if sha:
            sha_counter[sha] += 1
        if not title:
            unmatched_imgs.append((wid, w["german"]["fullName"], w["mediaHints"]["imageQuery"], "MISSING"))
            continue
        if BAD_IMAGE_NAME_RE.search(title):
            blacklisted_imgs.append((wid, title))
        tokens = _extract_core_tokens(w["mediaHints"]["imageQuery"], w["german"]["singular"])
        combined = f"{title} {prim.get('description', '')}"
        if tokens and _matches_any_token(combined, tokens) == 0:
            unmatched_imgs.append((wid, w["german"]["fullName"], w["mediaHints"]["imageQuery"], title[:70]))

    dup_shas = [(s, c) for s, c in sha_counter.items() if c > 1]
    print(f"Duplicate primary images: {len(dup_shas)}")
    print(f"Blacklisted image titles: {len(blacklisted_imgs)}")
    for wid, t in blacklisted_imgs[:20]:
        print(f"  BLACKLIST IMG: {wid} -> {t}")
    print(f"Low-token-overlap images (informational, e.g. Latin Wikipedia titles): {len(unmatched_imgs)}")
    for row in unmatched_imgs[:25]:
        print("  CHECK IMG:", row)

    # 3. Natural sound audit (print ALL active natural sounds!)
    active_sounds = []
    bad_sounds = []
    for wid, w in words_by_id.items():
        if not w.get("hasNaturalSound"):
            continue
        snd = (manifest["words"].get(wid) or {}).get("sound") or {}
        title = snd.get("title", "")
        if not title or BAD_AUDIO_NAME_RE.search(title.replace("File:", "")):
            bad_sounds.append((wid, w["german"]["fullName"], title))
        else:
            active_sounds.append((wid, w["german"]["fullName"], snd.get("provider", ""), title[:75]))

    print(f"\nActive natural sounds: {len(active_sounds)} (bad/missing: {len(bad_sounds)})")
    for wid, g, p, t in active_sounds:
        print(f"  SND {wid:15s} | {g:20s} | {p:15s} | {t}")

    return 0


if __name__ == "__main__":
    sys.exit(run_audit(Path(__file__).resolve().parents[2]))
