"""Generate canonical content/categories.json and content/words.json from worti.csv."""

from __future__ import annotations

import csv
import json
from collections import Counter
from pathlib import Path
from typing import Any

PALETTE = ["#5197D5", "#E99B45", "#75AB68", "#A68BD0", "#DE8293"]

# All 30 modules in visual order, aligned to worti.csv category_id values.
CATEGORIES: list[dict[str, Any]] = [
    {"id": "farm", "order": 1, "germanName": "Bauernhof", "germanArticle": "der", "germanTitle": "Der Bauernhof", "turkishName": "Çiftlik", "targetCount": 25, "wikiTitle": "Farm", "searchQuery": "red barn grazing cattle farm"},
    {"id": "forest", "order": 2, "germanName": "Wald", "germanArticle": "der", "germanTitle": "Der Wald", "turkishName": "Orman", "targetCount": 30, "wikiTitle": "Forest", "searchQuery": "green forest sunlight trees"},
    {"id": "ocean", "order": 3, "germanName": "Ozean", "germanArticle": "der", "germanTitle": "Der Ozean", "turkishName": "Okyanus", "targetCount": 30, "wikiTitle": "Ocean", "searchQuery": "ocean underwater coral fish"},
    {"id": "zoo", "order": 4, "germanName": "Zoo", "germanArticle": "der", "germanTitle": "Der Zoo", "turkishName": "Hayvanat bahçesi", "targetCount": 35, "wikiTitle": "Zoo", "searchQuery": "african savannah giraffe elephant wildlife"},
    {"id": "pets", "order": 5, "germanName": "Haustiere", "germanArticle": "die", "germanTitle": "Die Haustiere", "turkishName": "Evcil hayvanlar", "targetCount": 15, "wikiTitle": "Pet", "searchQuery": "dog cat pet home"},
    {"id": "birds", "order": 6, "germanName": "Vögel", "germanArticle": "die", "germanTitle": "Die Vögel", "turkishName": "Kuşlar", "targetCount": 25, "wikiTitle": "Bird", "searchQuery": "colorful bird branch"},
    {"id": "insects", "order": 7, "germanName": "Insekten", "germanArticle": "die", "germanTitle": "Die Insekten", "turkishName": "Böcekler", "targetCount": 20, "wikiTitle": "Insect", "searchQuery": "butterfly flower macro"},
    {"id": "furniture", "order": 8, "germanName": "Möbel", "germanArticle": "die", "germanTitle": "Die Möbel", "turkishName": "Ev eşyaları", "targetCount": 30, "wikiTitle": "Living_room", "searchQuery": "cozy living room sofa plants"},
    {"id": "appliances", "order": 9, "germanName": "Haushaltsgeräte", "germanArticle": "die", "germanTitle": "Die Haushaltsgeräte", "turkishName": "Ev aletleri", "targetCount": 20, "wikiTitle": "Home_appliance", "searchQuery": "modern kitchen appliances"},
    {"id": "kitchen", "order": 10, "germanName": "Küche", "germanArticle": "die", "germanTitle": "Die Küche", "turkishName": "Mutfak", "targetCount": 30, "wikiTitle": "Kitchen", "searchQuery": "bright wooden kitchen cookware"},
    {"id": "bathroom", "order": 11, "germanName": "Badezimmer", "germanArticle": "das", "germanTitle": "Das Badezimmer", "turkishName": "Banyo", "targetCount": 20, "wikiTitle": "Bathroom", "searchQuery": "clean modern bathroom"},
    {"id": "school", "order": 12, "germanName": "Schule", "germanArticle": "die", "germanTitle": "Die Schule", "turkishName": "Okul", "targetCount": 25, "wikiTitle": "School", "searchQuery": "elementary classroom desks"},
    {"id": "fruit", "order": 13, "germanName": "Obst", "germanArticle": "das", "germanTitle": "Das Obst", "turkishName": "Meyveler", "targetCount": 25, "wikiTitle": "Fruit", "searchQuery": "fresh colorful fruits basket"},
    {"id": "vegetables", "order": 14, "germanName": "Gemüse", "germanArticle": "das", "germanTitle": "Das Gemüse", "turkishName": "Sebzeler", "targetCount": 25, "wikiTitle": "Vegetable", "searchQuery": "fresh vegetables market"},
    {"id": "food", "order": 15, "germanName": "Lebensmittel", "germanArticle": "die", "germanTitle": "Die Lebensmittel", "turkishName": "Yiyecekler", "targetCount": 30, "wikiTitle": "Food", "searchQuery": "bread cheese breakfast table"},
    {"id": "drinks", "order": 16, "germanName": "Getränke", "germanArticle": "die", "germanTitle": "Die Getränke", "turkishName": "İçecekler", "targetCount": 15, "wikiTitle": "Drink", "searchQuery": "fresh fruit juice glasses"},
    {"id": "vehicles", "order": 17, "germanName": "Fahrzeuge", "germanArticle": "die", "germanTitle": "Die Fahrzeuge", "turkishName": "Taşıtlar", "targetCount": 30, "wikiTitle": "Vehicle", "searchQuery": "train bus car road"},
    {"id": "construction", "order": 18, "germanName": "Baufahrzeuge", "germanArticle": "die", "germanTitle": "Die Baufahrzeuge", "turkishName": "İnşaat araçları", "targetCount": 15, "wikiTitle": "Heavy_equipment", "searchQuery": "yellow excavator construction"},
    {"id": "toys", "order": 19, "germanName": "Spielzeug", "germanArticle": "das", "germanTitle": "Das Spielzeug", "turkishName": "Oyuncaklar", "targetCount": 25, "wikiTitle": "Toy", "searchQuery": "wooden toys children play"},
    {"id": "clothes", "order": 20, "germanName": "Kleidung", "germanArticle": "die", "germanTitle": "Die Kleidung", "turkishName": "Kıyafetler", "targetCount": 30, "wikiTitle": "Clothing", "searchQuery": "colorful folded clothes"},
    {"id": "body", "order": 21, "germanName": "Körper", "germanArticle": "der", "germanTitle": "Der Körper", "turkishName": "Vücudumuz", "targetCount": 25, "wikiTitle": "Child", "searchQuery": "happy child smiling portrait"},
    {"id": "family", "order": 22, "germanName": "Familie", "germanArticle": "die", "germanTitle": "Die Familie", "turkishName": "Aile", "targetCount": 15, "wikiTitle": "Family", "searchQuery": "happy family outdoor park"},
    {"id": "jobs", "order": 23, "germanName": "Berufe", "germanArticle": "die", "germanTitle": "Die Berufe", "turkishName": "Meslekler", "targetCount": 30, "wikiTitle": "Profession", "searchQuery": "doctor firefighter chef professions"},
    {"id": "city", "order": 24, "germanName": "Stadt und Gebäude", "germanArticle": "die", "germanTitle": "Stadt und Gebäude", "turkishName": "Şehir ve yapılar", "targetCount": 30, "wikiTitle": "City", "searchQuery": "european town street buildings"},
    {"id": "nature", "order": 25, "germanName": "Natur", "germanArticle": "die", "germanTitle": "Die Natur", "turkishName": "Doğa", "targetCount": 30, "wikiTitle": "Nature", "searchQuery": "mountain lake meadow nature"},
    {"id": "weather", "order": 26, "germanName": "Wetter", "germanArticle": "das", "germanTitle": "Das Wetter", "turkishName": "Hava olayları", "targetCount": 15, "wikiTitle": "Weather", "searchQuery": "rainbow clouds sunny sky"},
    {"id": "colors", "order": 27, "germanName": "Farben", "germanArticle": "die", "germanTitle": "Die Farben", "turkishName": "Renkler", "targetCount": 12, "wikiTitle": "Color", "searchQuery": "colorful pencils rainbow palette"},
    {"id": "shapes", "order": 28, "germanName": "Formen", "germanArticle": "die", "germanTitle": "Die Formen", "turkishName": "Şekiller", "targetCount": 12, "wikiTitle": "Geometric_shape", "searchQuery": "wooden geometric shapes blocks"},
    {"id": "music", "order": 29, "germanName": "Musikinstrumente", "germanArticle": "die", "germanTitle": "Die Musikinstrumente", "turkishName": "Müzik aletleri", "targetCount": 20, "wikiTitle": "Musical_instrument", "searchQuery": "guitar piano violin instruments"},
    {"id": "space", "order": 30, "germanName": "Weltall", "germanArticle": "das", "germanTitle": "Das Weltall", "turkishName": "Uzay", "targetCount": 20, "wikiTitle": "Outer_space", "searchQuery": "earth space stars moon"},
]


def tr_capitalize(text: str) -> str:
    """Capitalize the first character using Turkish casing rules."""
    cleaned = text.strip()
    if not cleaned:
        return ""
    first = cleaned[0]
    if first == "i":
        upper_first = "İ"
    elif first == "ı":
        upper_first = "I"
    else:
        upper_first = first.upper()
    return upper_first + cleaned[1:]


def build_categories_payload() -> list[dict[str, Any]]:
    """Return full category metadata list with accent colors and media filenames."""
    result: list[dict[str, Any]] = []
    for idx, cat in enumerate(CATEGORIES):
        item = dict(cat)
        item["accentColor"] = PALETTE[idx % len(PALETTE)]
        item["coverImage"] = f"{cat['id']}.webp"
        item["audioPronunciation"] = f"cat_{cat['id']}.mp3"
        result.append(item)
    return result


def build_words_from_csv(csv_path: Path) -> list[dict[str, Any]]:
    """Load and normalize all 709 vocabulary rows from worti.csv."""
    if not csv_path.exists():
        raise FileNotFoundError(f"Vocabulary CSV not found: {csv_path}")

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))

    seen_ids: set[str] = set()
    words: list[dict[str, Any]] = []

    for row in rows:
        word_id = row["id"].strip()
        if not word_id:
            raise ValueError(f"Row missing id: {row}")
        if word_id in seen_ids:
            raise ValueError(f"Duplicate word ID in CSV: {word_id}")
        seen_ids.add(word_id)

        cat_id = row["category_id"].strip()
        sort_order = int(row["sort_order"].strip())
        article = row["article"].strip()
        lemma = row["lemma"].strip()
        full_name = row["german"].strip()
        number = row["number"].strip() or "singular_or_mass"
        turkish_name = tr_capitalize(row["turkish"])
        kind = row["kind"].strip() or "object"
        english_query = row["english_query"].strip()
        sound_status = row["sound_status"].strip()
        has_sound = sound_status == "search_only"

        prechecked_url = row["image_url"].strip() or None
        prechecked_page = row["image_source_page"].strip() or None
        prechecked_license = row["image_license"].strip() or None

        difficulty = 1 if sort_order <= 8 else (2 if sort_order <= 20 else 3)

        words.append(
            {
                "id": word_id,
                "sortOrder": sort_order,
                "type": kind,
                "categories": [cat_id],
                "german": {
                    "article": article,
                    "singular": lemma,
                    "plural": "",
                    "fullName": full_name,
                    "number": number,
                },
                "turkish": {"name": turkish_name},
                "media": {
                    "thumbnail": f"{word_id}_thumb.webp",
                    "image": f"{word_id}.webp",
                    "altThumbnail": f"{word_id}_alt_thumb.webp",
                    "altImage": f"{word_id}_alt.webp",
                    "pronunciation": f"{word_id}.mp3",
                    "naturalSound": f"{word_id}_sound.mp3" if has_sound else None,
                },
                "difficulty": difficulty,
                "hasNaturalSound": has_sound,
                "licenseRefs": [],
                "mediaHints": {
                    "imageQuery": english_query,
                    "altImageQuery": f"{english_query} photo",
                    "precheckedImageUrl": prechecked_url,
                    "precheckedSourcePage": prechecked_page,
                    "precheckedLicense": prechecked_license,
                    "soundQuery": f"{english_query} sound" if has_sound else None,
                },
            }
        )

    cat_order = {c["id"]: c["order"] for c in CATEGORIES}
    words.sort(key=lambda w: (cat_order.get(w["categories"][0], 999), w["sortOrder"], w["id"]))
    return words


def verify_seed_counts(categories: list[dict[str, Any]], words: list[dict[str, Any]]) -> dict[str, int]:
    """Verify every module matches its targetCount and return category counts."""
    counts: Counter[str] = Counter()
    valid_cat_ids = {c["id"] for c in categories}
    for w in words:
        for cid in w["categories"]:
            if cid not in valid_cat_ids:
                raise ValueError(f"Word {w['id']} references unknown category {cid}")
            counts[cid] += 1

    mismatches: list[str] = []
    for c in categories:
        actual = counts[c["id"]]
        if actual != c["targetCount"]:
            mismatches.append(f"{c['id']}: expected {c['targetCount']}, got {actual}")
    if mismatches:
        raise ValueError("Category count mismatches:\n  " + "\n  ".join(mismatches))
    return dict(counts)


def seed_content(content_dir: Path, csv_path: Path | None = None) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Write content/categories.json and content/words.json from worti.csv."""
    root = content_dir.parent
    resolved_csv = csv_path or (root / "worti.csv")

    categories = build_categories_payload()
    words = build_words_from_csv(resolved_csv)
    verify_seed_counts(categories, words)

    content_dir.mkdir(parents=True, exist_ok=True)
    categories_path = content_dir / "categories.json"
    words_path = content_dir / "words.json"

    existing_words_by_id: dict[str, dict[str, Any]] = {}
    if words_path.exists():
        for w in json.loads(words_path.read_text(encoding="utf-8")):
            existing_words_by_id[w["id"]] = w

    for w in words:
        prev = existing_words_by_id.get(w["id"])
        if prev and prev.get("licenseRefs"):
            w["licenseRefs"] = prev["licenseRefs"]

    existing_cats_by_id: dict[str, dict[str, Any]] = {}
    if categories_path.exists():
        for c in json.loads(categories_path.read_text(encoding="utf-8")):
            existing_cats_by_id[c["id"]] = c
    for c in categories:
        prev = existing_cats_by_id.get(c["id"])
        if prev and prev.get("licenseRef"):
            c["licenseRef"] = prev["licenseRef"]

    categories_path.write_text(json.dumps(categories, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    words_path.write_text(json.dumps(words, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    licenses_path = content_dir / "licenses.json"
    if not licenses_path.exists():
        licenses_path.write_text("{}\n", encoding="utf-8")

    return categories, words


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    cats, wrds = seed_content(root / "content")
    print(f"Seeded {len(cats)} categories, {len(wrds)} words from worti.csv.")
