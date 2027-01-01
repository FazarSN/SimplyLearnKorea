import { describe, expect, it } from 'vitest';
import { BUILT_IN_VOCAB } from '../data/vocab';
import {
  addDaysToDateString,
  calculateNextReview,
  isCardDue,
  isCardMastered,
} from './srs';
import {
  applyReview,
  buildDailyQueue,
  calculateLongestStreak,
  calculateStreak,
  createDefaultState,
  exportBackupJson,
  getHeatmapDays,
  markWrittenComplete,
  normalizeKorean,
  parseBackupJson,
} from './storage';

describe('vocab dataset', () => {
  it('contains 200 unique curated TOPIK 1 words', () => {
    expect(BUILT_IN_VOCAB.length).toBe(200);
    const ids = new Set(BUILT_IN_VOCAB.map((c) => c.id));
    expect(ids.size).toBe(200);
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

describe('daily queue, streak, heatmap & backup', () => {
  it('defaults to 1 new word per day and removes it from queue after review', () => {
    const state = createDefaultState();
    const today = '2027-01-01';
    const q1 = buildDailyQueue(BUILT_IN_VOCAB, state, today);
    expect(q1.newCards.length).toBe(1);
    expect(q1.dueCards.length).toBe(0);

    const next = applyReview(state, q1.newCards[0].id, 'good', today);
    const q2 = buildDailyQueue(BUILT_IN_VOCAB, next, today);
    expect(q2.newCards.length).toBe(0);
    expect(q2.newStudiedToday).toBe(1);

    // Next day brings the reviewed word back + 1 new word
    const tomorrow = addDaysToDateString(today, 1);
    const q3 = buildDailyQueue(BUILT_IN_VOCAB, next, tomorrow);
    expect(q3.dueCards.length).toBe(1);
    expect(q3.newCards.length).toBe(1);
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

  it('generates 91-day heatmap ending today', () => {
    const days = getHeatmapDays(
      { '2027-01-01': { reviews: 5, newWords: 1 } },
      91,
      '2027-01-01',
    );
    expect(days.length).toBe(91);
    expect(days[days.length - 1].isToday).toBe(true);
    expect(days[days.length - 1].count).toBe(5);
    expect(days[days.length - 1].level).toBe(2);
  });

  it('round-trips JSON backups cleanly', () => {
    const base = applyReview(createDefaultState(), 'g01', 'good', '2027-01-01');
    const json = exportBackupJson(base);
    const restored = parseBackupJson(json);
    expect(restored.reviews['g01'].interval).toBe(1);
    expect(restored.activity['2027-01-01'].newWords).toBe(1);
  });

  it('requires daily written test before completing the day and preserves writtenDone', () => {
    const today = '2027-01-01';
    const reviewed = applyReview(createDefaultState(), 'g01', 'good', today);

    const qBefore = buildDailyQueue(BUILT_IN_VOCAB, reviewed, today);
    expect(qBefore.newCards.length).toBe(0);
    expect(qBefore.dueCards.length).toBe(0);
    expect(qBefore.writtenPendingCards.map((c) => c.id)).toEqual(['g01']);
    expect(qBefore.writtenDoneToday).toBe(0);
    expect(qBefore.writtenTotalToday).toBe(1);

    const passed = markWrittenComplete(reviewed, 'g01', today);
    const qAfter = buildDailyQueue(BUILT_IN_VOCAB, passed, today);
    expect(qAfter.writtenPendingCards.length).toBe(0);
    expect(qAfter.writtenDoneToday).toBe(1);
    expect(qAfter.writtenTotalToday).toBe(1);

    // Extra review preserves writtenDone
    const extra = applyReview(passed, 'g02', 'good', today);
    expect(extra.activity[today].writtenDone).toEqual(['g01']);
  });

  it('normalizes Korean NFC/NFD input and extra whitespace', () => {
    const target = '안녕하세요';
    const nfd = target.normalize('NFD');
    expect(normalizeKorean(`  ${nfd}  `)).toBe(target);
  });
});
