# SimplyLearnKorea

A calm, ultra-simple, offline-first Korean learning PWA designed for learners who **already know how to read 한글**.

One day = **one focused bite-sized lesson**, quick due reviews (if any), and a **2-step written check** (first with example, then without example).

## How It Works (v0.3.0)

- **One Unified Daily Lesson Stream (`228` lessons):** Naturally rotates across:
  1. **New Word** (200 curated TOPIK 1 words interleaved in spiral order, zero romanization)
  2. **Grammar Lesson** (12 short 1-minute guides with quick check + writing practice)
  3. **Mini-Dialogue** (10 everyday conversations with `Play` audio, tap-to-reveal English, quiz + writing practice)
  4. **Real Korean** (6 practical sound-linking, politeness, counting & cultural tips)
- **Built-In Sentence & Conjugation Help:** Polite present/past conjugation strips, pure-한글 spoken sound shifts (e.g., `먹어요 [머거요]`), tap-to-inspect `SentenceXRay` breakdowns, and dual-speed `ko-KR` audio (`1×` & `0.6×`).
- **2-Step Daily Written Test:** Type each day's word or phrase correctly twice — **Step 1/2 with example**, **Step 2/2 without example** — with optional hints and gentle syllable-level diff feedback.
- **3 Calm Tabs (`Today`, `Library`, `Settings`):** Replay today's lesson or writing drill anytime without touching your streak; browse words or jump straight into any guide/dialogue in **Library**; back up/restore JSON locally (`localStorage`, offline PWA).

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
