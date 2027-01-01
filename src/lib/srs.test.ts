import { describe, expect, it } from 'vitest';
import { buildDailyCurriculum } from '../data/dailyLessons';
import { BUILT_IN_VOCAB } from '../data/vocab';
import { ALL_BUILT_IN_VOCAB } from '../data/vocabLevel1';
import {
  addDaysToDateString,
  calculateNextReview,
  isCardDue,
  isCardMastered,
} from './srs';
import {
  applyReview,
  buildDailyPlan,
  calculateLongestStreak,
  calculateStreak,
  completeLessonStudy,
  createDefaultState,
  exportBackupJson,
  getHeatmapDays,
  markWrittenComplete,
  normalizeKorean,
  parseBackupJson,
} from './storage';

describe('vocab & unified daily curriculum', () => {
  it('contains 800 unique TOPIK I Level 1 words (200 Stage 1 + 600 Stage 2) with pure-Hangul forms', () => {
    expect(BUILT_IN_VOCAB.length).toBe(200);
    expect(ALL_BUILT_IN_VOCAB.length).toBe(800);

    const ids = new Set<string>();
    const dupIds: string[] = [];
    const nonHangul: string[] = [];
    const byKorean = new Map<string, typeof ALL_BUILT_IN_VOCAB>();

    for (const card of ALL_BUILT_IN_VOCAB) {
      if (ids.has(card.id)) dupIds.push(card.id);
      ids.add(card.id);
      if (!/^[가-힣 ]+$/.test(card.korean)) {
        nonHangul.push(`${card.id}:${card.korean}`);
      }
      const group = byKorean.get(card.korean) ?? [];
      group.push(card);
      byKorean.set(card.korean, group);
    }

    expect(dupIds).toEqual([]);
    expect(nonHangul).toEqual([]);

    // Homonyms sharing the same Korean spelling must be clearly disambiguated by English & topic
    const homonymKeys: string[] = [];
    for (const [korean, group] of byKorean) {
      if (group.length > 1) {
        homonymKeys.push(korean);
        expect(new Set(group.map((c) => c.english)).size).toBe(group.length);
        expect(new Set(group.map((c) => c.topic)).size).toBe(group.length);
      }
    }
    expect(homonymKeys.sort()).toEqual(['눈', '다리', '배', '분', '열', '팔'].sort());
  });

  it('builds 853 unified daily lessons preserving exact Stage 1 order first', () => {
    const lessons = buildDailyCurriculum(BUILT_IN_VOCAB, []);
    expect(lessons.length).toBe(853);

    const counts = { word: 0, grammar: 0, immersive: 0, real_korean: 0 };
    const seenIds = new Set<string>();
    for (const lesson of lessons) {
      counts[lesson.kind] += 1;
      expect(seenIds.has(lesson.id)).toBe(false);
      seenIds.add(lesson.id);
      expect(lesson.writingTarget.korean.trim().length).toBeGreaterThan(0);
      expect(lesson.writingTarget.korean).toMatch(/^[가-힣 ]+$/);
      expect(lesson.writingTarget.english.trim().length).toBeGreaterThan(0);

      const quiz = lesson.guide?.quiz ?? lesson.dialogue?.quiz;
      if (quiz) {
        expect(quiz.correctIndex).toBeGreaterThanOrEqual(0);
        expect(quiz.correctIndex).toBeLessThan(quiz.options.length);
        expect(new Set(quiz.options).size).toBe(quiz.options.length);
      }
    }

    expect(counts).toEqual({
      word: 800,
      grammar: 27,
      immersive: 20,
      real_korean: 6,
    });

    // Stage 1 sequence preserved identically (first 228 lessons)
    const stage1 = lessons.slice(0, 228);
    expect(stage1.slice(0, 4).map((l) => l.kind)).toEqual([
      'word',
      'word',
      'word',
      'grammar',
    ]);
    expect(stage1.slice(4, 8).map((l) => l.kind)).toEqual([
      'word',
      'word',
      'word',
      'immersive',
    ]);
    expect(stage1.slice(8, 12).map((l) => l.kind)).toEqual([
      'word',
      'word',
      'word',
      'real_korean',
    ]);

    // Stage 2 starts right after lesson 228
    const stage2 = lessons.slice(228);
    expect(stage2.length).toBe(625);
    expect(stage2.some((l) => l.kind === 'grammar')).toBe(true);
    expect(stage2.some((l) => l.kind === 'immersive')).toBe(true);
  });

  it('prioritizes custom words ahead of built-in curriculum', () => {
    const custom = [
      {
        id: 'custom_1',
        korean: '산책',
        english: 'Walk',
        topic: 'custom' as const,
        partOfSpeech: 'noun',
        exampleKo: '공원에서 산책해요.',
        exampleEn: 'I take a walk in the park.',
        isCustom: true,
      },
    ];
    const lessons = buildDailyCurriculum(BUILT_IN_VOCAB, custom);
    expect(lessons[0].id).toBe('word:custom_1');
  });
});

describe('SM-2 spaced repetition', () => {
  it('schedules a new card rated good for 1 day, then 6 days, then ease-multiplied', () => {
    const today = '2027-01-01';
    const r1 = calculateNextReview(undefined, 'g01', 'good', today);
    expect(r1.reps).toBe(1);
    expect(r1.interval).toBe(1);
    expect(r1.dueDate).toBe('2027-01-02');
    expect(isCardMastered(r1)).toBe(false);

    const r2 = calculateNextReview(r1, 'g01', 'good', r1.dueDate);
    expect(r2.reps).toBe(2);
    expect(r2.interval).toBe(6);
    expect(r2.dueDate).toBe('2027-01-08');

    const r3 = calculateNextReview(r2, 'g01', 'good', r2.dueDate);
    expect(r3.reps).toBe(3);
    expect(r3.interval).toBe(15);
    expect(isCardMastered(r3)).toBe(false);

    const r4 = calculateNextReview(r3, 'g01', 'good', r3.dueDate);
    expect(r4.reps).toBe(4);
    expect(r4.interval).toBeGreaterThanOrEqual(21);
    expect(isCardMastered(r4)).toBe(true);
  });

  it('resets reps and increments lapses when rated again', () => {
    const r1 = calculateNextReview(undefined, 'v01', 'easy', '2027-01-01');
    const r2 = calculateNextReview(r1, 'v01', 'again', '2027-01-05');
    expect(r2.reps).toBe(0);
    expect(r2.lapses).toBe(1);
    expect(r2.interval).toBe(1);
    expect(r2.dueDate).toBe('2027-01-06');
    expect(r2.ease).toBeLessThan(r1.ease);
  });

  it('correctly identifies due cards', () => {
    const r = calculateNextReview(undefined, 'g01', 'good', '2027-01-01');
    expect(isCardDue(r, '2027-01-01')).toBe(false);
    expect(isCardDue(r, '2027-01-02')).toBe(true);
    expect(isCardDue(r, '2027-01-10')).toBe(true);
  });
});

describe('daily plan, streak, heatmap & backup', () => {
  it('runs 1 word lesson per day + 2-step written check gate', () => {
    const lessons = buildDailyCurriculum(BUILT_IN_VOCAB, []);
    const state = createDefaultState();
    const today = '2027-01-01';

    const p1 = buildDailyPlan(lessons, BUILT_IN_VOCAB, state, today);
    expect(p1.newLessons.length).toBe(1);
    expect(p1.dueCards.length).toBe(0);
    expect(p1.writtenPendingTargets.length).toBe(0);

    const afterStudy = completeLessonStudy(state, p1.newLessons[0], today);
    const p2 = buildDailyPlan(lessons, BUILT_IN_VOCAB, afterStudy, today);
    expect(p2.newLessons.length).toBe(0);
    expect(p2.writtenPendingTargets.map((t) => t.id)).toEqual([p1.newLessons[0].writingTarget.id]);
    expect(p2.writtenDoneToday).toBe(0);
    expect(p2.writtenTotalToday).toBe(1);

    const afterWrite = markWrittenComplete(
      afterStudy,
      p2.writtenPendingTargets[0].id,
      today,
    );
    const p3 = buildDailyPlan(lessons, BUILT_IN_VOCAB, afterWrite, today);
    expect(p3.writtenPendingTargets.length).toBe(0);
    expect(p3.writtenDoneToday).toBe(1);

    // Next day brings the word back for quick review + Lesson 2
    const tomorrow = addDaysToDateString(today, 1);
    const p4 = buildDailyPlan(lessons, BUILT_IN_VOCAB, afterWrite, tomorrow);
    expect(p4.dueCards.length).toBe(1);
    expect(p4.newLessons.length).toBe(1);
    expect(p4.newLessons[0].id).not.toBe(p1.newLessons[0].id);
  });

  it('tracks streak and heatmap for grammar and dialogue days too', () => {
    const lessons = buildDailyCurriculum(BUILT_IN_VOCAB, []);
    const grammarLesson = lessons.find((l) => l.kind === 'grammar')!;
    const dialogueLesson = lessons.find((l) => l.kind === 'immersive')!;

    const s1 = completeLessonStudy(createDefaultState(), grammarLesson, '2027-01-01');
    const s2 = completeLessonStudy(s1, dialogueLesson, '2027-01-02');

    expect(calculateStreak(s2.activity, '2027-01-02')).toBe(2);
    const heat = getHeatmapDays(s2.activity, 7, '2027-01-02');
    expect(heat[heat.length - 1].count).toBeGreaterThanOrEqual(1);
    expect(heat[heat.length - 2].count).toBeGreaterThanOrEqual(1);

    const plan = buildDailyPlan(lessons, BUILT_IN_VOCAB, s2, '2027-01-02');
    expect(plan.writtenPendingTargets.map((t) => t.id)).toEqual([
      dialogueLesson.writingTarget.id,
    ]);
  });

  it('calculates active and longest streaks accurately', () => {
    const activity = {
      '2026-12-28': { reviews: 2, newWords: 1 },
      '2026-12-29': { reviews: 1, newWords: 1 },
      '2026-12-30': { reviews: 3, newWords: 1 },
      '2027-01-01': { reviews: 1, newWords: 1 },
    };
    expect(calculateStreak(activity, '2027-01-01')).toBe(1);
    expect(calculateStreak(activity, '2026-12-31')).toBe(3);
    expect(calculateLongestStreak(activity)).toBe(3);
  });

  it('preserves writtenDone across extra reviews and round-trips JSON backups', () => {
    const today = '2027-01-01';
    const base = applyReview(createDefaultState(), 'g01', 'good', today);
    const withWrite = markWrittenComplete(base, 'word:g01', today);
    const extra = applyReview(withWrite, 'g02', 'good', today);

    expect(extra.activity[today].writtenDone).toEqual(['word:g01']);

    const json = exportBackupJson(extra);
    const restored = parseBackupJson(json);
    expect(restored.reviews['g01'].interval).toBe(1);
    expect(restored.activity[today].newWords).toBe(2);
    expect(restored.completedLessons).toContain('word:g01');
  });

  it('normalizes Korean NFC/NFD input and extra whitespace', () => {
    const target = '안녕하세요';
    const nfd = target.normalize('NFD');
    expect(normalizeKorean(`  ${nfd}  `)).toBe(target);
  });
});
