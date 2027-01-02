import { TOPICS } from '../data/vocab';
import type { DailyLesson, TopicId, VocabCard } from '../types';
import { buildSentenceCloze } from './korean';
import { normalizeKorean } from './storage';

export type QuizSkill = 'listen' | 'read' | 'translate' | 'write';
export type QuizDifficulty = 'easy' | 'medium' | 'hard';
export type QuizFormat = 'choice' | 'type';

export interface QuizQuestion {
  id: string;
  skill: QuizSkill;
  difficulty: QuizDifficulty;
  format: QuizFormat;
  /** Short badge label shown at top of the question */
  badge: string;
  /** Main prompt instruction or question text */
  prompt: string;
  /** Large Korean or English focus text (optional for audio-only prompts) */
  stimulus?: string;
  stimulusIsKorean?: boolean;
  /** Optional secondary line (e.g. part of speech, topic, or English translation hint) */
  subtext?: string;
  /** Optional short Korean dialogue lines for reading comprehension */
  contextLines?: { speaker: 'A' | 'B'; ko: string }[];
  /** Optional sentence cloze parts for fill-in-the-blank typing */
  cloze?: { before: string; after: string };
  /** Korean audio text played by the Listen / Replay buttons */
  audioKo?: string;
  /** Multiple-choice options (present when format === 'choice') */
  options?: string[];
  /** Index into options (present when format === 'choice') */
  correctIndex?: number;
  /** Canonical answer string (Korean for typing/dictation/cloze, or display string for summary) */
  answer: string;
  /** Optional accepted alternate exact answers (e.g. dictionary form or surface form) */
  acceptedAnswers?: string[];
  /** Hint shown when the user taps "Need a hint?" during typed questions */
  hint?: string;
  /** Helpful Korean word/sentence shown in the result review */
  reviewKo?: string;
  reviewEn?: string;
}

const TOPIC_LABELS: Record<TopicId, string> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t.label]),
) as Record<TopicId, string>;

const HOMONYMS = new Set(['눈', '다리', '배', '분', '열', '팔']);

function formatMeta(card: VocabCard): string {
  if (HOMONYMS.has(card.korean)) {
    return `${TOPIC_LABELS[card.topic] ?? card.topic} · ${card.partOfSpeech}`;
  }
  return card.partOfSpeech;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildSyllableHint(target: string): string {
  const chars = [...normalizeKorean(target)];
  if (chars.length <= 1) return chars[0] ?? '';
  if (chars.length === 2) return `${chars[0]} _`;
  return `${chars[0]} ${chars
    .slice(1, -1)
    .map((c) => (c === ' ' ? ' ' : '_'))
    .join(' ')} ${chars[chars.length - 1]}`;
}

function pickDistractors(
  target: VocabCard,
  pool: VocabCard[],
  count: number,
  keyFn: (card: VocabCard) => string,
  rng: () => number,
): string[] {
  const targetKey = keyFn(target).trim().toLowerCase();
  const seen = new Set<string>([targetKey]);
  const chosen: string[] = [];

  const samePosTopic = shuffle(
    pool.filter(
      (c) => c.id !== target.id && c.topic === target.topic && c.partOfSpeech === target.partOfSpeech,
    ),
    rng,
  );
  const samePos = shuffle(
    pool.filter((c) => c.id !== target.id && c.partOfSpeech === target.partOfSpeech),
    rng,
  );
  const rest = shuffle(
    pool.filter((c) => c.id !== target.id),
    rng,
  );

  for (const candidate of [...samePosTopic, ...samePos, ...rest]) {
    if (chosen.length >= count) break;
    const val = keyFn(candidate).trim();
    const norm = val.toLowerCase();
    if (!val || seen.has(norm)) continue;
    // Avoid using a homonym spelling as a wrong Korean option
    if (candidate.korean === target.korean) continue;
    seen.add(norm);
    chosen.push(val);
  }

  return chosen;
}

function makeChoice(
  correct: string,
  distractors: string[],
  rng: () => number,
): { options: string[]; correctIndex: number } {
  const options = shuffle([correct, ...distractors], rng);
  return { options, correctIndex: options.indexOf(correct) };
}

function buildListenChoice(
  card: VocabCard,
  allCards: VocabCard[],
  rng: () => number,
): QuizQuestion {
  const distractors = pickDistractors(card, allCards, 3, (c) => c.english, rng);
  const { options, correctIndex } = makeChoice(card.english, distractors, rng);
  return {
    id: `listen_mc:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'listen',
    difficulty: 'easy',
    format: 'choice',
    badge: 'Listening',
    prompt: 'Listen carefully. What does this word mean?',
    subtext: formatMeta(card),
    audioKo: card.korean,
    options,
    correctIndex,
    answer: card.english,
    reviewKo: card.korean,
    reviewEn: card.english,
  };
}

function buildListenType(card: VocabCard, rng: () => number): QuizQuestion {
  return {
    id: `listen_type:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'listen',
    difficulty: 'hard',
    format: 'type',
    badge: 'Listening · Write',
    prompt: 'Listen and type the Korean word you hear.',
    subtext: HOMONYMS.has(card.korean) ? `${card.english} (${TOPIC_LABELS[card.topic]})` : undefined,
    audioKo: card.korean,
    answer: card.korean,
    hint: buildSyllableHint(card.korean),
    reviewKo: card.korean,
    reviewEn: card.english,
  };
}

function buildReadChoice(
  card: VocabCard,
  allCards: VocabCard[],
  rng: () => number,
): QuizQuestion {
  const distractors = pickDistractors(card, allCards, 3, (c) => c.english, rng);
  const { options, correctIndex } = makeChoice(card.english, distractors, rng);
  return {
    id: `read_mc:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'read',
    difficulty: 'easy',
    format: 'choice',
    badge: 'Reading',
    prompt: 'What does this Korean word mean?',
    stimulus: card.korean,
    stimulusIsKorean: true,
    subtext: formatMeta(card),
    audioKo: card.korean,
    options,
    correctIndex,
    answer: card.english,
    reviewKo: card.korean,
    reviewEn: card.english,
  };
}

function buildReadCloze(card: VocabCard, rng: () => number): QuizQuestion | null {
  const cloze = buildSentenceCloze(card);
  if (!cloze || !card.exampleEn) return null;
  return {
    id: `read_cloze:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'read',
    difficulty: 'hard',
    format: 'type',
    badge: 'Reading · Fill in',
    prompt: 'Complete the Korean sentence.',
    cloze: { before: cloze.before, after: cloze.after },
    subtext: card.exampleEn,
    audioKo: card.exampleKo,
    answer: cloze.answer,
    acceptedAnswers: cloze.isInflected ? [cloze.answer, card.korean] : [cloze.answer],
    hint: `${buildSyllableHint(cloze.answer)} (${card.english})`,
    reviewKo: card.exampleKo,
    reviewEn: card.exampleEn,
  };
}

function buildConceptQuestion(lesson: DailyLesson, rng: () => number): QuizQuestion | null {
  if (lesson.guide) {
    const q = lesson.guide.quiz;
    return {
      id: `concept:${lesson.id}:${Math.floor(rng() * 1e6)}`,
      skill: 'read',
      difficulty: 'medium',
      format: 'choice',
      badge: lesson.kind === 'real_korean' ? 'Real Korean' : 'Grammar',
      prompt: q.question,
      stimulus: lesson.guide.patternKo,
      stimulusIsKorean: true,
      subtext: lesson.guide.title,
      options: [...q.options],
      correctIndex: q.correctIndex,
      answer: q.options[q.correctIndex],
      reviewKo: lesson.writingTarget.korean,
      reviewEn: lesson.writingTarget.english,
    };
  }
  if (lesson.dialogue) {
    const q = lesson.dialogue.quiz;
    return {
      id: `concept:${lesson.id}:${Math.floor(rng() * 1e6)}`,
      skill: 'read',
      difficulty: 'medium',
      format: 'choice',
      badge: 'Reading',
      prompt: q.question,
      contextLines: lesson.dialogue.lines.map((l) => ({ speaker: l.speaker, ko: l.ko })),
      subtext: lesson.dialogue.titleEn,
      options: [...q.options],
      correctIndex: q.correctIndex,
      answer: q.options[q.correctIndex],
      reviewKo: lesson.writingTarget.korean,
      reviewEn: lesson.writingTarget.english,
    };
  }
  return null;
}

function buildTranslateChoice(
  card: VocabCard,
  allCards: VocabCard[],
  rng: () => number,
): QuizQuestion {
  const distractors = pickDistractors(card, allCards, 3, (c) => c.korean, rng);
  const { options, correctIndex } = makeChoice(card.korean, distractors, rng);
  return {
    id: `translate_mc:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'translate',
    difficulty: 'easy',
    format: 'choice',
    badge: 'Translate',
    prompt: 'Choose the matching Korean word.',
    stimulus: card.english,
    stimulusIsKorean: false,
    subtext: formatMeta(card),
    options,
    correctIndex,
    answer: card.korean,
    reviewKo: card.korean,
    reviewEn: card.english,
  };
}

function buildTranslateSentenceChoice(
  card: VocabCard,
  allCards: VocabCard[],
  rng: () => number,
): QuizQuestion | null {
  if (!card.exampleKo || !card.exampleEn) return null;
  const poolWithExamples = allCards.filter((c) => Boolean(c.exampleKo && c.exampleEn));
  const distractors = pickDistractors(card, poolWithExamples, 3, (c) => c.exampleKo, rng);
  if (distractors.length < 3) return null;
  const { options, correctIndex } = makeChoice(card.exampleKo, distractors, rng);
  return {
    id: `translate_sent:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'translate',
    difficulty: 'medium',
    format: 'choice',
    badge: 'Translate · Sentence',
    prompt: 'Which Korean sentence matches this meaning?',
    stimulus: card.exampleEn,
    stimulusIsKorean: false,
    options,
    correctIndex,
    answer: card.exampleKo,
    reviewKo: card.exampleKo,
    reviewEn: card.exampleEn,
  };
}

function buildWriteQuestion(card: VocabCard, rng: () => number): QuizQuestion {
  return {
    id: `write:${card.id}:${Math.floor(rng() * 1e6)}`,
    skill: 'write',
    difficulty: 'hard',
    format: 'type',
    badge: 'Writing',
    prompt: 'Write this in Korean (한글).',
    stimulus: card.english,
    stimulusIsKorean: false,
    subtext: formatMeta(card),
    audioKo: card.korean,
    answer: card.korean,
    hint: buildSyllableHint(card.korean),
    reviewKo: card.korean,
    reviewEn: card.english,
  };
}

export function checkQuizTypedAnswer(question: QuizQuestion, typedRaw: string): boolean {
  const typed = normalizeKorean(typedRaw);
  if (!typed) return false;
  const accepted = question.acceptedAnswers?.length ? question.acceptedAnswers : [question.answer];
  return accepted.some((cand) => normalizeKorean(cand) === typed);
}

/**
 * Generates a balanced 10-question checkup test strictly from words and lessons
 * the learner has already studied. Mixes listening, reading, translating, and
 * writing across easy, medium, and hard difficulties.
 */
export function buildCheckupQuiz(
  learnedCards: VocabCard[],
  completedSpecialLessons: DailyLesson[],
  allCardsForDistractors: VocabCard[],
  questionCount: number = 10,
  rng: () => number = Math.random,
): QuizQuestion[] {
  const specialPool = shuffle(
    completedSpecialLessons.filter((l) => Boolean(l.guide || l.dialogue)),
    rng,
  );
  const cardPool = shuffle(learnedCards, rng);

  if (cardPool.length === 0 && specialPool.length === 0) {
    return [];
  }

  const distractorPool =
    allCardsForDistractors.length >= 4 ? allCardsForDistractors : learnedCards;

  let cardCursor = 0;
  let specialCursor = 0;

  const nextCard = (): VocabCard | null => {
    if (cardPool.length === 0) return null;
    const card = cardPool[cardCursor % cardPool.length];
    cardCursor += 1;
    return card;
  };

  const nextSpecial = (): DailyLesson | null => {
    if (specialPool.length === 0) return null;
    const lesson = specialPool[specialCursor % specialPool.length];
    specialCursor += 1;
    return lesson;
  };

  // Balanced 10-slot blueprint mixing skills, formats, and difficulties:
  // - 2 Listening (1 easy MC, 1 hard dictation)
  // - 3 Reading (1 easy MC, 1 medium grammar/dialogue concept, 1 hard sentence cloze)
  // - 2 Translating (1 easy word MC, 1 medium sentence MC)
  // - 2 Writing (hard typed Hangul recall)
  // - 1 Bonus concept/reading/writing mix
  const blueprint: (
    | 'listen_mc'
    | 'listen_type'
    | 'read_mc'
    | 'concept'
    | 'read_cloze'
    | 'translate_mc'
    | 'translate_sent'
    | 'write'
  )[] = [
    'listen_mc',
    'read_mc',
    'translate_mc',
    'concept',
    'write',
    'listen_type',
    'translate_sent',
    'read_cloze',
    'write',
    'concept',
  ];

  const questions: QuizQuestion[] = [];

  for (let i = 0; i < questionCount; i += 1) {
    const slot = blueprint[i % blueprint.length];
    let q: QuizQuestion | null = null;

    if (slot === 'concept') {
      const lesson = nextSpecial();
      if (lesson) q = buildConceptQuestion(lesson, rng);
      if (!q) {
        const card = nextCard();
        if (card) q = buildReadCloze(card, rng) ?? buildReadChoice(card, distractorPool, rng);
      }
    } else if (slot === 'listen_mc') {
      const card = nextCard();
      if (card) q = buildListenChoice(card, distractorPool, rng);
    } else if (slot === 'listen_type') {
      const card = nextCard();
      if (card) q = buildListenType(card, rng);
    } else if (slot === 'read_mc') {
      const card = nextCard();
      if (card) q = buildReadChoice(card, distractorPool, rng);
    } else if (slot === 'read_cloze') {
      const card = nextCard();
      if (card) q = buildReadCloze(card, rng) ?? buildWriteQuestion(card, rng);
    } else if (slot === 'translate_mc') {
      const card = nextCard();
      if (card) q = buildTranslateChoice(card, distractorPool, rng);
    } else if (slot === 'translate_sent') {
      const card = nextCard();
      if (card) q = buildTranslateSentenceChoice(card, distractorPool, rng) ?? buildTranslateChoice(card, distractorPool, rng);
    } else if (slot === 'write') {
      const card = nextCard();
      if (card) q = buildWriteQuestion(card, rng);
    }

    // Fallback when only special lessons are completed and no word cards yet
    if (!q) {
      const lesson = nextSpecial();
      if (lesson) q = buildConceptQuestion(lesson, rng);
    }

    if (q) {
      questions.push(q);
    }
  }

  return shuffle(questions, rng);
}
