"""CLI orchestrator for Worti offline content pack generation and validation."""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path
from typing import Any

from PIL import Image

from download_media import download_all_media, ensure_piper_model
from generate_registry import generate_asset_registry
from optimize_audio import optimize_all_audio
from optimize_images import optimize_all_images
from search_media import search_all_media
from validate_licenses import validate_all_licenses, write_licenses_markdown
from vocab_seed import seed_content, verify_seed_counts


def dir_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    return sum(p.stat().st_size for p in path.rglob("*") if p.is_file())


def validate_content_pack(root: Path) -> tuple[bool, list[str], dict[str, Any]]:
    """Run full integrity verification across JSON, licenses, WebP images, MP3 audio, and registry."""
    content_dir = root / "content"
    assets_dir = root / "assets"
    errors: list[str] = []

    cats = json.loads((content_dir / "categories.json").read_text(encoding="utf-8"))
    words = json.loads((content_dir / "words.json").read_text(encoding="utf-8"))
    licenses = json.loads((content_dir / "licenses.json").read_text(encoding="utf-8"))

    try:
        verify_seed_counts(cats, words)
    except ValueError as exc:
        errors.append(str(exc))

    lic_ok, lic_errors = validate_all_licenses(content_dir / "licenses.json")
    if not lic_ok:
        errors.extend(lic_errors[:25])

    alt_count = 0
    sound_count = 0

    for cat in cats:
        cov = assets_dir / "categories" / cat["coverImage"]
        aud = assets_dir / "audio" / "pronunciation" / cat["audioPronunciation"]
        if not cov.exists() or cov.stat().st_size < 100:
            errors.append(f"Missing category cover: {cov}")
        if not aud.exists() or aud.stat().st_size < 400:
            errors.append(f"Missing category audio: {aud}")
        if cat.get("licenseRef") and cat["licenseRef"] not in licenses:
            errors.append(f"Missing licenseRef {cat['licenseRef']} for category {cat['id']}")

    for w in words:
        wid = w["id"]
        m = w["media"]
        full_p = assets_dir / "images" / "full" / m["image"]
        thumb_p = assets_dir / "images" / "thumbnails" / m["thumbnail"]
        pron_p = assets_dir / "audio" / "pronunciation" / m["pronunciation"]

        if not full_p.exists() or full_p.stat().st_size < 100:
            errors.append(f"Missing full image for {wid}")
        if not thumb_p.exists() or thumb_p.stat().st_size < 100:
            errors.append(f"Missing thumbnail image for {wid}")
        if not pron_p.exists() or pron_p.stat().st_size < 400:
            errors.append(f"Missing pronunciation audio for {wid}")

        if m.get("altImage"):
            alt_p = assets_dir / "images" / "full" / m["altImage"]
            alt_t = assets_dir / "images" / "thumbnails" / (m.get("altThumbnail") or "")
            if alt_p.exists() and alt_t.exists():
                alt_count += 1
            else:
                errors.append(f"Broken altImage reference for {wid}")

        if w.get("hasNaturalSound"):
            snd_p = assets_dir / "audio" / "effects" / (m.get("naturalSound") or "")
            if snd_p.exists() and snd_p.stat().st_size >= 400:
                sound_count += 1
            else:
                errors.append(f"hasNaturalSound=true but missing file for {wid}")

        for ref in w.get("licenseRefs") or []:
            if ref not in licenses:
                errors.append(f"Missing licenseRef {ref} for word {wid}")

    # Spot-verify WebP headers (fast full check via Image.open)
    corrupt_images = 0
    for webp in (assets_dir / "images").rglob("*.webp"):
        try:
            with Image.open(webp) as im:
                im.verify()
        except Exception:
            corrupt_images += 1
            errors.append(f"Corrupt WebP image: {webp}")

    reg_path = content_dir / "asset-registry.ts"
    if not reg_path.exists() or reg_path.stat().st_size < 100:
        errors.append("Missing content/asset-registry.ts")

    stats = {
        "categories": len(cats),
        "words": len(words),
        "alt_images": alt_count,
        "natural_sounds": sound_count,
        "licenses": len(licenses),
        "corrupt_images": corrupt_images,
        "images_mib": round(dir_size_bytes(assets_dir / "images") / (1024 * 1024), 2),
        "categories_mib": round(dir_size_bytes(assets_dir / "categories") / (1024 * 1024), 2),
        "audio_mib": round(dir_size_bytes(assets_dir / "audio") / (1024 * 1024), 2),
        "total_assets_mib": round(dir_size_bytes(assets_dir) / (1024 * 1024), 2),
    }
    return len(errors) == 0, errors, stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Build and validate Worti offline content pack.")
    parser.add_argument("--seed-only", action="store_true", help="Only generate categories.json and words.json")
    parser.add_argument("--search-only", action="store_true", help="Seed + search media metadata only")
    parser.add_argument("--skip-download", action="store_true", help="Skip search & download, optimize cached raw media")
    parser.add_argument("--retry-missing", action="store_true", help="Re-query items missing a primary image in cache")
    parser.add_argument("--rebuild-manifest", action="store_true", help="Re-search all words with strict accuracy filters")
    parser.add_argument("--force-overwrite", action="store_true", help="Re-optimize WebP/MP3 files from refreshed downloads")
    parser.add_argument("--all", action="store_true", help="Run full seed -> search -> download -> optimize -> registry -> validate")
    parser.add_argument("--validate-only", action="store_true", help="Only run integrity checks")
    parser.add_argument("--stats", action="store_true", help="Print content pack statistics")
    parser.add_argument("--categories", nargs="*", help="Limit to specific category IDs")
    parser.add_argument("--limit", type=int, default=None, help="Limit number of words processed")
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[2]
    content_dir = root / "content"
    assets_dir = root / "assets"
    builder_dir = Path(__file__).resolve().parent
    cache_dir = builder_dir / ".cache"
    manifest_path = cache_dir / "media_manifest.json"
    raw_dir = cache_dir / "raw"
    models_dir = builder_dir / "models" / "piper"

    if args.validate_only or args.stats:
        ok, errors, stats = validate_content_pack(root)
        print("Content Pack Stats:", json.dumps(stats, indent=2))
        if not ok:
            print(f"Validation FAILED with {len(errors)} error(s):")
            for err in errors[:30]:
                print(" -", err)
            return 1
        print("Validation PASSED cleanly!")
        return 0

    cats, words = seed_content(content_dir)
    print(f"Seeded {len(cats)} categories and {len(words)} words.")
    if args.seed_only:
        return 0

    cat_filter = set(args.categories) if args.categories else None
    word_filter = (
        {w["id"] for w in words if any(cid in cat_filter for cid in w["categories"])}
        if cat_filter
        else None
    )

    if not args.skip_download:
        overrides_file = builder_dir / "curated_overrides.json"
        if args.rebuild_manifest:
            print("Clearing stale word raw/image/effect caches before strict rebuild...")
            for d in (
                raw_dir / "images",
                raw_dir / "audio",
                assets_dir / "images",
                assets_dir / "audio" / "effects",
            ):
                if d.exists():
                    shutil.rmtree(d)
        elif args.retry_missing and overrides_file.exists():
            ov_ids = set(json.loads(overrides_file.read_text(encoding="utf-8")).keys())
            print(f"Refreshing {len(ov_ids)} curated override entries...")
            for wid in ov_ids:
                for sub in (raw_dir / "images", raw_dir / "audio", assets_dir / "images" / "full", assets_dir / "images" / "thumbnails", assets_dir / "audio" / "effects"):
                    if sub.exists():
                        for f in sub.glob(f"{wid}*"):
                            f.unlink(missing_ok=True)
        manifest = search_all_media(
            cats,
            words,
            manifest_path,
            category_filter=cat_filter,
            limit=args.limit,
            max_workers=4,
            retry_missing=args.retry_missing,
            rebuild_manifest=args.rebuild_manifest,
            overrides_path=overrides_file,
        )
        if args.search_only:
            return 0
        piper_model_path = ensure_piper_model(models_dir)
        download_all_media(manifest, raw_dir, category_filter=cat_filter, word_filter=word_filter, max_workers=4)
    else:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"categories": {}, "words": {}}
        piper_model_path = ensure_piper_model(models_dir)

    licenses_path = content_dir / "licenses.json"
    licenses = json.loads(licenses_path.read_text(encoding="utf-8")) if licenses_path.exists() else {}

    print("Optimizing images to WebP...")
    img_stats = optimize_all_images(
        cats,
        words,
        manifest,
        raw_dir,
        assets_dir,
        licenses,
        force_overwrite=args.force_overwrite,
    )
    print("Image optimization:", img_stats)

    print("Synthesizing German audio & optimizing natural sounds to MP3...")
    aud_stats = optimize_all_audio(cats, words, manifest, raw_dir, assets_dir, piper_model_path, licenses)
    print("Audio optimization:", aud_stats)

    (content_dir / "categories.json").write_text(json.dumps(cats, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (content_dir / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    licenses_path.write_text(json.dumps(licenses, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_licenses_markdown(licenses_path, root / "docs" / "LICENSES.md")

    reg_stats = generate_asset_registry(cats, words, assets_dir, content_dir / "asset-registry.ts")
    print("Generated asset-registry.ts:", reg_stats)

    ok, errors, stats = validate_content_pack(root)
    print("Final Pack Stats:", json.dumps(stats, indent=2))
    if not ok:
        print(f"Validation reported {len(errors)} issue(s):")
        for err in errors[:30]:
            print(" -", err)
        return 1
    print("Build & validation completed with 0 errors!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
