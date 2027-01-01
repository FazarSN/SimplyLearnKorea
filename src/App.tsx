import { useEffect, useMemo, useState } from 'react';
import { BUILT_IN_VOCAB } from './data/vocab';
import {
  applyReview,
  buildDailyQueue,
  calculateLongestStreak,
  calculateStreak,
  countLearning,
  countMastered,
  getAllCards,
  getHeatmapDays,
  getTodayWrittenTargetCards,
  loadState,
  markWrittenComplete,
  saveState,
} from './lib/storage';
import { getLocalDateString } from './lib/srs';
import type { AppSettings, AppState, AppView, ReviewRating, VocabCard } from './types';
import { DeckView } from './components/DeckView';
import { HomeView } from './components/HomeView';
import { Navbar } from './components/Navbar';
import { SettingsView } from './components/SettingsView';
import { StudyView } from './components/StudyView';
import { WrittenTestView } from './components/WrittenTestView';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [view, setView] = useState<AppView>('home');
  const [extraWordLimit, setExtraWordLimit] = useState(0);
  const [practiceStudyCards, setPracticeStudyCards] = useState<VocabCard[] | null>(null);
  const [practiceWrittenCards, setPracticeWrittenCards] = useState<VocabCard[] | null>(null);

  const today = getLocalDateString();

  // Persist every state change to localStorage.
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply light/dark theme class to <html>.
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        state.settings.theme === 'dark' || (state.settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.settings.theme]);

  const allCards = useMemo(
    () => getAllCards(BUILT_IN_VOCAB, state.customCards),
    [state.customCards],
  );

  const effectiveState = useMemo(
    () =>
      extraWordLimit > 0
        ? {
            ...state,
            settings: {
              ...state.settings,
              dailyNewGoal: state.settings.dailyNewGoal + extraWordLimit,
            },
          }
        : state,
    [state, extraWordLimit],
  );

  const queue = useMemo(
    () => buildDailyQueue(allCards, effectiveState, today),
    [allCards, effectiveState, today],
  );

  const studyCards = useMemo(
    () => [...queue.dueCards, ...queue.newCards],
    [queue.dueCards, queue.newCards],
  );

  const todayTargetCards = useMemo(
    () => getTodayWrittenTargetCards(allCards, state, today),
    [allCards, state, today],
  );

  const unseenCount = useMemo(
    () => allCards.filter((c) => !state.reviews[c.id]).length,
    [allCards, state.reviews],
  );

  const hasMoreUnseen = unseenCount > queue.newCards.length;

  const streak = useMemo(() => calculateStreak(state.activity, today), [state.activity, today]);
  const longestStreak = useMemo(() => calculateLongestStreak(state.activity), [state.activity]);
  const masteredCount = useMemo(() => countMastered(allCards, state), [allCards, state]);
  const learningCount = useMemo(() => countLearning(allCards, state), [allCards, state]);
  const heatmapDays = useMemo(() => getHeatmapDays(state.activity, 91, today), [state.activity, today]);

  const navigate = (nextView: AppView) => {
    setPracticeStudyCards(null);
    setPracticeWrittenCards(null);
    setView(nextView);
  };

  const handleRate = (cardId: string, rating: ReviewRating) => {
    if (practiceStudyCards !== null) {
      setPracticeStudyCards((prev) => (prev ? prev.slice(1) : null));
      return;
    }
    setState((prev) => applyReview(prev, cardId, rating, today));
  };

  const handleCompleteWritten = (cardId: string) => {
    if (practiceWrittenCards !== null) {
      setPracticeWrittenCards((prev) => (prev ? prev.slice(1) : null));
      return;
    }
    setState((prev) => markWrittenComplete(prev, cardId, today));
  };

  const handlePracticeWritingToday = () => {
    setPracticeStudyCards(null);
    setPracticeWrittenCards(todayTargetCards);
    setView('written');
  };

  const handleRestartTodayCards = () => {
    setPracticeWrittenCards(null);
    setPracticeStudyCards(todayTargetCards);
    setView('study');
  };

  const handleLearnExtraWord = () => {
    setPracticeStudyCards(null);
    setPracticeWrittenCards(null);
    setExtraWordLimit((n) => n + 1);
    setView('study');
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
      };
    });
  };

  const handleResetProgress = () => {
    setExtraWordLimit(0);
    setPracticeStudyCards(null);
    setPracticeWrittenCards(null);
    setState((prev) => ({
      ...prev,
      reviews: {},
      activity: {},
    }));
  };

  const handleImportState = (nextState: AppState) => {
    setExtraWordLimit(0);
    setPracticeStudyCards(null);
    setPracticeWrittenCards(null);
    setState(nextState);
  };

  const activeStudyCards = practiceStudyCards ?? studyCards;
  const activeWrittenCards = practiceWrittenCards ?? queue.writtenPendingCards;
  const isWrittenPractice = practiceWrittenCards !== null;

  return (
    <div className="min-h-dvh flex flex-col" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <Navbar
        currentView={view === 'written' ? 'study' : view}
        onNavigate={navigate}
        queueCount={studyCards.length + queue.writtenPendingCards.length}
      />

      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            queue={queue}
            dailyNewGoal={state.settings.dailyNewGoal}
            streak={streak}
            longestStreak={longestStreak}
            masteredCount={masteredCount}
            learningCount={learningCount}
            totalCards={allCards.length}
            heatmapDays={heatmapDays}
            onStartStudy={() => navigate('study')}
            onStartWrittenTest={() => navigate('written')}
            onPracticeWritingToday={handlePracticeWritingToday}
            onRestartTodayCards={handleRestartTodayCards}
            onLearnExtraWord={handleLearnExtraWord}
            hasMoreUnseen={hasMoreUnseen}
          />
        )}

        {view === 'study' && (
          <StudyView
            cards={activeStudyCards}
            reviews={state.reviews}
            autoPlayAudio={state.settings.autoPlayAudio}
            showExampleOnFront={state.settings.showExampleOnFront}
            hasMoreUnseen={hasMoreUnseen}
            pendingWrittenCount={
              practiceStudyCards !== null ? todayTargetCards.length : queue.writtenPendingCards.length
            }
            onRate={handleRate}
            onStartWrittenTest={() => {
              if (practiceStudyCards !== null) {
                handlePracticeWritingToday();
              } else {
                navigate('written');
              }
            }}
            onBackHome={() => navigate('home')}
            onLearnExtraWord={handleLearnExtraWord}
          />
        )}

        {view === 'written' && (
          <WrittenTestView
            cards={activeWrittenCards}
            isPractice={isWrittenPractice}
            onCompleteCard={handleCompleteWritten}
            onPracticeAgain={handlePracticeWritingToday}
            onBackHome={() => navigate('home')}
          />
        )}

        {view === 'deck' && (
          <DeckView
            cards={allCards}
            reviews={state.reviews}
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
