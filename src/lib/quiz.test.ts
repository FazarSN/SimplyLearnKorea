import { describe, expect, it } from 'vitest';
import { getSpecialLessons } from '../data/dailyLessons';
import { ALL_BUILT_IN_VOCAB } from '../data/vocabLevel1';
import { buildCheckupQuiz, checkQuizTypedAnswer } from './quiz';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('10-question checkup quiz generator', () => {
  it('returns an empty list when nothing has been learned yet', () => {
    const questions = buildCheckupQuiz([], [], ALL_BUILT_IN_VOCAB, 10, makeSeededRng(1));
    expect(questions).toEqual([]);
  });

  it('builds 10 valid mixed questions strictly from learned words and concepts', () => {
    const learnedCards = ALL_BUILT_IN_VOCAB.slice(0, 30);
    const learnedCardIds = new Set(learnedCards.map((c) => c.id));
    const specialLessons = getSpecialLessons().slice(0, 6);

    const questions = buildCheckupQuiz(
      learnedCards,
      specialLessons,
      ALL_BUILT_IN_VOCAB,
      10,
      makeSeededRng(42),
    );

    expect(questions.length).toBe(10);

    const skills = new Set(questions.map((q) => q.skill));
    const difficulties = new Set(questions.map((q) => q.difficulty));
    const formats = new Set(questions.map((q) => q.format));

    expect(skills).toEqual(new Set(['listen', 'read', 'translate', 'write']));
    expect(difficulties.has('easy')).toBe(true);
    expect(difficulties.has('medium')).toBe(true);
    expect(difficulties.has('hard')).toBe(true);
    expect(formats).toEqual(new Set(['choice', 'type']));

    for (const q of questions) {
      if (q.format === 'choice') {
        expect(q.options?.length).toBeGreaterThanOrEqual(3);
        expect(new Set(q.options).size).toBe(q.options?.length);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options!.length);
      } else {
        expect(q.answer).toMatch(/^[가-힣 ]+$/);
        expect(q.hint?.length).toBeGreaterThan(0);
      }

      // Ensure word-based questions only draw from learned cards
      if (!q.id.startsWith('concept:')) {
        const cardId = q.id.split(':')[1];
        expect(learnedCardIds.has(cardId)).toBe(true);
      }
    }
  });

  it('still builds a full 10-question checkup when only 2 words are learned', () => {
    const learnedCards = ALL_BUILT_IN_VOCAB.slice(0, 2);
    const questions = buildCheckupQuiz(
      learnedCards,
      [],
      ALL_BUILT_IN_VOCAB,
      10,
      makeSeededRng(7),
    );
    expect(questions.length).toBe(10);
    for (const q of questions) {
      if (q.format === 'choice') {
        expect(q.options?.length).toBe(4);
        expect(new Set(q.options).size).toBe(4);
      }
    }
  });

  it('normalizes NFC/NFD Korean and whitespace when checking typed answers', () => {
    const question = {
      id: 'write:test',
      skill: 'write' as const,
      difficulty: 'hard' as const,
      format: 'type' as const,
      badge: 'Writing',
      prompt: 'Write Hello',
      answer: '안녕하세요',
    };
    const nfd = '안녕하세요'.normalize('NFD');
    expect(checkQuizTypedAnswer(question, `  ${nfd}  `)).toBe(true);
    expect(checkQuizTypedAnswer(question, '안녕')).toBe(false);
    expect(checkQuizTypedAnswer(question, '')).toBe(false);
  });
});
