import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronDown, ChevronUp, PenLine, Plus, RotateCw, Volume2 } from 'lucide-react';
import { TOPICS } from '../data/vocab';
import { conjugatePredicate, getPronunciationGuide } from '../lib/korean';
import { speakKorean, speakKoreanSlow } from '../lib/speech';
import { previewIntervals } from '../lib/srs';
import type { ReviewRating, ReviewState, VocabCard } from '../types';
import { SentenceXRay } from './SentenceXRay';

interface StudyViewProps {
  cards: VocabCard[];
  reviews: Record<string, ReviewState>;
  autoPlayAudio: boolean;
  showExampleOnFront: boolean;
  hasMoreUnseen: boolean;
  pendingWrittenCount: number;
  onRate: (cardId: string, rating: ReviewRating) => void;
  onStartWrittenTest: () => void;
  onBackHome: () => void;
  onLearnExtraWord: () => void;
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

export function StudyView({
  cards,
  reviews,
  autoPlayAudio,
  showExampleOnFront,
  hasMoreUnseen,
  pendingWrittenCount,
  onRate,
  onStartWrittenTest,
  onBackHome,
  onLearnExtraWord,
}: StudyViewProps) {
  const [flipped, setFlipped] = useState(false);
  const [showXRay, setShowXRay] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  const currentCard = cards[0];
  const topicMeta = currentCard ? TOPICS.find((t) => t.id === currentCard.topic) : undefined;
  const intervals = currentCard ? previewIntervals(reviews[currentCard.id], currentCard.id) : null;
  const wordPron = currentCard ? getPronunciationGuide(currentCard.korean) : null;
  const conjugation = currentCard
    ? conjugatePredicate(currentCard.korean, currentCard.partOfSpeech)
    : null;

  useEffect(() => {
    setFlipped(false);
    setShowXRay(false);
    if (currentCard && autoPlayAudio) {
      const timer = window.setTimeout(() => speakKorean(currentCard.korean), 180);
      return () => window.clearTimeout(timer);
    }
  }, [currentCard?.id, autoPlayAudio]);

  const handleRate = useCallback(
    (rating: ReviewRating) => {
      if (!currentCard) return;
      onRate(currentCard.id, rating);
      setCompletedCount((c) => c + 1);
      setFlipped(false);
      setShowXRay(false);
    },
    [currentCard, onRate],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentCard) return;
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
  }, [currentCard, flipped, handleRate]);

  if (!currentCard) {
    const needsWritten = pendingWrittenCount > 0;
    return (
      <div className="animate-view mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-4 text-center pb-24">
        <div
          className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          style={{
            backgroundColor: needsWritten ? 'var(--accent-soft)' : 'var(--good-soft)',
            color: needsWritten ? 'var(--accent-text)' : 'var(--good)',
          }}
        >
          {needsWritten ? <PenLine className="h-8 w-8" /> : <CheckCircle2 className="h-8 w-8" />}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {needsWritten ? 'One step left: written test' : 'Session complete'}
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {needsWritten
            ? `Write ${pendingWrittenCount} ${pendingWrittenCount === 1 ? 'word' : 'words'} with example, from memory, and in a sentence to finish your day.`
            : completedCount > 0
              ? `You reviewed ${completedCount} ${completedCount === 1 ? 'word' : 'words'}. Small daily steps build lasting fluency.`
              : 'No words are due right now. Come back tomorrow for your next word.'}
        </p>
        <div className="mt-7 flex flex-col gap-3 w-full sm:flex-row sm:justify-center">
          {needsWritten ? (
            <button
              id="btn-go-written"
              type="button"
              onClick={onStartWrittenTest}
              className="rounded-2xl px-6 py-3.5 text-sm font-semibold text-white transition-colors"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Start Written Test
            </button>
          ) : (
            <button
              id="btn-back-home"
              type="button"
              onClick={onBackHome}
              className="rounded-2xl px-6 py-3.5 text-sm font-semibold text-white transition-colors"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Back to Today
            </button>
          )}
          {!needsWritten && hasMoreUnseen && (
            <button
              id="btn-study-another"
              type="button"
              onClick={onLearnExtraWord}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border px-5 py-3.5 text-sm font-semibold transition-colors"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              <Plus className="h-4 w-4" />
              <span>1 extra word</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const totalForBar = Math.max(1, completedCount + cards.length);
  const progressPct = Math.round((completedCount / totalForBar) * 100);
  const isNew = !reviews[currentCard.id];

  return (
    <div className="animate-view mx-auto flex min-h-[calc(100dvh-5rem)] max-w-lg flex-col px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      {/* Top Session Bar */}
      <div className="mb-5 flex items-center gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
          style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
          aria-label="Back to Today"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="flex-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>

        <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
          {cards.length} left
        </span>
      </div>

      {/* 3D Flip Flashcard */}
      <div className="flashcard-scene flex-1 flex flex-col justify-center">
        <div
          id="flashcard"
          role="button"
          tabIndex={0}
          aria-label={flipped ? 'Flashcard answer side. Press to flip back.' : 'Flashcard front side. Press to reveal answer.'}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          className={`flashcard-inner cursor-pointer select-none focus:outline-none ${flipped ? 'is-flipped' : ''}`}
        >
          {/* Front Face */}
          <div className="flashcard-face flashcard-front flex flex-col justify-between p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: isNew ? 'var(--accent-soft)' : 'var(--surface-muted)',
                  color: isNew ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {isNew ? 'New' : 'Review'} · {topicMeta?.label ?? currentCard.topic}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Play Korean pronunciation normal speed"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakKorean(currentCard.korean);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full transition-colors active:scale-95"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Play Korean pronunciation slow speed"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakKoreanSlow(currentCard.korean);
                  }}
                  className="rounded-full px-2.5 py-2 text-[11px] font-semibold transition-colors active:scale-95"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                >
                  0.6×
                </button>
              </div>
            </div>

            <div className="my-auto py-8 text-center space-y-4">
              <p className="font-kr text-4xl font-bold tracking-tight sm:text-5xl">
                {currentCard.korean}
              </p>
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                {currentCard.partOfSpeech}
              </p>
              {showExampleOnFront && currentCard.exampleKo && (
                <p
                  className="font-kr mx-auto max-w-xs rounded-xl px-4 py-2.5 text-sm leading-relaxed"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                >
                  {currentCard.exampleKo}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs" style={{ color: 'var(--text-tertiary)' }}>
              <RotateCw className="h-3.5 w-3.5" />
              <span>Tap card to reveal meaning</span>
            </div>
          </div>

          {/* Back Face */}
          <div className="flashcard-face flashcard-back flex flex-col justify-between p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="font-kr text-sm font-semibold" style={{ color: 'var(--accent-text)' }}>
                  {currentCard.korean}
                </span>
                {wordPron?.hasShift && (
                  <span
                    className="font-kr rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    title={wordPron.note}
                    style={{
                      backgroundColor: 'var(--amber-soft)',
                      color: 'var(--amber)',
                    }}
                  >
                    [{wordPron.pronounced}]
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label="Play Korean pronunciation"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakKorean(currentCard.korean);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full transition-colors active:scale-95"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Play Korean pronunciation slowly"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakKoreanSlow(currentCard.korean);
                  }}
                  className="rounded-full px-2 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                >
                  0.6×
                </button>
              </div>
            </div>

            <div className="my-auto py-5 text-center space-y-4">
              <div>
                <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  {currentCard.english}
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                  {currentCard.partOfSpeech}
                </p>
                {wordPron?.hasShift && wordPron.note && (
                  <p className="mt-1.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                    {wordPron.note}
                  </p>
                )}
              </div>

              {/* Real-Speech Conjugation Strip */}
              {conjugation && (
                <div
                  className="mx-auto max-w-sm rounded-2xl border px-4 py-3 text-left space-y-1.5"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      <span style={{ color: 'var(--text-tertiary)' }}>Polite: </span>
                      <span className="font-kr font-semibold" style={{ color: 'var(--text)' }}>
                        {conjugation.presentPolite}
                      </span>
                    </span>
                    <span>
                      <span style={{ color: 'var(--text-tertiary)' }}>Past: </span>
                      <span className="font-kr font-semibold" style={{ color: 'var(--text)' }}>
                        {conjugation.pastPolite}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                    {conjugation.ruleNote}
                  </p>
                </div>
              )}

              {/* Example Sentence + Expandable X-Ray */}
              {currentCard.exampleKo && (
                <div
                  className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2.5"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-kr text-sm font-medium leading-relaxed" style={{ color: 'var(--text)' }}>
                      {currentCard.exampleKo}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Play example sentence"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakKorean(currentCard.exampleKo, 0.88);
                        }}
                        className="rounded-lg p-1.5 transition-colors hover:opacity-80"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Play example sentence slowly"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakKoreanSlow(currentCard.exampleKo);
                        }}
                        className="rounded-lg px-1.5 py-1 text-[10px] font-semibold transition-colors hover:opacity-80"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        0.6×
                      </button>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {currentCard.exampleEn}
                  </p>

                  <div className="pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowXRay((v) => !v);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold transition-colors"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      {showXRay ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      <span>{showXRay ? 'Hide Sentence X-Ray' : 'Sentence X-Ray'}</span>
                    </button>
                    {showXRay && (
                      <div className="mt-2.5">
                        <SentenceXRay
                          sentenceKo={currentCard.exampleKo}
                          targetCard={currentCard}
                          compact
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <p className="text-center text-xs" style={{ color: 'var(--text-tertiary)' }}>
              How well did you recall it?
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="mt-6 min-h-[76px]">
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
                  {intervals?.[btn.id]}
                </span>
                <span className="hidden md:block text-[10px] opacity-60 mt-0.5">
                  [{btn.keyHint}]
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
