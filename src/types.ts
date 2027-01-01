export type TopicId =
  | 'greetings'
  | 'pronouns'
  | 'verbs'
  | 'adjectives'
  | 'food'
  | 'places'
  | 'time'
  | 'numbers'
  | 'family'
  | 'everyday'
  | 'custom';

export interface TopicMeta {
  id: TopicId;
  label: string;
  korean: string;
}

export interface VocabCard {
  id: string;
  korean: string;
  english: string;
  topic: TopicId;
  partOfSpeech: string;
  exampleKo: string;
  exampleEn: string;
  isCustom?: boolean;
}

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewState {
  cardId: string;
  /** Number of consecutive successful reviews */
  reps: number;
  /** Current interval in days */
  interval: number;
  /** SM-2 ease factor (default 2.5, minimum 1.3) */
  ease: number;
  /** Times the card was forgotten (rated 'again') */
  lapses: number;
  /** ISO date string (YYYY-MM-DD) when next due */
  dueDate: string;
  /** ISO timestamp of the last review */
  lastReviewedAt: string;
  /** ISO date string (YYYY-MM-DD) when first studied */
  introducedDate: string;
}

export interface ActivityEntry {
  reviews: number;
  newWords: number;
  /** Card IDs that passed the daily 2-step written test on this date */
  writtenDone?: string[];
}

export interface AppSettings {
  dailyNewGoal: number;
  theme: 'light' | 'dark' | 'system';
  showExampleOnFront: boolean;
  autoPlayAudio: boolean;
  curriculumOrder: 'spiral' | 'topic';
  pinnedTopic: TopicId | null;
  includeClozeInWrittenTest: boolean;
}

export interface AppState {
  version: number;
  settings: AppSettings;
  reviews: Record<string, ReviewState>;
  activity: Record<string, ActivityEntry>;
  customCards: VocabCard[];
  completedDialogues?: string[];
  readGrammarIds?: string[];
}

export interface DailyQueue {
  dueCards: VocabCard[];
  newCards: VocabCard[];
  writtenPendingCards: VocabCard[];
  writtenDoneToday: number;
  writtenTotalToday: number;
  newRemainingToday: number;
  newStudiedToday: number;
  reviewsDoneToday: number;
}

export type AppView = 'home' | 'study' | 'written' | 'immerse' | 'deck' | 'settings';
