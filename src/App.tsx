import { useEffect, useMemo, useState } from 'react';
import { MINI_DIALOGUES } from './data/dialogues';
import { GRAMMAR_CARDS } from './data/grammar';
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
  getLearnedCards,
  getTodayWrittenTargetCards,
  getTrickyCards,
  loadState,
  markDialogueCompleted,
  markGrammarRead,
  markWrittenComplete,
  saveState,
} from './lib/storage';
import { getLocalDateString } from './lib/srs';
import type { AppSettings, AppState, AppView, ReviewRating, TopicId, VocabCard } from './types';
import { ComprehensionView } from './components/ComprehensionView';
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
  const [practiceWrittenSource, setPracticeWrittenSource] = useState<VocabCard[]>([]);
  const [practiceLabel, setPracticeLabel] = useState<string | undefined>(undefined);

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

  const learnedCards = useMemo(() => getLearnedCards(allCards, state), [allCards, state]);
  const trickyCards = useMemo(() => getTrickyCards(allCards, state, 10), [allCards, state]);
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

  const completedDialogues = state.completedDialogues ?? [];
  const readGrammarIds = state.readGrammarIds ?? [];

  const immerseStatus = useMemo(() => {
    const nextDialogue = MINI_DIALOGUES.find(
      (d) => learnedCards.length >= d.unlockAtWords && !completedDialogues.includes(d.id),
    );
    const nextGrammar = GRAMMAR_CARDS.find(
      (g) => learnedCards.length >= g.unlockAtWords && !readGrammarIds.includes(g.id),
    );
    const hasNew = Boolean(nextDialogue || nextGrammar);
    let hint: { title: string; subtitle: string } | null = null;
    if (nextDialogue) {
      hint = {
        title: `Dialogue unlocked: ${nextDialogue.titleEn}`,
        subtitle: `${nextDialogue.titleKo} · Listen & tap any line for X-Ray`,
      };
    } else if (nextGrammar) {
      hint = {
        title: `1-min grammar: ${nextGrammar.title}`,
        subtitle: `${nextGrammar.patternKo} · Open Immerse to read`,
      };
    } else {
      hint = {
        title: 'Immerse: Dialogues & Grammar',
        subtitle: `${completedDialogues.length}/${MINI_DIALOGUES.length} dialogues · ${readGrammarIds.length}/${GRAMMAR_CARDS.length} grammar notes`,
      };
    }
    return { hasNew, hint };
  }, [learnedCards.length, completedDialogues, readGrammarIds]);

  const navigate = (nextView: AppView) => {
    setPracticeStudyCards(null);
    setPracticeWrittenCards(null);
    setPracticeLabel(undefined);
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

  const startCustomWrittenPractice = (cards: VocabCard[], label: string) => {
    if (cards.length === 0) return;
    setPracticeStudyCards(null);
    setPracticeWrittenSource(cards);
    setPracticeWrittenCards(cards);
    setPracticeLabel(label);
    setView('written');
  };

  const handlePracticeWritingToday = () => {
    startCustomWrittenPractice(todayTargetCards, "Today's writing drill");
  };

  const handlePracticeAgain = () => {
    if (practiceWrittenSource.length > 0) {
      setPracticeWrittenCards(practiceWrittenSource);
    } else {
      startCustomWrittenPractice(todayTargetCards, "Today's writing drill");
    }
  };

  const handleRestartTodayCards = () => {
    setPracticeWrittenCards(null);
    setPracticeStudyCards(todayTargetCards);
    setPracticeLabel(undefined);
    setView('study');
  };

  const handlePracticeTricky = () => {
    startCustomWrittenPractice(trickyCards, 'Tricky words drill');
  };

  const handlePracticeLearned = () => {
    const sample = learnedCards.slice(0, 5);
    startCustomWrittenPractice(sample, 'Learned words drill');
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

  const handlePinTopic = (topic: TopicId | null) => {
    handleUpdateSettings({ pinnedTopic: topic });
  };

  const handleCompleteDialogue = (dialogueId: string) => {
    setState((prev) => markDialogueCompleted(prev, dialogueId));
  };

  const handleReadGrammar = (grammarId: string) => {
    setState((prev) => markGrammarRead(prev, grammarId));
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
    setPracticeWrittenSource([]);
    setState((prev) => ({
      ...prev,
      reviews: {},
      activity: {},
      completedDialogues: [],
      readGrammarIds: [],
    }));
  };

  const handleImportState = (nextState: AppState) => {
    setExtraWordLimit(0);
    setPracticeStudyCards(null);
    setPracticeWrittenCards(null);
    setPracticeWrittenSource([]);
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
        hasNewImmerse={immerseStatus.hasNew}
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
            learnedCount={learnedCards.length}
            trickyCount={trickyCards.length}
            curriculumOrder={state.settings.curriculumOrder}
            pinnedTopic={state.settings.pinnedTopic}
            includeCloze={state.settings.includeClozeInWrittenTest}
            immerseHint={immerseStatus.hint}
            heatmapDays={heatmapDays}
            onStartStudy={() => navigate('study')}
            onStartWrittenTest={() => navigate('written')}
            onPracticeWritingToday={handlePracticeWritingToday}
            onRestartTodayCards={handleRestartTodayCards}
            onPracticeTricky={handlePracticeTricky}
            onPracticeLearned={handlePracticeLearned}
            onOpenImmerse={() => navigate('immerse')}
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
            includeCloze={state.settings.includeClozeInWrittenTest}
            isPractice={isWrittenPractice}
            practiceLabel={practiceLabel}
            onCompleteCard={handleCompleteWritten}
            onPracticeAgain={handlePracticeAgain}
            onBackHome={() => navigate('home')}
          />
        )}

        {view === 'immerse' && (
          <ComprehensionView
            learnedCount={learnedCards.length}
            completedDialogues={completedDialogues}
            readGrammarIds={readGrammarIds}
            onCompleteDialogue={handleCompleteDialogue}
            onReadGrammar={handleReadGrammar}
          />
        )}

        {view === 'deck' && (
          <DeckView
            cards={allCards}
            reviews={state.reviews}
            pinnedTopic={state.settings.pinnedTopic}
            onPinTopic={handlePinTopic}
            onPracticeCards={startCustomWrittenPractice}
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
