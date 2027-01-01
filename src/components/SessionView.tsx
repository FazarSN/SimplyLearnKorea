import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageCircle,
  PenLine,
  Play,
  RotateCw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { TOPICS } from '../data/vocab';
import { conjugatePredicate, diffKoreanAnswer, getPronunciationGuide } from '../lib/korean';
import { speakKorean, speakKoreanSequence, speakKoreanSlow } from '../lib/speech';
import { previewIntervals } from '../lib/srs';
import { normalizeKorean } from '../lib/storage';
import type {
  DailyLesson,
  LessonKind,
  ReviewRating,
  ReviewState,
  VocabCard,
  WritingTarget,
} from '../types';
import { SentenceXRay } from './SentenceXRay';

const TOPIC_LABEL_MAP: Record<string, string> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t.label]),
);

interface SessionViewProps {
  dueCards: VocabCard[];
  lessons: DailyLesson[];
  writtenTargets: WritingTarget[];
  reviews: Record<string, ReviewState>;
  autoPlayAudio: boolean;
  isPractice?: boolean;
  onRateReview: (cardId: string, rating: ReviewRating) => void;
  onCompleteLessonStudy: (lesson: DailyLesson) => void;
  onCompleteWrittenTarget: (targetId: string) => void;
  onPracticeWritingAgain?: () => void;
  onFinish: () => void;
}

const RATING_BUTTONS: {
  id: ReviewRating;
  label: string;
  keyHint: string;
  color: string;
  bg: string;
}[] = [
  { id: 'again', label: 'Again', keyHint: '1', color: 'var(--danger)', bg: 'var(--danger-soft)' },
  { id: 'hard', label: 'Hard', keyHint: '2', color: 'var(--amber)', bg: 'var(--amber-soft)' },
  { id: 'good', label: 'Good', keyHint: '3', color: 'var(--good)', bg: 'var(--good-soft)' },
  { id: 'easy', label: 'Easy', keyHint: '4', color: 'var(--easy)', bg: 'var(--easy-soft)' },
];

const KIND_LABELS: Record<LessonKind, { label: string; bg: string; color: string }> = {
  word: { label: 'New Word', bg: 'var(--accent-soft)', color: 'var(--accent-text)' },
  grammar: { label: 'Grammar Lesson', bg: 'var(--easy-soft)', color: 'var(--easy)' },
  immersive: { label: 'Mini-Dialogue', bg: 'var(--amber-soft)', color: 'var(--amber)' },
  real_korean: { label: 'Real Korean', bg: 'var(--good-soft)', color: 'var(--good)' },
};

function buildSyllableHint(target: string): string {
  const chars = [...normalizeKorean(target)];
  if (chars.length <= 1) return chars[0] ?? '';
  if (chars.length === 2) return `${chars[0]} _`;
  return `${chars[0]} ${chars
    .slice(1, -1)
    .map((c) => (c === ' ' ? ' ' : '_'))
    .join(' ')} ${chars[chars.length - 1]}`;
}

export function SessionView({
  dueCards,
  lessons,
  writtenTargets,
  reviews,
  autoPlayAudio,
  isPractice = false,
  onRateReview,
  onCompleteLessonStudy,
  onCompleteWrittenTarget,
  onPracticeWritingAgain,
  onFinish,
}: SessionViewProps) {
  // Determine current stage cleanly from remaining queues.
  const currentDue = dueCards[0];
  const currentLesson = !currentDue ? lessons[0] : undefined;
  const currentWrite = !currentDue && !currentLesson ? writtenTargets[0] : undefined;

  // Progress bar tracks total items encountered this session.
  const [completedSteps, setCompletedSteps] = useState(0);
  const remainingSteps = dueCards.length + lessons.length + writtenTargets.length;
  const totalSteps = Math.max(1, completedSteps + remainingSteps);
  const progressPct = Math.round((completedSteps / totalSteps) * 100);

  // Stage 1: Due review card state
  const [flipped, setFlipped] = useState(false);
  const [showXRay, setShowXRay] = useState(false);

  // Stage 2: Lesson quiz / dialogue playback state
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [revealedLines, setRevealedLines] = useState<Record<number, boolean>>({});
  const [playingSeq, setPlayingSeq] = useState(false);
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);
  const stopSeqRef = useRef<(() => void) | null>(null);

  // Stage 3: 2-step written test state
  const [writeStage, setWriteStage] = useState<'guided' | 'recall'>('guided');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const stopPlayback = useCallback(() => {
    stopSeqRef.current?.();
    stopSeqRef.current = null;
    setPlayingSeq(false);
    setPlayingLineIdx(null);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  // Reset stage-local UI when active card/lesson changes.
  useEffect(() => {
    setFlipped(false);
    setShowXRay(false);
    if (currentDue && autoPlayAudio) {
      const timer = window.setTimeout(() => speakKorean(currentDue.korean), 180);
      return () => window.clearTimeout(timer);
    }
  }, [currentDue?.id, autoPlayAudio]);

  useEffect(() => {
    stopPlayback();
    setQuizChoice(null);
    setRevealedLines({});
    setShowXRay(false);
    if (currentLesson?.kind === 'word' && currentLesson.wordCard && autoPlayAudio) {
      const timer = window.setTimeout(() => speakKorean(currentLesson.wordCard!.korean), 180);
      return () => window.clearTimeout(timer);
    }
  }, [currentLesson?.id, currentLesson?.kind, currentLesson?.wordCard, autoPlayAudio, stopPlayback]);

  useEffect(() => {
    setInput('');
    setFeedback('idle');
    setShowHint(false);
    if (currentWrite) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(timer);
    }
  }, [currentWrite?.id, writeStage]);

  const handleRate = useCallback(
    (rating: ReviewRating) => {
      if (!currentDue) return;
      onRateReview(currentDue.id, rating);
      setCompletedSteps((s) => s + 1);
      setFlipped(false);
      setShowXRay(false);
    },
    [currentDue, onRateReview],
  );

  // Desktop keyboard shortcuts for review card
  useEffect(() => {
    if (!currentDue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === '1') handleRate('again');
        else if (e.key === '2') handleRate('hard');
        else if (e.key === '3') handleRate('good');
        else if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentDue, flipped, handleRate]);

  const syllableDiff = useMemo(() => {
    if (!currentWrite || feedback !== 'wrong') return [];
    return diffKoreanAnswer(input, currentWrite.korean);
  }, [currentWrite, feedback, input]);

  const primaryJamoHint = useMemo(() => {
    const closeItem = syllableDiff.find((d) => d.status === 'close' && d.hint);
    return closeItem?.hint ?? null;
  }, [syllableDiff]);

  const handleLessonContinue = () => {
    if (!currentLesson) return;
    stopPlayback();
    onCompleteLessonStudy(currentLesson);
    setCompletedSteps((s) => s + 1);
  };

  const handlePlayDialogue = (lines: string[]) => {
    if (playingSeq) {
      stopPlayback();
      return;
    }
    stopPlayback();
    setPlayingSeq(true);
    stopSeqRef.current = speakKoreanSequence(
      lines,
      0.86,
      (idx) => setPlayingLineIdx(idx),
      () => {
        setPlayingSeq(false);
        setPlayingLineIdx(null);
        stopSeqRef.current = null;
      },
    );
  };

  const handleCheckWrite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWrite || feedback === 'correct') return;

    const typed = normalizeKorean(input);
    const expected = normalizeKorean(currentWrite.korean);
    if (!typed) return;

    if (typed === expected) {
      setFeedback('correct');
      window.setTimeout(() => {
        if (writeStage === 'guided') {
          setWriteStage('recall');
        } else {
          onCompleteWrittenTarget(currentWrite.id);
          setCompletedSteps((s) => s + 1);
          setWriteStage('guided');
        }
      }, 600);
    } else {
      setFeedback('wrong');
    }
  };

  // Stage 4: Complete
  if (!currentDue && !currentLesson && !currentWrite) {
    return (
      <div className="animate-view mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-4 text-center pb-24">
        <div
          className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--good-soft)', color: 'var(--good)' }}
        >
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isPractice ? 'Practice complete!' : "Today's lesson complete!"}
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {isPractice
            ? 'Nice extra practice — your streak and schedule stay untouched.'
            : 'See you tomorrow for one more simple Korean lesson.'}
        </p>
        <div className="mt-7 flex flex-col gap-3 w-full sm:flex-row sm:justify-center">
          <button
            id="btn-session-home"
            type="button"
            onClick={onFinish}
            className="rounded-2xl px-6 py-3.5 text-sm font-semibold text-white transition-colors"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Back to Today
          </button>
          {onPracticeWritingAgain && (
            <button
              id="btn-session-practice-again"
              type="button"
              onClick={() => {
                setWriteStage('guided');
                setCompletedSteps(0);
                onPracticeWritingAgain();
              }}
              className="rounded-2xl border px-5 py-3.5 text-sm font-semibold transition-colors"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              Practice writing again
            </button>
          )}
        </div>
      </div>
    );
  }

  // Header label describing current step simply
  const headerStageText = currentDue
    ? `Review · ${dueCards.length} left`
    : currentLesson
      ? KIND_LABELS[currentLesson.kind].label
      : writeStage === 'guided'
        ? 'Write · Step 1/2'
        : 'Write · Step 2/2';

  return (
    <div className="animate-view mx-auto flex min-h-[calc(100dvh-5rem)] max-w-lg flex-col px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      {/* Top Progress Header */}
      <div className="mb-5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            stopPlayback();
            onFinish();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
          style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
          aria-label="Back to Today"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="flex-1">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--surface-muted)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>

        <span
          className="text-xs font-medium whitespace-nowrap"
          style={{ color: 'var(--text-secondary)' }}
        >
          {headerStageText}
        </span>
      </div>

      {/* STAGE 1: Due Review Card */}
      {currentDue && (() => {
        const intervals = previewIntervals(reviews[currentDue.id], currentDue.id);
        const wordPron = getPronunciationGuide(currentDue.korean);
        const conj = conjugatePredicate(currentDue.korean, currentDue.partOfSpeech);

        return (
          <>
            <div className="flashcard-scene flex-1 flex flex-col justify-center">
              <div
                id="flashcard"
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                className={`flashcard-inner cursor-pointer select-none focus:outline-none ${flipped ? 'is-flipped' : ''}`}
              >
                {/* Front */}
                <div className="flashcard-face flashcard-front flex flex-col justify-between p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Quick Review
                    </span>
                    <button
                      type="button"
                      aria-label="Play Korean pronunciation"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakKorean(currentDue.korean);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="my-auto py-8 text-center space-y-2">
                    <p className="font-kr text-4xl font-bold tracking-tight sm:text-5xl">
                      {currentDue.korean}
                    </p>
                    <p
                      className="text-xs font-medium uppercase tracking-wider"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {TOPIC_LABEL_MAP[currentDue.topic]
                        ? `${TOPIC_LABEL_MAP[currentDue.topic]} · ${currentDue.partOfSpeech}`
                        : currentDue.partOfSpeech}
                    </p>
                  </div>

                  <div
                    className="flex items-center justify-center gap-1.5 text-xs"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Tap to reveal meaning</span>
                  </div>
                </div>

                {/* Back */}
                <div className="flashcard-face flashcard-back flex flex-col justify-between p-6 sm:p-8">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-kr text-sm font-semibold"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        {currentDue.korean}
                      </span>
                      {wordPron.hasShift && (
                        <span
                          className="font-kr rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
                        >
                          [{wordPron.pronounced}]
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Play Korean pronunciation"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakKorean(currentDue.korean);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="my-auto py-5 text-center space-y-4">
                    <div>
                      <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
                        {currentDue.english}
                      </p>
                      {conj && (
                        <p className="mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          Polite:{' '}
                          <span className="font-kr font-semibold" style={{ color: 'var(--text)' }}>
                            {conj.presentPolite}
                          </span>
                          {' · '}Past:{' '}
                          <span className="font-kr font-semibold" style={{ color: 'var(--text)' }}>
                            {conj.pastPolite}
                          </span>
                        </p>
                      )}
                    </div>

                    {currentDue.exampleKo && (
                      <div
                        className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2"
                        style={{ backgroundColor: 'var(--surface-muted)' }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-kr text-sm leading-relaxed">{currentDue.exampleKo}</p>
                          <button
                            type="button"
                            aria-label="Play example"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakKorean(currentDue.exampleKo, 0.88);
                            }}
                            className="shrink-0 rounded-lg p-1"
                            style={{ color: 'var(--accent-text)' }}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {currentDue.exampleEn}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowXRay((v) => !v);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold pt-1"
                          style={{ color: 'var(--accent-text)' }}
                        >
                          {showXRay ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          <span>{showXRay ? 'Hide breakdown' : 'Word breakdown'}</span>
                        </button>
                        {showXRay && (
                          <div className="pt-2">
                            <SentenceXRay
                              sentenceKo={currentDue.exampleKo}
                              targetCard={currentDue}
                              compact
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="text-center text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    How well did you remember it?
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 min-h-[72px]">
              {!flipped ? (
                <button
                  id="btn-reveal-answer"
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="w-full rounded-2xl py-4 text-sm font-semibold text-white transition-all active:scale-[0.99]"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  Show Answer
                </button>
              ) : (
                <div className="grid grid-cols-4 gap-2.5">
                  {RATING_BUTTONS.map((btn) => (
                    <button
                      key={btn.id}
                      id={`rate-${btn.id}`}
                      type="button"
                      onClick={() => handleRate(btn.id)}
                      className="flex flex-col items-center justify-center rounded-2xl py-3 px-1 transition-transform active:scale-95"
                      style={{ backgroundColor: btn.bg, color: btn.color }}
                    >
                      <span className="text-sm font-semibold">{btn.label}</span>
                      <span className="mt-0.5 text-[11px] opacity-80 tabular-nums">
                        {intervals[btn.id]}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* STAGE 2A: New Word Lesson */}
      {currentLesson?.kind === 'word' && currentLesson.wordCard && (() => {
        const card = currentLesson.wordCard;
        const wordPron = getPronunciationGuide(card.korean);
        const conj = conjugatePredicate(card.korean, card.partOfSpeech);

        return (
          <div className="flex flex-1 flex-col justify-between gap-6">
            <section className="surface-card flex-1 rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: KIND_LABELS.word.bg,
                    color: KIND_LABELS.word.color,
                  }}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>New Word</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Play Korean pronunciation"
                    onClick={() => speakKorean(card.korean)}
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Play slowly"
                    onClick={() => speakKoreanSlow(card.korean)}
                    className="rounded-full px-2.5 py-2 text-[10px] font-semibold"
                    style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                  >
                    0.6×
                  </button>
                </div>
              </div>

              <div className="my-auto py-7 text-center space-y-4">
                <div className="space-y-1.5">
                  <p className="font-kr text-4xl font-bold tracking-tight sm:text-5xl">
                    {card.korean}
                  </p>
                  {wordPron.hasShift && (
                    <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      Sounds like{' '}
                      <span className="font-kr font-semibold" style={{ color: 'var(--amber)' }}>
                        [{wordPron.pronounced}]
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xl font-semibold sm:text-2xl">{card.english}</p>
                  <p
                    className="mt-0.5 text-xs uppercase tracking-wider"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    {card.partOfSpeech}
                  </p>
                </div>

                {conj && (
                  <div
                    className="mx-auto max-w-sm rounded-2xl border px-4 py-3 text-left space-y-1"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                  >
                    <div className="flex flex-wrap justify-between gap-2 text-xs">
                      <span>
                        <span style={{ color: 'var(--text-tertiary)' }}>Polite: </span>
                        <span className="font-kr font-semibold">{conj.presentPolite}</span>
                      </span>
                      <span>
                        <span style={{ color: 'var(--text-tertiary)' }}>Past: </span>
                        <span className="font-kr font-semibold">{conj.pastPolite}</span>
                      </span>
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                      {conj.ruleNote}
                    </p>
                  </div>
                )}

                {card.exampleKo && (
                  <div
                    className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2"
                    style={{ backgroundColor: 'var(--surface-muted)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-kr text-sm font-medium leading-relaxed">{card.exampleKo}</p>
                      <button
                        type="button"
                        aria-label="Play example sentence"
                        onClick={() => speakKorean(card.exampleKo, 0.88)}
                        className="shrink-0 rounded-lg p-1"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {card.exampleEn}
                    </p>
                    <div className="border-t pt-2" style={{ borderColor: 'var(--border)' }}>
                      <button
                        type="button"
                        onClick={() => setShowXRay((v) => !v)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        {showXRay ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        <span>{showXRay ? 'Hide breakdown' : 'Word breakdown'}</span>
                      </button>
                      {showXRay && (
                        <div className="mt-2.5">
                          <SentenceXRay sentenceKo={card.exampleKo} targetCard={card} compact />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="text-center text-xs" style={{ color: 'var(--text-tertiary)' }}>
                Read it aloud once, then write it twice to lock it in.
              </div>
            </section>

            <button
              id="btn-lesson-next"
              type="button"
              onClick={handleLessonContinue}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-semibold text-white transition-all active:scale-[0.99]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <span>Practice Writing</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        );
      })()}

      {/* STAGE 2B: Grammar or Real Korean Lesson */}
      {(currentLesson?.kind === 'grammar' || currentLesson?.kind === 'real_korean') &&
        currentLesson.guide && (() => {
          const guide = currentLesson.guide;
          const badge = KIND_LABELS[currentLesson.kind];
          const answeredCorrectly = quizChoice === guide.quiz.correctIndex;

          return (
            <div className="flex flex-1 flex-col justify-between gap-6">
              <section className="surface-card rounded-3xl p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                  <span
                    className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold"
                    style={{ backgroundColor: badge.bg, color: badge.color }}
                  >
                    {badge.label}
                  </span>
                  <div className="space-y-1">
                    <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                      {guide.title}
                    </h1>
                    <p
                      className="font-kr inline-block rounded-xl px-2.5 py-1 text-xs font-semibold"
                      style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--accent-text)' }}
                    >
                      {guide.patternKo}
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {guide.summary}
                  </p>
                </div>

                <ul className="space-y-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {guide.points.map((pt, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold" style={{ color: 'var(--accent-text)' }}>
                        •
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2">
                  {guide.examples.map((ex, i) => {
                    const pron = getPronunciationGuide(ex.ko);
                    return (
                      <div
                        key={i}
                        className="rounded-2xl border p-3.5 space-y-1"
                        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-kr text-sm font-semibold">{ex.ko}</p>
                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {ex.en}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Play ${ex.ko}`}
                              onClick={() => speakKorean(ex.ko, 0.9)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg"
                              style={{
                                backgroundColor: 'var(--surface-muted)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Play ${ex.ko} slowly`}
                              onClick={() => speakKoreanSlow(ex.ko)}
                              className="rounded-lg px-1.5 py-1 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--surface-muted)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              0.6×
                            </button>
                          </div>
                        </div>
                        {pron.hasShift && (
                          <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                            Sounds like:{' '}
                            <span className="font-kr font-semibold" style={{ color: 'var(--amber)' }}>
                              [{pron.pronounced}]
                            </span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick 1-Question Check */}
                <div
                  className="rounded-2xl p-4 space-y-2.5"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <p className="text-xs font-semibold">{guide.quiz.question}</p>
                  <div className="flex flex-wrap gap-2">
                    {guide.quiz.options.map((opt, idx) => {
                      const selected = quizChoice === idx;
                      const isRight = idx === guide.quiz.correctIndex;
                      let bg = 'var(--surface)';
                      let color = 'var(--text)';
                      if (selected && isRight) {
                        bg = 'var(--good-soft)';
                        color = 'var(--good)';
                      } else if (selected && !isRight) {
                        bg = 'var(--danger-soft)';
                        color = 'var(--danger)';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setQuizChoice(idx)}
                          className="font-kr rounded-xl px-3.5 py-2 text-xs font-medium transition-colors"
                          style={{ backgroundColor: bg, color }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizChoice !== null && (
                    <p
                      className="text-[11px] font-medium"
                      style={{ color: answeredCorrectly ? 'var(--good)' : 'var(--danger)' }}
                    >
                      {answeredCorrectly
                        ? 'Got it! Ready to write today’s key phrase.'
                        : 'Try another option!'}
                    </p>
                  )}
                </div>
              </section>

              <button
                id="btn-lesson-next"
                type="button"
                disabled={!answeredCorrectly}
                onClick={handleLessonContinue}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-semibold text-white transition-all active:scale-[0.99] disabled:opacity-45"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <span>Practice Writing</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          );
        })()}

      {/* STAGE 2C: Immersive Mini-Dialogue Lesson */}
      {currentLesson?.kind === 'immersive' && currentLesson.dialogue && (() => {
        const dlg = currentLesson.dialogue;
        const badge = KIND_LABELS.immersive;
        const answeredCorrectly = quizChoice === dlg.quiz.correctIndex;

        return (
          <div className="flex flex-1 flex-col justify-between gap-6">
            <section className="surface-card rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
                    style={{ backgroundColor: badge.bg, color: badge.color }}
                  >
                    <MessageCircle className="h-3 w-3" />
                    <span>{badge.label}</span>
                  </span>
                  <h1 className="pt-1 text-xl font-semibold tracking-tight sm:text-2xl">
                    {dlg.titleEn}{' '}
                    <span className="font-kr text-base font-medium" style={{ color: 'var(--accent-text)' }}>
                      {dlg.titleKo}
                    </span>
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {dlg.situation} Tap any line to check English.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayDialogue(dlg.lines.map((l) => l.ko))}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {playingSeq ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  <span>{playingSeq ? 'Stop' : 'Play'}</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {dlg.lines.map((line, idx) => {
                  const revealed = Boolean(revealedLines[idx]);
                  const activeLine = playingSeq && playingLineIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border p-3.5 transition-colors"
                      style={{
                        borderColor: activeLine ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: activeLine
                          ? 'var(--accent-soft)'
                          : line.speaker === 'A'
                            ? 'var(--bg)'
                            : 'var(--surface-muted)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedLines((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className="flex-1 text-left space-y-0.5"
                        >
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            Speaker {line.speaker}
                          </span>
                          <p className="font-kr text-base font-medium leading-relaxed">{line.ko}</p>
                          {revealed && (
                            <p className="text-xs pt-1" style={{ color: 'var(--text-secondary)' }}>
                              {line.en}
                            </p>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={`Play line ${idx + 1}`}
                          onClick={() => speakKorean(line.ko, 0.88)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: 'var(--surface)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick 1-Question Check */}
              <div
                className="rounded-2xl p-4 space-y-2.5"
                style={{ backgroundColor: 'var(--surface-muted)' }}
              >
                <p className="text-xs font-semibold">{dlg.quiz.question}</p>
                <div className="flex flex-wrap gap-2">
                  {dlg.quiz.options.map((opt, idx) => {
                    const selected = quizChoice === idx;
                    const isRight = idx === dlg.quiz.correctIndex;
                    let bg = 'var(--surface)';
                    let color = 'var(--text)';
                    if (selected && isRight) {
                      bg = 'var(--good-soft)';
                      color = 'var(--good)';
                    } else if (selected && !isRight) {
                      bg = 'var(--danger-soft)';
                      color = 'var(--danger)';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setQuizChoice(idx)}
                        className="rounded-xl px-3.5 py-2 text-xs font-medium transition-colors"
                        style={{ backgroundColor: bg, color }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizChoice !== null && (
                  <p
                    className="text-[11px] font-medium"
                    style={{ color: answeredCorrectly ? 'var(--good)' : 'var(--danger)' }}
                  >
                    {answeredCorrectly
                      ? 'Nice listening! One quick writing check left.'
                      : 'Listen again or tap a line above to check.'}
                  </p>
                )}
              </div>
            </section>

            <button
              id="btn-lesson-next"
              type="button"
              disabled={!answeredCorrectly}
              onClick={handleLessonContinue}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-semibold text-white transition-all active:scale-[0.99] disabled:opacity-45"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <span>Practice Writing</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        );
      })()}

      {/* STAGE 3: 2-Step Written Test (1. With example, 2. Without example) */}
      {currentWrite && (() => {
        const isGuided = writeStage === 'guided';
        const wordPron = getPronunciationGuide(currentWrite.korean);

        return (
          <section className="surface-card flex-1 rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: isGuided ? 'var(--accent-soft)' : 'var(--amber-soft)',
                  color: isGuided ? 'var(--accent-text)' : 'var(--amber)',
                }}
              >
                <PenLine className="h-3 w-3" />
                <span>{isGuided ? 'Step 1/2 · With example' : 'Step 2/2 · Without example'}</span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Hear pronunciation"
                  onClick={() => speakKorean(currentWrite.korean)}
                  className="flex h-8 w-8 items-center justify-center rounded-full"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Hear slowly"
                  onClick={() => speakKoreanSlow(currentWrite.korean)}
                  className="rounded-full px-2 py-1.5 text-[10px] font-semibold"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                >
                  0.6×
                </button>
              </div>
            </div>

            <div className="my-auto py-7 text-center space-y-5">
              <div>
                <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  {currentWrite.english}
                </p>
                {currentWrite.partOfSpeech && (
                  <p
                    className="mt-1 text-xs font-medium uppercase tracking-wider"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    {currentWrite.partOfSpeech}
                  </p>
                )}
              </div>

              {isGuided ? (
                <div
                  className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2.5"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-medium uppercase tracking-wide"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      Reference
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-kr text-base font-bold"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        {currentWrite.korean}
                      </span>
                      {wordPron.hasShift && (
                        <span
                          className="font-kr rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
                        >
                          [{wordPron.pronounced}]
                        </span>
                      )}
                    </div>
                  </div>
                  {currentWrite.exampleKo && (
                    <div
                      className="border-t pt-2.5 space-y-1"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <p className="font-kr text-sm leading-relaxed">{currentWrite.exampleKo}</p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {currentWrite.exampleEn}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Now write it correctly without the example.
                  </p>
                  {showHint ? (
                    <p
                      className="font-kr inline-block rounded-xl px-4 py-1.5 text-sm font-semibold tracking-widest"
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      {buildSyllableHint(currentWrite.korean)}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>Need a hint?</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleCheckWrite} className="space-y-3">
              <label htmlFor="written-test-input" className="sr-only">
                Type the Korean phrase
              </label>
              <input
                id="written-test-input"
                ref={inputRef}
                type="text"
                lang="ko"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (feedback === 'wrong') setFeedback('idle');
                }}
                placeholder="한글로 입력하세요..."
                className="font-kr w-full rounded-2xl border px-4 py-4 text-center text-xl font-semibold focus:outline-none transition-colors"
                style={{
                  backgroundColor: 'var(--bg)',
                  color: 'var(--text)',
                  borderColor:
                    feedback === 'correct'
                      ? 'var(--good)'
                      : feedback === 'wrong'
                        ? 'var(--danger)'
                        : 'var(--border)',
                }}
              />

              <div className="min-h-[24px] text-center space-y-2">
                {feedback === 'correct' && (
                  <span className="text-xs font-medium" style={{ color: 'var(--good)' }}>
                    {isGuided
                      ? 'Correct! Now write it without the example.'
                      : 'Perfect! Day complete.'}
                  </span>
                )}

                {feedback === 'wrong' && (
                  <div className="space-y-2">
                    <div
                      className="flex flex-wrap items-center justify-center gap-1.5"
                      aria-label="Syllable comparison"
                    >
                      {syllableDiff.map((d, idx) => {
                        const bg =
                          d.status === 'match'
                            ? 'var(--good-soft)'
                            : d.status === 'close'
                              ? 'var(--amber-soft)'
                              : d.status === 'missing'
                                ? 'var(--surface-muted)'
                                : 'var(--danger-soft)';
                        const color =
                          d.status === 'match'
                            ? 'var(--good)'
                            : d.status === 'close'
                              ? 'var(--amber)'
                              : d.status === 'missing'
                                ? 'var(--text-tertiary)'
                                : 'var(--danger)';
                        return (
                          <span
                            key={idx}
                            title={d.hint}
                            className="font-kr inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-base font-semibold"
                            style={{ backgroundColor: bg, color }}
                          >
                            {d.status === 'missing' ? '_' : d.typedChar}
                          </span>
                        );
                      })}
                    </div>
                    <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                      {primaryJamoHint
                        ? `Almost! ${primaryJamoHint}.`
                        : isGuided
                          ? 'Check the reference above and try again.'
                          : 'Compare the highlighted syllables and try again.'}
                    </p>
                  </div>
                )}
              </div>

              <button
                id="btn-check-written"
                type="submit"
                disabled={!input.trim() || feedback === 'correct'}
                className="w-full rounded-2xl py-4 text-sm font-semibold text-white transition-all active:scale-[0.99] disabled:opacity-50"
                style={{
                  backgroundColor: feedback === 'correct' ? 'var(--good)' : 'var(--accent)',
                }}
              >
                {feedback === 'correct' ? 'Correct!' : 'Check'}
              </button>
            </form>
          </section>
        );
      })()}
    </div>
  );
}
