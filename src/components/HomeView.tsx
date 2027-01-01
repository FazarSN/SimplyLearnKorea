import { ArrowRight, CheckCircle2, Flame, PenLine, Plus, RotateCcw, Sparkles } from 'lucide-react';
import type { HeatmapDay } from '../lib/storage';
import type { DailyQueue } from '../types';
import { Heatmap } from './Heatmap';

interface HomeViewProps {
  queue: DailyQueue;
  dailyNewGoal: number;
  streak: number;
  longestStreak: number;
  masteredCount: number;
  learningCount: number;
  totalCards: number;
  heatmapDays: HeatmapDay[];
  onStartStudy: () => void;
  onStartWrittenTest: () => void;
  onPracticeWritingToday: () => void;
  onRestartTodayCards: () => void;
  onLearnExtraWord: () => void;
  hasMoreUnseen: boolean;
}

export function HomeView({
  queue,
  dailyNewGoal,
  streak,
  longestStreak,
  masteredCount,
  learningCount,
  totalCards,
  heatmapDays,
  onStartStudy,
  onStartWrittenTest,
  onPracticeWritingToday,
  onRestartTodayCards,
  onLearnExtraWord,
  hasMoreUnseen,
}: HomeViewProps) {
  const totalToday = queue.dueCards.length + queue.newCards.length;
  const writtenPendingCount = queue.writtenPendingCards.length;
  const needsWrittenOnly = totalToday === 0 && writtenPendingCount > 0;
  const allCaughtUp = totalToday === 0 && writtenPendingCount === 0;
  const progressPct = totalCards > 0 ? Math.min(100, Math.round(((masteredCount + learningCount) / totalCards) * 100)) : 0;

  return (
    <div className="animate-view mx-auto max-w-2xl space-y-6 px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      {/* Compact mobile brand header */}
      <header className="flex items-center justify-between md:hidden">
        <div className="flex items-center gap-2.5">
          <span
            className="font-kr flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            한
          </span>
          <span className="text-base font-semibold tracking-tight">SimplyLearnKorea</span>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: streak > 0 ? 'var(--amber-soft)' : 'var(--surface-muted)',
            color: streak > 0 ? 'var(--amber)' : 'var(--text-secondary)',
          }}
        >
          <Flame className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>{streak}d</span>
        </div>
      </header>

      {/* Primary Hero Focus Card */}
      <section className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
              Daily Session
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {allCaughtUp
                ? 'All caught up for today'
                : needsWrittenOnly
                  ? `${writtenPendingCount} written ${writtenPendingCount === 1 ? 'test' : 'tests'} left`
                  : `${totalToday} ${totalToday === 1 ? 'word' : 'words'} waiting`}
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {allCaughtUp
                ? `Today's goal (${dailyNewGoal} new + reviews + written test) is complete.`
                : needsWrittenOnly
                  ? 'Write each word twice: first with example, then from memory.'
                  : `${queue.newCards.length} new · ${queue.dueCards.length} due · written test after`}
            </p>
          </div>

          <div
            className="hidden md:flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: streak > 0 ? 'var(--amber-soft)' : 'var(--surface-muted)',
              color: streak > 0 ? 'var(--amber)' : 'var(--text-secondary)',
            }}
            title={`Longest streak: ${longestStreak} days`}
          >
            <Flame className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>{streak} day streak</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          {allCaughtUp ? (
            <>
              <div
                className="flex flex-1 items-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-medium"
                style={{ backgroundColor: 'var(--good-soft)', color: 'var(--good)' }}
              >
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                <span>Nice habit. See you tomorrow!</span>
              </div>
              {hasMoreUnseen && (
                <button
                  id="btn-extra-word"
                  type="button"
                  onClick={onLearnExtraWord}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border px-5 py-3.5 text-sm font-semibold transition-colors hover:opacity-90"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-muted)',
                    color: 'var(--text)',
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Study 1 extra</span>
                </button>
              )}
            </>
          ) : needsWrittenOnly ? (
            <button
              id="btn-start-written"
              type="button"
              onClick={onStartWrittenTest}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-semibold text-white transition-all active:scale-[0.99] sm:w-auto sm:min-w-[220px]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <PenLine className="h-4 w-4" />
              <span>Start Written Test</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          ) : (
            <button
              id="btn-study-today"
              type="button"
              onClick={onStartStudy}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-semibold text-white transition-all active:scale-[0.99] sm:w-auto sm:min-w-[220px]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              <Sparkles className="h-4 w-4" />
              <span>Study Today</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
        </div>

        {queue.writtenTotalToday > 0 && (
          <div
            className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              id="btn-practice-writing-today"
              type="button"
              onClick={onPracticeWritingToday}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Practice writing again</span>
            </button>
            <button
              id="btn-restart-today"
              type="button"
              onClick={onRestartTodayCards}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart today&apos;s lesson</span>
            </button>
          </div>
        )}
      </section>

      {/* Clean Progress Strip */}
      <section className="grid grid-cols-3 gap-3">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
            Streak
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {streak}
            <span className="ml-1 text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
              {streak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            Best {longestStreak}d
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
            Today
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {queue.newStudiedToday}
            <span className="text-sm font-normal" style={{ color: 'var(--text-tertiary)' }}>
              /{dailyNewGoal}
            </span>
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            {queue.writtenTotalToday > 0
              ? `Written ${queue.writtenDoneToday}/${queue.writtenTotalToday}`
              : `${queue.reviewsDoneToday} done`}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
            Mastered
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {masteredCount}
            <span className="text-sm font-normal" style={{ color: 'var(--text-tertiary)' }}>
              /{totalCards}
            </span>
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            {learningCount} learning
          </p>
        </div>
      </section>

      {/* Deck Completion Bar */}
      <section className="surface-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
            TOPIK 1 Progress
          </span>
          <span className="font-semibold tabular-nums" style={{ color: 'var(--text)' }}>
            {progressPct}% seen
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--surface-muted)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>
        <div className="pt-2">
          <Heatmap days={heatmapDays} />
        </div>
      </section>
    </div>
  );
}
