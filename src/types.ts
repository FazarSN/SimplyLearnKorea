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
  | 'health'
  | 'transport'
  | 'nature'
  | 'study'
  | 'hobbies'
  | 'expressions'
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

export type LessonKind = 'word' | 'grammar' | 'immersive' | 'real_korean';

export interface WritingTarget {
  id: string;
  korean: string;
  english: string;
  partOfSpeech?: string;
  exampleKo: string;
  exampleEn: string;
}

export interface QuickQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface GuideLessonContent {
  id: string;
  title: string;
  patternKo: string;
  summary: string;
  points: string[];
  examples: { ko: string; en: string }[];
  quiz: QuickQuestion;
  writingTarget: WritingTarget;
}

export interface DailyLesson {
  id: string;
  kind: LessonKind;
  title: string;
  subtitle: string;
  wordCard?: VocabCard;
  guide?: GuideLessonContent;
  dialogue?: {
    id: string;
    titleEn: string;
    titleKo: string;
    situation: string;
    lines: { speaker: 'A' | 'B'; ko: string; en: string }[];
    quiz: QuickQuestion;
  };
  writingTarget: WritingTarget;
}

export interface ActivityEntry {
  reviews: number;
  newWords: number;
  /** Daily lesson IDs studied on this date */
  lessonsStudied?: string[];
  /** WritingTarget IDs (or legacy card IDs) that passed the 2-step written test on this date */
  writtenDone?: string[];
}

export interface AppSettings {
  /** Number of new daily lessons per day (default 1) */
  dailyNewGoal: number;
  theme: 'light' | 'dark' | 'system';
  autoPlayAudio: boolean;
}

export interface AppState {
  version: number;
  settings: AppSettings;
  reviews: Record<string, ReviewState>;
  activity: Record<string, ActivityEntry>;
  customCards: VocabCard[];
  completedLessons: string[];
}

export interface DailyPlan {
  dueCards: VocabCard[];
  newLessons: DailyLesson[];
  studiedLessonsToday: DailyLesson[];
  writtenPendingTargets: WritingTarget[];
  writtenDoneToday: number;
  writtenTotalToday: number;
  lessonsDoneToday: number;
  reviewsDoneToday: number;
}

export type AppView = 'home' | 'session' | 'quiz' | 'deck' | 'settings';
