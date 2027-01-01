import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, HelpCircle, PenLine, Volume2 } from 'lucide-react';
import { buildSentenceCloze, diffKoreanAnswer, getPronunciationGuide } from '../lib/korean';
import { speakKorean, speakKoreanSlow } from '../lib/speech';
import { normalizeKorean } from '../lib/storage';
import type { VocabCard } from '../types';

interface WrittenTestViewProps {
  cards: VocabCard[];
  includeCloze?: boolean;
  isPractice?: boolean;
  practiceLabel?: string;
  onCompleteCard: (cardId: string) => void;
  onPracticeAgain?: () => void;
  onBackHome: () => void;
}

type WriteStage = 'guided' | 'recall' | 'cloze';

function buildSyllableHint(target: string): string {
  const chars = [...normalizeKorean(target)];
  if (chars.length <= 1) return chars[0] ?? '';
  if (chars.length === 2) return `${chars[0]} _`;
  return `${chars[0]} ${chars.slice(1, -1).map((c) => (c === ' ' ? ' ' : '_')).join(' ')} ${chars[chars.length - 1]}`;
}

export function WrittenTestView({
  cards,
  includeCloze = true,
  isPractice = false,
  practiceLabel,
  onCompleteCard,
  onPracticeAgain,
  onBackHome,
}: WrittenTestViewProps) {
  const [stage, setStage] = useState<WriteStage>('guided');
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong' | 'almost'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentCard = cards[0];
  const cloze = useMemo(
    () => (currentCard && includeCloze ? buildSentenceCloze(currentCard) : null),
    [currentCard, includeCloze],
  );
  const stageCount = cloze ? 3 : 2;
  const wordPron = currentCard ? getPronunciationGuide(currentCard.korean) : null;

  const expectedAnswer = useMemo(() => {
    if (!currentCard) return '';
    if (stage === 'cloze' && cloze) return cloze.answer;
    return currentCard.korean;
  }, [currentCard, stage, cloze]);

  const syllableDiff = useMemo(() => {
    if (feedback !== 'wrong' && feedback !== 'almost') return [];
    return diffKoreanAnswer(input, expectedAnswer);
  }, [feedback, input, expectedAnswer]);

  const primaryJamoHint = useMemo(() => {
    const closeItem = syllableDiff.find((d) => d.status === 'close' && d.hint);
    return closeItem?.hint ?? null;
  }, [syllableDiff]);

  useEffect(() => {
    setInput('');
    setFeedback('idle');
    setShowHint(false);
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
          {isPractice ? `${practiceLabel ?? 'Practice'} done!` : 'Day complete!'}
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {completedCount > 0
            ? `You nailed ${completedCount} ${completedCount === 1 ? 'word' : 'words'} across guided copy, memory recall${includeCloze ? ', and real sentence cloze' : ''}.`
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

  const stageIndex = stage === 'guided' ? 0 : stage === 'recall' ? 1 : 2;
  const totalSteps = Math.max(1, (completedCount + cards.length) * stageCount);
  const doneSteps = completedCount * stageCount + stageIndex;
  const progressPct = Math.round((doneSteps / totalSteps) * 100);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback === 'correct') return;

    const typed = normalizeKorean(input);
    const expected = normalizeKorean(expectedAnswer);
    if (!typed) return;

    if (typed === expected) {
      setFeedback('correct');
      window.setTimeout(() => {
        if (stage === 'guided') {
          setStage('recall');
        } else if (stage === 'recall' && cloze) {
          setStage('cloze');
        } else {
          onCompleteCard(currentCard.id);
          setCompletedCount((c) => c + 1);
          setStage('guided');
        }
      }, 650);
      return;
    }

    if (
      stage === 'cloze' &&
      cloze?.isInflected &&
      typed === normalizeKorean(currentCard.korean)
    ) {
      setFeedback('almost');
      return;
    }

    setFeedback('wrong');
  };

  const isGuided = stage === 'guided';
  const isRecall = stage === 'recall';
  const isCloze = stage === 'cloze';

  const stageBadgeLabel = isGuided
    ? `Step 1/${stageCount} · With example`
    : isRecall
      ? `Step 2/${stageCount} · From memory`
      : `Step 3/3 · In sentence`;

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
              backgroundColor: isGuided
                ? 'var(--accent-soft)'
                : isRecall
                  ? 'var(--amber-soft)'
                  : 'var(--easy-soft)',
              color: isGuided
                ? 'var(--accent-text)'
                : isRecall
                  ? 'var(--amber)'
                  : 'var(--easy)',
            }}
          >
            <PenLine className="h-3 w-3" />
            <span>{stageBadgeLabel}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={isCloze ? 'Play full sentence' : 'Play Korean pronunciation'}
              onClick={() =>
                speakKorean(isCloze ? currentCard.exampleKo : currentCard.korean)
              }
              className="flex h-8 w-8 items-center justify-center rounded-full transition-colors active:scale-95"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
              title={isCloze ? 'Hear full sentence' : 'Hear word'}
            >
              <Volume2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Play slow pronunciation"
              onClick={() =>
                speakKoreanSlow(isCloze ? currentCard.exampleKo : currentCard.korean)
              }
              className="rounded-full px-2 py-1.5 text-[10px] font-semibold transition-colors active:scale-95"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
            >
              0.6×
            </button>
          </div>
        </div>

        {/* Prompt Body */}
        <div className="my-auto py-7 space-y-5 text-center">
          {!isCloze ? (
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
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                {currentCard.exampleEn}
              </p>
              {cloze && (
                <p className="font-kr text-xl sm:text-2xl font-semibold leading-relaxed">
                  <span>{cloze.before}</span>
                  <span
                    className="mx-1 inline-block min-w-[3.5rem] rounded-xl border-b-2 px-2 py-0.5 align-baseline text-base font-bold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    {feedback === 'correct' ? cloze.answer : '____'}
                  </span>
                  <span>{cloze.after}</span>
                </p>
              )}
              {cloze?.isInflected && (
                <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                  Polite / sentence form of{' '}
                  <span className="font-kr font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {currentCard.korean}
                  </span>
                </p>
              )}
            </div>
          )}

          {isGuided && (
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
                    {currentCard.korean}
                  </span>
                  {wordPron?.hasShift && (
                    <span
                      className="font-kr rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
                    >
                      [{wordPron.pronounced}]
                    </span>
                  )}
                </div>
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
          )}

          {isRecall && (
            <div className="space-y-2.5">
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Write the Korean word from memory (tap 🔊 to hear it).
              </p>
              {showHint ? (
                <p
                  className="font-kr inline-block rounded-xl px-4 py-1.5 text-sm font-semibold tracking-widest"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--accent-text)' }}
                >
                  {buildSyllableHint(currentCard.korean)}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium"
                  style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Need a hint?</span>
                </button>
              )}
            </div>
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
                if (feedback === 'wrong' || feedback === 'almost') setFeedback('idle');
              }}
              placeholder={isCloze ? '빈칸에 들어갈 말...' : '한글로 입력하세요...'}
              className="font-kr w-full rounded-2xl border px-4 py-4 text-center text-xl font-semibold focus:outline-none transition-colors"
              style={{
                backgroundColor: 'var(--bg)',
                color: 'var(--text)',
                borderColor:
                  feedback === 'correct'
                    ? 'var(--good)'
                    : feedback === 'almost'
                      ? 'var(--amber)'
                      : feedback === 'wrong'
                        ? 'var(--danger)'
                        : 'var(--border)',
              }}
            />
          </div>

          {/* Feedback & Syllable Diff */}
          <div className="min-h-[24px] text-center space-y-2">
            {feedback === 'correct' && (
              <span className="text-xs font-medium" style={{ color: 'var(--good)' }}>
                {isGuided
                  ? 'Correct! Now write it from memory.'
                  : isRecall && cloze
                    ? 'Great! Now fill it into a real sentence.'
                    : 'Perfect! Word complete.'}
              </span>
            )}

            {feedback === 'almost' && cloze && (
              <div className="space-y-1">
                <p className="text-xs font-medium" style={{ color: 'var(--amber)' }}>
                  That&apos;s the dictionary form ({currentCard.korean}) — conjugate it to fit the sentence!
                </p>
                <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                  {buildSyllableHint(cloze.answer)} ({[...cloze.answer].length} syllables)
                </p>
              </div>
            )}

            {feedback === 'wrong' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Syllable comparison">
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
                      ? 'Check the reference spelling above and try again.'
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
    </div>
  );
}
