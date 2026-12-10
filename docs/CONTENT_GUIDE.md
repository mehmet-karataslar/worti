# Worti — Content & Module Authoring Guide

Worti's content pipeline (`tools/content-builder/`) runs independently from the React Native app and prepares all offline photos, German pronunciations, natural sound effects, and license metadata.

## Source of Truth

- **`worti.csv`**: Master vocabulary table (30 categories, 709 words) containing German lemma/article, Turkish translation, English media search query, `kind`, and `sound_status`.
- **`tools/content-builder/vocab_seed.py`**: Defines the 30 category descriptors (`CATEGORIES`) and transforms `worti.csv` into `content/categories.json` and `content/words.json`.

## Adding a New Module or Words (Zero App Code Changes)

1. **Add category metadata** in `tools/content-builder/vocab_seed.py` inside `CATEGORIES` (give it a unique `id`, `germanName`, `germanArticle`, `germanTitle`, `turkishName`, `targetCount`, `wikiTitle`, and `searchQuery`).
2. **Add vocabulary rows** to `worti.csv` referencing the new `category_id` (set `sound_status` to `search_only` if the entity has a real-world sound effect, or `not_applicable` otherwise).
3. **Run the Content Builder**:

```powershell
# Run full pipeline (or limit to the new category)
tools\content-builder\.venv\Scripts\python.exe tools\content-builder\build_content.py --all --categories <new_category_id>
```

4. **Validate integrity**:

```powershell
tools\content-builder\.venv\Scripts\python.exe tools\content-builder\build_content.py --validate-only
```

`build_content.py` automatically:
- Searches Wikimedia Commons, Wikipedia, and Openverse for open-licensed (`CC0`, `Public Domain`, `CC BY`, `CC BY-SA`) real photographs (rejecting `NC`, `ND`, maps, icons, and illustrations).
- Downloads a primary photo and, whenever available, a **distinct second photo** (`_alt`) for Game 3 (*Finde das Paar*).
- Converts all images to optimized WebP (`960px` full, `360px` thumbnail, `800px` category cover).
- Synthesizes German article-aware pronunciations via local **Piper TTS** (`de_DE-thorsten-medium`, CC0) and normalizes MP3s with FFmpeg (`64 kbps` mono speech, `80 kbps` mono natural sounds capped at `4.5s`).
- Regenerates `content/asset-registry.ts` and `docs/LICENSES.md`.

## CLI Flags

- `--seed-only`: Regenerate `content/categories.json` and `content/words.json` from `worti.csv`.
- `--retry-missing`: Re-query only items currently missing a primary image in `.cache/media_manifest.json`.
- `--skip-download`: Re-optimize cached raw media without hitting network APIs.
- `--validate-only`: Verify all JSON references, licenses, WebP headers, MP3 files, and `content/asset-registry.ts`.
