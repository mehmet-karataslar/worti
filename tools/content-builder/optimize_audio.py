"""Piper TTS synthesis and FFmpeg MP3 optimization for Worti."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Any

from piper_tts.voice import PiperVoice

INSTRUCTION_SCRIPTS: dict[str, str] = {
    "greeting": "Hallo! Was entdecken wir heute?",
    "wo_ist": "Wo ist",
    "guess_sound_prompt": "Welches Geräusch hörst du?",
    "match_photos_prompt": "Finde die gleichen Bilder!",
    "bravo_1": "Super!",
    "bravo_2": "Richtig!",
    "bravo_3": "Toll gemacht!",
    "try_again": "Versuch es nochmal!",
    "favorites_empty": "Tippe auf das Herz, um deine Lieblingswörter zu speichern.",
}


def find_ffmpeg_bins() -> tuple[str, str]:
    """Locate ffmpeg and ffprobe binaries on Windows/POSIX."""
    ffmpeg = shutil.which("ffmpeg")
    ffprobe = shutil.which("ffprobe")
    if not ffmpeg:
        winget_links = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Links"
        cand = winget_links / "ffmpeg.exe"
        if cand.exists():
            ffmpeg = str(cand)
            ffprobe_cand = winget_links / "ffprobe.exe"
            if ffprobe_cand.exists():
                ffprobe = str(ffprobe_cand)
    if not ffmpeg:
        raise FileNotFoundError("ffmpeg executable not found on PATH or WinGet Links.")
    if not ffprobe:
        ffprobe = ffmpeg.replace("ffmpeg", "ffprobe")
    return ffmpeg, ffprobe


def probe_duration(audio_path: Path, ffprobe_bin: str) -> float:
    """Return audio duration in seconds using ffprobe, or 0.0 on failure."""
    try:
        res = subprocess.run(
            [
                ffprobe_bin,
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(audio_path),
            ],
            capture_output=True,
            text=True,
            check=True,
            timeout=15,
        )
        return float(res.stdout.strip() or 0.0)
    except Exception:
        return 0.0


def _speech_text(raw: str) -> str:
    """Ensure clean German capitalization for TTS pronunciation."""
    cleaned = raw.strip()
    if not cleaned:
        return cleaned
    return cleaned[0].upper() + cleaned[1:]


def synthesize_german_mp3(
    voice: PiperVoice,
    text: str,
    out_mp3: Path,
    ffmpeg_bin: str,
) -> bool:
    """Synthesize German text via Piper TTS and encode normalized 64kbps mono MP3."""
    if out_mp3.exists() and out_mp3.stat().st_size > 512:
        return True
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav_path = Path(tmp.name)
    try:
        with wave.open(str(wav_path), "wb") as wf:
            voice.synthesize_wav(_speech_text(text), wf)

        af_chain = (
            "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,"
            "areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,areverse,"
            "loudnorm=I=-16:TP=-1.5:LRA=11"
        )
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-v",
                "error",
                "-i",
                str(wav_path),
                "-af",
                af_chain,
                "-ac",
                "1",
                "-ar",
                "24000",
                "-b:a",
                "64k",
                str(out_mp3),
            ],
            check=True,
            capture_output=True,
            timeout=30,
        )
        return out_mp3.exists() and out_mp3.stat().st_size > 400
    except Exception:
        if out_mp3.exists():
            out_mp3.unlink(missing_ok=True)
        return False
    finally:
        wav_path.unlink(missing_ok=True)


def generate_chimes(instructions_dir: Path, ffmpeg_bin: str) -> None:
    """Synthesize pleasant CC0 UI chime sound effects with FFmpeg."""
    instructions_dir.mkdir(parents=True, exist_ok=True)

    success_mp3 = instructions_dir / "chime_success.mp3"
    if not success_mp3.exists() or success_mp3.stat().st_size < 512:
        # Gentle C5 -> E5 -> G5 rising chime
        filter_complex = (
            "sine=f=523.25:d=0.18,afade=t=in:st=0:d=0.01,afade=t=out:st=0.08:d=0.10[a];"
            "sine=f=659.25:d=0.18,afade=t=in:st=0:d=0.01,afade=t=out:st=0.08:d=0.10[b];"
            "sine=f=783.99:d=0.32,afade=t=in:st=0:d=0.01,afade=t=out:st=0.14:d=0.18[c];"
            "[a][b][c]concat=n=3:v=0:a=1,volume=0.35"
        )
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-v",
                "error",
                "-filter_complex",
                filter_complex,
                "-ac",
                "1",
                "-ar",
                "24000",
                "-b:a",
                "64k",
                str(success_mp3),
            ],
            check=True,
            capture_output=True,
            timeout=20,
        )

    soft_mp3 = instructions_dir / "chime_soft.mp3"
    if not soft_mp3.exists() or soft_mp3.stat().st_size < 512:
        # Soft low-volume neutral tap note
        filter_complex = "sine=f=330:d=0.14,afade=t=in:st=0:d=0.01,afade=t=out:st=0.04:d=0.10,volume=0.22"
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-v",
                "error",
                "-filter_complex",
                filter_complex,
                "-ac",
                "1",
                "-ar",
                "24000",
                "-b:a",
                "64k",
                str(soft_mp3),
            ],
            check=True,
            capture_output=True,
            timeout=20,
        )


def _find_raw_audio(raw_audio_dir: Path, wid: str) -> Path | None:
    for ext in (".ogg", ".mp3", ".wav", ".flac", ".webm"):
        cand = raw_audio_dir / f"{wid}{ext}"
        if cand.exists() and cand.stat().st_size > 256:
            return cand
    return None


def optimize_natural_sound(
    src_audio: Path,
    out_mp3: Path,
    ffmpeg_bin: str,
    ffprobe_bin: str,
) -> bool:
    """Trim silence, cap at 4.5s with fade-out, normalize, and encode 80kbps mono MP3."""
    if out_mp3.exists() and out_mp3.stat().st_size > 512:
        dur = probe_duration(out_mp3, ffprobe_bin)
        if dur >= 0.25:
            return True

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    af_chain = (
        "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,"
        "atrim=0:4.5,afade=t=out:st=4.25:d=0.25,loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    try:
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-v",
                "error",
                "-i",
                str(src_audio),
                "-vn",
                "-t",
                "4.5",
                "-af",
                af_chain,
                "-ac",
                "1",
                "-ar",
                "24000",
                "-b:a",
                "80k",
                str(out_mp3),
            ],
            check=True,
            capture_output=True,
            timeout=30,
        )
        dur = probe_duration(out_mp3, ffprobe_bin)
        if dur < 0.25 or out_mp3.stat().st_size < 512:
            out_mp3.unlink(missing_ok=True)
            return False
        return True
    except Exception:
        out_mp3.unlink(missing_ok=True)
        return False


def optimize_all_audio(
    categories: list[dict[str, Any]],
    words: list[dict[str, Any]],
    manifest: dict[str, Any],
    raw_dir: Path,
    assets_dir: Path,
    piper_model_path: Path,
    licenses: dict[str, Any],
) -> dict[str, int]:
    """Generate all German pronunciations, UI instructions, chimes, and natural sound effects."""
    ffmpeg_bin, ffprobe_bin = find_ffmpeg_bins()
    pron_dir = assets_dir / "audio" / "pronunciation"
    effects_dir = assets_dir / "audio" / "effects"
    instr_dir = assets_dir / "audio" / "instructions"
    pron_dir.mkdir(parents=True, exist_ok=True)
    effects_dir.mkdir(parents=True, exist_ok=True)
    instr_dir.mkdir(parents=True, exist_ok=True)

    print("Loading Piper German TTS voice model...")
    voice = PiperVoice.load(str(piper_model_path))

    licenses["piper_de_thorsten"] = {
        "id": "piper_de_thorsten",
        "mediaType": "voice",
        "title": "Piper TTS German Voice (de_DE-thorsten-medium)",
        "license": "CC0",
        "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
        "author": "Thorsten Müller / Open Home Foundation",
        "sourceUrl": "https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium",
        "provider": "piper",
    }

    counts = {
        "cat_audio_ok": 0,
        "word_pron_ok": 0,
        "word_pron_fail": 0,
        "instr_ok": 0,
        "effects_ok": 0,
        "effects_missing": 0,
    }

    # 1. Chimes & instructions
    generate_chimes(instr_dir, ffmpeg_bin)
    for key, text in INSTRUCTION_SCRIPTS.items():
        if synthesize_german_mp3(voice, text, instr_dir / f"{key}.mp3", ffmpeg_bin):
            counts["instr_ok"] += 1

    # 2. Category German title pronunciations
    for cat in categories:
        out_mp3 = pron_dir / f"cat_{cat['id']}.mp3"
        if synthesize_german_mp3(voice, cat["germanTitle"], out_mp3, ffmpeg_bin):
            counts["cat_audio_ok"] += 1

    # 3. Word German pronunciations + Natural sound effects
    raw_audio_dir = raw_dir / "audio"
    for idx, word in enumerate(words, start=1):
        wid = word["id"]
        pron_mp3 = pron_dir / f"{wid}.mp3"
        if synthesize_german_mp3(voice, word["german"]["fullName"], pron_mp3, ffmpeg_bin):
            counts["word_pron_ok"] += 1
        else:
            counts["word_pron_fail"] += 1

        # Natural sounds
        existing_refs = [r for r in (word.get("licenseRefs") or []) if not r.endswith("_sound") and r != "piper_de_thorsten"]
        existing_refs.append("piper_de_thorsten")

        raw_snd = _find_raw_audio(raw_audio_dir, wid)
        eff_mp3 = effects_dir / f"{wid}_sound.mp3"
        eff_ok = False
        if word.get("hasNaturalSound") and raw_snd:
            eff_ok = optimize_natural_sound(raw_snd, eff_mp3, ffmpeg_bin, ffprobe_bin)
        elif word.get("hasNaturalSound") and eff_mp3.exists() and eff_mp3.stat().st_size > 512:
            eff_ok = True

        if eff_ok:
            counts["effects_ok"] += 1
            word["hasNaturalSound"] = True
            word["media"]["naturalSound"] = f"{wid}_sound.mp3"
            snd_meta = (manifest.get("words") or {}).get(wid, {}).get("sound")
            if snd_meta:
                snd_ref = f"{wid}_sound"
                licenses[snd_ref] = {
                    "id": snd_ref,
                    "mediaType": "sound",
                    "title": snd_meta.get("title", wid),
                    "license": snd_meta.get("license", ""),
                    "licenseUrl": snd_meta.get("licenseUrl", ""),
                    "author": snd_meta.get("author", "Wikimedia Commons Contributor"),
                    "sourceUrl": snd_meta.get("sourceUrl", ""),
                    "provider": snd_meta.get("provider", "wikimedia_audio"),
                }
                existing_refs.append(snd_ref)
        else:
            if word.get("hasNaturalSound"):
                counts["effects_missing"] += 1
            word["hasNaturalSound"] = False
            word["media"]["naturalSound"] = None

        word["licenseRefs"] = existing_refs

        if idx % 200 == 0 or idx == len(words):
            print(f"  Processed audio for {idx}/{len(words)} words...")

    return counts
