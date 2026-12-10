"""Pillow-based WebP image optimization and verification for Worti."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps


def _find_raw_file(base_dir: Path, stem: str) -> Path | None:
    """Locate a downloaded raw image file matching stem with any image extension."""
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        cand = base_dir / f"{stem}{ext}"
        if cand.exists() and cand.stat().st_size > 256:
            return cand
    return None


def convert_to_webp(src_path: Path, dest_path: Path, max_side: int, quality: int) -> bool:
    """Resize preserving aspect ratio, transpose EXIF orientation, and save verified WebP."""
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with Image.open(src_path) as img:
            img = ImageOps.exif_transpose(img)
            if img.mode in ("RGBA", "LA", "P"):
                rgba = img.convert("RGBA")
                bg = Image.new("RGB", rgba.size, (255, 255, 255))
                bg.paste(rgba, mask=rgba.split()[3])
                img = bg
            elif img.mode != "RGB":
                img = img.convert("RGB")

            w, h = img.size
            if w <= 0 or h <= 0:
                return False
            if max(w, h) > max_side:
                img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)

            img.save(dest_path, format="WEBP", quality=quality, method=4)

        with Image.open(dest_path) as verify_img:
            verify_img.verify()
        return dest_path.exists() and dest_path.stat().st_size > 100
    except Exception:
        if dest_path.exists():
            dest_path.unlink(missing_ok=True)
        return False


def optimize_all_images(
    categories: list[dict[str, Any]],
    words: list[dict[str, Any]],
    manifest: dict[str, Any],
    raw_dir: Path,
    assets_dir: Path,
    licenses: dict[str, Any],
    force_overwrite: bool = False,
) -> dict[str, int]:
    """Optimize all category and word images into assets/ and update license records."""
    cat_out_dir = assets_dir / "categories"
    full_out_dir = assets_dir / "images" / "full"
    thumb_out_dir = assets_dir / "images" / "thumbnails"
    cat_out_dir.mkdir(parents=True, exist_ok=True)
    full_out_dir.mkdir(parents=True, exist_ok=True)
    thumb_out_dir.mkdir(parents=True, exist_ok=True)

    custom_covers_file = cat_out_dir / "_custom_covers.json"
    custom_covers: set[str] = set()
    if custom_covers_file.exists():
        custom_covers = set(json.loads(custom_covers_file.read_text(encoding="utf-8")))

    counts = {"cat_ok": 0, "cat_missing": 0, "word_ok": 0, "word_missing": 0, "alt_ok": 0}

    for cat in categories:
        cid = cat["id"]
        out_path = cat_out_dir / f"{cid}.webp"
        if cid in custom_covers and out_path.exists() and out_path.stat().st_size > 100:
            counts["cat_ok"] += 1
            ref_id = "worti_module_covers"
            licenses[ref_id] = {
                "id": ref_id,
                "mediaType": "photo",
                "title": "Worti Custom Module Cover Artwork",
                "license": "CC0",
                "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
                "author": "Worti Project",
                "sourceUrl": "https://github.com/worti-app",
                "provider": "generated",
            }
            cat["licenseRef"] = ref_id
            continue

        raw_path = _find_raw_file(raw_dir / "categories", cid)
        ok = out_path.exists() and out_path.stat().st_size > 100 and not force_overwrite
        if raw_path and not ok:
            ok = convert_to_webp(raw_path, out_path, max_side=800, quality=80)

        if ok:
            counts["cat_ok"] += 1
            meta = (manifest.get("categories") or {}).get(cid, {}).get("primary")
            if meta:
                ref_id = f"cat_{cid}_photo"
                licenses[ref_id] = {
                    "id": ref_id,
                    "mediaType": "photo",
                    "title": meta.get("title", cid),
                    "license": meta.get("license", ""),
                    "licenseUrl": meta.get("licenseUrl", ""),
                    "author": meta.get("author", "Wikimedia Commons Contributor"),
                    "sourceUrl": meta.get("sourceUrl", ""),
                    "provider": meta.get("provider", "wikimedia"),
                }
                cat["licenseRef"] = ref_id
        else:
            counts["cat_missing"] += 1

    for idx, word in enumerate(words, start=1):
        wid = word["id"]
        full_path = full_out_dir / f"{wid}.webp"
        thumb_path = thumb_out_dir / f"{wid}_thumb.webp"
        raw_path = _find_raw_file(raw_dir / "images", wid)

        full_ok = full_path.exists() and full_path.stat().st_size > 100 and not force_overwrite
        thumb_ok = thumb_path.exists() and thumb_path.stat().st_size > 100 and not force_overwrite
        if raw_path:
            if not full_ok:
                full_ok = convert_to_webp(raw_path, full_path, max_side=960, quality=80)
            if not thumb_ok:
                thumb_ok = convert_to_webp(raw_path, thumb_path, max_side=360, quality=76)

        refs: list[str] = []
        if full_ok and thumb_ok:
            counts["word_ok"] += 1
            meta = (manifest.get("words") or {}).get(wid, {}).get("primary")
            if meta:
                ref_id = f"{wid}_photo"
                licenses[ref_id] = {
                    "id": ref_id,
                    "mediaType": "photo",
                    "title": meta.get("title", wid),
                    "license": meta.get("license", ""),
                    "licenseUrl": meta.get("licenseUrl", ""),
                    "author": meta.get("author", "Wikimedia Commons Contributor"),
                    "sourceUrl": meta.get("sourceUrl", ""),
                    "provider": meta.get("provider", "wikimedia"),
                }
                refs.append(ref_id)
        else:
            counts["word_missing"] += 1

        alt_full_path = full_out_dir / f"{wid}_alt.webp"
        alt_thumb_path = thumb_out_dir / f"{wid}_alt_thumb.webp"
        raw_alt_path = _find_raw_file(raw_dir / "images", f"{wid}_alt")
        alt_ok = (
            alt_full_path.exists()
            and alt_full_path.stat().st_size > 100
            and alt_thumb_path.exists()
            and not force_overwrite
        )
        if raw_alt_path and not alt_ok:
            ok1 = convert_to_webp(raw_alt_path, alt_full_path, max_side=800, quality=78)
            ok2 = convert_to_webp(raw_alt_path, alt_thumb_path, max_side=360, quality=76)
            alt_ok = ok1 and ok2

        if alt_ok:
            counts["alt_ok"] += 1
            word["media"]["altImage"] = f"{wid}_alt.webp"
            word["media"]["altThumbnail"] = f"{wid}_alt_thumb.webp"
            alt_meta = (manifest.get("words") or {}).get(wid, {}).get("alt")
            if alt_meta:
                alt_ref_id = f"{wid}_alt_photo"
                licenses[alt_ref_id] = {
                    "id": alt_ref_id,
                    "mediaType": "photo",
                    "title": alt_meta.get("title", wid),
                    "license": alt_meta.get("license", ""),
                    "licenseUrl": alt_meta.get("licenseUrl", ""),
                    "author": alt_meta.get("author", "Wikimedia Commons Contributor"),
                    "sourceUrl": alt_meta.get("sourceUrl", ""),
                    "provider": alt_meta.get("provider", "wikimedia"),
                }
                refs.append(alt_ref_id)
        else:
            word["media"]["altImage"] = None
            word["media"]["altThumbnail"] = None

        existing_non_photo = [r for r in (word.get("licenseRefs") or []) if not r.endswith("_photo")]
        word["licenseRefs"] = refs + existing_non_photo

        if idx % 200 == 0 or idx == len(words):
            print(f"  Optimized images for {idx}/{len(words)} words...")

    return counts
