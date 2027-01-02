import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Languages,
  PenLine,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { diffKoreanAnswer } from '../lib/korean';
import {
  checkQuizTypedAnswer,
  type QuizDifficulty,
  type QuizQuestion,
  type QuizSkill,
} from '../lib/quiz';
import { speakKorean, speakKoreanSlow } from '../lib/speech';

interface QuizViewProps {
  questions: QuizQuestion[];
  learnedWordsCount: number;
  learnedConceptsCount: number;
  onRetake: () => void;
  onFinish: () => void;
}

interface AnswerRecord {
  question: QuizQuestion;
  correct: boolean;
  userAnswer: string;
}

const SKILL_META: Record<
  QuizSkill,
  { label: string; icon: typeof Headphones; bg: string; color: string }
> = {
  listen: {
    label: 'Listening',
    icon: Headphones,
    bg: 'var(--amber-soft)',
    color: 'var(--amber)',
  },
  read: {
    label: 'Reading',
    icon: BookOpen,
    bg: 'var(--easy-soft)',
    color: 'var(--easy)',
  },
  translate: {
    label: 'Translating',
    icon: Languages,
    bg: 'var(--accent-soft)',
    color: 'var(--accent-text)',
  },
  write: {
    label: 'Writing',
    icon: PenLine,
    bg: 'var(--good-soft)',
    color: 'var(--good)',
  },
};

const DIFFICULTY_META: Record<QuizDifficulty, { label: string; bg: string; color: string }> = {
  easy: { label: 'Easy', bg: 'var(--good-soft)', color: 'var(--good)' },
  medium: { label: 'Medium', bg: 'var(--amber-soft)', color: 'var(--amber)' },
  hard: { label: 'Hard', bg: 'var(--danger-soft)', color: 'var(--danger)' },
};

export function QuizView({
  questions,
  learnedWordsCount,
  learnedConceptsCount,
  onRetake,
  onFinish,
}: QuizViewProps) {
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [typedStatus, setTypedStatus] = useState<'idle' | 'correct' | 'wrong' | 'revealed'>('idle');
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const current = questions[index];
  const isFinished = questions.length > 0 && index >= questions.length;

  useEffect(() => {
    setSelectedIdx(null);
    setTypedInput('');
    setTypedStatus('idle');
    setShowHint(false);

    if (!current) return;
    if (current.skill === 'listen' && current.audioKo) {
      const timer = window.setTimeout(() => speakKorean(current.audioKo!), 220);
      return () => window.clearTimeout(timer);
    }
    if (current.format === 'type') {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
      return () => window.clearTimeout(timer);
    }
  }, [current?.id]);

  const syllableDiff = useMemo(() => {
    if (!current || current.format !== 'type' || typedStatus !== 'wrong') return [];
    return diffKoreanAnswer(typedInput, current.answer);
  }, [current, typedInput, typedStatus]);

  const primaryJamoHint = useMemo(() => {
    const closeItem = syllableDiff.find((d) => d.status === 'close' && d.hint);
    return closeItem?.hint ?? null;
  }, [syllableDiff]);

  const scoreCount = useMemo(
    () => records.filter((r) => r.correct).length,
    [records],
  );

  const skillBreakdown = useMemo(() => {
    const skills: QuizSkill[] = ['listen', 'read', 'translate', 'write'];
    return skills
      .map((skill) => {
        const items = records.filter((r) => r.question.skill === skill);
        return {
          skill,
          correct: items.filter((r) => r.correct).length,
          total: items.length,
        };
      })
      .filter((s) => s.total > 0);
  }, [records]);

  const missed = useMemo(() => records.filter((r) => !r.correct), [records]);

  // Empty state if learner has not studied any word/lesson yet
  if (questions.length === 0) {
    return (
      <div className="animate-view mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-4 text-center pb-24">
        <div
          className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
        >
          <BookOpen className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">No learned words yet</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Finish at least one daily lesson first, then come back here for a quick 10-question checkup.
        </p>
        <button
          id="btn-quiz-empty-back"
          type="button"
          onClick={onFinish}
          className="mt-7 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          Back to Today
        </button>
      </div>
    );
  }

  // Final score summary
  if (isFinished) {
    const pct = Math.round((scoreCount / questions.length) * 100);
    const message =
      pct >= 90
        ? 'Sharp memory! Everything is sticking really well.'
        : pct >= 70
          ? 'Solid checkup! Review the missed items once and keep going.'
          : 'Good warm-up! Quick reviews help lock these in faster.';

    return (
      <div className="animate-view mx-auto max-w-lg space-y-5 px-4 pt-safe pb-24 md:pt-8 md:pb-12">
        <section className="surface-card rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
            style={{
              backgroundColor: pct >= 70 ? 'var(--good-soft)' : 'var(--amber-soft)',
              color: pct >= 70 ? 'var(--good)' : 'var(--amber)',
            }}
          >
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
              Checkup complete
            </p>
            <h1 className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
              {scoreCount}
              <span className="text-2xl font-normal" style={{ color: 'var(--text-tertiary)' }}>
                /{questions.length}
              </span>
            </h1>
            <p className="mt-1 text-xs font-semibold" style={{ color: pct >= 70 ? 'var(--good)' : 'var(--amber)' }}>
              {pct}% · {learnedWordsCount} words &amp; {learnedConceptsCount} concepts learned
            </p>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {message}
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            {skillBreakdown.map((item) => {
              const meta = SKILL_META[item.skill];
              const Icon = meta.icon;
              return (
                <div
                  key={item.skill}
                  className="flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    <Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />
                    {meta.label}
                  </span>
                  <span className="text-xs font-semibold tabular-nums">
                    {item.correct}/{item.total}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 pt-3 sm:flex-row">
            <button
              id="btn-quiz-retake"
              type="button"
              onClick={() => {
                setIndex(0);
                setRecords([]);
                onRetake();
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border px-5 py-3.5 text-sm font-semibold"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Try another 10</span>
            </button>
            <button
              id="btn-quiz-done-home"
              type="button"
              onClick={onFinish}
              className="flex-1 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Back to Today
            </button>
          </div>
        </section>

        {missed.length > 0 && (
          <section className="surface-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold">Review missed ({missed.length})</h2>
            <div className="space-y-2.5">
              {missed.map((entry, idx) => (
                <div
                  key={`${entry.question.id}-${idx}`}
                  className="rounded-2xl p-3.5 flex items-start justify-between gap-3"
                  style={{ backgroundColor: 'var(--surface-muted)' }}
                >
                  <div className="min-w-0 space-y-1 text-left">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
                        {entry.question.badge}
                      </span>
                    </div>
                    <p className="font-kr text-sm font-semibold">
                      {entry.question.reviewKo ?? entry.question.answer}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {entry.question.reviewEn ?? entry.question.prompt}
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--danger)' }}>
                      Your answer: {entry.userAnswer || '(skipped)'}
                    </p>
                  </div>
                  {(entry.question.audioKo || entry.question.reviewKo) && (
                    <button
                      type="button"
                      aria-label="Play audio"
                      onClick={() => speakKorean(entry.question.audioKo ?? entry.question.reviewKo!)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const progressPct = Math.round((index / questions.length) * 100);
  const skillMeta = SKILL_META[current.skill];
  const SkillIcon = skillMeta.icon;
  const diffMeta = DIFFICULTY_META[current.difficulty];
  const isChoiceAnswered = current.format === 'choice' && selectedIdx !== null;
  const isTypeAnswered =
    current.format === 'type' && (typedStatus === 'correct' || typedStatus === 'revealed');
  const canAdvance = isChoiceAnswered || isTypeAnswered;

  const handleSelectOption = (optIdx: number) => {
    if (selectedIdx !== null || !current.options || current.correctIndex === undefined) return;
    setSelectedIdx(optIdx);
    const correct = optIdx === current.correctIndex;
    setRecords((prev) => [
      ...prev,
      {
        question: current,
        correct,
        userAnswer: current.options![optIdx],
      },
    ]);
  };

  const handleSubmitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (typedStatus === 'correct' || typedStatus === 'revealed') return;
    if (!typedInput.trim()) return;

    const correct = checkQuizTypedAnswer(current, typedInput);
    if (correct) {
      setTypedStatus('correct');
      setRecords((prev) => [...prev, { question: current, correct: true, userAnswer: typedInput.trim() }]);
    } else {
      setTypedStatus('wrong');
    }
  };

  const handleRevealTyped = () => {
    if (typedStatus === 'correct' || typedStatus === 'revealed') return;
    setTypedStatus('revealed');
    setRecords((prev) => [
      ...prev,
      { question: current, correct: false, userAnswer: typedInput.trim() },
    ]);
  };

  const handleNext = () => {
    setIndex((i) => i + 1);
  };

  return (
    <div className="animate-view mx-auto flex min-h-[calc(100dvh-5rem)] max-w-lg flex-col px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      {/* Top Progress Header */}
      <div className="mb-5 flex items-center gap-3">
        <button
          type="button"
          onClick={onFinish}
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

        <span className="text-xs font-semibold tabular-nums whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {index + 1} / {questions.length}
        </span>
      </div>

      {/* Main Question Card */}
      <section className="surface-card flex-1 rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{ backgroundColor: skillMeta.bg, color: skillMeta.color }}
          >
            <SkillIcon className="h-3 w-3" />
            <span>{current.badge}</span>
          </span>

          <span
            className="rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide"
            style={{ backgroundColor: diffMeta.bg, color: diffMeta.color }}
          >
            {diffMeta.label}
          </span>
        </div>

        <div className="my-auto space-y-5 text-center">
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {current.prompt}
          </p>

          {/* Audio controls for listening (and optional audio replay on cloze/reading) */}
          {current.audioKo && current.skill === 'listen' && (
            <div className="flex items-center justify-center gap-2.5">
              <button
                id="btn-quiz-play-audio"
                type="button"
                onClick={() => speakKorean(current.audioKo!)}
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold text-white transition-transform active:scale-95"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <Volume2 className="h-4.5 w-4.5" />
                <span>Play audio</span>
              </button>
              <button
                type="button"
                onClick={() => speakKoreanSlow(current.audioKo!)}
                className="rounded-2xl px-4 py-3.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
              >
                0.6× Slow
              </button>
            </div>
          )}

          {/* Dialogue context lines for reading comprehension */}
          {current.contextLines && current.contextLines.length > 0 && (
            <div
              className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2"
              style={{ backgroundColor: 'var(--surface-muted)' }}
            >
              {current.contextLines.map((line, i) => (
                <p key={i} className="font-kr text-sm leading-relaxed">
                  <span className="mr-1.5 text-[10px] font-bold uppercase" style={{ color: 'var(--text-tertiary)' }}>
                    {line.speaker}:
                  </span>
                  {line.ko}
                </p>
              ))}
            </div>
          )}

          {/* Main stimulus text */}
          {current.stimulus && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-center gap-2">
                <p
                  className={
                    current.stimulusIsKorean
                      ? 'font-kr text-3xl font-bold tracking-tight sm:text-4xl'
                      : 'text-2xl font-semibold tracking-tight sm:text-3xl'
                  }
                >
                  {current.stimulus}
                </p>
                {current.audioKo && current.skill !== 'listen' && current.format !== 'type' && (
                  <button
                    type="button"
                    aria-label="Play pronunciation"
                    onClick={() => speakKorean(current.audioKo!)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Sentence cloze stimulus */}
          {current.cloze && (
            <div
              className="mx-auto max-w-sm rounded-2xl p-4 space-y-2"
              style={{ backgroundColor: 'var(--surface-muted)' }}
            >
              <p className="font-kr text-lg font-semibold leading-relaxed">
                {current.cloze.before}
                <span
                  className="mx-1 inline-block rounded-lg px-2.5 py-0.5 text-base"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                  }}
                >
                  {isTypeAnswered ? current.answer : '____'}
                </span>
                {current.cloze.after}
              </p>
            </div>
          )}

          {current.subtext && (
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              {current.subtext}
            </p>
          )}
        </div>

        {/* Answer Area */}
        {current.format === 'choice' && current.options && (
          <div className="space-y-2.5">
            {current.options.map((opt, optIdx) => {
              const chosen = selectedIdx === optIdx;
              const isRight = optIdx === current.correctIndex;
              let bg = 'var(--bg)';
              let border = 'var(--border)';
              let color = 'var(--text)';

              if (isChoiceAnswered) {
                if (isRight) {
                  bg = 'var(--good-soft)';
                  border = 'var(--good)';
                  color = 'var(--good)';
                } else if (chosen && !isRight) {
                  bg = 'var(--danger-soft)';
                  border = 'var(--danger)';
                  color = 'var(--danger)';
                }
              }

              return (
                <button
                  key={`${current.id}-${optIdx}`}
                  type="button"
                  disabled={isChoiceAnswered}
                  onClick={() => handleSelectOption(optIdx)}
                  className="font-kr flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition-colors"
                  style={{ backgroundColor: bg, borderColor: border, color }}
                >
                  <span>{opt}</span>
                  {isChoiceAnswered && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  {isChoiceAnswered && chosen && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}

        {current.format === 'type' && (
          <form onSubmit={handleSubmitTyped} className="space-y-3">
            {current.hint && !isTypeAnswered && (
              <div className="text-center">
                {showHint ? (
                  <span
                    className="font-kr inline-block rounded-xl px-3.5 py-1 text-xs font-semibold tracking-wider"
                    style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--accent-text)' }}
                  >
                    {current.hint}
                  </span>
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

            <input
              id="quiz-typed-input"
              ref={inputRef}
              type="text"
              lang="ko"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              disabled={isTypeAnswered}
              value={typedInput}
              onChange={(e) => {
                setTypedInput(e.target.value);
                if (typedStatus === 'wrong') setTypedStatus('idle');
              }}
              placeholder="한글로 입력하세요..."
              className="font-kr w-full rounded-2xl border px-4 py-4 text-center text-xl font-semibold focus:outline-none transition-colors disabled:opacity-80"
              style={{
                backgroundColor: 'var(--bg)',
                color: 'var(--text)',
                borderColor:
                  typedStatus === 'correct'
                    ? 'var(--good)'
                    : typedStatus === 'wrong' || typedStatus === 'revealed'
                      ? 'var(--danger)'
                      : 'var(--border)',
              }}
            />

            <div className="min-h-[24px] text-center space-y-2">
              {typedStatus === 'correct' && (
                <p className="text-xs font-semibold" style={{ color: 'var(--good)' }}>
                  Correct! {current.reviewKo && current.reviewEn ? `(${current.reviewKo})` : ''}
                </p>
              )}

              {typedStatus === 'revealed' && (
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Answer:{' '}
                  <span className="font-kr font-bold" style={{ color: 'var(--accent-text)' }}>
                    {current.answer}
                  </span>
                </p>
              )}

              {typedStatus === 'wrong' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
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
                      : 'Not quite — try again or see the answer.'}
                  </p>
                </div>
              )}
            </div>

            {!isTypeAnswered && (
              <div className="flex gap-2">
                <button
                  id="btn-quiz-skip"
                  type="button"
                  onClick={handleRevealTyped}
                  className="rounded-2xl border px-4 py-3.5 text-xs font-semibold"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Show answer
                </button>
                <button
                  id="btn-quiz-check"
                  type="submit"
                  disabled={!typedInput.trim()}
                  className="flex-1 rounded-2xl py-3.5 text-sm font-semibold text-white transition-all active:scale-[0.99] disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  Check
                </button>
              </div>
            )}
          </form>
        )}
      </section>

      {/* Bottom Next button once question is answered */}
      <div className="mt-5 min-h-[52px]">
        {canAdvance && (
          <button
            id="btn-quiz-next"
            type="button"
            onClick={handleNext}
            className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-semibold text-white transition-all active:scale-[0.99]"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <span>{index + 1 >= questions.length ? 'See score' : 'Next question'}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </div>
  );
}
