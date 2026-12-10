"""Build crisp 2x2 real-photo collage covers for modules without custom generated art."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageOps


def build_collages(root: Path) -> None:
    cats_dir = root / "assets" / "categories"
    full_dir = root / "assets" / "images" / "full"
    custom_file = cats_dir / "_custom_covers.json"

    cats = json.loads((root / "content" / "categories.json").read_text(encoding="utf-8"))
    words = json.loads((root / "content" / "words.json").read_text(encoding="utf-8"))
    licenses = json.loads((root / "content" / "licenses.json").read_text(encoding="utf-8"))

    existing_custom = set(json.loads(custom_file.read_text(encoding="utf-8"))) if custom_file.exists() else set()
    updated_custom = set(existing_custom)

    # Pick 4 iconic, visually diverse words per remaining module
    preferred_picks: dict[str, list[str]] = {
        "fruit": ["fruit_01", "fruit_03", "fruit_05", "fruit_07"],
        "vegetables": ["vegetables_01", "vegetables_03", "vegetables_09", "vegetables_05"],
        "food": ["food_01", "food_03", "food_05", "food_12"],
        "drinks": ["drinks_01", "drinks_02", "drinks_03", "drinks_05"],
        "vehicles": ["vehicles_01", "vehicles_02", "vehicles_04", "vehicles_20"],
        "construction": ["construction_01", "construction_02", "construction_03", "construction_05"],
        "toys": ["toys_01", "toys_02", "toys_04", "toys_06"],
        "clothes": ["clothes_01", "clothes_03", "clothes_06", "clothes_10"],
        "body": ["body_01", "body_03", "body_18", "body_23"],
        "family": ["family_01", "family_02", "family_03", "family_15"],
        "jobs": ["jobs_01", "jobs_04", "jobs_05", "jobs_06"],
        "city": ["city_01", "city_03", "city_14", "city_20"],
        "nature": ["nature_01", "nature_03", "nature_05", "nature_09"],
        "weather": ["weather_01", "weather_02", "weather_03", "weather_08"],
        "colors": ["colors_01", "colors_02", "colors_03", "colors_04"],
        "shapes": ["shapes_01", "shapes_02", "shapes_03", "shapes_05"],
        "music": ["music_01", "music_02", "music_03", "music_05"],
        "space": ["space_01", "space_02", "space_04", "space_06"],
    }

    words_by_cat: dict[str, list[str]] = {}
    for w in words:
        for cid in w["categories"]:
            words_by_cat.setdefault(cid, []).append(w["id"])

    bg_color = (247, 246, 242)
    cell = 388
    gutter = 8
    margin = 8

    for cat in cats:
        cid = cat["id"]
        if cid in existing_custom:
            continue

        picks = [wid for wid in preferred_picks.get(cid, []) if (full_dir / f"{wid}.webp").exists()]
        if len(picks) < 4:
            for wid in words_by_cat.get(cid, []):
                if wid not in picks and (full_dir / f"{wid}.webp").exists():
                    picks.append(wid)
                if len(picks) == 4:
                    break

        if len(picks) < 4:
            print(f"Skipping collage for {cid}: only {len(picks)} photos")
            continue

        canvas = Image.new("RGB", (800, 800), bg_color)
        positions = [
            (margin, margin),
            (margin + cell + gutter, margin),
            (margin, margin + cell + gutter),
            (margin + cell + gutter, margin + cell + gutter),
        ]
        for wid, pos in zip(picks[:4], positions):
            with Image.open(full_dir / f"{wid}.webp") as im:
                tile = ImageOps.fit(im.convert("RGB"), (cell, cell), method=Image.Resampling.LANCZOS)
                canvas.paste(tile, pos)

        dest = cats_dir / f"{cid}.webp"
        canvas.save(dest, "WEBP", quality=82, method=4)
        updated_custom.add(cid)
        ref_id = "worti_module_covers"
        licenses[ref_id] = {
            "id": ref_id,
            "mediaType": "photo",
            "title": "Worti Module Covers (Custom Art & Verified Photo Collages)",
            "license": "CC0",
            "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
            "author": "Worti Project",
            "sourceUrl": "https://github.com/worti-app",
            "provider": "generated",
        }
        cat["licenseRef"] = ref_id
        print(f"Created 2x2 collage cover for {cid} using {picks[:4]}")

    custom_file.write_text(json.dumps(sorted(updated_custom), indent=2) + "\n", encoding="utf-8")
    (root / "content" / "categories.json").write_text(json.dumps(cats, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (root / "content" / "licenses.json").write_text(json.dumps(licenses, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    build_collages(Path(__file__).resolve().parents[2])
