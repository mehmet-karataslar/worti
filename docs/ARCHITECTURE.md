# Worti — Technical Architecture

Worti is a 100% offline-first, single-child German visual and audio encyclopedia built with **React Native + Expo (SDK 58)** and **TypeScript**, paired with an independent **Python Content Builder Engine** (`tools/content-builder/`).

## Design Principles

- **Zero backend / zero accounts**: No login, no remote API calls at runtime, no ads, and zero mandatory server cost.
- **Pre-literate child UX**: Every category, word card, greeting, and game prompt works purely through real photographs and spoken German audio.
- **Data-driven modularity**: Adding new categories or words requires editing `worti.csv` / `content/*.json` and running `build_content.py` — no React Native code changes are required.
- **Static asset bundling**: `content/asset-registry.ts` is auto-generated with explicit `require('../assets/...')` mappings so Metro bundles every WebP photo and MP3 audio file offline into the app binary or web export.

## Directory Layout

- `app/`: Expo Router file-based screens (`home`, `category/[id]`, `word/[id]`, `games/*`, `favorites`, `progress`, `settings`).
- `src/core/content/repository.ts`: Read-only catalog facade over `content/categories.json`, `content/words.json`, `content/licenses.json`, and `content/asset-registry.ts`.
- `src/core/audio/`: Hybrid platform-split audio engine (`speechEngine.native.ts` using `expo-speech`, `speechEngine.web.ts` using Web Speech API `de-DE`, plus `audioManager.native.ts` using `expo-audio` and `audioManager.web.ts` using `HTMLAudioElement`). Spoken German phrases default to the device's local German TTS (`speechEngine: 'device'`) and automatically fall back to bundled CC0 Piper MP3 recordings if no German system voice is installed or if the parent selects `Offline-Stimme` in Settings. Real natural animal/object/environment sounds always play from bundled MP3s.
- `src/core/database/`: Platform-split local persistence (`database.native.ts` using `expo-sqlite`, `database.web.ts` using `localStorage`) storing favorites, word exposure counts, game round outcomes, and parent settings.
- `src/features/games/gameEngine.ts`: Pure round generators for the three real-photo games (*Hör zu & finde*, *Erkenne das Geräusch*, *Finde das Paar*).
- `src/stores/useAppStore.ts`: Zustand state store hydrating from local DB and coordinating optimistic UI + audio playback.
- `tools/content-builder/`: Independent Python pipeline for seeding, open-license media search, downloading, WebP/MP3 optimization, and asset-registry generation.

## Data Model

Every word entity in `content/words.json` belongs to one or more `categories[]`, carries German grammar metadata (`article`, `singular`, `fullName`, `number`), Turkish parent reference (`turkish.name`), media filenames (`thumbnail`, `image`, `altThumbnail`, `altImage`, `pronunciation`, `naturalSound`), `hasNaturalSound`, and `licenseRefs[]`.

When `hasNaturalSound` is `false` (or no verified natural sound exists on disk), the Word Detail screen automatically hides the secondary `Tierlaut` / `Geräusch` audio button.
