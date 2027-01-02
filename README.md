# SimplyLearnKorea

A calm, ultra-simple, offline-first Korean learning PWA designed for learners who **already know how to read 한글**.

One day = **one focused bite-sized lesson**, quick due reviews (if any), and a **2-step written check** (first with example, then without example).

## How It Works (v1.0.0 — Full TOPIK I Level 1 + Checkup Test)

- **One Unified Daily Lesson Stream (`853` audited lessons):**
  - **Stage 1 (`228` lessons — Foundation):** Original sequence preserved identically (`200` core words, `12` grammar, `10` mini-dialogues, `6` Real Korean tips).
  - **Stage 2 (`625` lessons — TOPIK I Level 1):** Adds `600` high-frequency words across 16 total practical topics (including Health & Body, Transportation, Weather & Nature, School & Study, Hobbies & Media, Expressions), `15` core grammar lessons (negation, ability, future, connectors, honorifics, comparisons, before/after, obligation, suggestions), and `10` new mini-dialogues & short reading passages.
  - Pure-한글 throughout with zero romanization.
- **Built-In Sentence & Conjugation Help:** Polite present/past conjugation strips (including `ㅂ`, `ㄷ`, `르`, `ㅡ`, `하다` irregulars, bright-vowel harmony `얇아요`, and `ㅚ → ㅙ` contraction `오래돼요`), pure-한글 spoken sound shifts (e.g., `먹어요 [머거요]`, `편리하다 [펼리하다]`, `정류장 [정뉴장]`), tap-to-inspect `SentenceXRay` breakdowns, and dual-speed `ko-KR` audio (`1×` & `0.6×`).
- **2-Step Daily Written Test:** Type each day's word or phrase correctly twice — **Step 1/2 with example**, **Step 2/2 without example** — with optional hints and gentle syllable-level diff feedback.
- **Checkup Test:** Optional 10-question mixed-skill self-test built strictly from words and concepts you have already learned. Combines **Listening** (audio choice & dictation), **Reading** (word choice, grammar/dialogue comprehension & fill-in-the-blank), **Translating** (word & sentence matching), and **Writing** (Hangul recall with Jamo diff) across **Easy / Medium / Hard** difficulties, with a score card and missed-item review — zero side effects on your streak or SM-2 schedule.
- **3 Calm Tabs (`Today`, `Library`, `Settings`):** Clean, minimal copy throughout. Replay today's lesson or writing drill anytime without touching your streak; browse all `800` words or jump straight into any of the `53` guides in **Library**; back up/restore JSON locally (`localStorage`, offline PWA).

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
