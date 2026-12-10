"""Unit tests for the Worti Python content builder."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

BUILDER_DIR = Path(__file__).resolve().parents[1]
if str(BUILDER_DIR) not in sys.path:
    sys.path.insert(0, str(BUILDER_DIR))

from generate_registry import generate_asset_registry
from optimize_images import convert_to_webp
from validate_licenses import normalize_license, validate_license_record
from vocab_seed import seed_content, verify_seed_counts


def test_license_normalization_allows_open_licenses():
    assert normalize_license("CC0") == "CC0"
    assert normalize_license("Public domain") == "Public Domain"
    assert normalize_license("CC BY-SA 4.0") == "CC BY-SA 4.0"
    assert normalize_license("by", "https://creativecommons.org/licenses/by/4.0/") == "CC BY 4.0"


def test_license_normalization_rejects_restricted_licenses():
    assert normalize_license("CC BY-NC 4.0") is None
    assert normalize_license("CC BY-ND 3.0") is None
    assert normalize_license("All rights reserved") is None
    assert normalize_license("") is None


def test_validate_license_record():
    ok, _ = validate_license_record(
        {
            "license": "CC BY-SA 4.0",
            "sourceUrl": "https://commons.wikimedia.org/wiki/File:Cow.jpg",
            "author": "Test Photographer",
        }
    )
    assert ok is True

    bad, _ = validate_license_record(
        {
            "license": "CC BY-NC 4.0",
            "sourceUrl": "https://example.com/img.jpg",
            "author": "Test",
        }
    )
    assert bad is False


def test_vocab_seed_from_csv(tmp_path: Path):
    root_csv = BUILDER_DIR.parents[1] / "worti.csv"
    cats, words = seed_content(tmp_path / "content", csv_path=root_csv)
    assert len(cats) == 30
    assert len(words) == 709
    counts = verify_seed_counts(cats, words)
    assert sum(counts.values()) == 709
    assert counts["farm"] == 25
    assert counts["zoo"] == 35
    assert counts["colors"] == 12


def test_convert_to_webp_and_registry(tmp_path: Path):
    src = tmp_path / "raw.png"
    Image.new("RGBA", (1200, 900), (81, 151, 213, 255)).save(src)
    dest = tmp_path / "assets" / "images" / "full" / "farm_01.webp"
    thumb = tmp_path / "assets" / "images" / "thumbnails" / "farm_01_thumb.webp"
    assert convert_to_webp(src, dest, max_side=960, quality=80) is True
    assert convert_to_webp(src, thumb, max_side=360, quality=76) is True

    with Image.open(dest) as im:
        assert im.format == "WEBP"
        assert max(im.size) == 960
    with Image.open(thumb) as im:
        assert im.format == "WEBP"
        assert max(im.size) == 360

    # Dummy audio + category cover for registry generation
    cov = tmp_path / "assets" / "categories" / "farm.webp"
    cov.parent.mkdir(parents=True, exist_ok=True)
    cov.write_bytes(dest.read_bytes())

    pron = tmp_path / "assets" / "audio" / "pronunciation" / "farm_01.mp3"
    pron.parent.mkdir(parents=True, exist_ok=True)
    pron.write_bytes(b"ID3dummy")

    cats = [{"id": "farm", "coverImage": "farm.webp", "audioPronunciation": "cat_farm.mp3"}]
    words = [
        {
            "id": "farm_01",
            "hasNaturalSound": False,
            "media": {
                "thumbnail": "farm_01_thumb.webp",
                "image": "farm_01.webp",
                "altThumbnail": None,
                "altImage": None,
                "pronunciation": "farm_01.mp3",
                "naturalSound": None,
            },
        }
    ]
    out_ts = tmp_path / "content" / "asset-registry.ts"
    stats = generate_asset_registry(cats, words, tmp_path / "assets", out_ts)
    assert stats["category_covers"] == 1
    assert stats["word_images"] == 1
    assert stats["word_thumbnails"] == 1
    assert stats["word_pronunciations"] == 1
    content = out_ts.read_text(encoding="utf-8")
    assert '"farm_01": require("../assets/images/full/farm_01.webp")' in content
