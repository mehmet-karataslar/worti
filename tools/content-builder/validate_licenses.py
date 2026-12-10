"""License validation and attribution generation for Worti content pack."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

# Strictly open, redistributable, commercially-compatible licenses (no NC, no ND).
ALLOWED_LICENSE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("CC0", re.compile(r"\b(cc0|cc-zero|public\s*domain\s*dedication|pdm)\b", re.I)),
    ("Public Domain", re.compile(r"\b(public\s*domain|pd-old|pd-us|pd-self|pd-author|pd-ineligible|pd)\b", re.I)),
    ("CC BY 4.0", re.compile(r"\bcc[\s-]*by[\s-]*4\.0\b", re.I)),
    ("CC BY 3.0", re.compile(r"\bcc[\s-]*by[\s-]*3\.0\b", re.I)),
    ("CC BY 2.5", re.compile(r"\bcc[\s-]*by[\s-]*2\.5\b", re.I)),
    ("CC BY 2.0", re.compile(r"\bcc[\s-]*by[\s-]*2\.0\b", re.I)),
    ("CC BY 1.0", re.compile(r"\bcc[\s-]*by[\s-]*1\.0\b", re.I)),
    ("CC BY-SA 4.0", re.compile(r"\bcc[\s-]*by[\s-]*sa[\s-]*4\.0\b", re.I)),
    ("CC BY-SA 3.0", re.compile(r"\bcc[\s-]*by[\s-]*sa[\s-]*3\.0\b", re.I)),
    ("CC BY-SA 2.5", re.compile(r"\bcc[\s-]*by[\s-]*sa[\s-]*2\.5\b", re.I)),
    ("CC BY-SA 2.0", re.compile(r"\bcc[\s-]*by[\s-]*sa[\s-]*2\.0\b", re.I)),
    ("CC BY-SA 1.0", re.compile(r"\bcc[\s-]*by[\s-]*sa[\s-]*1\.0\b", re.I)),
    ("GFDL", re.compile(r"\bgfdl\b", re.I)),
    ("MIT", re.compile(r"\bmit\b", re.I)),
    ("Apache-2.0", re.compile(r"\bapache[\s-]*2\.0\b", re.I)),
    ("FAL", re.compile(r"\b(free art license|fal)\b", re.I)),
]

DISALLOWED_PATTERNS = re.compile(
    r"(\bnc\b|non-?commercial|\bnd\b|no-?derivatives|fair\s*use|copyrighted|all\s*rights\s*reserved|arr\b|restricted|proprietary)",
    re.I,
)

HTML_TAG_RE = re.compile(r"<[^>]+>")


def strip_html(value: str | None) -> str:
    """Remove HTML markup and collapse whitespace from metadata strings."""
    if not value:
        return ""
    cleaned = HTML_TAG_RE.sub("", str(value))
    return re.sub(r"\s+", " ", cleaned).strip()


def normalize_license(raw_license: str | None, license_url: str | None = None) -> str | None:
    """Normalize a raw license label/URL to an approved license identifier, or None if invalid."""
    combined = f"{raw_license or ''} {license_url or ''}".strip()
    if not combined:
        return None
    if DISALLOWED_PATTERNS.search(combined):
        return None

    # Openverse short codes
    lower = (raw_license or "").strip().lower()
    openverse_map = {
        "cc0": "CC0",
        "pdm": "Public Domain",
        "by": "CC BY 4.0",
        "by-sa": "CC BY-SA 4.0",
    }
    if lower in openverse_map:
        return openverse_map[lower]

    for canonical, pattern in ALLOWED_LICENSE_PATTERNS:
        if pattern.search(combined):
            return canonical

    # Check Creative Commons URLs like creativecommons.org/licenses/by/4.0/ or publicdomain/zero/1.0/
    if license_url:
        u = license_url.lower()
        if "publicdomain/zero" in u or "publicdomain/mark" in u:
            return "CC0" if "zero" in u else "Public Domain"
        m = re.search(r"licenses/(by(?:-sa)?)/(\d\.\d)", u)
        if m:
            kind = m.group(1).upper()
            ver = m.group(2)
            return f"CC {kind} {ver}"

    return None


def validate_license_record(record: dict[str, Any]) -> tuple[bool, str]:
    """Validate a single license record dict from licenses.json."""
    lic = record.get("license", "")
    norm = normalize_license(lic, record.get("licenseUrl"))
    if not norm:
        return False, f"Disallowed or unrecognized license: {lic!r}"
    if not record.get("sourceUrl"):
        return False, "Missing sourceUrl"
    if not record.get("author"):
        return False, "Missing author"
    return True, "ok"


def validate_all_licenses(licenses_path: Path) -> tuple[bool, list[str]]:
    """Validate all records in content/licenses.json."""
    if not licenses_path.exists():
        return False, [f"Licenses file not found: {licenses_path}"]
    data = json.loads(licenses_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    for ref_id, rec in data.items():
        ok, msg = validate_license_record(rec)
        if not ok:
            errors.append(f"{ref_id}: {msg}")
    return len(errors) == 0, errors


def write_licenses_markdown(licenses_path: Path, output_md_path: Path) -> None:
    """Generate human-readable docs/LICENSES.md from content/licenses.json."""
    data: dict[str, dict[str, Any]] = json.loads(licenses_path.read_text(encoding="utf-8"))
    lines = [
        "# Worti Media & Voice Licenses",
        "",
        "All photographs, natural sound effects, and German voice recordings bundled in Worti are open-licensed (CC0, Public Domain, CC BY, or CC BY-SA) or locally generated using the CC0 Piper German voice model.",
        "",
        f"Total verified license records: **{len(data)}**",
        "",
        "## Voice Synthesis",
        "",
        "- **Piper TTS German Voice (`de_DE-thorsten-medium`)**: CC0 1.0 Universal (Thorsten Müller / Open Home Foundation).",
        "- **Synthesized UI Chimes (`chime_success.mp3`, `chime_soft.mp3`)**: Generated locally with FFmpeg (CC0).",
        "",
        "## Media Attribution Table",
        "",
        "| ID | Kind | License | Author | Source |",
        "| --- | --- | --- | --- | --- |",
    ]
    for ref_id in sorted(data.keys()):
        rec = data[ref_id]
        kind = rec.get("mediaType", "media")
        lic = rec.get("license", "Unknown")
        author = str(rec.get("author", "Unknown")).replace("|", "/").replace("\n", " ")[:80]
        src = rec.get("sourceUrl", "")
        title = str(rec.get("title", ref_id)).replace("|", "/").replace("\n", " ")[:60]
        link = f"[{title}]({src})" if src else title
        lines.append(f"| `{ref_id}` | {kind} | {lic} | {author} | {link} |")

    output_md_path.parent.mkdir(parents=True, exist_ok=True)
    output_md_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
