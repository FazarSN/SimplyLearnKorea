import { useEffect, useMemo, useState } from 'react';
import { buildDailyCurriculum, getSpecialLessons } from './data/dailyLessons';
import { BUILT_IN_VOCAB } from './data/vocab';
import { ALL_BUILT_IN_VOCAB } from './data/vocabLevel1';
import {
  applyReview,
  buildDailyPlan,
  calculateLongestStreak,
  calculateStreak,
  completeLessonStudy,
  countCompletedLessons,
  countMastered,
  getAllCards,
  getHeatmapDays,
  isLessonCompleted,
  loadState,
  markWrittenComplete,
  saveState,
} from './lib/storage';
import { buildCheckupQuiz, type QuizQuestion } from './lib/quiz';
import { getLocalDateString } from './lib/srs';
import type {
  AppSettings,
  AppState,
  AppView,
  DailyLesson,
  ReviewRating,
  VocabCard,
  WritingTarget,
} from './types';
import { DeckView } from './components/DeckView';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { QuizView } from './components/QuizView';
import { SessionView } from './components/SessionView';
import { SettingsView } from './components/SettingsView';

interface PracticeSession {
  lessons: DailyLesson[];
  writtenTargets: WritingTarget[];
  originalTargets: WritingTarget[];
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [view, setView] = useState<AppView>('home');
  const [bonusLessonCount, setBonusLessonCount] = useState(0);
  const [practice, setPractice] = useState<PracticeSession | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  const today = getLocalDateString();

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        state.settings.theme === 'dark' ||
        (state.settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.settings.theme]);

  const allCards = useMemo(
    () => getAllCards(ALL_BUILT_IN_VOCAB, state.customCards),
    [state.customCards],
  );

  const allLessons = useMemo(
    () => buildDailyCurriculum(BUILT_IN_VOCAB, state.customCards),
    [state.customCards],
  );

  const specialLessons = useMemo(() => getSpecialLessons(), []);

  const effectiveState = useMemo(
    () =>
      bonusLessonCount > 0
        ? {
            ...state,
            settings: {
              ...state.settings,
              dailyNewGoal: state.settings.dailyNewGoal + bonusLessonCount,
            },
          }
        : state,
    [state, bonusLessonCount],
  );

  const plan = useMemo(
    () => buildDailyPlan(allLessons, allCards, effectiveState, today),
    [allLessons, allCards, effectiveState, today],
  );

  const completedLessonsCount = useMemo(
    () => countCompletedLessons(allLessons, state),
    [allLessons, state],
  );

  const uncompletedCount = useMemo(
    () => allLessons.filter((l) => !isLessonCompleted(l, state)).length,
    [allLessons, state],
  );

  const hasMoreLessons = uncompletedCount > plan.newLessons.length;
  const hasPendingToday =
    plan.dueCards.length > 0 ||
    plan.newLessons.length > 0 ||
    plan.writtenPendingTargets.length > 0;

  const streak = useMemo(
    () => calculateStreak(state.activity, today),
    [state.activity, today],
  );
  const longestStreak = useMemo(
    () => calculateLongestStreak(state.activity),
    [state.activity],
  );
  const masteredWordsCount = useMemo(
    () => countMastered(allCards, state),
    [allCards, state],
  );
  const learnedCards = useMemo(
    () => allCards.filter((card) => Boolean(state.reviews[card.id])),
    [allCards, state.reviews],
  );
  const completedSpecialLessons = useMemo(
    () => specialLessons.filter((lesson) => isLessonCompleted(lesson, state)),
    [specialLessons, state],
  );
  const heatmapDays = useMemo(
    () => getHeatmapDays(state.activity, 91, today),
    [state.activity, today],
  );

  const navigate = (nextView: AppView) => {
    setPractice(null);
    setView(nextView);
  };

  const handleStartTodaySession = () => {
    setPractice(null);
    setView('session');
  };

  const handleStartQuiz = () => {
    setPractice(null);
    setQuizQuestions(buildCheckupQuiz(learnedCards, completedSpecialLessons, allCards, 10));
    setView('quiz');
  };

  const handleAddBonusLesson = () => {
    setPractice(null);
    setBonusLessonCount((n) => n + 1);
    setView('session');
  };

  const handleRateReview = (cardId: string, rating: ReviewRating) => {
    setState((prev) => applyReview(prev, cardId, rating, today));
  };

  const handleCompleteLessonStudy = (lesson: DailyLesson) => {
    if (practice) {
      setPractice((prev) =>
        prev
          ? {
              ...prev,
              lessons: prev.lessons.slice(1),
              writtenTargets: [...prev.writtenTargets, lesson.writingTarget],
            }
          : null,
      );
      return;
    }
    setState((prev) => completeLessonStudy(prev, lesson, today));
  };

  const handleCompleteWrittenTarget = (targetId: string) => {
    if (practice) {
      setPractice((prev) =>
        prev
          ? {
              ...prev,
              writtenTargets: prev.writtenTargets.slice(1),
            }
          : null,
      );
      return;
    }
    setState((prev) => markWrittenComplete(prev, targetId, today));
  };

  const getTodayTargets = (): WritingTarget[] => {
    if (plan.studiedLessonsToday.length > 0) {
      return plan.studiedLessonsToday.map((l) => l.writingTarget);
    }
    return plan.writtenPendingTargets;
  };

  const handlePracticeWritingAgain = () => {
    const targets =
      practice && practice.originalTargets.length > 0
        ? practice.originalTargets
        : getTodayTargets();
    if (targets.length === 0) return;
    setPractice({
      lessons: [],
      writtenTargets: targets,
      originalTargets: targets,
    });
    setView('session');
  };

  const handleRestartTodayLesson = () => {
    if (plan.studiedLessonsToday.length === 0) return;
    setPractice({
      lessons: plan.studiedLessonsToday,
      writtenTargets: [],
      originalTargets: plan.studiedLessonsToday.map((l) => l.writingTarget),
    });
    setView('session');
  };

  const handlePracticeLessonFromLibrary = (lesson: DailyLesson) => {
    setPractice({
      lessons: [lesson],
      writtenTargets: [],
      originalTargets: [lesson.writingTarget],
    });
    setView('session');
  };

  const handlePracticeWordFromLibrary = (card: VocabCard) => {
    const target: WritingTarget = {
      id: `word:${card.id}`,
      korean: card.korean,
      english: card.english,
      partOfSpeech: card.partOfSpeech,
      exampleKo: card.exampleKo,
      exampleEn: card.exampleEn,
    };
    setPractice({
      lessons: [],
      writtenTargets: [target],
      originalTargets: [target],
    });
    setView('session');
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleAddCustomCard = (card: Omit<VocabCard, 'id' | 'isCustom'>) => {
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newCard: VocabCard = { ...card, id, isCustom: true };
    setState((prev) => ({
      ...prev,
      customCards: [newCard, ...prev.customCards],
    }));
  };

  const handleDeleteCustomCard = (cardId: string) => {
    setState((prev) => {
      const nextReviews = { ...prev.reviews };
      delete nextReviews[cardId];
      return {
        ...prev,
        customCards: prev.customCards.filter((c) => c.id !== cardId),
        reviews: nextReviews,
        completedLessons: prev.completedLessons.filter((id) => id !== `word:${cardId}`),
      };
    });
  };

  const handleResetProgress = () => {
    setBonusLessonCount(0);
    setPractice(null);
    setState((prev) => ({
      ...prev,
      reviews: {},
      activity: {},
      completedLessons: [],
    }));
  };

  const handleImportState = (nextState: AppState) => {
    setBonusLessonCount(0);
    setPractice(null);
    setState(nextState);
  };

  return (
    <div
      className="min-h-dvh flex flex-col"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      <Navbar
        currentView={view}
        onNavigate={navigate}
        hasPendingToday={hasPendingToday}
      />

      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            plan={plan}
            streak={streak}
            longestStreak={longestStreak}
            completedLessonsCount={completedLessonsCount}
            totalLessonsCount={allLessons.length}
            masteredWordsCount={masteredWordsCount}
            totalWordsCount={allCards.length}
            learnedWordsCount={learnedCards.length}
            learnedConceptsCount={completedSpecialLessons.length}
            heatmapDays={heatmapDays}
            hasMoreLessons={hasMoreLessons}
            onStartSession={handleStartTodaySession}
            onStartQuiz={handleStartQuiz}
            onPracticeWritingAgain={handlePracticeWritingAgain}
            onRestartTodayLesson={handleRestartTodayLesson}
            onAddBonusLesson={handleAddBonusLesson}
          />
        )}

        {view === 'quiz' && (
          <QuizView
            questions={quizQuestions}
            learnedWordsCount={learnedCards.length}
            learnedConceptsCount={completedSpecialLessons.length}
            onRetake={handleStartQuiz}
            onFinish={() => navigate('home')}
          />
        )}

        {view === 'session' && (
          <SessionView
            dueCards={practice ? [] : plan.dueCards}
            lessons={practice ? practice.lessons : plan.newLessons}
            writtenTargets={practice ? practice.writtenTargets : plan.writtenPendingTargets}
            reviews={state.reviews}
            autoPlayAudio={state.settings.autoPlayAudio}
            isPractice={Boolean(practice)}
            onRateReview={handleRateReview}
            onCompleteLessonStudy={handleCompleteLessonStudy}
            onCompleteWrittenTarget={handleCompleteWrittenTarget}
            onPracticeWritingAgain={
              (practice?.originalTargets.length ?? getTodayTargets().length) > 0
                ? handlePracticeWritingAgain
                : undefined
            }
            onFinish={() => navigate('home')}
          />
        )}

        {view === 'deck' && (
          <DeckView
            cards={allCards}
            specialLessons={specialLessons}
            completedLessons={state.completedLessons}
            reviews={state.reviews}
            onPracticeWord={handlePracticeWordFromLibrary}
            onPracticeLesson={handlePracticeLessonFromLibrary}
            onAddCustomCard={handleAddCustomCard}
            onDeleteCustomCard={handleDeleteCustomCard}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onImportState={handleImportState}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>
    </div>
  );
}
