import type { ReviewRating, ReviewState } from '../types';

export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MASTERED_INTERVAL_DAYS = 21;

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function isCardDue(review: ReviewState | undefined, today: string): boolean {
  if (!review) return false;
  return review.dueDate <= today;
}

export function isCardMastered(review: ReviewState | undefined): boolean {
  if (!review) return false;
  return review.reps >= 3 && review.interval >= MASTERED_INTERVAL_DAYS;
}

export function createInitialReview(cardId: string, today: string): ReviewState {
  return {
    cardId,
    reps: 0,
    interval: 0,
    ease: DEFAULT_EASE,
    lapses: 0,
    dueDate: today,
    lastReviewedAt: new Date().toISOString(),
    introducedDate: today,
  };
}

/**
 * Simplified SM-2 algorithm tuned for a calm 1-word/day vocabulary habit.
 * Intervals are returned in whole days (with 'again' scheduling for re-learning today/tomorrow).
 */
export function calculateNextReview(
  current: ReviewState | undefined,
  cardId: string,
  rating: ReviewRating,
  today: string = getLocalDateString(),
): ReviewState {
  const base = current ?? createInitialReview(cardId, today);
  let { reps, interval, ease, lapses } = base;

  if (rating === 'again') {
    reps = 0;
    interval = 1;
    lapses += 1;
    ease = Math.max(MIN_EASE, Number((ease - 0.2).toFixed(2)));
  } else if (rating === 'hard') {
    if (reps === 0) {
      interval = 1;
      reps = 1;
    } else if (reps === 1) {
      interval = 3;
      reps = 2;
    } else {
      interval = Math.max(interval + 1, Math.round(interval * 1.2));
      reps += 1;
    }
    ease = Math.max(MIN_EASE, Number((ease - 0.15).toFixed(2)));
  } else if (rating === 'good') {
    if (reps === 0) {
      interval = 1;
    } else if (reps === 1) {
      interval = 6;
    } else {
      interval = Math.max(interval + 1, Math.round(interval * ease));
    }
    reps += 1;
  } else {
    // easy
    if (reps === 0) {
      interval = 4;
    } else if (reps === 1) {
      interval = 10;
    } else {
      interval = Math.max(interval + 2, Math.round(interval * ease * 1.3));
    }
    reps += 1;
    ease = Number((ease + 0.15).toFixed(2));
  }

  // Cap interval at 1 year to keep vocabulary fresh.
  interval = Math.min(365, interval);

  return {
    cardId,
    reps,
    interval,
    ease,
    lapses,
    dueDate: addDaysToDateString(today, interval),
    lastReviewedAt: new Date().toISOString(),
    introducedDate: base.introducedDate || today,
  };
}

export function formatIntervalLabel(days: number): string {
  if (days <= 0) return 'Now';
  if (days === 1) return '1d';
  if (days < 30) return `${days}d`;
  const months = Math.round((days / 30) * 10) / 10;
  return Number.isInteger(months) ? `${months}mo` : `${months.toFixed(1)}mo`;
}

export function previewIntervals(
  current: ReviewState | undefined,
  cardId: string,
  today: string = getLocalDateString(),
): Record<ReviewRating, string> {
  const ratings: ReviewRating[] = ['again', 'hard', 'good', 'easy'];
  return {
    again: 'Again',
    hard: formatIntervalLabel(calculateNextReview(current, cardId, ratings[1], today).interval),
    good: formatIntervalLabel(calculateNextReview(current, cardId, ratings[2], today).interval),
    easy: formatIntervalLabel(calculateNextReview(current, cardId, ratings[3], today).interval),
  };
}
