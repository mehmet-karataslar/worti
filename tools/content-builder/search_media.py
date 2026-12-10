"""Strict open-licensed photo and natural sound search for Worti."""

from __future__ import annotations

import hashlib
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any
from urllib.parse import unquote

import requests

from validate_licenses import normalize_license, strip_html

USER_AGENT = "WortiContentBuilder/1.0 (https://github.com/worti-app; educational-german-app)"
DE_WIKI_API = "https://de.wikipedia.org/w/api.php"
EN_WIKI_API = "https://en.wikipedia.org/w/api.php"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
OPENVERSE_IMG_API = "https://api.openverse.org/v1/images/"
OPENVERSE_AUDIO_API = "https://api.openverse.org/v1/audio/"

ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_AUDIO_MIMES = {
    "audio/ogg",
    "application/ogg",
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/flac",
    "audio/x-flac",
    "audio/webm",
}

BAD_IMAGE_NAME_RE = re.compile(
    r"\b(map|locator|distribution|range|diagram|chart|graph|icon|logo|flag|coat[_ -]?of[_ -]?arms|"
    r"emblem|stamp|coin|signature|blank|anatomy|scheme|drawing|sketch|illustration|painting|"
    r"cartoon|clipart|silhouette|symbol|screenshot|wikidata|heraldry|crest|banner|poster|"
    r"grave|tombstone|memorial|monument_plaque|text_document|manuscript|microscope|x-ray|"
    r"mhnt|haeckel|wellcome|oil[_ -]on[_ -]canvas|engraving|lithograph|etching|woodcut|"
    r"fresco|mural|vacuum[_ -]tube|mq-25|f-35|warship|missile|contest[_ -]entry|"
    r"taxidermy|skeleton|skull|fossil|statue|sculpture|bust_of|palacio|codex|köhler|kohler|"
    r"medizinal|abbildung|ombre|tropenmuseum|smithsonian|brooklyn[_ -]museum|babbage|"
    r"boilly|statelibqld|3d[_ -]model|montage|1[5678]\d\d)\b",
    re.I,
)

SPACE_ONLY_IMAGE_RE = re.compile(r"(nebula|galaxy|supernova|constellation|exoplanet|astrophotography)", re.I)

BAD_AUDIO_NAME_RE = re.compile(
    r"(^(File:)?[a-z]{2,3}(-[a-z]{2,4})?[-_]|LL-Q|pronunciation|spoken|speech|"
    r"interview|lecture|audiobook|podcast|anthem|national[_ -]anthem|wikipedia[_ -]article|"
    r"reading|man[_ -]bleat|talking|sega|sonic|mario|video[_ -]game|news[_ -]clip|"
    r"radio|drilling|symphony|concerto|sonata|vacuum[_ -]and[_ -]trumpet|music[_ -]box|"
    r"ringtone|synthesizer|midi|jew.?s[_ -]harp|spoonbill|bussi2|beijing[_ -]subway|"
    r"\([a-z]{2,3}\)\.(wav|ogg|mp3)|-[a-z]{2,3}\.(wav|ogg|mp3)$|ultrasound|type4ntramdoors)",
    re.I,
)

NON_BIRD_REJECT_RE = re.compile(
    r"(\bXC\d+\b|sparrow|buzzard|pipit|warbler|finch|thrush|wren|eagle|hawk|owl|gull|duck|goose|robin|swallow)",
    re.I,
)

GENERIC_QUERY_STOPWORDS = {
    "human", "small", "large", "fresh", "modern", "wooden", "plastic", "metal", "ceramic",
    "glass", "bright", "clean", "open", "closed", "clothed", "animal", "object", "color",
    "shape", "photo", "sound", "building", "storefront", "appliance", "equipment", "tool",
    "machine", "instrument", "toy", "children", "baby", "painted", "smooth", "ripe",
    "white", "black", "blue", "red", "green", "yellow", "orange", "pink", "purple",
    "brown", "gray", "grey", "colorful", "natural", "real", "single", "cute",
}

# Curated authentic sound keywords per English word query / category so mismatched effects are rejected.
SOUND_SYNONYMS: dict[str, list[str]] = {
    "cow": ["cow", "moo", "cattle", "calf", "bovine"],
    "horse": ["horse", "neigh", "whinny", "gallop", "pony", "equus"],
    "sheep": ["sheep", "bleat", "lamb", "baa", "ewe"],
    "domestic chicken": ["chicken", "hen", "cluck", "gallus"],
    "domestic pig": ["pig", "oink", "hog", "swine", "piglet", "boar"],
    "goat": ["goat", "bleat", "capra"],
    "rooster": ["rooster", "cock", "crow"],
    "domestic duck": ["duck", "quack", "mallard", "anas"],
    "domestic goose": ["goose", "honk", "anser"],
    "donkey": ["donkey", "bray", "ass", "equus"],
    "calf cattle": ["calf", "cow", "moo"],
    "lamb sheep": ["lamb", "sheep", "bleat"],
    "baby chick": ["chick", "peep", "chicken"],
    "piglet": ["piglet", "pig", "oink"],
    "turkey bird": ["turkey", "gobble", "meleagris"],
    "tractor": ["tractor", "diesel", "farm"],
    "lion": ["lion", "roar", "panthera"],
    "elephant": ["elephant", "trumpet"],
    "monkey": ["monkey", "ape", "chimpanzee", "macaque", "howler", "gibbon"],
    "tiger": ["tiger", "roar", "growl", "tigris"],
    "leopard": ["leopard", "panthera"],
    "cheetah": ["cheetah", "acinonyx"],
    "hippopotamus": ["hippo", "hippopotamus"],
    "rhinoceros": ["rhino", "rhinoceros"],
    "gorilla": ["gorilla"],
    "chimpanzee": ["chimpanzee", "chimp"],
    "baboon": ["baboon", "papio"],
    "hyena": ["hyena"],
    "crocodile": ["crocodile", "alligator", "hiss"],
    "alligator": ["alligator", "crocodile"],
    "brown bear": ["bear", "grizzly", "growl"],
    "red fox": ["fox", "vulpes"],
    "gray wolf": ["wolf", "howl", "canis"],
    "roe deer": ["deer", "roe", "capreolus"],
    "red deer": ["deer", "stag", "cervus"],
    "wild boar": ["boar", "sus"],
    "red squirrel": ["squirrel", "sciurus"],
    "hedgehog": ["hedgehog", "erinaceus"],
    "european badger": ["badger", "meles"],
    "raccoon": ["raccoon", "procyon"],
    "beaver": ["beaver", "castor"],
    "frog": ["frog", "croak", "ribbit", "rana", "hyla"],
    "common toad": ["toad", "bufo"],
    "snake": ["snake", "rattlesnake", "hiss"],
    "dog": ["dog", "bark", "woof", "canine"],
    "cat": ["cat", "meow", "purr", "kitten", "feline"],
    "guinea pig": ["guinea", "cavy"],
    "budgerigar": ["budgie", "budgerigar", "parakeet"],
    "canary bird": ["canary", "serinus"],
    "cockatiel": ["cockatiel", "nymphicus"],
    "whale": ["whale", "humpback", "orca"],
    "dolphin": ["dolphin", "delphinus", "tursiops"],
    "seal animal": ["seal", "phoca"],
    "walrus": ["walrus", "odobenus"],
    "sea lion": ["sea lion", "zalophus"],
    "honey bee": ["bee", "buzz", "apis"],
    "mosquito": ["mosquito", "buzz", "culex"],
    "bumblebee": ["bumblebee", "bombus", "buzz"],
    "grasshopper": ["grasshopper", "locust"],
    "cricket insect": ["cricket", "gryllus", "chirp"],
    "cicada": ["cicada"],
    "fly": ["housefly", "fly", "musca", "buzz"],
    "wasp": ["wasp", "vespula", "hornet"],
    "refrigerator": ["refrigerator", "fridge", "hum"],
    "washing machine": ["washing", "washer", "laundry"],
    "dishwasher": ["dishwasher"],
    "oven": ["oven"],
    "microwave oven": ["microwave"],
    "vacuum cleaner": ["vacuum", "hoover"],
    "electric kettle": ["kettle", "boiling"],
    "coffee maker": ["coffee", "espresso", "percolator"],
    "blender appliance": ["blender", "mixer"],
    "clothes dryer": ["dryer"],
    "electric fan": ["fan"],
    "sewing machine": ["sewing"],
    "hair dryer": ["hairdryer", "hair dryer", "blow dryer"],
    "shower": ["shower", "water"],
    "toilet": ["toilet", "flush"],
    "car": ["car", "automobile", "engine", "horn", "sedan", "drive"],
    "city bus": ["bus", "transit"],
    "school bus": ["bus"],
    "train": ["train", "locomotive", "railway"],
    "tram": ["tram", "streetcar", "trolley"],
    "subway train": ["subway", "metro", "underground"],
    "bicycle": ["bicycle", "bike", "bell"],
    "motorcycle": ["motorcycle", "motorbike", "scooter"],
    "motor scooter": ["scooter", "vespa", "moped"],
    "truck": ["truck", "lorry"],
    "ambulance": ["ambulance", "siren"],
    "fire truck": ["fire", "siren", "firetruck"],
    "police car": ["police", "siren"],
    "airplane": ["airplane", "aircraft", "jet", "plane"],
    "helicopter": ["helicopter", "chopper"],
    "ship": ["ship", "horn", "foghorn", "boat"],
    "motorboat": ["motorboat", "boat", "outboard"],
    "excavator": ["excavator", "digger"],
    "bulldozer": ["bulldozer"],
    "dump truck": ["truck", "dump"],
    "concrete mixer": ["mixer", "cement"],
    "road roller": ["roller"],
    "forklift": ["forklift"],
    "rain": ["rain", "rainfall", "raindrops"],
    "thunderstorm lightning": ["lightning", "thunder"],
    "thunder storm": ["thunder", "thunderstorm"],
    "wind blowing trees": ["wind", "breeze", "gale"],
    "hailstorm": ["hail"],
    "waterfall": ["waterfall", "cascade"],
    "river": ["river", "stream", "brook"],
    "ocean sea": ["ocean", "waves", "surf", "sea"],
    "baby": ["baby", "infant", "laugh", "giggle", "cry"],
    "wall clock": ["clock", "tick", "chime"],
    "grand piano": ["piano"],
    "acoustic guitar": ["guitar"],
    "violin": ["violin", "fiddle"],
    "cello": ["cello"],
    "flute": ["flute"],
    "recorder flute": ["recorder", "flute"],
    "trumpet": ["trumpet"],
    "saxophone": ["saxophone", "sax"],
    "clarinet": ["clarinet"],
    "drum": ["drum", "snare", "percussion"],
    "xylophone": ["xylophone", "marimba"],
    "harp": ["harp"],
    "accordion": ["accordion"],
    "harmonica": ["harmonica"],
    "tambourine": ["tambourine"],
    "musical triangle": ["triangle", "chime"],
    "maracas": ["maraca", "maracas", "shaker"],
    "ukulele": ["ukulele"],
    "electric guitar": ["guitar"],
    "keyboard piano": ["keyboard", "piano", "synthesizer"],
    "baby chick": ["chick", "peep", "cheep", "chicken"],
    "wild turkey": ["turkey", "gobble"],
    "rattlesnake": ["rattlesnake", "snake", "rattle"],
    "mosquito": ["mosquito", "buzz"],
    "grasshopper": ["grasshopper", "locust"],
    "vacuum cleaner": ["vacuum", "hoover"],
    "fire truck": ["fire", "siren"],
    "power drill": ["drill"],
    "ocean waves": ["ocean", "waves", "surf"],
    "rain falling": ["rain", "raindrop"],
    "thunder": ["thunder", "thunderstorm"],
    "concert harp": ["harp"],
    "rocket launch": ["rocket", "launch", "liftoff"],
}

_SESSION = requests.Session()
_SESSION.headers.update({"User-Agent": USER_AGENT})


def _get_json(url: str, params: dict[str, Any], timeout: int = 20, retries: int = 4) -> dict[str, Any] | None:
    """Perform GET with polite retry/backoff on 429 and transient errors."""
    delay = 1.0
    for attempt in range(retries):
        try:
            resp = _SESSION.get(url, params=params, timeout=timeout)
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
                return None
            resp.raise_for_status()
            return resp.json()
        except (requests.RequestException, ValueError):
            if attempt == retries - 1:
                return None
            time.sleep(delay)
            delay *= 1.5
    return None


def _extract_core_tokens(query: str, german_singular: str = "") -> list[str]:
    raw_tokens = re.findall(r"[a-zA-ZäöüÄÖÜß]{3,}", f"{query} {german_singular}")
    filtered = [t.lower() for t in raw_tokens if t.lower() not in GENERIC_QUERY_STOPWORDS]
    if filtered:
        return list(dict.fromkeys(filtered))
    return list(dict.fromkeys(t.lower() for t in raw_tokens))


def _matches_any_token(text: str, tokens: list[str]) -> int:
    """Count whole-word or prefix token matches inside normalized text."""
    norm = re.sub(r"[_.\-/]+", " ", text.lower())
    hits = 0
    for tok in tokens:
        if re.search(rf"(?<![a-zäöüß]){re.escape(tok)}", norm):
            hits += 1
    return hits


def _extract_commons_candidate(
    page: dict[str, Any],
    require_image: bool = True,
    category_id: str = "",
) -> dict[str, Any] | None:
    """Extract and validate a Wikimedia Commons imageinfo/audioinfo candidate."""
    title = page.get("title", "")
    infos = page.get("imageinfo") or []
    if not infos:
        return None
    info = infos[0]
    mime = (info.get("mime") or "").lower()
    ext = info.get("extmetadata") or {}

    raw_lic = strip_html((ext.get("LicenseShortName") or {}).get("value"))
    lic_url = strip_html((ext.get("LicenseUrl") or {}).get("value"))
    norm_lic = normalize_license(raw_lic, lic_url)
    if not norm_lic:
        return None

    author = (
        strip_html((ext.get("Artist") or {}).get("value"))
        or strip_html((ext.get("Credit") or {}).get("value"))
        or "Wikimedia Commons Contributor"
    )
    desc = strip_html((ext.get("ImageDescription") or {}).get("value"))
    source_url = info.get("descriptionurl") or f"https://commons.wikimedia.org/wiki/{title.replace(' ', '_')}"

    if require_image:
        if mime not in ALLOWED_IMAGE_MIMES:
            return None
        if BAD_IMAGE_NAME_RE.search(title):
            return None
        if category_id != "space" and SPACE_ONLY_IMAGE_RE.search(title):
            return None
        if category_id != "city" and re.search(r"(palacio|palace|basilica|cathedral)", title, re.I):
            return None
        width = int(info.get("width") or 0)
        height = int(info.get("height") or 0)
        if width < 400 or height < 300:
            return None
        ratio = width / max(height, 1)
        if ratio < 0.42 or ratio > 2.4:
            return None
        download_url = info.get("thumburl") or info.get("url")
        if not download_url:
            return None
        return {
            "provider": "wikimedia",
            "title": title,
            "description": desc[:240],
            "url": download_url,
            "originalUrl": info.get("url"),
            "sourceUrl": source_url,
            "license": norm_lic,
            "licenseUrl": lic_url,
            "author": author[:120],
            "width": width,
            "height": height,
            "sha1": info.get("sha1") or hashlib.sha1(download_url.encode()).hexdigest(),
            "mime": mime,
        }

    # Audio candidate
    if mime not in ALLOWED_AUDIO_MIMES:
        return None
    clean_name = title.replace("File:", "")
    if BAD_AUDIO_NAME_RE.search(clean_name):
        return None
    duration = float(info.get("duration") or 0.0)
    if duration > 0 and (duration < 0.35 or duration > 60.0):
        return None
    download_url = info.get("url")
    if not download_url:
        return None
    return {
        "provider": "wikimedia_audio",
        "title": title,
        "description": desc[:240],
        "url": download_url,
        "sourceUrl": source_url,
        "license": norm_lic,
        "licenseUrl": lic_url,
        "author": author[:120],
        "duration": duration,
        "sha1": info.get("sha1") or hashlib.sha1(download_url.encode()).hexdigest(),
        "mime": mime,
    }


def _fetch_commons_file_info(file_title: str, category_id: str = "") -> dict[str, Any] | None:
    """Query Wikimedia Commons directly for a File:... title."""
    normalized_title = file_title if file_title.startswith("File:") else f"File:{file_title}"
    data = _get_json(
        COMMONS_API,
        {
            "action": "query",
            "format": "json",
            "titles": normalized_title,
            "prop": "imageinfo",
            "iiprop": "url|size|mime|sha1|extmetadata",
            "iiurlwidth": 1024,
        },
    )
    if not data:
        return None
    pages = (data.get("query") or {}).get("pages") or {}
    for page in pages.values():
        if "missing" in page:
            return None
        cand = _extract_commons_candidate(page, require_image=True, category_id=category_id)
        if cand:
            return cand
    return None


def resolve_prechecked_image(
    prechecked_url: str | None,
    prechecked_source: str | None = None,
    prechecked_license: str | None = None,
    category_id: str = "",
) -> dict[str, Any] | None:
    """Resolve a pre-checked Wikimedia Special:FilePath URL from worti.csv or curated_overrides."""
    if not prechecked_url:
        return None
    if "Special:FilePath/" in prechecked_url:
        filename = unquote(prechecked_url.split("Special:FilePath/", 1)[1].split("?", 1)[0])
        cand = _fetch_commons_file_info(filename, category_id=category_id)
        if cand:
            return cand
    if prechecked_url.startswith("File:"):
        return _fetch_commons_file_info(prechecked_url, category_id=category_id)
    norm_lic = normalize_license(prechecked_license)
    if norm_lic:
        return {
            "provider": "wikimedia_prechecked",
            "title": prechecked_url.rsplit("/", 1)[-1],
            "url": prechecked_url,
            "originalUrl": prechecked_url,
            "sourceUrl": prechecked_source or prechecked_url,
            "license": norm_lic,
            "licenseUrl": "",
            "author": "Wikimedia Commons Contributor",
            "width": 1024,
            "height": 768,
            "sha1": hashlib.sha1(prechecked_url.encode()).hexdigest(),
            "mime": "image/jpeg",
        }
    return None


def _wiki_exact_lead_image(api_url: str, title: str, category_id: str = "") -> dict[str, Any] | None:
    """Fetch curated lead image from an exact Wikipedia page (skipping disambiguations)."""
    if not title:
        return None
    data = _get_json(
        api_url,
        {
            "action": "query",
            "format": "json",
            "titles": title,
            "redirects": 1,
            "prop": "pageimages|pageprops",
            "piprop": "name|original",
        },
    )
    if not data:
        return None
    pages = (data.get("query") or {}).get("pages") or {}
    for page in pages.values():
        if "missing" in page:
            continue
        props = page.get("pageprops") or {}
        if "disambiguation" in props:
            continue
        pageimage = page.get("pageimage")
        if pageimage:
            cand = _fetch_commons_file_info(pageimage, category_id=category_id)
            if cand:
                return cand
    return None


def search_wikipedia_lead(
    english_query: str,
    german_singular: str,
    category_id: str = "",
) -> dict[str, Any] | None:
    """Try German Wikipedia exact lemma, then English Wikipedia exact title, then EN search lead."""
    # Tier 1: German Wikipedia exact article (e.g., "Backofen", "Staubsauger", "Rochen")
    if german_singular and " " not in german_singular:
        cand = _wiki_exact_lead_image(DE_WIKI_API, german_singular, category_id=category_id)
        if cand:
            return cand

    # Tier 2: English Wikipedia exact article
    for variant in (english_query, english_query.title()):
        cand = _wiki_exact_lead_image(EN_WIKI_API, variant, category_id=category_id)
        if cand:
            return cand

    # Tier 2b: English Wikipedia search top hit (skipping disambiguations & checking token overlap)
    data = _get_json(
        EN_WIKI_API,
        {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrsearch": english_query,
            "gsrlimit": 3,
            "redirects": 1,
            "prop": "pageimages|pageprops",
            "piprop": "name",
        },
    )
    if not data:
        return None
    tokens = _extract_core_tokens(english_query, german_singular)
    pages = sorted(
        ((data.get("query") or {}).get("pages") or {}).values(),
        key=lambda p: p.get("index", 999),
    )
    for page in pages:
        if "disambiguation" in (page.get("pageprops") or {}):
            continue
        page_title = page.get("title", "")
        if tokens and _matches_any_token(page_title, tokens) == 0:
            continue
        pageimage = page.get("pageimage")
        if pageimage:
            cand = _fetch_commons_file_info(pageimage, category_id=category_id)
            if cand:
                return cand
    return None


def search_commons_images(
    query: str,
    german_singular: str = "",
    category_id: str = "",
    limit: int = 15,
    require_token_match: bool = True,
) -> list[dict[str, Any]]:
    """Search Wikimedia Commons bitmap files and rank by strict token relevance."""
    if not query:
        return []
    data = _get_json(
        COMMONS_API,
        {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrnamespace": 6,
            "gsrsearch": f"{query} filetype:bitmap",
            "gsrlimit": limit,
            "prop": "imageinfo",
            "iiprop": "url|size|mime|sha1|extmetadata",
            "iiurlwidth": 1024,
        },
    )
    if not data:
        return []
    tokens = _extract_core_tokens(query, german_singular)
    pages = sorted(
        ((data.get("query") or {}).get("pages") or {}).values(),
        key=lambda p: p.get("index", 999),
    )
    scored: list[tuple[int, dict[str, Any]]] = []
    for idx, page in enumerate(pages):
        cand = _extract_commons_candidate(page, require_image=True, category_id=category_id)
        if not cand:
            continue
        title_hits = _matches_any_token(cand["title"], tokens)
        desc_hits = _matches_any_token(cand.get("description", ""), tokens)
        if require_token_match and tokens and title_hits == 0 and desc_hits == 0:
            continue
        score = title_hits * 10 + desc_hits * 3 - idx
        if cand["mime"] == "image/jpeg":
            score += 2
        scored.append((score, cand))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [c for _, c in scored]


def search_openverse_images(
    query: str,
    german_singular: str = "",
    category_id: str = "",
    limit: int = 10,
) -> list[dict[str, Any]]:
    """Fallback search on Openverse open-licensed image index with strict token match."""
    if not query:
        return []
    data = _get_json(
        OPENVERSE_IMG_API,
        {
            "q": query,
            "license": "cc0,pdm,by,by-sa",
            "mature": "false",
            "page_size": limit,
        },
        timeout=20,
        retries=2,
    )
    if not data:
        return []
    tokens = _extract_core_tokens(query, german_singular)
    results: list[dict[str, Any]] = []
    for item in data.get("results") or []:
        url = item.get("url")
        if not url:
            continue
        title = item.get("title") or ""
        if BAD_IMAGE_NAME_RE.search(title):
            continue
        if category_id != "space" and SPACE_ONLY_IMAGE_RE.search(title):
            continue
        if tokens and _matches_any_token(title, tokens) == 0:
            continue
        width = int(item.get("width") or 0)
        height = int(item.get("height") or 0)
        if width and height:
            if width < 400 or height < 300:
                continue
            ratio = width / max(height, 1)
            if ratio < 0.42 or ratio > 2.4:
                continue
        norm_lic = normalize_license(item.get("license"), item.get("license_url"))
        if not norm_lic:
            continue
        results.append(
            {
                "provider": "openverse",
                "title": title[:120],
                "url": item.get("thumbnail") or url,
                "originalUrl": url,
                "sourceUrl": item.get("foreign_landing_url") or url,
                "license": norm_lic,
                "licenseUrl": item.get("license_url") or "",
                "author": (item.get("creator") or "Openverse Contributor")[:120],
                "width": width or 800,
                "height": height or 600,
                "sha1": hashlib.sha1(url.encode()).hexdigest(),
                "mime": "image/jpeg",
            }
        )
    return results


def _sound_expected_tokens(image_query: str, german_singular: str) -> list[str]:
    q_low = image_query.lower().strip()
    if q_low in SOUND_SYNONYMS:
        return SOUND_SYNONYMS[q_low]
    return _extract_core_tokens(image_query, german_singular)


def _is_valid_sound_candidate(
    cand: dict[str, Any],
    expected_tokens: list[str],
    category_id: str,
) -> bool:
    title = cand.get("title", "")
    clean = title.replace("File:", "")
    if BAD_AUDIO_NAME_RE.search(clean):
        return False
    if category_id != "birds" and NON_BIRD_REJECT_RE.search(clean):
        if not any(tok in clean.lower() for tok in expected_tokens):
            return False
    combined = f"{clean} {cand.get('description', '')}"
    return _matches_any_token(combined, expected_tokens) > 0


def search_commons_audio(
    query: str,
    expected_tokens: list[str],
    category_id: str,
    limit: int = 12,
) -> list[dict[str, Any]]:
    """Search Wikimedia Commons for authentic non-speech animal/object/environment audio."""
    if not query:
        return []
    data = _get_json(
        COMMONS_API,
        {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrnamespace": 6,
            "gsrsearch": f"{query} filetype:audio",
            "gsrlimit": limit,
            "prop": "imageinfo",
            "iiprop": "url|size|mime|sha1|extmetadata|mediatype",
        },
    )
    if not data:
        return []
    pages = sorted(
        ((data.get("query") or {}).get("pages") or {}).values(),
        key=lambda p: p.get("index", 999),
    )
    results: list[dict[str, Any]] = []
    for page in pages:
        cand = _extract_commons_candidate(page, require_image=False, category_id=category_id)
        if cand and _is_valid_sound_candidate(cand, expected_tokens, category_id):
            results.append(cand)
    return results


def search_openverse_audio(
    query: str,
    expected_tokens: list[str],
    category_id: str,
    limit: int = 10,
) -> list[dict[str, Any]]:
    """Search Openverse audio API for verified open-licensed sound effects."""
    if not query:
        return []
    data = _get_json(
        OPENVERSE_AUDIO_API,
        {
            "q": query,
            "license": "cc0,pdm,by,by-sa",
            "mature": "false",
            "page_size": limit,
        },
        timeout=20,
        retries=2,
    )
    if not data:
        return []
    results: list[dict[str, Any]] = []
    for item in data.get("results") or []:
        url = item.get("url")
        if not url:
            continue
        title = item.get("title") or ""
        duration_ms = float(item.get("duration") or 0.0)
        duration_s = duration_ms / 1000.0 if duration_ms > 200 else duration_ms
        if duration_s > 0 and (duration_s < 0.35 or duration_s > 60.0):
            continue
        norm_lic = normalize_license(item.get("license"), item.get("license_url"))
        if not norm_lic:
            continue
        cand = {
            "provider": "openverse_audio",
            "title": title[:120],
            "description": "",
            "url": url,
            "sourceUrl": item.get("foreign_landing_url") or url,
            "license": norm_lic,
            "licenseUrl": item.get("license_url") or "",
            "author": (item.get("creator") or "Openverse Audio Contributor")[:120],
            "duration": duration_s,
            "sha1": hashlib.sha1(url.encode()).hexdigest(),
            "mime": item.get("filetype") or "audio/mpeg",
        }
        if _is_valid_sound_candidate(cand, expected_tokens, category_id):
            results.append(cand)
    return results


def find_images_for_item(
    image_query: str,
    german_singular: str = "",
    category_id: str = "",
    prechecked_url: str | None = None,
    prechecked_source: str | None = None,
    prechecked_license: str | None = None,
    override: dict[str, Any] | None = None,
    need_alt: bool = True,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """Find primary photo and distinct secondary photo using Override -> Tier 0..4."""
    primary: dict[str, Any] | None = None
    eff_query = (override or {}).get("imageQuery") or image_query

    if override and override.get("imageFile"):
        primary = _fetch_commons_file_info(override["imageFile"], category_id=category_id)
    if primary is None:
        primary = resolve_prechecked_image(
            prechecked_url, prechecked_source, prechecked_license, category_id=category_id
        )
    if primary is None and not (override and override.get("imageQuery")):
        primary = search_wikipedia_lead(eff_query, german_singular, category_id=category_id)

    commons_candidates = search_commons_images(
        eff_query,
        german_singular=german_singular,
        category_id=category_id,
        limit=15,
        require_token_match=True,
    )
    if primary is None and commons_candidates:
        primary = commons_candidates[0]

    ov_candidates: list[dict[str, Any]] = []
    if primary is None:
        ov_candidates = search_openverse_images(
            eff_query, german_singular=german_singular, category_id=category_id, limit=10
        )
        if ov_candidates:
            primary = ov_candidates[0]

    # Relaxed Commons fallback only if all strict searches failed
    if primary is None:
        relaxed = search_commons_images(
            eff_query,
            german_singular=german_singular,
            category_id=category_id,
            limit=10,
            require_token_match=False,
        )
        if relaxed:
            primary = relaxed[0]
            commons_candidates.extend(relaxed)

    alt: dict[str, Any] | None = None
    if need_alt and primary is not None:
        primary_sig = (primary.get("sha1"), primary.get("title"), primary.get("url"))
        for cand in commons_candidates:
            sig = (cand.get("sha1"), cand.get("title"), cand.get("url"))
            if sig[0] != primary_sig[0] and sig[1] != primary_sig[1] and sig[2] != primary_sig[2]:
                alt = cand
                break
        if alt is None:
            if not ov_candidates:
                ov_candidates = search_openverse_images(
                    eff_query, german_singular=german_singular, category_id=category_id, limit=8
                )
            for cand in ov_candidates:
                sig = (cand.get("sha1"), cand.get("title"), cand.get("url"))
                if sig[0] != primary_sig[0] and sig[2] != primary_sig[2]:
                    alt = cand
                    break

    return primary, alt


def find_sound_for_word(
    sound_query: str | None,
    image_query: str = "",
    german_singular: str = "",
    category_id: str = "",
    override: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    """Find a verified authentic natural sound effect (returns None if no clean match)."""
    if override and override.get("disableSound"):
        return None
    if override and override.get("soundFile"):
        data = _get_json(
            COMMONS_API,
            {
                "action": "query",
                "format": "json",
                "titles": override["soundFile"] if override["soundFile"].startswith("File:") else f"File:{override['soundFile']}",
                "prop": "imageinfo",
                "iiprop": "url|size|mime|sha1|extmetadata|mediatype",
            },
        )
        if data:
            for page in ((data.get("query") or {}).get("pages") or {}).values():
                cand = _extract_commons_candidate(page, require_image=False, category_id=category_id)
                if cand:
                    return cand

    eff_sound_query = (override or {}).get("soundQuery") or sound_query
    if not eff_sound_query:
        return None

    expected_tokens = _sound_expected_tokens(
        (override or {}).get("soundQuery") or image_query,
        "" if (override and override.get("soundQuery")) else german_singular,
    )
    base_q = eff_sound_query.removesuffix(" sound").strip()

    for q in (eff_sound_query, base_q):
        if not q:
            continue
        commons = search_commons_audio(q, expected_tokens, category_id, limit=12)
        if commons:
            return commons[0]

    ov = search_openverse_audio(eff_sound_query, expected_tokens, category_id, limit=10)
    if ov:
        return ov[0]

    return None


def search_all_media(
    categories: list[dict[str, Any]],
    words: list[dict[str, Any]],
    cache_path: Path,
    category_filter: set[str] | None = None,
    limit: int | None = None,
    max_workers: int = 4,
    retry_missing: bool = False,
    rebuild_manifest: bool = False,
    overrides_path: Path | None = None,
) -> dict[str, Any]:
    """Search and cache media candidates for categories and words."""
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    if cache_path.exists() and not rebuild_manifest:
        manifest = json.loads(cache_path.read_text(encoding="utf-8"))
    elif cache_path.exists() and rebuild_manifest:
        old = json.loads(cache_path.read_text(encoding="utf-8"))
        manifest = {"categories": old.get("categories", {}), "words": {}}
    else:
        manifest = {"categories": {}, "words": {}}

    overrides: dict[str, Any] = {}
    if overrides_path and overrides_path.exists():
        overrides = json.loads(overrides_path.read_text(encoding="utf-8"))

    def needs_cat(cid: str) -> bool:
        if cid not in manifest["categories"]:
            return True
        return retry_missing and not (manifest["categories"][cid] or {}).get("primary")

    def needs_word(wid: str) -> bool:
        if wid in overrides:
            return True
        if wid not in manifest["words"]:
            return True
        return retry_missing and not (manifest["words"][wid] or {}).get("primary")

    target_cats = [
        c for c in categories
        if (not category_filter or c["id"] in category_filter) and needs_cat(c["id"])
    ]
    target_words = [
        w for w in words
        if (not category_filter or any(cid in category_filter for cid in w["categories"]))
        and needs_word(w["id"])
    ]
    if limit is not None:
        target_words = target_words[:limit]

    def process_cat(cat: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        primary, _ = find_images_for_item(
            cat.get("searchQuery", cat["germanName"]),
            german_singular=cat["germanName"],
            category_id=cat["id"],
            need_alt=False,
        )
        return cat["id"], {"primary": primary}

    def process_word(word: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        wid = word["id"]
        cat_id = word["categories"][0] if word["categories"] else ""
        hints = word.get("mediaHints") or {}
        ov = overrides.get(wid)
        primary, alt = find_images_for_item(
            hints.get("imageQuery", word["german"]["singular"]),
            german_singular=word["german"]["singular"],
            category_id=cat_id,
            prechecked_url=hints.get("precheckedImageUrl"),
            prechecked_source=hints.get("precheckedSourcePage"),
            prechecked_license=hints.get("precheckedLicense"),
            override=ov,
            need_alt=True,
        )
        sound = (
            find_sound_for_word(
                hints.get("soundQuery"),
                image_query=hints.get("imageQuery", ""),
                german_singular=word["german"]["singular"],
                category_id=cat_id,
                override=ov,
            )
            if word.get("hasNaturalSound")
            else None
        )
        return wid, {"primary": primary, "alt": alt, "sound": sound}

    if target_cats:
        print(f"Searching media for {len(target_cats)} categories...")
        with ThreadPoolExecutor(max_workers=max_workers) as pool:
            futures = [pool.submit(process_cat, c) for c in target_cats]
            for fut in as_completed(futures):
                cid, entry = fut.result()
                manifest["categories"][cid] = entry
        cache_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    if target_words:
        print(f"Searching media for {len(target_words)} words...")
        done = 0
        with ThreadPoolExecutor(max_workers=max_workers) as pool:
            futures = [pool.submit(process_word, w) for w in target_words]
            for fut in as_completed(futures):
                wid, entry = fut.result()
                manifest["words"][wid] = entry
                done += 1
                if done % 25 == 0 or done == len(target_words):
                    print(f"  Searched {done}/{len(target_words)} words...")
                    cache_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    return manifest
