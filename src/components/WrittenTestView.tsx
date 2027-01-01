import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, PenLine, Volume2 } from 'lucide-react';
import { speakKorean } from '../lib/speech';
import { normalizeKorean } from '../lib/storage';
import type { VocabCard } from '../types';

interface WrittenTestViewProps {
  cards: VocabCard[];
  isPractice?: boolean;
  onCompleteCard: (cardId: string) => void;
  onPracticeAgain?: () => void;
  onBackHome: () => void;
}

type WriteStage = 'guided' | 'recall';

export function WrittenTestView({
  cards,
  isPractice = false,
  onCompleteCard,
  onPracticeAgain,
  onBackHome,
}: WrittenTestViewProps) {
  const [stage, setStage] = useState<WriteStage>('guided');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [completedCount, setCompletedCount] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentCard = cards[0];

  useEffect(() => {
    setInput('');
    setFeedback('idle');
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [currentCard?.id, stage]);

  if (!currentCard) {
    return (
      <div className="animate-view mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-4 text-center pb-24">
        <div
          className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--good-soft)', color: 'var(--good)' }}
        >
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isPractice ? 'Practice round done!' : 'Day complete!'}
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {completedCount > 0
            ? `You wrote ${completedCount} ${completedCount === 1 ? 'word' : 'words'} twice — with example and from memory.`
            : 'All written tests are done for today. Nice work!'}
        </p>
        <div className="mt-7 flex flex-col gap-3 w-full sm:flex-row sm:justify-center">
          <button
            id="btn-written-back-home"
            type="button"
            onClick={onBackHome}
            className="rounded-2xl px-6 py-3.5 text-sm font-semibold text-white transition-colors"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Back to Today
          </button>
          {onPracticeAgain && (
            <button
              id="btn-written-practice-again"
              type="button"
              onClick={() => {
                setCompletedCount(0);
                setStage('guided');
                onPracticeAgain();
              }}
              className="rounded-2xl border px-5 py-3.5 text-sm font-semibold transition-colors"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              Practice Again
            </button>
          )}
        </div>
      </div>
    );
  }

  const totalSteps = Math.max(1, (completedCount + cards.length) * 2);
  const doneSteps = completedCount * 2 + (stage === 'recall' ? 1 : 0);
  const progressPct = Math.round((doneSteps / totalSteps) * 100);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback === 'correct') return;

    const typed = normalizeKorean(input);
    const expected = normalizeKorean(currentCard.korean);

    if (!typed) return;

    if (typed === expected) {
      setFeedback('correct');
      window.setTimeout(() => {
        if (stage === 'guided') {
          setStage('recall');
        } else {
          onCompleteCard(currentCard.id);
          setCompletedCount((c) => c + 1);
          setStage('guided');
        }
      }, 650);
    } else {
      setFeedback('wrong');
    }
  };

  const isGuided = stage === 'guided';

  return (
    <div className="animate-view mx-auto flex min-h-[calc(100dvh-5rem)] max-w-lg flex-col px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      {/* Top Bar */}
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
          className="text-xs font-medium tabular-nums"
          style={{ color: 'var(--text-secondary)' }}
        >
          {cards.length} left
        </span>
      </div>

      {/* Main Written Test Card */}
      <section className="surface-card flex-1 rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
        {/* Stage Header */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: isGuided ? 'var(--accent-soft)' : 'var(--amber-soft)',
              color: isGuided ? 'var(--accent-text)' : 'var(--amber)',
            }}
          >
            <PenLine className="h-3 w-3" />
            <span>{isGuided ? 'Step 1/2 · With example' : 'Step 2/2 · From memory'}</span>
          </span>

          {isGuided && (
            <button
              type="button"
              aria-label="Play Korean pronunciation"
              onClick={() => speakKorean(currentCard.korean)}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors active:scale-95"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
            >
              <Volume2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Prompt Body */}
        <div className="my-auto py-8 space-y-5 text-center">
          <div>
            <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {currentCard.english}
            </p>
            <p
              className="mt-1 text-xs font-medium uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {currentCard.partOfSpeech}
            </p>
          </div>

          {isGuided ? (
            <div
              className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2.5"
              style={{ backgroundColor: 'var(--surface-muted)' }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[11px] font-medium uppercase tracking-wide"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  Reference
                </span>
                <span
                  className="font-kr text-base font-bold"
                  style={{ color: 'var(--accent-text)' }}
                >
                  {currentCard.korean}
                </span>
              </div>
              {currentCard.exampleKo && (
                <div className="border-t pt-2.5 space-y-1" style={{ borderColor: 'var(--border)' }}>
                  <p className="font-kr text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                    {currentCard.exampleKo}
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {currentCard.exampleEn}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Write the Korean word without the example.
            </p>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleCheck} className="space-y-3">
          <div>
            <label htmlFor="written-test-input" className="sr-only">
              Type the Korean word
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
          </div>

          <div className="min-h-[20px] text-center text-xs font-medium">
            {feedback === 'correct' && (
              <span style={{ color: 'var(--good)' }}>
                {isGuided ? 'Correct! Now write it from memory.' : 'Perfect! Word complete.'}
              </span>
            )}
            {feedback === 'wrong' && (
              <span style={{ color: 'var(--danger)' }}>
                {isGuided
                  ? 'Not quite — check the reference spelling and try again.'
                  : 'Close! Try recalling the spelling and try again.'}
              </span>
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
    </div>
  );
}
