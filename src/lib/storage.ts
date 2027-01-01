import type {
  ActivityEntry,
  AppSettings,
  AppState,
  DailyLesson,
  DailyPlan,
  ReviewRating,
  VocabCard,
  WritingTarget,
} from '../types';
import {
  addDaysToDateString,
  calculateNextReview,
  getLocalDateString,
  isCardDue,
  isCardMastered,
} from './srs';

export const STORAGE_KEY = 'simply-learn-korea:v1';
export const CURRENT_VERSION = 3;

export const DEFAULT_SETTINGS: AppSettings = {
  dailyNewGoal: 1,
  theme: 'system',
  autoPlayAudio: false,
};

interface LegacyAppState extends Partial<AppState> {
  completedDialogues?: string[];
  readGrammarIds?: string[];
}

export function createDefaultState(): AppState {
  return {
    version: CURRENT_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    reviews: {},
    activity: {},
    customCards: [],
    completedLessons: [],
  };
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as LegacyAppState;
    return normalizeState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function normalizeState(parsed: LegacyAppState): AppState {
  const settings: AppSettings = {
    dailyNewGoal:
      typeof parsed.settings?.dailyNewGoal === 'number' &&
      parsed.settings.dailyNewGoal >= 1 &&
      parsed.settings.dailyNewGoal <= 20
        ? Math.floor(parsed.settings.dailyNewGoal)
        : DEFAULT_SETTINGS.dailyNewGoal,
    theme:
      parsed.settings?.theme === 'light' ||
      parsed.settings?.theme === 'dark' ||
      parsed.settings?.theme === 'system'
        ? parsed.settings.theme
        : DEFAULT_SETTINGS.theme,
    autoPlayAudio: Boolean(parsed.settings?.autoPlayAudio),
  };

  const reviews =
    parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : {};

  const activity =
    parsed.activity && typeof parsed.activity === 'object' ? parsed.activity : {};

  const customCards = Array.isArray(parsed.customCards)
    ? parsed.customCards.filter(
        (c): c is VocabCard =>
          Boolean(
            c &&
              typeof c.id === 'string' &&
              typeof c.korean === 'string' &&
              typeof c.english === 'string',
          ),
      )
    : [];

  // Seamlessly migrate v1/v2 progress into unified completedLessons.
  const completedSet = new Set<string>();
  if (Array.isArray(parsed.completedLessons)) {
    for (const id of parsed.completedLessons) {
      if (typeof id === 'string') completedSet.add(id);
    }
  }
  if (Array.isArray(parsed.readGrammarIds)) {
    for (const id of parsed.readGrammarIds) {
      if (typeof id === 'string') completedSet.add(`grammar:${id}`);
    }
  }
  if (Array.isArray(parsed.completedDialogues)) {
    for (const id of parsed.completedDialogues) {
      if (typeof id === 'string') completedSet.add(`immersive:${id}`);
    }
  }
  for (const cardId of Object.keys(reviews)) {
    completedSet.add(`word:${cardId}`);
  }

  return {
    version: CURRENT_VERSION,
    settings,
    reviews,
    activity,
    customCards,
    completedLessons: Array.from(completedSet),
  };
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

export function getAllCards(
  builtInCards: VocabCard[],
  customCards: VocabCard[],
): VocabCard[] {
  return [...builtInCards, ...customCards];
}

export function normalizeKorean(text: string): string {
  return text.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function isLessonCompleted(lesson: DailyLesson, state: AppState): boolean {
  if (lesson.kind === 'word' && lesson.wordCard) {
    return Boolean(state.reviews[lesson.wordCard.id]);
  }
  return state.completedLessons.includes(lesson.id);
}

export function getStudiedLessonsForDate(
  allLessons: DailyLesson[],
  state: AppState,
  dateStr: string = getLocalDateString(),
): DailyLesson[] {
  const byId = new Map<string, DailyLesson>(allLessons.map((l) => [l.id, l]));
  const result: DailyLesson[] = [];
  const seen = new Set<string>();

  const recorded = state.activity[dateStr]?.lessonsStudied ?? [];
  for (const lessonId of recorded) {
    const lesson = byId.get(lessonId);
    if (lesson && !seen.has(lesson.id)) {
      seen.add(lesson.id);
      result.push(lesson);
    }
  }

  // Backward compatibility: words introduced today before v0.3.0 refresh.
  for (const lesson of allLessons) {
    if (lesson.kind !== 'word' || !lesson.wordCard || seen.has(lesson.id)) continue;
    const rev = state.reviews[lesson.wordCard.id];
    if (rev && rev.introducedDate === dateStr) {
      seen.add(lesson.id);
      result.push(lesson);
    }
  }

  return result;
}

function isTargetWrittenDone(target: WritingTarget, doneSet: Set<string>): boolean {
  if (doneSet.has(target.id)) return true;
  if (target.id.startsWith('word:') && doneSet.has(target.id.slice(5))) return true;
  return false;
}

function cardToWritingTarget(card: VocabCard): WritingTarget {
  return {
    id: `word:${card.id}`,
    korean: card.korean,
    english: card.english,
    partOfSpeech: card.partOfSpeech,
    exampleKo: card.exampleKo,
    exampleEn: card.exampleEn,
  };
}

export function buildDailyPlan(
  allLessons: DailyLesson[],
  allCards: VocabCard[],
  state: AppState,
  today: string = getLocalDateString(),
): DailyPlan {
  const dueCards = allCards
    .filter((card) => isCardDue(state.reviews[card.id], today))
    .sort((a, b) => {
      const da = state.reviews[a.id]?.dueDate ?? '';
      const db = state.reviews[b.id]?.dueDate ?? '';
      return da.localeCompare(db);
    });

  const studiedLessonsToday = getStudiedLessonsForDate(allLessons, state, today);
  const uncompletedLessons = allLessons.filter((l) => !isLessonCompleted(l, state));
  const remainingNewCount = Math.max(
    0,
    state.settings.dailyNewGoal - studiedLessonsToday.length,
  );
  const newLessons = uncompletedLessons.slice(0, remainingNewCount);

  const todayActivity: ActivityEntry = state.activity[today] ?? {
    reviews: 0,
    newWords: 0,
  };

  let writtenTargetsToday: WritingTarget[] = [];
  if (studiedLessonsToday.length > 0) {
    writtenTargetsToday = studiedLessonsToday.map((l) => l.writingTarget);
  } else if (newLessons.length === 0) {
    // After finishing all 228 lessons, review-only days still end with a written test.
    writtenTargetsToday = allCards
      .filter((card) => {
        const rev = state.reviews[card.id];
        if (!rev?.lastReviewedAt) return false;
        return getLocalDateString(new Date(rev.lastReviewedAt)) === today;
      })
      .map(cardToWritingTarget);
  }

  const doneSet = new Set(todayActivity.writtenDone ?? []);
  const writtenPendingTargets = writtenTargetsToday.filter(
    (t) => !isTargetWrittenDone(t, doneSet),
  );
  const writtenDoneToday = writtenTargetsToday.length - writtenPendingTargets.length;

  return {
    dueCards,
    newLessons,
    studiedLessonsToday,
    writtenPendingTargets,
    writtenDoneToday,
    writtenTotalToday: writtenTargetsToday.length,
    lessonsDoneToday: studiedLessonsToday.length,
    reviewsDoneToday: todayActivity.reviews,
  };
}

export function applyReview(
  state: AppState,
  cardId: string,
  rating: ReviewRating,
  today: string = getLocalDateString(),
): AppState {
  const existing = state.reviews[cardId];
  const isNew = !existing;
  const nextReview = calculateNextReview(existing, cardId, rating, today);

  const prevActivity = state.activity[today] ?? { reviews: 0, newWords: 0 };
  const nextActivity: ActivityEntry = {
    ...prevActivity,
    reviews: prevActivity.reviews + 1,
    newWords: prevActivity.newWords + (isNew ? 1 : 0),
  };

  const completedLessons = state.completedLessons.includes(`word:${cardId}`)
    ? state.completedLessons
    : [...state.completedLessons, `word:${cardId}`];

  return {
    ...state,
    reviews: {
      ...state.reviews,
      [cardId]: nextReview,
    },
    activity: {
      ...state.activity,
      [today]: nextActivity,
    },
    completedLessons,
  };
}

export function completeLessonStudy(
  state: AppState,
  lesson: DailyLesson,
  today: string = getLocalDateString(),
): AppState {
  const prevActivity = state.activity[today] ?? { reviews: 0, newWords: 0 };
  const prevLessons = prevActivity.lessonsStudied ?? [];
  const lessonsStudied = prevLessons.includes(lesson.id)
    ? prevLessons
    : [...prevLessons, lesson.id];

  const completedLessons = state.completedLessons.includes(lesson.id)
    ? state.completedLessons
    : [...state.completedLessons, lesson.id];

  if (lesson.kind === 'word' && lesson.wordCard) {
    const cardId = lesson.wordCard.id;
    const isNew = !state.reviews[cardId];
    const nextReview = calculateNextReview(state.reviews[cardId], cardId, 'good', today);

    return {
      ...state,
      reviews: {
        ...state.reviews,
        [cardId]: nextReview,
      },
      activity: {
        ...state.activity,
        [today]: {
          ...prevActivity,
          reviews: prevActivity.reviews + 1,
          newWords: prevActivity.newWords + (isNew ? 1 : 0),
          lessonsStudied,
        },
      },
      completedLessons,
    };
  }

  const alreadyCountedToday = prevLessons.includes(lesson.id);
  return {
    ...state,
    activity: {
      ...state.activity,
      [today]: {
        ...prevActivity,
        reviews: prevActivity.reviews + (alreadyCountedToday ? 0 : 1),
        lessonsStudied,
      },
    },
    completedLessons,
  };
}

export function markWrittenComplete(
  state: AppState,
  targetId: string,
  today: string = getLocalDateString(),
): AppState {
  const prevActivity = state.activity[today] ?? { reviews: 0, newWords: 0 };
  const prevWritten = prevActivity.writtenDone ?? [];
  if (prevWritten.includes(targetId)) return state;

  return {
    ...state,
    activity: {
      ...state.activity,
      [today]: {
        ...prevActivity,
        writtenDone: [...prevWritten, targetId],
      },
    },
  };
}

export function countMastered(allCards: VocabCard[], state: AppState): number {
  let count = 0;
  for (const card of allCards) {
    if (isCardMastered(state.reviews[card.id])) count += 1;
  }
  return count;
}

export function countLearning(allCards: VocabCard[], state: AppState): number {
  let count = 0;
  for (const card of allCards) {
    const rev = state.reviews[card.id];
    if (rev && !isCardMastered(rev)) count += 1;
  }
  return count;
}

export function countCompletedLessons(
  allLessons: DailyLesson[],
  state: AppState,
): number {
  let count = 0;
  for (const lesson of allLessons) {
    if (isLessonCompleted(lesson, state)) count += 1;
  }
  return count;
}

function didStudyEntry(entry: ActivityEntry | undefined): boolean {
  if (!entry) return false;
  return (
    entry.reviews > 0 ||
    entry.newWords > 0 ||
    (entry.lessonsStudied?.length ?? 0) > 0
  );
}

export function calculateStreak(
  activity: Record<string, ActivityEntry>,
  today: string = getLocalDateString(),
): number {
  let streak = 0;
  let cursor = didStudyEntry(activity[today])
    ? today
    : addDaysToDateString(today, -1);

  while (didStudyEntry(activity[cursor])) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }

  return streak;
}

export function calculateLongestStreak(
  activity: Record<string, ActivityEntry>,
): number {
  const dates = Object.keys(activity)
    .filter((d) => didStudyEntry(activity[d]))
    .sort();

  if (dates.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < dates.length; i += 1) {
    if (addDaysToDateString(dates[i - 1], 1) === dates[i]) {
      current += 1;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }
  return longest;
}

export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
}

export function getHeatmapDays(
  activity: Record<string, ActivityEntry>,
  days: number = 91,
  today: string = getLocalDateString(),
): HeatmapDay[] {
  const result: HeatmapDay[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = addDaysToDateString(today, -i);
    const entry = activity[date];
    const count = entry
      ? Math.max(entry.reviews, entry.lessonsStudied?.length ?? 0)
      : 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count >= 12) level = 4;
    else if (count >= 7) level = 3;
    else if (count >= 3) level = 2;
    else if (count >= 1) level = 1;

    result.push({
      date,
      count,
      level,
      isToday: date === today,
    });
  }
  return result;
}

export function exportBackupJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'SimplyLearnKorea',
      exportedAt: new Date().toISOString(),
      ...state,
    },
    null,
    2,
  );
}

export function parseBackupJson(raw: string): AppState {
  const parsed = JSON.parse(raw) as LegacyAppState & { app?: string };
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  if (
    !parsed.reviews &&
    !parsed.settings &&
    !parsed.activity &&
    !parsed.customCards &&
    !parsed.completedLessons
  ) {
    throw new Error('This JSON file does not contain SimplyLearnKorea progress.');
  }
  return normalizeState(parsed);
}
