# SimplyLearnKorea

A calm, minimal, offline-first Korean vocabulary trainer designed for learners who **already know how to read 한글** and want a sustainable daily habit (**1 new word per day + due reviews**).

## Features

- **1 new word/day + SM-2 Spaced Repetition** — Gentle default daily habit (adjustable anytime in Settings).
- **200 curated TOPIK 1 / A1 words** — Grouped across 10 everyday topics with natural example sentences and **no romanization by default**.
- **Flip flashcards + `ko-KR` audio** — Smooth 3D card flip, Web Speech API pronunciation for both words and example sentences, and desktop keyboard shortcuts (`Space` to flip, `1–4` to rate).
- **Progress tracking** — Active & longest streak, daily goal tracker, mastered count, and a 90-day activity heatmap.
- **Custom words** — Add and manage your own vocabulary inside the Deck view.
- **Local-only & offline-capable PWA** — Progress lives in `localStorage` with 1-tap JSON backup/restore. Zero login required.
- **Light & dark mode** — Calm, clean typography using `Inter` and `Noto Sans KR`.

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
