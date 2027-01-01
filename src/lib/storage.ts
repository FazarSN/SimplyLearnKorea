import type {
  ActivityEntry,
  AppSettings,
  AppState,
  DailyQueue,
  ReviewRating,
  TopicId,
  VocabCard,
} from '../types';
import { orderUnseenCards } from '../data/curriculum';
import {
  addDaysToDateString,
  calculateNextReview,
  getLocalDateString,
  isCardDue,
  isCardMastered,
} from './srs';

export const STORAGE_KEY = 'simply-learn-korea:v1';
export const CURRENT_VERSION = 2;

export const DEFAULT_SETTINGS: AppSettings = {
  dailyNewGoal: 1,
  theme: 'system',
  showExampleOnFront: false,
  autoPlayAudio: false,
  curriculumOrder: 'spiral',
  pinnedTopic: null,
  includeClozeInWrittenTest: true,
};

const VALID_TOPICS = new Set<TopicId>([
  'greetings',
  'pronouns',
  'verbs',
  'adjectives',
  'food',
  'places',
  'time',
  'numbers',
  'family',
  'everyday',
  'custom',
]);

export function createDefaultState(): AppState {
  return {
    version: CURRENT_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    reviews: {},
    activity: {},
    customCards: [],
    completedDialogues: [],
    readGrammarIds: [],
  };
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return normalizeState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function normalizeState(parsed: Partial<AppState>): AppState {
  const rawPinned = parsed.settings?.pinnedTopic;
  const pinnedTopic: TopicId | null =
    typeof rawPinned === 'string' && VALID_TOPICS.has(rawPinned as TopicId)
      ? (rawPinned as TopicId)
      : null;

  const settings: AppSettings = {
    dailyNewGoal:
      typeof parsed.settings?.dailyNewGoal === 'number' &&
      parsed.settings.dailyNewGoal >= 1 &&
      parsed.settings.dailyNewGoal <= 50
        ? Math.floor(parsed.settings.dailyNewGoal)
        : DEFAULT_SETTINGS.dailyNewGoal,
    theme:
      parsed.settings?.theme === 'light' ||
      parsed.settings?.theme === 'dark' ||
      parsed.settings?.theme === 'system'
        ? parsed.settings.theme
        : DEFAULT_SETTINGS.theme,
    showExampleOnFront: Boolean(parsed.settings?.showExampleOnFront),
    autoPlayAudio: Boolean(parsed.settings?.autoPlayAudio),
    curriculumOrder:
      parsed.settings?.curriculumOrder === 'topic' ? 'topic' : DEFAULT_SETTINGS.curriculumOrder,
    pinnedTopic,
    includeClozeInWrittenTest:
      typeof parsed.settings?.includeClozeInWrittenTest === 'boolean'
        ? parsed.settings.includeClozeInWrittenTest
        : DEFAULT_SETTINGS.includeClozeInWrittenTest,
  };

  return {
    version: CURRENT_VERSION,
    settings,
    reviews: parsed.reviews && typeof parsed.reviews === 'object' ? parsed.reviews : {},
    activity: parsed.activity && typeof parsed.activity === 'object' ? parsed.activity : {},
    customCards: Array.isArray(parsed.customCards)
      ? parsed.customCards.filter(
          (c): c is VocabCard =>
            Boolean(c && typeof c.id === 'string' && typeof c.korean === 'string' && typeof c.english === 'string'),
        )
      : [],
    completedDialogues: Array.isArray(parsed.completedDialogues)
      ? parsed.completedDialogues.filter((id): id is string => typeof id === 'string')
      : [],
    readGrammarIds: Array.isArray(parsed.readGrammarIds)
      ? parsed.readGrammarIds.filter((id): id is string => typeof id === 'string')
      : [],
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

export function getAllCards(builtInCards: VocabCard[], customCards: VocabCard[]): VocabCard[] {
  return [...builtInCards, ...customCards];
}

export function normalizeKorean(text: string): string {
  return text.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function getLearnedCards(allCards: VocabCard[], state: AppState): VocabCard[] {
  return allCards.filter((c) => Boolean(state.reviews[c.id]));
}

export function getTrickyCards(
  allCards: VocabCard[],
  state: AppState,
  limit: number = 10,
): VocabCard[] {
  return allCards
    .filter((c) => {
      const rev = state.reviews[c.id];
      return Boolean(rev && (rev.lapses > 0 || rev.ease < 2.5));
    })
    .sort((a, b) => {
      const ra = state.reviews[a.id];
      const rb = state.reviews[b.id];
      if ((rb?.lapses ?? 0) !== (ra?.lapses ?? 0)) {
        return (rb?.lapses ?? 0) - (ra?.lapses ?? 0);
      }
      return (ra?.ease ?? 2.5) - (rb?.ease ?? 2.5);
    })
    .slice(0, limit);
}

export function getTodayWrittenTargetCards(
  allCards: VocabCard[],
  state: AppState,
  today: string = getLocalDateString(),
): VocabCard[] {
  const newToday: VocabCard[] = [];
  const reviewedToday: VocabCard[] = [];

  for (const card of allCards) {
    const rev = state.reviews[card.id];
    if (!rev) continue;
    if (rev.introducedDate === today) {
      newToday.push(card);
    } else if (rev.lastReviewedAt) {
      const revDate = getLocalDateString(new Date(rev.lastReviewedAt));
      if (revDate === today) {
        reviewedToday.push(card);
      }
    }
  }

  return newToday.length > 0 ? newToday : reviewedToday;
}

export function markWrittenComplete(
  state: AppState,
  cardId: string,
  today: string = getLocalDateString(),
): AppState {
  const prevActivity = state.activity[today] ?? { reviews: 0, newWords: 0 };
  const prevWritten = prevActivity.writtenDone ?? [];
  if (prevWritten.includes(cardId)) return state;

  return {
    ...state,
    activity: {
      ...state.activity,
      [today]: {
        ...prevActivity,
        writtenDone: [...prevWritten, cardId],
      },
    },
  };
}

export function markDialogueCompleted(state: AppState, dialogueId: string): AppState {
  const prev = state.completedDialogues ?? [];
  if (prev.includes(dialogueId)) return state;
  return {
    ...state,
    completedDialogues: [...prev, dialogueId],
  };
}

export function markGrammarRead(state: AppState, grammarId: string): AppState {
  const prev = state.readGrammarIds ?? [];
  if (prev.includes(grammarId)) return state;
  return {
    ...state,
    readGrammarIds: [...prev, grammarId],
  };
}

export function buildDailyQueue(
  allCards: VocabCard[],
  state: AppState,
  today: string = getLocalDateString(),
): DailyQueue {
  const dueCards: VocabCard[] = [];
  const unseenCards: VocabCard[] = [];

  for (const card of allCards) {
    const rev = state.reviews[card.id];
    if (!rev) {
      unseenCards.push(card);
    } else if (isCardDue(rev, today)) {
      dueCards.push(card);
    }
  }

  // Oldest due cards first.
  dueCards.sort((a, b) => {
    const da = state.reviews[a.id]?.dueDate ?? '';
    const db = state.reviews[b.id]?.dueDate ?? '';
    return da.localeCompare(db);
  });

  const orderedUnseen = orderUnseenCards(
    unseenCards,
    state.settings.curriculumOrder,
    state.settings.pinnedTopic,
  );

  const todayActivity: ActivityEntry = state.activity[today] ?? { reviews: 0, newWords: 0 };
  const newRemainingToday = Math.max(0, state.settings.dailyNewGoal - todayActivity.newWords);
  const newCards = orderedUnseen.slice(0, newRemainingToday);

  const writtenDoneSet = new Set(todayActivity.writtenDone ?? []);
  const writtenTargets = getTodayWrittenTargetCards(allCards, state, today);
  const writtenPendingCards = writtenTargets.filter((c) => !writtenDoneSet.has(c.id));
  const writtenDoneToday = writtenTargets.length - writtenPendingCards.length;

  return {
    dueCards,
    newCards,
    writtenPendingCards,
    writtenDoneToday,
    writtenTotalToday: writtenTargets.length,
    newRemainingToday,
    newStudiedToday: todayActivity.newWords,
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

export function calculateStreak(
  activity: Record<string, ActivityEntry>,
  today: string = getLocalDateString(),
): number {
  const didStudy = (dateStr: string) => {
    const entry = activity[dateStr];
    return Boolean(entry && (entry.reviews > 0 || entry.newWords > 0));
  };

  let streak = 0;
  // If user hasn't studied yet today, allow yesterday's active streak to show cleanly.
  let cursor = didStudy(today) ? today : addDaysToDateString(today, -1);

  while (didStudy(cursor)) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }

  return streak;
}

export function calculateLongestStreak(activity: Record<string, ActivityEntry>): number {
  const dates = Object.keys(activity)
    .filter((d) => {
      const e = activity[d];
      return e && (e.reviews > 0 || e.newWords > 0);
    })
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
    const count = entry ? entry.reviews : 0;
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
  const parsed = JSON.parse(raw) as Partial<AppState> & { app?: string };
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  if (!parsed.reviews && !parsed.settings && !parsed.activity && !parsed.customCards) {
    throw new Error('This JSON file does not contain SimplyLearnKorea progress.');
  }
  return normalizeState(parsed);
}
