# SimplyLearnKorea

A calm, minimal, offline-first Korean vocabulary & comprehension trainer designed for learners who **already know how to read 한글** and want a sustainable daily habit (**1 new word per day + due reviews + written test**).

## Features (v0.2.0)

- **1 new word/day + SM-2 Spaced Repetition** — Gentle default daily habit (adjustable in Settings).
- **Spiral Curriculum + Topic Pinning** — Interleaves greetings, pronouns, verbs, food, adjectives, places, time, everyday things, numbers, and family from Week 1 (with optional Topic Order or pinning any topic in Deck).
- **200 curated TOPIK 1 / A1 words + Custom Words** — Natural example sentences with **zero romanization by default**.
- **Sentence & Conjugation X-Ray** — Tap-to-inspect particle/ending breakdowns (`은/는`, `이/가`, `을/를`, `에/에서`), real-speech verb/adjective conjugation strips (Polite + Past + irregular rules), pure-Hangul sound-shift pronunciation guides (e.g., `먹어요 [머거요]`, `좋아요 [조아요]`), and dual-speed `ko-KR` audio (`1×` & `0.6×`).
- **3-Step Daily Written Test + Syllable Diff** — Write each daily word with example, from memory (with audio & hint), and inside a real sentence cloze (toggleable), with Jamo-level feedback when a syllable is close (`Check 받침`, `Check vowel`).
- **Non-Destructive Practice Modes** — Repeat today's writing drill, restart today's lesson, drill tricky words, practice learned words, or drill any word/topic from the Deck.
- **Immerse Tab (Grammar + Mini-Dialogues)** — 12 unlockable 1-minute grammar cards and 10 progressive everyday conversations with pure-Hangul reading first, sequential `Play All` audio, tap-to-reveal X-Ray, and quick comprehension checks.
- **Progress Tracking & Local-Only Backup** — Active & longest streak, daily goal tracker, mastered count, 90-day activity heatmap, and 1-tap JSON backup/restore (`localStorage`, zero login, offline-capable PWA).

## Local Development

```bash
npm install
npm run dev
```

## Testing & Build

```bash
npx vitest run
npm run build
```

## Deployment

Pushes to `main` automatically test, build, and deploy to **GitHub Pages** via `.github/workflows/deploy.yml`.
