"""Concurrent cached media and Piper voice model downloader for Worti."""

from __future__ import annotations

import json
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import requests

from search_media import USER_AGENT

PIPER_MODEL_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/medium"
PIPER_FILES = [
    "de_DE-thorsten-medium.onnx",
    "de_DE-thorsten-medium.onnx.json",
]

_DL_SESSION = requests.Session()
_DL_SESSION.headers.update({"User-Agent": USER_AGENT})


def _download_file(url: str, dest: Path, min_bytes: int = 256, retries: int = 4) -> bool:
    """Download a binary file with retries and atomic write."""
    if dest.exists() and dest.stat().st_size >= min_bytes:
        return True
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    delay = 1.2
    for attempt in range(retries):
        try:
            with _DL_SESSION.get(url, stream=True, timeout=30) as resp:
                if resp.status_code == 429:
                    retry_after = float(resp.headers.get("Retry-After", delay))
                    time.sleep(min(retry_after, 15.0))
                    delay *= 1.8
                    continue
                if resp.status_code >= 500:
                    time.sleep(delay)
                    delay *= 1.8
                    continue
                if resp.status_code == 404:
                    return False
                resp.raise_for_status()
                with tmp.open("wb") as handle:
                    for chunk in resp.iter_content(chunk_size=65536):
                        if chunk:
                            handle.write(chunk)
            if tmp.exists() and tmp.stat().st_size >= min_bytes:
                tmp.replace(dest)
                return True
            if tmp.exists():
                tmp.unlink()
            return False
        except requests.RequestException:
            if tmp.exists():
                tmp.unlink(missing_ok=True)
            if attempt == retries - 1:
                return False
            time.sleep(delay)
            delay *= 1.5
    return False


def ensure_piper_model(models_dir: Path) -> Path:
    """Download CC0 Piper German voice model if not present."""
    models_dir.mkdir(parents=True, exist_ok=True)
    for fname in PIPER_FILES:
        dest = models_dir / fname
        if not dest.exists() or dest.stat().st_size < 100:
            url = f"{PIPER_MODEL_BASE}/{fname}"
            print(f"Downloading Piper voice file: {fname}...")
            ok = _download_file(url, dest, min_bytes=100)
            if not ok:
                raise RuntimeError(f"Failed to download Piper voice model from {url}")
    return models_dir / "de_DE-thorsten-medium.onnx"


def _ext_from_mime(mime: str, is_audio: bool = False) -> str:
    m = (mime or "").lower()
    if is_audio:
        if "ogg" in m:
            return ".ogg"
        if "wav" in m:
            return ".wav"
        if "flac" in m:
            return ".flac"
        if "webm" in m:
            return ".webm"
        return ".mp3"
    if "png" in m:
        return ".png"
    if "webp" in m:
        return ".webp"
    return ".jpg"


def download_all_media(
    manifest: dict[str, Any],
    raw_dir: Path,
    category_filter: set[str] | None = None,
    word_filter: set[str] | None = None,
    max_workers: int = 4,
) -> dict[str, Any]:
    """Download all primary/alt images and natural sounds from manifest into raw_dir."""
    jobs: list[tuple[str, str, str, Path]] = []

    for cid, entry in (manifest.get("categories") or {}).items():
        if category_filter and cid not in category_filter:
            continue
        prim = (entry or {}).get("primary")
        if prim and prim.get("url"):
            ext = _ext_from_mime(prim.get("mime", ""))
            jobs.append(("cat_primary", cid, prim["url"], raw_dir / "categories" / f"{cid}{ext}"))

    for wid, entry in (manifest.get("words") or {}).items():
        if word_filter and wid not in word_filter:
            continue
        prim = (entry or {}).get("primary")
        if prim and prim.get("url"):
            ext = _ext_from_mime(prim.get("mime", ""))
            jobs.append(("word_primary", wid, prim["url"], raw_dir / "images" / f"{wid}{ext}"))

        alt = (entry or {}).get("alt")
        if alt and alt.get("url"):
            ext = _ext_from_mime(alt.get("mime", ""))
            jobs.append(("word_alt", wid, alt["url"], raw_dir / "images" / f"{wid}_alt{ext}"))

        snd = (entry or {}).get("sound")
        if snd and snd.get("url"):
            ext = _ext_from_mime(snd.get("mime", ""), is_audio=True)
            jobs.append(("word_sound", wid, snd["url"], raw_dir / "audio" / f"{wid}{ext}"))

    stats = {"total": len(jobs), "ok": 0, "failed": 0, "paths": {}}
    if not jobs:
        return stats

    print(f"Downloading {len(jobs)} media assets (cached files skipped)...")
    done = 0
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        future_map = {pool.submit(_download_file, url, dest): (kind, item_id, dest) for kind, item_id, url, dest in jobs}
        for fut in as_completed(future_map):
            kind, item_id, dest = future_map[fut]
            ok = fut.result()
            if ok:
                stats["ok"] += 1
                stats["paths"][f"{kind}:{item_id}"] = str(dest)
            else:
                stats["failed"] += 1
            done += 1
            if done % 100 == 0 or done == len(jobs):
                print(f"  Downloaded {done}/{len(jobs)} ({stats['ok']} ok, {stats['failed']} failed)")

    return stats
